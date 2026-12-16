"""Serve this folder and write project JSON back into it.

The viewer loads a workspace path with ``?project=projects/santaFace.json``
and saves with PUT ``/__project``. Only ``.json`` files inside this folder
can be written. Bind to localhost so that write stays on this machine.

    python serve.py
"""

import json
import re
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

ROOT = Path(__file__).resolve().parent
HOST = "127.0.0.1"
PORT = 5501
MAX_BYTES = 64 * 1024 * 1024


def project_file(raw):
    """Return a .json path inside this folder, or None when the path is refused."""
    text = str(raw or "").strip().strip('"').replace("\\", "/")
    if not text or "\n" in text or "\r" in text:
        return None
    if re.match(r"^[A-Za-z]:", text) or text.startswith("//"):
        candidate = Path(text)
    else:
        candidate = ROOT / text.lstrip("/")
    try:
        resolved = candidate.resolve()
        resolved.relative_to(ROOT)
    except (OSError, ValueError):
        return None
    if resolved.suffix.lower() != ".json" or resolved == ROOT:
        return None
    return resolved


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        if urlparse(self.path).path.rstrip("/") == "/__project":
            self.read_project()
            return
        super().do_GET()

    def do_PUT(self):
        if urlparse(self.path).path.rstrip("/") != "/__project":
            self.reply(404, "Not found")
            return
        self.write_project()

    def read_project(self):
        path = project_file(self.query_path())
        if path is None:
            self.reply(403, "That path is outside this folder or is not a .json file.")
            return
        if not path.is_file():
            self.reply(404, "No project at that path.")
            return
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("X-Workspace-Path", path.relative_to(ROOT).as_posix())
        self.end_headers()
        self.wfile.write(data)

    def write_project(self):
        path = project_file(self.query_path())
        if path is None:
            self.reply(403, "That path is outside this folder or is not a .json file.")
            return
        length = self.headers.get("Content-Length")
        if length is None or not length.isdigit():
            self.reply(411, "Content-Length is required.")
            return
        size = int(length)
        if size <= 0 or size > MAX_BYTES:
            self.reply(400, "The project body is empty or too large.")
            return
        raw = self.rfile.read(size)
        try:
            json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self.reply(400, "The body is not JSON.")
            return
        path.parent.mkdir(parents=True, exist_ok=True)
        temporary = path.with_suffix(path.suffix + ".tmp")
        temporary.write_bytes(raw)
        temporary.replace(path)
        relative = path.relative_to(ROOT).as_posix()
        body = json.dumps({"ok": True, "path": relative}).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Workspace-Path", relative)
        self.end_headers()
        self.wfile.write(body)

    def query_path(self):
        values = parse_qs(urlparse(self.path).query, keep_blank_values=True)
        found = values.get("path")
        return found[0] if found else ""

    def reply(self, status, text):
        body = text.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class Server(ThreadingHTTPServer):
    allow_reuse_address = True


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else PORT
    server = Server((HOST, port), Handler)
    print(f"Talking head at http://{HOST}:{port}/?project=projects/santaFace.json", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
