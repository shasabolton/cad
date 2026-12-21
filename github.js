// GitHub access for the project menu. It talks to api.github.com straight from
// the page with a personal access token, so it works from GitHub Pages or a
// local static server. The token stays in this browser's localStorage and is
// only ever sent to api.github.com.

const API = "https://api.github.com";
const TOKEN_KEY = "talkingHeadGithubToken";
const MAX_REPO_PAGES = 10;
const MAX_LISTED = 200;

export class GithubError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "GithubError";
    this.status = status;
    // A stale sha, or no sha for a file that exists, both mean the file moved on.
    this.conflict = status === 409 || (status === 422 && /sha/i.test(message));
  }
}

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch (error) {
    return "";
  }
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, String(token || "").trim());
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch (error) {
    // Nothing stored, nothing to clear.
  }
}

export function base64Utf8(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

export function decodeBase64Utf8(text) {
  const binary = atob(String(text).replace(/\s+/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

// Returns a clean repo path ending in .json, or "" when it cannot be one.
export function cleanProjectPath(raw) {
  const parts = String(raw || "").trim().replace(/\\/g, "/").split("/").filter(Boolean);
  if (!parts.length) return "";
  for (const part of parts) {
    if (part === "." || part === ".." || part.toLowerCase() === ".git") return "";
    if (/[\u0000-\u001f]/.test(part)) return "";
  }
  const last = parts.length - 1;
  if (!parts[last].toLowerCase().endsWith(".json")) parts[last] += ".json";
  if (parts[last].length <= ".json".length) return "";
  return parts.join("/");
}

async function errorMessage(response) {
  let message = "";
  try {
    const body = await response.json();
    message = String(body.message || "");
    if (Array.isArray(body.errors) && body.errors.length) {
      const first = body.errors[0];
      const detail = typeof first === "string" ? first : first && (first.message || first.code);
      if (detail) message = message ? `${message} ${detail}` : String(detail);
    }
  } catch (error) {
    // The body was not JSON. The status line below is enough.
  }
  if (response.status === 401) return "GitHub rejected the token.";
  return message || `GitHub returned ${response.status}.`;
}

async function request(path, options = {}) {
  const token = options.token || getToken();
  if (!token) throw new GithubError("Not signed in to GitHub.", 401);
  const headers = {
    Accept: options.accept || "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
  };
  if (options.body !== undefined) headers["Content-Type"] = "application/json";
  let response;
  try {
    response = await fetch(path.startsWith("http") ? path : `${API}${path}`, {
      method: options.method || "GET",
      cache: "no-store",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error) {
    throw new GithubError("Could not reach GitHub. Check your connection.", 0);
  }
  if (!response.ok) throw new GithubError(await errorMessage(response), response.status);
  return response;
}

function repoInfo(raw) {
  return {
    owner: raw.owner.login,
    name: raw.name,
    fullName: raw.full_name,
    private: !!raw.private,
    archived: !!raw.archived,
    branch: raw.default_branch || "main",
    canPush: !!(raw.permissions && raw.permissions.push),
  };
}

export async function whoami(token) {
  const response = await request("/user", { token });
  const user = await response.json();
  return String(user.login || "");
}

export async function listRepos() {
  const repos = [];
  for (let page = 1; page <= MAX_REPO_PAGES; page++) {
    const response = await request(
      `/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator,organization_member&page=${page}`
    );
    const batch = await response.json();
    for (const raw of batch) repos.push(repoInfo(raw));
    if (batch.length < 100) break;
  }
  return repos;
}

export async function getRepo(owner, repo) {
  const response = await request(`/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  return repoInfo(await response.json());
}

export async function createRepo(name, isPrivate) {
  const response = await request("/user/repos", {
    method: "POST",
    body: { name, private: !!isPrivate, auto_init: true, description: "Talking head projects" },
  });
  return repoInfo(await response.json());
}

function contentsUrl(owner, repo, path, ref) {
  const suffix = path ? `/${encodePath(path)}` : "";
  const query = ref ? `?ref=${encodeURIComponent(ref)}` : "";
  return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents${suffix}${query}`;
}

// Folders first, then .json files. Everything else is hidden.
export async function listDirectory(owner, repo, dir, ref) {
  let response;
  try {
    response = await request(contentsUrl(owner, repo, dir, ref));
  } catch (error) {
    if (error.status === 404 && !dir) return [];
    throw error;
  }
  const list = await response.json();
  if (!Array.isArray(list)) throw new GithubError("That is a file, not a folder.", 0);
  const entries = list
    .filter((item) => item.type === "dir" || (item.type === "file" && /\.json$/i.test(item.name)))
    .map((item) => ({ name: item.name, path: item.path, folder: item.type === "dir" }));
  entries.sort((a, b) => (a.folder === b.folder ? a.name.localeCompare(b.name) : a.folder ? -1 : 1));
  return entries;
}

export async function readFile(owner, repo, path, ref) {
  const url = contentsUrl(owner, repo, path, ref);
  const info = await (await request(url)).json();
  if (Array.isArray(info) || info.type !== "file") throw new GithubError("That is not a file.", 0);
  let text;
  if (info.encoding === "base64" && info.content) {
    text = decodeBase64Utf8(info.content);
  } else {
    // Over 1 MB the listing carries no content. The raw type returns the body.
    text = await (await request(url, { accept: "application/vnd.github.raw+json" })).text();
  }
  return { text, sha: String(info.sha || "") };
}

export async function fileSha(owner, repo, path, ref) {
  try {
    const info = await (await request(contentsUrl(owner, repo, path, ref))).json();
    if (Array.isArray(info)) throw new GithubError("That path is a folder.", 0);
    return String(info.sha || "");
  } catch (error) {
    if (error.status === 404) return "";
    throw error;
  }
}

export async function writeFile({ owner, repo, path, branch, text, sha, message }) {
  const body = { message, content: base64Utf8(text) };
  if (branch) body.branch = branch;
  if (sha) body.sha = sha;
  try {
    const response = await request(contentsUrl(owner, repo, path), { method: "PUT", body });
    const saved = await response.json();
    return { sha: String((saved.content && saved.content.sha) || "") };
  } catch (error) {
    if (error instanceof GithubError && (error.status === 403 || error.status === 404)) {
      error.message += " The token may not have write access to this repo.";
    }
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Picker dialog

function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, value);
  }
  node.append(...children);
  return node;
}

const TOKEN_LINK = "https://github.com/settings/tokens/new?description=Talking%20head&scopes=repo";

// Resolves to { owner, repo, branch, path } or null when the dialog is closed.
// mode "open" picks an existing .json. mode "save" picks a folder and a name.
// start is { owner, repo, branch, dir } to open inside a repo you already use.
export function pickGithubLocation({ mode, name = "project.json", start = null }) {
  return new Promise((resolve) => {
    const saving = mode === "save";
    const title = saving ? "Save to GitHub" : "Open from GitHub";
    const overlay = el("div", { id: "github-overlay" });
    const dialog = el("div", { id: "github-dialog", role: "dialog", "aria-modal": "true", "aria-label": title });
    overlay.append(dialog);

    let run = 0;
    let login = "";
    let repos = null;
    let place = null;
    let fileName = name;

    const finish = (value) => {
      window.removeEventListener("keydown", onKey, true);
      overlay.remove();
      resolve(value);
    };
    const onKey = (event) => {
      // Keep the viewer's shortcuts out of the dialog.
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        finish(null);
      }
    };
    overlay.addEventListener("mousedown", (event) => {
      if (event.target === overlay) finish(null);
    });

    const frame = (heading, ...body) => {
      dialog.replaceChildren(
        el("div", { class: "github-head" },
          el("h2", { text: heading }),
          el("button", { type: "button", class: "github-close", "aria-label": "Close", text: "\u00d7", onclick: () => finish(null) })
        ),
        ...body
      );
    };
    const note = (text) => el("p", { class: "github-note", text, role: "alert" });
    const busy = (text) => el("p", { class: "github-muted", text });

    const signOut = () => {
      clearToken();
      login = "";
      repos = null;
      place = null;
      renderToken("");
    };

    const fail = (error, retry) => {
      if (error && error.status === 401) {
        clearToken();
        login = "";
        renderToken("GitHub rejected the token. Paste a new one.");
        return;
      }
      frame(title,
        note(error && error.message ? error.message : "Something went wrong."),
        el("div", { class: "github-actions" },
          el("button", { type: "button", text: "Sign out", onclick: signOut }),
          el("button", { type: "button", class: "primary", text: "Retry", onclick: retry })
        )
      );
    };

    function renderToken(message) {
      run++;
      const input = el("input", {
        type: "password", autocomplete: "off", spellcheck: "false", "aria-label": "GitHub personal access token",
        placeholder: "ghp_\u2026 or github_pat_\u2026",
      });
      const form = el("form", { class: "github-form" },
        el("p", { class: "github-muted" },
          "Paste a GitHub personal access token. It stays in this browser and is only sent to api.github.com."),
        el("p", { class: "github-muted" },
          el("a", { href: TOKEN_LINK, target: "_blank", rel: "noopener noreferrer", text: "Create a classic token" }),
          " with the repo scope. A fine-grained token needs Contents read and write on the repos you use."),
        message ? note(message) : "",
        input,
        el("div", { class: "github-actions" },
          el("button", { type: "button", text: "Cancel", onclick: () => finish(null) }),
          el("button", { type: "submit", class: "primary", text: "Connect" })
        )
      );
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const value = input.value.trim();
        if (!value) return;
        const mine = ++run;
        frame(title, busy("Checking the token\u2026"));
        try {
          const who = await whoami(value);
          if (mine !== run) return;
          setToken(value);
          login = who;
          renderRepos();
        } catch (error) {
          if (mine !== run) return;
          renderToken(error.status === 401 ? "GitHub rejected that token." : error.message);
        }
      });
      frame(title, form);
      input.focus();
    }

    async function renderRepos() {
      const mine = ++run;
      if (!getToken()) {
        renderToken("");
        return;
      }
      if (!repos) {
        frame(title, busy("Loading repositories\u2026"));
        try {
          const [list, who] = await Promise.all([listRepos(), login ? Promise.resolve(login) : whoami()]);
          if (mine !== run) return;
          repos = list;
          login = who;
        } catch (error) {
          if (mine === run) fail(error, renderRepos);
          return;
        }
        if (start && !place) {
          const found = repos.find((item) => item.owner === start.owner && item.name === start.repo);
          if (found) {
            place = { repo: { ...found, branch: start.branch || found.branch }, dir: start.dir || "" };
            renderFolder();
            return;
          }
        }
      }
      const search = el("input", { type: "search", placeholder: "Search your repositories", "aria-label": "Search repositories", autocomplete: "off" });
      const list = el("ul", { class: "github-list" });
      const draw = () => {
        const query = search.value.trim().toLowerCase();
        const shown = repos.filter((item) =>
          (!saving || (item.canPush && !item.archived)) && item.fullName.toLowerCase().includes(query));
        list.replaceChildren();
        for (const item of shown.slice(0, MAX_LISTED)) {
          list.append(el("li", {},
            el("button", {
              type: "button",
              onclick: () => {
                place = { repo: item, dir: "" };
                renderFolder();
              },
            }, el("span", { text: item.fullName }), item.private ? el("em", { text: "private" }) : "")
          ));
        }
        if (!shown.length) list.append(el("li", { class: "github-muted", text: saving ? "No repositories you can write to match." : "No repositories match." }));
        else if (shown.length > MAX_LISTED) list.append(el("li", { class: "github-muted", text: `Showing the first ${MAX_LISTED}. Keep typing to narrow.` }));
      };
      search.addEventListener("input", draw);
      draw();
      frame(title,
        el("div", { class: "github-row" },
          el("span", { class: "github-muted", text: login ? `Signed in as ${login}` : "Signed in" }),
          el("span", { class: "github-grow" }),
          saving ? el("button", { type: "button", text: "New repo", onclick: () => renderNewRepo("") }) : "",
          el("button", { type: "button", text: "Sign out", onclick: signOut })
        ),
        search,
        list
      );
      search.focus();
    }

    function renderNewRepo(message) {
      run++;
      const input = el("input", { type: "text", autocomplete: "off", spellcheck: "false", "aria-label": "Repository name", placeholder: "my-designs" });
      const isPrivate = el("input", { type: "checkbox", checked: true });
      const form = el("form", { class: "github-form" },
        el("p", { class: "github-muted", text: `A new repository under ${login || "your account"}.` }),
        message ? note(message) : "",
        input,
        el("label", { class: "github-check" }, isPrivate, " Private"),
        el("div", { class: "github-actions" },
          el("button", { type: "button", text: "Back", onclick: renderRepos }),
          el("button", { type: "submit", class: "primary", text: "Create" })
        )
      );
      form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const repoName = input.value.trim();
        if (!/^[A-Za-z0-9._-]+$/.test(repoName) || repoName === "." || repoName === "..") {
          renderNewRepo("Use letters, numbers, dots, dashes and underscores.");
          return;
        }
        const mine = ++run;
        frame("New repository", busy("Creating\u2026"));
        try {
          const created = await createRepo(repoName, isPrivate.checked);
          if (mine !== run) return;
          repos.unshift(created);
          place = { repo: created, dir: "" };
          renderFolder();
        } catch (error) {
          if (mine !== run) return;
          if (error.status === 401) fail(error, renderRepos);
          else renderNewRepo(error.message);
        }
      });
      frame("New repository", form);
      input.focus();
    }

    async function renderFolder(message) {
      const mine = ++run;
      const { repo, dir } = place;
      const crumbs = el("nav", { class: "github-crumbs", "aria-label": "Folder" },
        el("button", { type: "button", text: "\u2039 Repos", onclick: () => { place = null; renderRepos(); } }),
        el("button", { type: "button", text: repo.fullName, onclick: () => { place.dir = ""; renderFolder(); } })
      );
      const segments = dir ? dir.split("/") : [];
      segments.forEach((segment, index) => {
        const target = segments.slice(0, index + 1).join("/");
        crumbs.append(el("span", { text: "/" }), el("button", { type: "button", text: segment, onclick: () => { place.dir = target; renderFolder(); } }));
      });
      crumbs.append(el("span", { class: "github-grow" }), el("span", { class: "github-muted", text: repo.branch }));

      const nameInput = saving ? el("input", {
        type: "text", value: fileName, autocomplete: "off", spellcheck: "false", "aria-label": "File name",
        title: "Type folder/name.json to put it in a new folder.",
      }) : null;
      if (nameInput) nameInput.addEventListener("input", () => { fileName = nameInput.value; });

      const list = el("ul", { class: "github-list" });
      frame(title, crumbs, message ? note(message) : "", list, nameInput ? saveFooter() : el("p", { class: "github-muted", text: "Pick a .json project to open." }));
      list.append(el("li", { class: "github-muted", text: "Loading\u2026" }));

      function saveFooter() {
        const form = el("form", { class: "github-form" },
          el("label", { class: "github-label" }, "File name", nameInput),
          el("div", { class: "github-actions" },
            el("button", { type: "button", text: "Cancel", onclick: () => finish(null) }),
            el("button", { type: "submit", class: "primary", text: "Save here" })
          )
        );
        form.addEventListener("submit", (event) => {
          event.preventDefault();
          const path = cleanProjectPath(dir ? `${dir}/${nameInput.value}` : nameInput.value);
          if (!path) {
            renderFolder("That is not a usable file name.");
            return;
          }
          finish({ owner: repo.owner, repo: repo.name, branch: repo.branch, path });
        });
        return form;
      }

      let entries;
      try {
        entries = await listDirectory(repo.owner, repo.name, dir, repo.branch);
      } catch (error) {
        if (mine === run) fail(error, renderFolder);
        return;
      }
      if (mine !== run) return;
      list.replaceChildren();
      for (const entry of entries) {
        list.append(el("li", {},
          el("button", {
            type: "button",
            class: entry.folder ? "folder" : "file",
            onclick: () => {
              if (entry.folder) {
                place.dir = entry.path;
                renderFolder();
              } else if (saving) {
                fileName = entry.name;
                nameInput.value = entry.name;
                nameInput.focus();
              } else {
                finish({ owner: repo.owner, repo: repo.name, branch: repo.branch, path: entry.path });
              }
            },
          }, el("span", { text: entry.folder ? `${entry.name}/` : entry.name }))
        ));
      }
      if (!entries.length) list.append(el("li", { class: "github-muted", text: saving ? "Nothing here yet." : "No folders or .json files here." }));
      if (nameInput) nameInput.focus();
    }

    document.body.append(overlay);
    window.addEventListener("keydown", onKey, true);
    renderRepos();
  });
}
