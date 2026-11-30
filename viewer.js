import * as THREE from "three";

const status = document.getElementById("status");
const nameplate = document.getElementById("nameplate");
const hint = document.getElementById("hint");
const menu = document.getElementById("menu");
const viewport = document.getElementById("view");
const tabButtons = [...document.querySelectorAll("#tabs button")];
const addImageButton = document.getElementById("add-image");
const imageFileInput = document.getElementById("image-file");
const fileMenuButton = document.getElementById("file-menu");
const projectFileInput = document.getElementById("project-file");
const placePrompt = document.getElementById("place-prompt");
const placePromptText = document.getElementById("place-prompt-text");
const svgView = document.getElementById("svg-view");
const svgCamera = document.getElementById("svg-camera");
const svgSheet = document.getElementById("svg-sheet");

const HINTS = {
  "3d": ["Right drag rotates", "Right-click a part or image for options", "Scroll zooms", "Wheel drag pans", "Click a part to name it", "Click an image to move or scale it"],
  sheet: ["Laid flat on one plane", "Right drag rotates", "Right-click a part or image for options", "Scroll zooms", "Wheel drag pans", "Click a part to name it", "Click an image to move or scale it"],
  svg: ["True SVG of the parts sheet", "Drag pans", "Scroll zooms", "Click a part to show its anchor points", "Right-click for export and update"],
};

function setHint(next) {
  hint.replaceChildren();
  HINTS[next].forEach((bit, index) => {
    if (index) hint.append(" · ");
    const span = document.createElement("span");
    span.textContent = bit;
    hint.append(span);
  });
}

let mode = "3d";
const viewState = { "3d": null, sheet: null };
let svgPan = { x: 0, y: 0, k: 1 };
let svgFitted = false;
let selectedSvgId = null;

const scene = new THREE.Scene();
scene.background = new THREE.Color("#1a1c1e");

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
viewport.prepend(renderer.domElement);

const target = new THREE.Vector3();
let minDistance = 1;
let maxDistance = 5000;
const viewRight = new THREE.Vector3();
const viewUp = new THREE.Vector3();
const offset = new THREE.Vector3();

function syncUp() {
  camera.updateMatrixWorld();
  camera.up.setFromMatrixColumn(camera.matrixWorld, 1);
}

function viewAxes() {
  camera.updateMatrixWorld();
  viewRight.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
  viewUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
}

function placeCamera(nextOffset) {
  const distance = THREE.MathUtils.clamp(nextOffset.length(), minDistance, maxDistance);
  nextOffset.setLength(distance);
  camera.position.copy(target).add(nextOffset);
  camera.lookAt(target);
  syncUp();
}

// Both drag axes stay stuck to the screen. Horizontal drag turns around the
// viewer's vertical line, and vertical drag turns around the viewer's
// horizontal line. Pitching updates the vertical axis for the next sideways drag.
function rotateBy(dx, dy) {
  const height = renderer.domElement.clientHeight || 1;
  const yaw = (2 * Math.PI * dx) / height;
  const pitch = (2 * Math.PI * dy) / height;
  viewAxes();
  const right = viewRight.clone();
  const up = viewUp.clone();
  offset.copy(camera.position).sub(target);
  offset.applyAxisAngle(up, -yaw);
  offset.applyAxisAngle(right, -pitch);
  camera.up.copy(up).applyAxisAngle(right, -pitch);
  placeCamera(offset);
}

function panBy(dx, dy) {
  const height = renderer.domElement.clientHeight || 1;
  const distance = Math.max(camera.position.distanceTo(target), minDistance);
  viewAxes();
  const pan = viewRight.multiplyScalar((-dx * distance) / height);
  pan.add(viewUp.multiplyScalar((dy * distance) / height));
  target.add(pan);
  camera.position.add(pan);
}

function zoomBy(deltaY) {
  offset.copy(camera.position).sub(target);
  offset.multiplyScalar(Math.pow(1.0015, deltaY));
  placeCamera(offset);
}

scene.add(camera);

// Lights live on the camera, so the side facing the screen stays lit.
const sky = new THREE.HemisphereLight("#f7f4ef", "#8d847b", 1.05);
sky.position.set(0, 1, 0.25);
camera.add(sky);

const key = new THREE.DirectionalLight("#ffffff", 1.35);
key.position.set(0.45, 0.65, 1);
camera.add(key);
camera.add(key.target);
key.target.position.set(0, 0, -1);

const fill = new THREE.DirectionalLight("#d7e0ea", 0.55);
fill.position.set(-0.75, -0.2, 0.7);
camera.add(fill);
camera.add(fill.target);
fill.target.position.set(0, 0, -1);

const ROLE_COLOR = {
  face: "#e4b08a",
  wall: "#c9a56a",
  mechanism: "#8fbf9f",
};
const SELECTED = new THREE.Color("#ff4d2e");

const partsGroup = new THREE.Group();
scene.add(partsGroup);
const imagesGroup = new THREE.Group();
scene.add(imagesGroup);
const labels = new THREE.Group();
labels.visible = false;
scene.add(labels);
const sheetPad = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshStandardMaterial({ color: "#24262a", roughness: 1, metalness: 0 })
);
sheetPad.position.z = -0.8;
sheetPad.visible = false;
scene.add(sheetPad);
const meshes = [];
const imageMeshes = [];
const imageUnitGeometry = new THREE.PlaneGeometry(1, 1);
let selected = null;
let selectedImage = null;
let handleDrag = null;

function captureView() {
  return {
    position: camera.position.clone(),
    target: target.clone(),
    up: camera.up.clone(),
    near: camera.near,
    far: camera.far,
    minDistance,
    maxDistance,
  };
}

function restoreView(state) {
  minDistance = state.minDistance;
  maxDistance = state.maxDistance;
  camera.near = state.near;
  camera.far = state.far;
  camera.updateProjectionMatrix();
  camera.up.copy(state.up);
  target.copy(state.target);
  camera.position.copy(state.position);
  camera.lookAt(target);
  syncUp();
}

function shapeFromPart(part) {
  const outer = part.loops.find((loop) => loop.kind === "outer");
  if (!outer || outer.points.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(outer.points[0][0], outer.points[0][1]);
  for (let i = 1; i < outer.points.length; i++) {
    shape.lineTo(outer.points[i][0], outer.points[i][1]);
  }
  for (const loop of part.loops) {
    if (loop.kind !== "hole" || loop.points.length < 3) continue;
    const hole = new THREE.Path();
    hole.moveTo(loop.points[0][0], loop.points[0][1]);
    for (let i = 1; i < loop.points.length; i++) {
      hole.lineTo(loop.points[i][0], loop.points[i][1]);
    }
    shape.holes.push(hole);
  }
  return shape;
}

function meshFromPart(part, index) {
  const shape = shapeFromPart(part);
  if (!shape) return null;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: part.thickness,
    bevelEnabled: false,
  });
  const color = new THREE.Color(ROLE_COLOR[part.role] || "#b0b0b0");
  color.offsetHSL(0, 0, ((index % 5) - 2) * 0.035);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.72,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  const { origin, x, y, normal } = part.plane;
  const basis = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(x[0], x[1], x[2]),
    new THREE.Vector3(y[0], y[1], y[2]),
    new THREE.Vector3(normal[0], normal[1], normal[2])
  );
  basis.setPosition(origin[0], origin[1], origin[2]);
  mesh.matrixAutoUpdate = false;
  mesh.matrix.copy(basis);
  mesh.userData.part = part;
  mesh.userData.baseColor = color;
  mesh.userData.assemblyMatrix = mesh.matrix.clone();
  return mesh;
}

function outerBounds(part) {
  const outer = part.loops.find((loop) => loop.kind === "outer");
  if (!outer) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of outer.points) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, w: maxX - minX, h: maxY - minY };
}

function makeLabel(text) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const font = '600 96px "Segoe UI", system-ui, sans-serif';
  ctx.font = font;
  const pad = 24;
  const width = Math.max(8, Math.ceil(ctx.measureText(text).width) + pad * 2);
  const height = 128;
  canvas.width = width;
  canvas.height = height;
  ctx.font = font;
  ctx.fillStyle = "#f6f3ee";
  ctx.textBaseline = "middle";
  ctx.fillText(text, pad, height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(material);
  const worldH = 9;
  sprite.scale.set(worldH * (width / height), worldH, 1);
  sprite.center.set(0.5, 0);
  sprite.renderOrder = 2;
  return sprite;
}

// Shelf-pack every plate into one flat sheet. Local part coordinates stay
// as drawn; only the plane changes, so each outline keeps its own shape.
function layoutSheet() {
  const GAP = 16;
  const LABEL_GAP = 3.5;
  const items = [];
  for (const mesh of meshes) {
    const bounds = outerBounds(mesh.userData.part);
    if (!bounds) continue;
    const sprite = makeLabel(mesh.userData.part.name);
    sprite.userData.mesh = mesh;
    mesh.userData.label = sprite;
    labels.add(sprite);
    items.push({ mesh, sprite, ...bounds, labelW: sprite.scale.x, labelH: sprite.scale.y });
  }
  if (!items.length) {
    sheetPad.scale.set(1, 1, 1);
    sheetPad.position.set(0, 0, -0.8);
    return;
  }

  items.sort((a, b) => b.h - a.h || b.w - a.w);
  const cellW = (item) => Math.max(item.w, item.labelW);
  const cellH = (item) => item.h + LABEL_GAP + item.labelH;
  const widest = Math.max(...items.map(cellW));
  const area = items.reduce((sum, item) => sum + (cellW(item) + GAP) * (cellH(item) + GAP), 0);
  const sheetWidth = Math.max(widest, Math.sqrt(area) * 1.15);

  let x = 0;
  let y = 0;
  let rowH = 0;
  let maxX = 0;
  for (const item of items) {
    const cw = cellW(item);
    const ch = cellH(item);
    if (x > 0 && x + cw > sheetWidth) {
      y += rowH + GAP;
      x = 0;
      rowH = 0;
    }
    const partX = x + (cw - item.w) / 2;
    const matrix = new THREE.Matrix4().makeBasis(
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1)
    );
    matrix.setPosition(partX - item.minX, y - item.minY, 0);
    item.mesh.userData.sheetMatrix = matrix;
    item.sprite.position.set(
      x + cw / 2,
      y + item.h + LABEL_GAP,
      item.mesh.userData.part.thickness + 0.4
    );
    x += cw + GAP;
    rowH = Math.max(rowH, ch);
    maxX = Math.max(maxX, x - GAP);
  }

  const margin = 18;
  sheetPad.scale.set(Math.max(maxX, 1) + margin * 2, Math.max(y + rowH, 1) + margin * 2, 1);
  sheetPad.position.set(maxX / 2, (y + rowH) / 2, -0.8);
}

function applyLayout() {
  const sheet = mode === "sheet";
  labels.visible = sheet;
  sheetPad.visible = sheet;
  for (const mesh of meshes) {
    const next = sheet ? mesh.userData.sheetMatrix : mesh.userData.assemblyMatrix;
    if (next) mesh.matrix.copy(next);
  }
  partsGroup.updateMatrixWorld(true);
  syncImages();
}

function frameSheet() {
  const box = new THREE.Box3().setFromObject(partsGroup);
  box.union(new THREE.Box3().setFromObject(labels));
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  camera.near = span / 200;
  camera.far = span * 40;
  camera.updateProjectionMatrix();
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const dist = Math.max(
    (size.y / 2) / Math.tan(vFov / 2),
    (size.x / 2) / Math.tan(hFov / 2)
  ) * 1.16;
  target.copy(center);
  minDistance = span * 0.08;
  maxDistance = span * 8;
  camera.up.set(0, 1, 0);
  camera.position.set(center.x, center.y, center.z + dist);
  camera.lookAt(target);
  syncUp();
}

function syncNameplate() {
  if (mode === "svg") {
    const part = selectedSvgId
      ? meshes.find((mesh) => mesh.userData.part.id === selectedSvgId)?.userData.part
      : null;
    nameplate.hidden = !part;
    nameplate.textContent = part ? part.name : "";
    return;
  }
  if (selectedImage || !selected) {
    nameplate.hidden = true;
    nameplate.textContent = "";
    return;
  }
  nameplate.hidden = false;
  nameplate.textContent = selected.userData.part.name;
}

function setMode(next) {
  if (next === mode || !meshes.length) return;
  if (next !== "3d" && next !== "sheet" && next !== "svg") return;
  closeMenu();
  if (mode !== "svg") viewState[mode] = captureView();
  mode = next;
  const showSvg = mode === "svg";
  svgView.hidden = !showSvg;
  viewport.classList.toggle("svg-mode", showSvg);
  for (const button of tabButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === mode));
  }
  setHint(mode);
  if (showSvg) {
    dropHandleDrag();
    handles.hidden = true;
    if (!svgSheet.querySelector(".part")) rebuildSvg({ fit: !svgFitted });
    syncNameplate();
    return;
  }
  applyLayout();
  if (viewState[mode]) restoreView(viewState[mode]);
  else frameSheet();
  if (selectedImage) layoutHandles();
  renderer.render(scene, camera);
  syncNameplate();
}

document.getElementById("tabs").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  closeMenu();
  setMode(button.dataset.tab);
});

document.getElementById("tabs").addEventListener("contextmenu", (event) => {
  const button = event.target.closest("button");
  if (!button || button.dataset.tab !== "svg") return;
  event.preventDefault();
  if (mode !== "svg") setMode("svg");
  openSvgMenu(event);
});

function frameCamera() {
  const box = new THREE.Box3().setFromObject(partsGroup);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  camera.position.set(center.x + span * 0.15, center.y + span * 1.7, center.z + span * 0.05);
  camera.near = span / 200;
  camera.far = span * 40;
  camera.updateProjectionMatrix();
  target.copy(center);
  minDistance = span * 0.15;
  maxDistance = span * 8;
  // The camera looks along Y, so screen-up is Z. World Y is parallel to the
  // view and cannot be the vertical axis.
  camera.up.set(0, 0, 1);
  camera.lookAt(target);
  syncUp();
}

function dropHandleDrag() {
  if (!handleDrag) return;
  if (handleDrag.button) handleDrag.button.removeAttribute("data-dragging");
  document.body.style.cursor = "";
  handleDrag = null;
}

function selectMesh(mesh) {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected && selected !== mesh) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
  }
  selected = mesh;
  if (!mesh) {
    nameplate.hidden = true;
    nameplate.textContent = "";
    return;
  }
  mesh.material.color.copy(SELECTED);
  mesh.material.emissive.set("#6e1c0c");
  nameplate.hidden = false;
  nameplate.textContent = mesh.userData.part.name;
}

function selectImage(mesh) {
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  if (handleDrag && handleDrag.mesh !== mesh) dropHandleDrag();
  selectedImage = mesh || null;
  nameplate.hidden = true;
  nameplate.textContent = "";
  layoutHandles();
}

const faceQuery = new THREE.Vector3();

function setPartVisible(mesh, visible) {
  mesh.visible = visible;
  if (mesh.userData.label) mesh.userData.label.visible = visible;
}

function setPartTransparent(mesh, transparent) {
  mesh.userData.seeThrough = transparent;
  const material = mesh.material;
  material.transparent = transparent;
  material.opacity = transparent ? 0.35 : 1;
  material.depthWrite = !transparent;
  material.needsUpdate = true;
}

function syncImages() {
  for (const mesh of imageMeshes) {
    mesh.visible = mesh.userData.placedMode === mode && !mesh.userData.hiddenByUser;
  }
  if (selectedImage && !selectedImage.visible) selectImage(null);
}

function setImageVisible(mesh, visible) {
  mesh.userData.hiddenByUser = !visible;
  syncImages();
}

function showAllParts() {
  for (const mesh of meshes) setPartVisible(mesh, true);
  for (const mesh of imageMeshes) {
    if (mesh.userData.placedMode === mode) mesh.userData.hiddenByUser = false;
  }
  syncImages();
}

function makeAllOpaque() {
  for (const mesh of meshes) setPartTransparent(mesh, false);
  for (const mesh of imageMeshes) setPartTransparent(mesh, false);
}

const IMAGE_ERROR = "Could not read that image.";
const SAVE_ERROR = "Could not save the project.";
const OPEN_ERROR = "Could not open that project.";
const NOT_PROJECT = "That file is not a talking head project.";
const NO_PARTS = "This project has no parts.";
const IMAGE_KEEP = "Some images in that project could not be read.";
const PROJECT_FORMAT = "talking-head";
const PROJECT_VERSION = 1;
const PROJECT_KEYS = new Set(["format", "version", "parts", "images", "objects", "parameters", "view"]);
const IMAGE_KEYS = new Set(["id", "name", "mime", "data", "placedMode", "hidden", "seeThrough", "frame"]);
const FRAME_KEYS = new Set(["center", "xAxis", "yAxis", "normal", "width", "height", "aspect"]);
const PROJECT_TYPES = [{
  description: "Talking head project",
  accept: { "application/json": [".json"] },
}];

let placeState = "idle";
let pendingImage = null;
let loadToken = 0;
let partsDocument = { parts: [] };
let projectObjects = [];
let projectParameters = {};
let projectExtras = {};
let projectVersion = PROJECT_VERSION;
let viewExtras = {};
let retainedImages = [];
let projectName = "talking-head.json";
let projectBusy = false;
let projectToken = 0;

function showPlacePrompt(text) {
  placePromptText.textContent = text;
  placePrompt.hidden = false;
  addImageButton.setAttribute("aria-pressed", "true");
  viewport.classList.add("placing");
}

function hidePlacePrompt() {
  placePrompt.hidden = true;
  addImageButton.setAttribute("aria-pressed", "false");
  viewport.classList.remove("placing");
}

function cancelPlace() {
  if (placeState === "idle") return;
  placeState = "idle";
  loadToken += 1;
  if (pendingImage) {
    pendingImage.texture.dispose();
    pendingImage = null;
  }
  hidePlacePrompt();
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error(IMAGE_ERROR));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(IMAGE_ERROR));
    image.src = url;
  });
}

function textureFromImage(image) {
  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;
  return texture;
}

function newId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

addImageButton.addEventListener("click", () => {
  closeMenu();
  imageFileInput.click();
});

document.getElementById("place-cancel").addEventListener("click", () => {
  cancelPlace();
});

imageFileInput.addEventListener("change", async () => {
  const file = imageFileInput.files && imageFileInput.files[0];
  imageFileInput.value = "";
  if (!file) return;
  if (mode === "svg") setMode("3d");
  const token = ++loadToken;
  if (pendingImage) {
    pendingImage.texture.dispose();
    pendingImage = null;
  }
  placeState = "loading";
  showPlacePrompt("Reading image…");
  try {
    const dataUrl = await readFileAsDataUrl(file);
    if (token !== loadToken) return;
    const image = await loadImageElement(dataUrl);
    if (token !== loadToken) return;
    if (!image.naturalWidth || !image.naturalHeight) throw new Error(IMAGE_ERROR);
    pendingImage = {
      texture: textureFromImage(image),
      aspect: image.naturalWidth / image.naturalHeight,
      dataUrl,
      name: file.name || "image",
      mime: file.type || "",
    };
    placeState = "armed";
    if (status.textContent === IMAGE_ERROR) status.textContent = "";
    showPlacePrompt("Select a plane. Click a face.");
  } catch (error) {
    if (token !== loadToken) return;
    placeState = "idle";
    hidePlacePrompt();
    status.textContent = IMAGE_ERROR;
    console.error(error);
  }
});

// A plane face is a broad cap of an extruded part, not one of its edges.
function isPlaneFace(hit) {
  return !!(hit.faceNormal && Math.abs(hit.faceNormal.z) > 0.5);
}

function planeBasis(mesh, faceNormal) {
  mesh.updateWorldMatrix(true, false);
  const xAxis = new THREE.Vector3(1, 0, 0).transformDirection(mesh.matrixWorld);
  const normal = new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
  if (faceNormal.z < 0) {
    xAxis.negate();
    normal.negate();
  }
  normal.normalize();
  xAxis.addScaledVector(normal, -normal.dot(xAxis)).normalize();
  const yAxis = new THREE.Vector3().crossVectors(normal, xAxis).normalize();
  return { xAxis, yAxis, normal };
}

function projectBounds(origin, xAxis, yAxis) {
  partsGroup.updateMatrixWorld(true);
  const vertex = new THREE.Vector3();
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  for (const mesh of meshes) {
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      vertex.sub(origin);
      const u = vertex.dot(xAxis);
      const v = vertex.dot(yAxis);
      if (u < minU) minU = u;
      if (v < minV) minV = v;
      if (u > maxU) maxU = u;
      if (v > maxV) maxV = v;
    }
  }
  return { minU, minV, maxU, maxV };
}

// Keep the picture's aspect and grow it until every part's projection sits inside it.
function coverSize(width, height, aspect) {
  const boundsW = Math.max(width, 0.001);
  const boundsH = Math.max(height, 0.001);
  const imageAspect = Math.max(aspect, 0.001);
  const planeH = Math.max(boundsH, boundsW / imageAspect);
  return { width: planeH * imageAspect, height: planeH };
}

function placePendingImage(hit) {
  const source = pendingImage;
  if (!source || !isPlaneFace(hit)) return;
  const { xAxis, yAxis, normal } = planeBasis(hit.mesh, hit.faceNormal);
  const origin = hit.point.clone();
  const bounds = projectBounds(origin, xAxis, yAxis);
  if (!Number.isFinite(bounds.minU)) return;
  const size = coverSize(bounds.maxU - bounds.minU, bounds.maxV - bounds.minV, source.aspect);
  const center = origin.clone()
    .addScaledVector(xAxis, (bounds.minU + bounds.maxU) / 2)
    .addScaledVector(yAxis, (bounds.minV + bounds.maxV) / 2)
    .addScaledVector(normal, 0.45 + imageMeshes.length * 0.4);
  const mesh = addImageMesh({
    texture: source.texture,
    dataUrl: source.dataUrl,
    name: source.name,
    mime: source.mime,
    placedMode: mode,
    frame: {
      xAxis: xAxis.clone(),
      yAxis: yAxis.clone(),
      normal: normal.clone(),
      center,
      width: size.width,
      height: size.height,
      aspect: source.aspect,
    },
  });
  imagesGroup.updateMatrixWorld(true);
  pendingImage = null;
  placeState = "idle";
  hidePlacePrompt();
  selectImage(mesh);
}

function addImageMesh(spec) {
  const frame = spec.frame;
  const material = new THREE.MeshBasicMaterial({
    map: spec.texture,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(imageUnitGeometry, material);
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 2 + imageMeshes.length;
  mesh.userData.kind = "image";
  mesh.userData.id = spec.id || newId();
  mesh.userData.name = spec.name || "image";
  mesh.userData.mime = spec.mime || "";
  mesh.userData.dataUrl = spec.dataUrl || "";
  mesh.userData.recordExtras = spec.extras || {};
  mesh.userData.frameExtras = spec.frameExtras || {};
  mesh.userData.seeThrough = false;
  mesh.userData.placedMode = spec.placedMode === "sheet" ? "sheet" : "3d";
  mesh.userData.hiddenByUser = !!spec.hidden;
  mesh.userData.frame = frame;
  if (spec.seeThrough) setPartTransparent(mesh, true);
  writeImageMatrix(mesh);
  imagesGroup.add(mesh);
  imageMeshes.push(mesh);
  return mesh;
}

// Size lives in the axis lengths. The shared plane stays one unit wide so a
// corner drag can resize without rebuilding geometry.
function writeImageMatrix(mesh) {
  const frame = mesh.userData.frame;
  mesh.matrix.makeBasis(
    frame.xAxis.clone().multiplyScalar(frame.width),
    frame.yAxis.clone().multiplyScalar(frame.height),
    frame.normal
  );
  mesh.matrix.setPosition(frame.center);
  mesh.matrixWorldNeedsUpdate = true;
}

function deleteImage(mesh) {
  if (handleDrag && handleDrag.mesh === mesh) dropHandleDrag();
  if (selectedImage === mesh) {
    selectedImage = null;
    layoutHandles();
  }
  const index = imageMeshes.indexOf(mesh);
  if (index >= 0) imageMeshes.splice(index, 1);
  imagesGroup.remove(mesh);
  const material = mesh.material;
  if (material.map) material.map.dispose();
  material.dispose();
}

// Look straight at the side that was clicked, framed on that part.
function lookNormalTo(mesh, localNormal, point) {
  mesh.updateWorldMatrix(true, false);
  const normal = new THREE.Vector3();
  if (localNormal) normal.copy(localNormal).transformDirection(mesh.matrixWorld);
  else if (mode === "sheet") normal.set(0, 0, 1);
  else {
    const n = mesh.userData.part.plane.normal;
    normal.set(n[0], n[1], n[2]);
  }
  if (normal.lengthSq() < 1e-8) normal.set(0, 0, 1);
  normal.normalize();
  if (normal.dot(faceQuery.copy(camera.position).sub(point)) < 0) normal.negate();

  const up = camera.up.clone();
  if (Math.abs(normal.dot(up)) > 0.92) {
    up.set(0, 0, 1);
    if (Math.abs(normal.dot(up)) > 0.92) up.set(0, 1, 0);
  }
  up.addScaledVector(normal, -normal.dot(up));
  if (up.lengthSq() < 1e-8) up.set(0, 0, 1);
  up.normalize();

  const sphere = new THREE.Box3().setFromObject(mesh).getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, 0.5);
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(camera.aspect, 0.05));
  const dist = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.12;
  camera.near = Math.max(Math.min(radius / 200, dist / 100), 0.01);
  camera.far = Math.max(camera.far, dist * 40, radius * 160);
  camera.updateProjectionMatrix();
  minDistance = Math.min(minDistance, Math.max(radius * 0.05, 0.2));
  maxDistance = Math.max(maxDistance, dist * 8, radius * 80);
  target.copy(sphere.center);
  camera.up.copy(up);
  placeCamera(normal.multiplyScalar(dist));
}

function closeMenu() {
  menu.hidden = true;
  menu.replaceChildren();
  if (fileMenuButton) fileMenuButton.setAttribute("aria-expanded", "false");
}

function menuItem(label, action, className, shortcut) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "menuitem");
  button.textContent = label;
  if (className) button.className = className;
  if (shortcut) {
    const key = document.createElement("kbd");
    key.textContent = shortcut;
    button.append(key);
  }
  button.addEventListener("click", () => {
    closeMenu();
    action();
  });
  return button;
}

function placeMenu(x, y) {
  menu.hidden = false;
  menu.style.left = `${x}px`;
  menu.style.top = `${y}px`;
  const pad = 8;
  const rect = menu.getBoundingClientRect();
  const maxLeft = Math.max(pad, window.innerWidth - rect.width - pad);
  const maxTop = Math.max(pad, window.innerHeight - rect.height - pad);
  menu.style.left = `${Math.min(Math.max(pad, x), maxLeft)}px`;
  menu.style.top = `${Math.min(Math.max(pad, y), maxTop)}px`;
}

function appendVisibilityItems(mesh, hideLabel, showLabel) {
  const image = mesh.userData.kind === "image";
  const shown = image ? !mesh.userData.hiddenByUser : mesh.visible;
  menu.append(
    menuItem(shown ? hideLabel : showLabel, () => {
      if (image) setImageVisible(mesh, mesh.userData.hiddenByUser);
      else setPartVisible(mesh, !mesh.visible);
    }),
    menuItem(mesh.userData.seeThrough ? "Make opaque" : "Make transparent", () => {
      setPartTransparent(mesh, !mesh.userData.seeThrough);
    }),
    document.createElement("hr")
  );
}

// BlazeFace full-range, via the MediaPipe face detector. Eye keypoints are normalized.
// One detector only: a second FaceDetector in this page shares the MediaPipe graph.
const VISION_BUNDLE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/vision_bundle.mjs";
const VISION_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
const BLAZEFACE_MODEL = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_full_range/float16/1/blaze_face_full_range.tflite";
const PUPIL_BUSY = "Finding pupils…";
const PUPIL_MISS = "No face found in that image.";
const PUPIL_LOAD = "Could not load the face detector.";
const PUPIL_SLIDER = "The eye slider needs two pupil circles.";
const PUPIL_FIT = "Could not line the pupils up.";

let visionModulePromise = null;
let faceDetectorPromise = null;
let pupilAlignToken = 0;

function loadVision() {
  if (!visionModulePromise) {
    visionModulePromise = import(VISION_BUNDLE).catch((error) => {
      visionModulePromise = null;
      throw error;
    });
  }
  return visionModulePromise;
}

function loadFaceDetector() {
  if (faceDetectorPromise) return faceDetectorPromise;
  faceDetectorPromise = loadVision().then(async ({ FaceDetector, FilesetResolver }) => {
    const files = await FilesetResolver.forVisionTasks(VISION_WASM);
    return FaceDetector.createFromOptions(files, {
      baseOptions: { modelAssetPath: BLAZEFACE_MODEL, delegate: "CPU" },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.4,
    });
  }).catch((error) => {
    faceDetectorPromise = null;
    throw error;
  });
  return faceDetectorPromise;
}

// A pupil hole is a full circle: every edge is an arc about one center.
function pupilCircles(part) {
  const circles = [];
  for (const loop of part.loops) {
    if (loop.kind !== "hole" || !loop.curves || loop.curves.length < 2) continue;
    if (!loop.curves.every((curve) => curve.type === "arc" && curve.center)) continue;
    const [x, y] = loop.curves[0].center;
    const radius = loop.curves[0].radius;
    const round = loop.curves.every((curve) => {
      const [cx, cy] = curve.center;
      return Math.hypot(cx - x, cy - y) < 0.05 && Math.abs(curve.radius - radius) < 0.05;
    });
    if (round) circles.push({ x, y, radius });
  }
  return circles;
}

function eyeSliderPupils() {
  const slider = meshes.find((mesh) => mesh.userData.part.id === "eye-slider");
  if (!slider) return null;
  const circles = pupilCircles(slider.userData.part);
  if (circles.length !== 2) return null;
  slider.updateWorldMatrix(true, false);
  const depth = slider.userData.part.thickness * 0.5;
  return circles.map((circle) => new THREE.Vector3(circle.x, circle.y, depth).applyMatrix4(slider.matrixWorld));
}

function onImagePlane(point, frame) {
  const placed = point.clone();
  const gap = frame.normal.dot(placed.clone().sub(frame.center));
  placed.addScaledVector(frame.normal, -gap);
  return placed;
}

function keypointPixel(point, width, height) {
  if (Math.abs(point.x) <= 1.5 && Math.abs(point.y) <= 1.5) {
    return { x: point.x * width, y: point.y * height };
  }
  return { x: point.x, y: point.y };
}

function eyesFromFace(detection, width, height) {
  const points = detection.keypoints || [];
  if (points.length < 2) return null;
  const eyes = [points[0], points[1]].map((point) => keypointPixel(point, width, height));
  if (Math.hypot(eyes[1].x - eyes[0].x, eyes[1].y - eyes[0].y) < 2) return null;
  return eyes;
}

function largestFace(detections) {
  let best = null;
  let bestArea = -1;
  for (const detection of detections) {
    const box = detection.boundingBox;
    const area = box ? Math.abs(box.width * box.height) : 0;
    if (area > bestArea) {
      bestArea = area;
      best = detection;
    }
  }
  return best;
}

// Line drawings have no face for BlazeFace. Two matching black dots are the pupils.
function inkPupils(image, width, height) {
  const longest = Math.max(width, height);
  const fitted = Math.min(1, 480 / longest);
  const w = Math.max(1, Math.round(width * fitted));
  const h = Math.max(1, Math.round(height * fitted));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, w, h);
  const pixels = context.getImageData(0, 0, w, h).data;
  const dark = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const offset = i * 4;
    if (pixels[offset] < 48 && pixels[offset + 1] < 48 && pixels[offset + 2] < 48) dark[i] = 1;
  }
  const seen = new Uint8Array(w * h);
  const stack = [];
  const blobs = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const start = y * w + x;
      if (!dark[start] || seen[start]) continue;
      let count = 0;
      let sumX = 0;
      let sumY = 0;
      let minX = x;
      let maxX = x;
      let minY = y;
      let maxY = y;
      stack.push(start);
      seen[start] = 1;
      while (stack.length) {
        const index = stack.pop();
        const cx = index % w;
        const cy = (index / w) | 0;
        count += 1;
        sumX += cx;
        sumY += cy;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
        const neighbors = [index - 1, index + 1, index - w, index + w];
        for (const next of neighbors) {
          if (next < 0 || next >= dark.length || seen[next] || !dark[next]) continue;
          if (Math.abs((next % w) - cx) > 1) continue;
          seen[next] = 1;
          stack.push(next);
        }
      }
      const boxW = maxX - minX + 1;
      const boxH = maxY - minY + 1;
      const aspect = boxW / boxH;
      const fill = count / (boxW * boxH);
      if (count < 16 || aspect < 0.72 || aspect > 1.4 || fill < 0.5) continue;
      blobs.push({
        x: (sumX / count + 0.5) * (width / w),
        y: (sumY / count + 0.5) * (height / h),
        count,
      });
    }
  }
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < blobs.length; i++) {
    for (let j = i + 1; j < blobs.length; j++) {
      const a = blobs[i];
      const b = blobs[j];
      const dx = Math.abs(a.x - b.x);
      const dy = Math.abs(a.y - b.y);
      if (dx < width * 0.04 || dy > dx * 0.45) continue;
      const ratio = Math.max(a.count, b.count) / Math.min(a.count, b.count);
      if (ratio > 2) continue;
      const score = dy / height + (ratio - 1) * 0.2;
      if (score < bestScore) {
        bestScore = score;
        best = [a, b];
      }
    }
  }
  if (!best) return null;
  return best.map((blob) => ({ x: blob.x, y: blob.y }));
}

async function findPupils(image, width, height) {
  const detector = await loadFaceDetector();
  const result = detector.detect(image);
  const face = largestFace((result && result.detections) || []);
  const eyes = face && eyesFromFace(face, width, height);
  if (eyes) return eyes;
  return inkPupils(image, width, height);
}

// Uniform scale plus a shift, in the picture's own axes. The two eyes are
// paired left to right with the two holes, and the midpoint is pinned to them.
function alignFrameToPupils(frame, eyes, imgW, imgH, targets) {
  const locals = eyes.map((eye) => ({
    x: eye.x / imgW - 0.5,
    y: 0.5 - eye.y / imgH,
  }));
  const marks = targets.map((point) => {
    const placed = onImagePlane(point, frame);
    const rel = placed.clone().sub(frame.center);
    return { u: rel.dot(frame.xAxis), v: rel.dot(frame.yAxis), placed };
  });
  locals.sort((a, b) => a.x - b.x);
  marks.sort((a, b) => a.u - b.u);
  const du = locals[1].x - locals[0].x;
  const dv = locals[1].y - locals[0].y;
  const dx = marks[1].u - marks[0].u;
  const dy = marks[1].v - marks[0].v;
  const aspect = frame.aspect;
  const denom = du * du + (dv * dv) / (aspect * aspect);
  if (denom < 1e-10) return false;
  const width = (du * dx + (dv * dy) / aspect) / denom;
  if (!(width > 0) || !Number.isFinite(width)) return false;
  const height = width / aspect;
  const midX = (locals[0].x + locals[1].x) / 2;
  const midY = (locals[0].y + locals[1].y) / 2;
  const mid = marks[0].placed.clone().add(marks[1].placed).multiplyScalar(0.5);
  frame.width = width;
  frame.height = height;
  frame.center.copy(mid)
    .addScaledVector(frame.xAxis, -midX * width)
    .addScaledVector(frame.yAxis, -midY * height);
  return true;
}

async function alignImagePupils(mesh) {
  const token = ++pupilAlignToken;
  const frame = mesh.userData.frame;
  const image = mesh.material && mesh.material.map && mesh.material.map.image;
  const imgW = image && (image.naturalWidth || image.width);
  const imgH = image && (image.naturalHeight || image.height);
  if (!frame || !imgW || !imgH) {
    status.textContent = IMAGE_ERROR;
    return;
  }
  const targets = eyeSliderPupils();
  if (!targets) {
    status.textContent = PUPIL_SLIDER;
    return;
  }
  status.textContent = PUPIL_BUSY;
  try {
    const eyes = await findPupils(image, imgW, imgH);
    if (token !== pupilAlignToken || !imageMeshes.includes(mesh)) return;
    if (!eyes) {
      status.textContent = PUPIL_MISS;
      return;
    }
    if (!alignFrameToPupils(frame, eyes, imgW, imgH, targets)) {
      status.textContent = PUPIL_FIT;
      return;
    }
    writeImageMatrix(mesh);
    if (selectedImage === mesh) layoutHandles();
    if (status.textContent === PUPIL_BUSY) status.textContent = "";
  } catch (error) {
    if (token !== pupilAlignToken) return;
    status.textContent = PUPIL_LOAD;
    console.error(error);
  }
}

function openImageMenu(event, hit) {
  menu.replaceChildren();
  const mesh = hit.mesh;
  selectImage(mesh);
  menu.append(
    menuItem("Normal to face", () => lookNormalTo(mesh, hit.faceNormal || new THREE.Vector3(0, 0, 1), hit.point)),
    menuItem("Align pupils", () => alignImagePupils(mesh))
  );
  appendVisibilityItems(mesh, "Hide image", "Show image");
  menu.append(
    menuItem("Show all", showAllParts),
    menuItem("All opaque", makeAllOpaque),
    document.createElement("hr"),
    menuItem("Delete image", () => deleteImage(mesh), "danger")
  );
  placeMenu(event.clientX, event.clientY);
}

function openPartMenu(event, hit) {
  menu.replaceChildren();
  if (hit) {
    selectMesh(hit.mesh);
    const mesh = hit.mesh;
    menu.append(menuItem("Normal to face", () => lookNormalTo(mesh, hit.faceNormal, hit.point)));
    appendVisibilityItems(mesh, "Hide part", "Show part");
  }
  menu.append(menuItem("Show all", showAllParts), menuItem("All opaque", makeAllOpaque));
  placeMenu(event.clientX, event.clientY);
}

function resize() {
  const width = viewport.clientWidth;
  const height = Math.max(viewport.clientHeight, 1);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  if (mode === "svg" && !svgFitted) fitSvg();
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let press = null;

const view = renderer.domElement;
let drag = null;

function eventToPointer(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function hasViewOverrides() {
  if (meshes.some((mesh) => !mesh.visible || mesh.userData.seeThrough)) return true;
  return imageMeshes.some((mesh) => mesh.userData.placedMode === mode && (mesh.userData.hiddenByUser || mesh.userData.seeThrough));
}

function pickHit(event, { images = true } = {}) {
  eventToPointer(event);
  raycaster.setFromCamera(pointer, camera);
  const targets = [];
  for (const mesh of meshes) if (mesh.visible) targets.push(mesh);
  if (labels.visible) {
    for (const sprite of labels.children) if (sprite.visible) targets.push(sprite);
  }
  if (images) {
    for (const mesh of imageMeshes) if (mesh.visible) targets.push(mesh);
  }
  const hit = raycaster.intersectObjects(targets, false)[0];
  if (!hit) return null;
  if (hit.object.userData.kind === "image") {
    return {
      kind: "image",
      mesh: hit.object,
      faceNormal: hit.face ? hit.face.normal.clone() : null,
      point: hit.point.clone(),
    };
  }
  if (hit.object.isSprite) {
    return { kind: "part", mesh: hit.object.userData.mesh, faceNormal: null, point: hit.point.clone() };
  }
  return {
    kind: "part",
    mesh: hit.object,
    faceNormal: hit.face ? hit.face.normal.clone() : null,
    point: hit.point.clone(),
  };
}

view.addEventListener("contextmenu", (event) => event.preventDefault());
menu.addEventListener("contextmenu", (event) => event.preventDefault());
view.addEventListener("pointerdown", (event) => {
  closeMenu();
  if (event.button === 1 || event.button === 2) {
    event.preventDefault();
    drag = {
      button: event.button,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      pointerId: event.pointerId,
      moved: false,
    };
    view.setPointerCapture(event.pointerId);
    return;
  }
  if (event.button !== 0) return;
  press = { x: event.clientX, y: event.clientY };
});
view.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  if (drag.button === 2 && !drag.moved) {
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 4) return;
    drag.moved = true;
  }
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (drag.button === 2) rotateBy(dx, dy);
  else panBy(dx, dy);
});
function endDrag(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const finished = drag;
  drag = null;
  if (view.hasPointerCapture(event.pointerId)) view.releasePointerCapture(event.pointerId);
  if (event.type !== "pointerup" || finished.button !== 2 || finished.moved) return;
  const hit = pickHit(event);
  if (!hit && !hasViewOverrides()) return;
  if (hit && hit.kind === "image") openImageMenu(event, hit);
  else openPartMenu(event, hit && hit.kind === "part" ? hit : null);
}
view.addEventListener("pointerup", endDrag);
view.addEventListener("pointercancel", endDrag);
view.addEventListener("wheel", (event) => {
  closeMenu();
  event.preventDefault();
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 16;
  else if (event.deltaMode === 2) delta *= window.innerHeight;
  zoomBy(delta);
}, { passive: false });
view.addEventListener("pointerup", (event) => {
  if (event.button !== 0 || !press) return;
  const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
  press = null;
  if (moved > 4) return;
  if (placeState !== "idle") {
    if (placeState === "armed") {
      const hit = pickHit(event, { images: false });
      if (hit && hit.kind === "part" && isPlaneFace(hit)) placePendingImage(hit);
      else if (hit && hit.kind === "part") showPlacePrompt("Select a plane. Click a flat face of a part.");
    }
    return;
  }
  const hit = pickHit(event);
  if (hit && hit.kind === "image") selectImage(hit.mesh);
  else selectMesh(hit && hit.kind === "part" ? hit.mesh : null);
});
window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (!menu.hidden) {
      closeMenu();
      return;
    }
    cancelPlace();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === "s" || event.key === "S")) {
    event.preventDefault();
    closeMenu();
    saveProject();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === "o" || event.key === "O")) {
    event.preventDefault();
    closeMenu();
    openProject();
    return;
  }
  if (event.key !== "Delete" || mode === "svg") return;
  if (!selectedImage || placeState !== "idle") return;
  const tag = event.target && event.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  event.preventDefault();
  closeMenu();
  deleteImage(selectedImage);
});
window.addEventListener("pointerdown", (event) => {
  if (menu.hidden || menu.contains(event.target)) return;
  if (fileMenuButton && fileMenuButton.contains(event.target)) return;
  closeMenu();
});

new ResizeObserver(resize).observe(viewport);

const handles = document.getElementById("handles");
const handleButtons = [];
let imageBox = null;
let imageBoxShape = null;
const handleWorld = new THREE.Vector3();
const handleView = new THREE.Vector3();
const handleHit = new THREE.Vector3();
const dragScratch = new THREE.Vector3();
const MIN_IMAGE_SPAN = 4;

const HANDLE_SPECS = [
  { id: "origin", u: 0, v: 0, label: "Move image" },
  { id: "nw", u: -1, v: 1, label: "Scale image" },
  { id: "ne", u: 1, v: 1, label: "Scale image" },
  { id: "se", u: 1, v: -1, label: "Scale image" },
  { id: "sw", u: -1, v: -1, label: "Scale image" },
];

function moveIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M8 2.2v11.6M2.2 8h11.6M8 2.2 6.1 4.1M8 2.2l1.9 1.9M8 13.8l-1.9-1.9M8 13.8l1.9-1.9M2.2 8l1.9-1.9M2.2 8l1.9 1.9M13.8 8l-1.9-1.9M13.8 8l-1.9 1.9");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

function resizeCursor(dx, dy) {
  const octant = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  return ["ew-resize", "nwse-resize", "ns-resize", "nesw-resize", "ew-resize", "nwse-resize", "ns-resize", "nesw-resize"][octant];
}

function projectHandle(mesh, u, v, rect) {
  handleWorld.set(u * 0.5, v * 0.5, 0).applyMatrix4(mesh.matrixWorld);
  handleView.copy(handleWorld).applyMatrix4(camera.matrixWorldInverse);
  if (handleView.z > -0.05) return null;
  handleView.copy(handleWorld).project(camera);
  if (!Number.isFinite(handleView.x) || !Number.isFinite(handleView.y)) return null;
  return {
    x: (handleView.x * 0.5 + 0.5) * rect.width,
    y: (-handleView.y * 0.5 + 0.5) * rect.height,
  };
}

// Pull a handle that falls outside the view back along the line from an anchor,
// so a picture larger than the window can still be grabbed.
function clampHandle(anchor, point, width, height) {
  const margin = 18;
  const inside = (p) => p.x >= margin && p.x <= width - margin && p.y >= margin && p.y <= height - margin;
  if (inside(point)) return point;
  const dx = point.x - anchor.x;
  const dy = point.y - anchor.y;
  const fallback = {
    x: Math.min(Math.max(point.x, margin), width - margin),
    y: Math.min(Math.max(point.y, margin), height - margin),
  };
  if (dx === 0 && dy === 0) return fallback;
  let tMax = 1;
  const consider = (t) => {
    if (t > 0.02 && t < tMax) tMax = t;
  };
  if (dx !== 0) {
    consider((margin - anchor.x) / dx);
    consider((width - margin - anchor.x) / dx);
  }
  if (dy !== 0) {
    consider((margin - anchor.y) / dy);
    consider((height - margin - anchor.y) / dy);
  }
  const clamped = { x: anchor.x + dx * tMax, y: anchor.y + dy * tMax };
  return inside(clamped) ? clamped : fallback;
}

function layoutHandles() {
  if (!handles) return;
  const mesh = selectedImage;
  if (!mesh || !mesh.visible || !mesh.userData.frame) {
    handles.hidden = true;
    return;
  }
  mesh.updateWorldMatrix(true, false);
  handles.hidden = false;
  const rect = renderer.domElement.getBoundingClientRect();
  const host = handles.getBoundingClientRect();
  const shiftX = host.left - rect.left;
  const shiftY = host.top - rect.top;
  let originPos = null;
  const cornerPts = [];
  let boxOk = true;
  for (const button of handleButtons) {
    const u = Number(button.dataset.u);
    const v = Number(button.dataset.v);
    const pos = projectHandle(mesh, u, v, rect);
    if (!pos) {
      button.style.display = "none";
      if (u !== 0 || v !== 0) boxOk = false;
      continue;
    }
    button.style.display = "";
    const x = pos.x - shiftX;
    const y = pos.y - shiftY;
    if (u === 0 && v === 0) originPos = { x, y };
    else cornerPts.push({ button, x, y });
  }
  const originRaw = originPos ? { ...originPos } : null;
  if (originPos) {
    originPos = clampHandle(
      { x: host.width / 2, y: host.height / 2 },
      originPos,
      host.width,
      host.height
    );
    const originButton = handleButtons.find((button) => button.dataset.handle === "origin");
    originButton.style.left = `${originPos.x}px`;
    originButton.style.top = `${originPos.y}px`;
  }
  for (const corner of cornerPts) {
    const placed = originRaw
      ? clampHandle(originRaw, corner, host.width, host.height)
      : clampHandle({ x: host.width / 2, y: host.height / 2 }, corner, host.width, host.height);
    corner.button.style.left = `${placed.x}px`;
    corner.button.style.top = `${placed.y}px`;
    if (originRaw && !corner.button.hasAttribute("data-dragging")) {
      corner.button.style.cursor = resizeCursor(corner.x - originRaw.x, corner.y - originRaw.y);
    }
  }
  if (imageBox && imageBoxShape && boxOk && cornerPts.length === 4) {
    imageBox.hidden = false;
    imageBoxShape.setAttribute("points", cornerPts.map((point) => `${point.x},${point.y}`).join(" "));
  } else if (imageBox) {
    imageBox.hidden = true;
  }
}

function pointerOnPlane(event, plane, target) {
  eventToPointer(event);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.ray.intersectPlane(plane, target) ? target : null;
}

function startHandleDrag(button, event) {
  closeMenu();
  const mesh = selectedImage;
  const frame = mesh && mesh.userData.frame;
  if (!frame) return false;
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(frame.normal, frame.center);
  const hit = pointerOnPlane(event, plane, new THREE.Vector3());
  if (!hit) return false;
  const u = Number(button.dataset.u);
  const v = Number(button.dataset.v);
  const drag = { pointerId: event.pointerId, mesh, plane, button, u, v };
  if (u === 0 && v === 0) {
    drag.offset = hit.clone().sub(frame.center);
  } else {
    drag.anchor = frame.center.clone()
      .addScaledVector(frame.xAxis, -u * frame.width / 2)
      .addScaledVector(frame.yAxis, -v * frame.height / 2);
    drag.corner = frame.center.clone()
      .addScaledVector(frame.xAxis, u * frame.width / 2)
      .addScaledVector(frame.yAxis, v * frame.height / 2);
    drag.grab = hit.clone();
  }
  handleDrag = drag;
  document.body.style.cursor = getComputedStyle(button).cursor;
  button.setAttribute("data-dragging", "true");
  return true;
}

function moveHandleDrag(event) {
  const drag = handleDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const frame = drag.mesh.userData.frame;
  const hit = pointerOnPlane(event, drag.plane, handleHit);
  if (!hit) return;
  if (drag.u === 0 && drag.v === 0) {
    frame.center.copy(hit).sub(drag.offset);
  } else {
    // The grabbed corner follows the pointer. It then locks to the picture's
    // diagonal so the opposite corner stays put and the aspect holds.
    dragScratch.copy(drag.corner).add(hit).sub(drag.grab);
    const relU = dragScratch.dot(frame.xAxis) - drag.anchor.dot(frame.xAxis);
    const relV = dragScratch.dot(frame.yAxis) - drag.anchor.dot(frame.yAxis);
    const dirU = drag.u * frame.aspect;
    const dirV = drag.v;
    const height = Math.max((relU * dirU + relV * dirV) / (dirU * dirU + dirV * dirV), MIN_IMAGE_SPAN);
    if (!Number.isFinite(height)) return;
    frame.height = height;
    frame.width = height * frame.aspect;
    frame.center.copy(drag.anchor)
      .addScaledVector(frame.xAxis, drag.u * frame.width / 2)
      .addScaledVector(frame.yAxis, drag.v * frame.height / 2);
  }
  writeImageMatrix(drag.mesh);
  layoutHandles();
}

function finishHandleDrag(event) {
  if (!handleDrag || event.pointerId !== handleDrag.pointerId) return;
  const button = handleDrag.button;
  dropHandleDrag();
  if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
}

function buildHandles() {
  imageBox = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  imageBox.setAttribute("class", "box");
  imageBox.setAttribute("aria-hidden", "true");
  imageBoxShape = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
  imageBox.append(imageBoxShape);
  imageBox.hidden = true;
  handles.append(imageBox);
  for (const spec of HANDLE_SPECS) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.handle = spec.id;
    button.dataset.u = String(spec.u);
    button.dataset.v = String(spec.v);
    button.setAttribute("aria-label", spec.label);
    button.title = spec.id === "origin" ? "Move" : "Scale";
    if (spec.id === "origin") button.append(moveIcon());
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      if (!startHandleDrag(button, event)) return;
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener("pointermove", moveHandleDrag);
    button.addEventListener("pointerup", finishHandleDrag);
    button.addEventListener("pointercancel", finishHandleDrag);
    handles.append(button);
    handleButtons.push(button);
  }
  handles.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!selectedImage || !selectedImage.userData.frame) return;
    openImageMenu(event, {
      mesh: selectedImage,
      faceNormal: new THREE.Vector3(0, 0, 1),
      point: selectedImage.userData.frame.center.clone(),
    });
  });
}

buildHandles();

const SVG_NS = "http://www.w3.org/2000/svg";
let svgDrag = null;
let svgMenuFromPointer = false;
let svgSuppressMenu = false;

function svgEl(name) {
  return document.createElementNS(SVG_NS, name);
}

function curveStart(curve) {
  return curve.type === "bezier" ? curve.points[0] : curve.start;
}

function curveEnd(curve) {
  return curve.type === "bezier" ? curve.points[curve.points.length - 1] : curve.end;
}

function bezierPoint(controls, t) {
  let work = controls.map((point) => [point[0], point[1]]);
  while (work.length > 1) {
    const next = [];
    for (let i = 0; i < work.length - 1; i++) {
      next.push([
        work[i][0] + (work[i + 1][0] - work[i][0]) * t,
        work[i][1] + (work[i + 1][1] - work[i][1]) * t,
      ]);
    }
    work = next;
  }
  return work[0];
}

// Curves live in the part's y-up millimetre plane. Clockwise maps to an SVG
// sweep of 0; the sheet group then flips Y so the picture matches the parts sheet.
function curveCommand(curve) {
  const end = curveEnd(curve);
  const endText = `${end[0].toFixed(4)} ${end[1].toFixed(4)}`;
  if (curve.type === "line") return `L${endText}`;
  if (curve.type === "arc" || curve.type === "ellipse") {
    const rx = curve.type === "arc" ? curve.radius : curve.major;
    const ry = curve.type === "arc" ? curve.radius : curve.minor;
    const rotation = curve.type === "arc" ? 0 : curve.rotation;
    const large = curve.large ? 1 : 0;
    const sweep = curve.clockwise ? 0 : 1;
    return `A${rx.toFixed(4)} ${ry.toFixed(4)} ${rotation.toFixed(4)} ${large} ${sweep} ${endText}`;
  }
  const points = curve.points || [];
  if (points.length === 4) {
    const c1 = points[1];
    const c2 = points[2];
    return `C${c1[0].toFixed(4)} ${c1[1].toFixed(4)} ${c2[0].toFixed(4)} ${c2[1].toFixed(4)} ${endText}`;
  }
  if (points.length === 3) {
    const control = points[1];
    return `Q${control[0].toFixed(4)} ${control[1].toFixed(4)} ${endText}`;
  }
  if (points.length <= 2) return `L${endText}`;
  const steps = Math.max(8, (points.length - 1) * 4);
  const commands = [];
  for (let step = 1; step <= steps; step++) {
    const [x, y] = bezierPoint(points, step / steps);
    commands.push(`L${x.toFixed(4)} ${y.toFixed(4)}`);
  }
  return commands.join(" ");
}

function pathFromLoop(loop) {
  const curves = loop.curves || [];
  if (!curves.length) {
    const points = loop.points || [];
    if (points.length < 2) return "";
    const commands = points.map((point, index) => {
      const verb = index === 0 ? "M" : "L";
      return `${verb}${point[0].toFixed(4)} ${point[1].toFixed(4)}`;
    });
    commands.push("Z");
    return commands.join(" ");
  }
  const start = curveStart(curves[0]);
  if (!start) return "";
  const commands = [`M${start[0].toFixed(4)} ${start[1].toFixed(4)}`];
  for (const curve of curves) commands.push(curveCommand(curve));
  commands.push("Z");
  return commands.join(" ");
}

function loopAnchors(loop) {
  const curves = loop.curves || [];
  const seen = new Set();
  const points = [];
  const add = (point) => {
    if (!point) return;
    const key = `${point[0].toFixed(3)},${point[1].toFixed(3)}`;
    if (seen.has(key)) return;
    seen.add(key);
    points.push(point);
  };
  if (!curves.length) {
    for (const point of loop.points || []) add(point);
    return points;
  }
  for (const curve of curves) {
    add(curveStart(curve));
    add(curveEnd(curve));
  }
  return points;
}

function applySvgCamera() {
  svgCamera.setAttribute("transform", `translate(${svgPan.x} ${svgPan.y}) scale(${svgPan.k})`);
  updateAnchorSize();
}

function updateAnchorSize() {
  const radius = (4.5 / svgPan.k).toFixed(3);
  const stroke = (1.5 / svgPan.k).toFixed(3);
  for (const node of svgSheet.querySelectorAll('.part[data-selected="true"] .anchor')) {
    node.setAttribute("r", radius);
    node.setAttribute("stroke-width", stroke);
  }
}

function fitSvg() {
  const width = svgView.clientWidth;
  const height = svgView.clientHeight;
  if (!width || !height || svgView.hidden) {
    svgFitted = false;
    return;
  }
  let bbox;
  try {
    bbox = svgSheet.getBBox();
  } catch (error) {
    svgFitted = false;
    return;
  }
  if (!bbox.width || !bbox.height) {
    svgFitted = false;
    return;
  }
  const pad = 28;
  const k = Math.min((width - pad * 2) / bbox.width, (height - pad * 2) / bbox.height);
  if (!Number.isFinite(k) || k <= 0) {
    svgFitted = false;
    return;
  }
  svgPan.k = k;
  svgPan.x = (width - bbox.width * k) / 2 - bbox.x * k;
  svgPan.y = (height - bbox.height * k) / 2 - bbox.y * k;
  svgFitted = true;
  applySvgCamera();
}

function appendSheetPad() {
  const w = sheetPad.scale.x;
  const h = sheetPad.scale.y;
  const rect = svgEl("rect");
  rect.setAttribute("class", "pad");
  rect.setAttribute("x", (sheetPad.position.x - w / 2).toFixed(4));
  rect.setAttribute("y", (-(sheetPad.position.y + h / 2)).toFixed(4));
  rect.setAttribute("width", w.toFixed(4));
  rect.setAttribute("height", h.toFixed(4));
  rect.setAttribute("fill", "#24262a");
  rect.setAttribute("pointer-events", "none");
  svgSheet.append(rect);
}

function appendSvgPart(mesh) {
  const matrix = mesh.userData.sheetMatrix;
  const part = mesh.userData.part;
  if (!matrix || !part) return;
  const loops = part.loops || [];
  const shapeData = loops.map(pathFromLoop).filter(Boolean).join(" ");
  if (!shapeData) return;

  const partGroup = svgEl("g");
  partGroup.setAttribute("class", "part");
  partGroup.setAttribute("data-part-id", part.id);

  const elements = matrix.elements;
  const shapeGroup = svgEl("g");
  shapeGroup.setAttribute(
    "transform",
    `matrix(${elements[0].toFixed(6)} ${(-elements[1]).toFixed(6)} ${elements[4].toFixed(6)} ${(-elements[5]).toFixed(6)} ${elements[12].toFixed(4)} ${(-elements[13]).toFixed(4)})`
  );

  const shape = svgEl("path");
  shape.setAttribute("class", "shape");
  shape.setAttribute("d", shapeData);
  shape.setAttribute("fill", mesh.userData.baseColor.getStyle());
  shape.setAttribute("fill-rule", "evenodd");
  shapeGroup.append(shape);

  const outer = loops.find((loop) => loop.kind === "outer") || loops[0];
  const hitData = outer ? pathFromLoop(outer) : "";
  if (hitData) {
    const hit = svgEl("path");
    hit.setAttribute("class", "hit");
    hit.setAttribute("d", hitData);
    hit.setAttribute("fill", "none");
    hit.setAttribute("pointer-events", "all");
    shapeGroup.append(hit);
  }

  const anchors = svgEl("g");
  anchors.setAttribute("class", "anchors");
  for (const loop of loops) {
    for (const point of loopAnchors(loop)) {
      const dot = svgEl("circle");
      dot.setAttribute("class", "anchor");
      dot.setAttribute("cx", point[0].toFixed(4));
      dot.setAttribute("cy", point[1].toFixed(4));
      dot.setAttribute("r", "4.5");
      anchors.append(dot);
    }
  }
  shapeGroup.append(anchors);
  partGroup.append(shapeGroup);

  const label = mesh.userData.label;
  if (label) {
    const text = svgEl("text");
    const fontSize = label.scale.y * (96 / 128);
    text.setAttribute("x", label.position.x.toFixed(4));
    text.setAttribute("y", (-(label.position.y + label.scale.y / 2)).toFixed(4));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("fill", "#f6f3ee");
    text.setAttribute("font-family", "Segoe UI, system-ui, sans-serif");
    text.setAttribute("font-weight", "600");
    text.setAttribute("font-size", fontSize.toFixed(4));
    text.textContent = part.name;
    partGroup.append(text);
  }

  svgSheet.append(partGroup);
}

function rebuildSvg({ fit } = {}) {
  const keep = selectedSvgId;
  svgSheet.replaceChildren();
  if (!meshes.some((mesh) => mesh.userData.sheetMatrix)) {
    selectedSvgId = null;
    syncNameplate();
    return false;
  }
  appendSheetPad();
  for (const mesh of meshes) appendSvgPart(mesh);
  selectedSvgId = null;
  if (fit && !svgView.hidden) fitSvg();
  else applySvgCamera();
  if (keep) selectSvgPart(keep);
  else syncNameplate();
  return true;
}

function selectSvgPart(id) {
  const current = svgSheet.querySelector('.part[data-selected="true"]');
  if (current) current.removeAttribute("data-selected");
  const next = id ? svgSheet.querySelector(`.part[data-part-id="${CSS.escape(id)}"]`) : null;
  selectedSvgId = next ? id : null;
  if (next) next.setAttribute("data-selected", "true");
  syncNameplate();
  updateAnchorSize();
}

function sheetMarkup() {
  const pad = svgSheet.querySelector(".pad");
  if (!pad) return "";
  const clone = svgSheet.cloneNode(true);
  clone.removeAttribute("id");
  for (const node of clone.querySelectorAll(".hit, .anchors")) node.remove();
  for (const node of clone.querySelectorAll("[data-selected]")) node.removeAttribute("data-selected");
  const x = Number(pad.getAttribute("x"));
  const y = Number(pad.getAttribute("y"));
  const w = Number(pad.getAttribute("width"));
  const h = Number(pad.getAttribute("height"));
  const root = svgEl("svg");
  root.setAttribute("xmlns", SVG_NS);
  root.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  root.setAttribute("width", `${w}mm`);
  root.setAttribute("height", `${h}mm`);
  root.append(clone);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(root)}`;
}

function downloadSvg(markup) {
  const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "parts-sheet.svg";
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function exportSvg() {
  if (!svgSheet.querySelector(".part") && !rebuildSvg({ fit: mode === "svg" })) return;
  const markup = sheetMarkup();
  if (!markup) return;
  const blob = new Blob([markup], { type: "image/svg+xml" });
  try {
    if (typeof window.showSaveFilePicker === "function") {
      const handle = await window.showSaveFilePicker({
        suggestedName: "parts-sheet.svg",
        types: [{
          description: "SVG file",
          accept: { "image/svg+xml": [".svg"] },
        }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return;
    }
  } catch (error) {
    if (error && error.name === "AbortError") return;
    console.error(error);
  }
  downloadSvg(markup);
}

function openSvgMenu(event) {
  menu.replaceChildren();
  menu.append(
    menuItem("Export", () => { exportSvg(); }),
    menuItem("Update", () => { rebuildSvg({ fit: true }); })
  );
  placeMenu(event.clientX, event.clientY);
}

function endSvgPointer(event) {
  if (!svgDrag || event.pointerId !== svgDrag.pointerId) return;
  const finished = svgDrag;
  svgDrag = null;
  svgView.classList.remove("dragging");
  if (svgView.hasPointerCapture(event.pointerId)) svgView.releasePointerCapture(event.pointerId);
  if (event.type !== "pointerup") return;
  if (finished.button === 2) {
    if (finished.moved) svgSuppressMenu = true;
    else {
      openSvgMenu(event);
      svgMenuFromPointer = true;
      setTimeout(() => {
        svgMenuFromPointer = false;
      }, 0);
    }
    return;
  }
  if (finished.button !== 0 || finished.moved) return;
  selectSvgPart(finished.partId);
}

svgView.addEventListener("contextmenu", (event) => {
  event.preventDefault();
  if (svgMenuFromPointer) {
    svgMenuFromPointer = false;
    return;
  }
  if (svgSuppressMenu) {
    svgSuppressMenu = false;
    return;
  }
  openSvgMenu(event);
});
svgView.addEventListener("pointerdown", (event) => {
  closeMenu();
  if (event.button !== 0 && event.button !== 1 && event.button !== 2) return;
  if (event.button === 1 || event.button === 2) event.preventDefault();
  const part = event.target.closest?.("[data-part-id]");
  svgDrag = {
    button: event.button,
    x: event.clientX,
    y: event.clientY,
    startX: event.clientX,
    startY: event.clientY,
    pointerId: event.pointerId,
    moved: false,
    partId: part ? part.getAttribute("data-part-id") : null,
  };
  svgView.setPointerCapture(event.pointerId);
});
svgView.addEventListener("pointermove", (event) => {
  if (!svgDrag || event.pointerId !== svgDrag.pointerId) return;
  const dx = event.clientX - svgDrag.x;
  const dy = event.clientY - svgDrag.y;
  if (!svgDrag.moved && Math.hypot(event.clientX - svgDrag.startX, event.clientY - svgDrag.startY) <= 4) return;
  svgDrag.moved = true;
  svgView.classList.add("dragging");
  svgDrag.x = event.clientX;
  svgDrag.y = event.clientY;
  svgPan.x += dx;
  svgPan.y += dy;
  applySvgCamera();
});
svgView.addEventListener("pointerup", endSvgPointer);
svgView.addEventListener("pointercancel", endSvgPointer);
svgView.addEventListener("wheel", (event) => {
  if (mode !== "svg") return;
  event.preventDefault();
  closeMenu();
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 16;
  else if (event.deltaMode === 2) delta *= svgView.clientHeight;
  const rect = svgView.getBoundingClientRect();
  const px = event.clientX - rect.left;
  const py = event.clientY - rect.top;
  const next = Math.min(Math.max(svgPan.k * Math.pow(1.0015, -delta), 0.01), 40);
  const applied = next / svgPan.k;
  svgPan.x = px - (px - svgPan.x) * applied;
  svgPan.y = py - (py - svgPan.y) * applied;
  svgPan.k = next;
  applySvgCamera();
}, { passive: false });

function animate() {
  requestAnimationFrame(animate);
  if (mode === "svg") return;
  if (selectedImage) layoutHandles();
  renderer.render(scene, camera);
}

// A project file is one JSON document. parts and images are the scene.
// objects, parameters, and any key this version does not use are written
// back unchanged, so a later feature can ride along in the same file.
function splitRecord(record, known) {
  const extras = {};
  if (!record || typeof record !== "object") return extras;
  for (const key of Object.keys(record)) {
    if (!known.has(key)) extras[key] = record[key];
  }
  return extras;
}

function vec3(value) {
  if (!Array.isArray(value) || value.length < 3) return null;
  const vector = new THREE.Vector3(Number(value[0]), Number(value[1]), Number(value[2]));
  if (![vector.x, vector.y, vector.z].every(Number.isFinite)) return null;
  return vector;
}

function unitVec3(value) {
  const vector = vec3(value);
  if (!vector || vector.lengthSq() < 1e-12) return null;
  return vector.normalize();
}

function packView(state) {
  if (!state) return null;
  return {
    position: state.position.toArray(),
    target: state.target.toArray(),
    up: state.up.toArray(),
    near: state.near,
    far: state.far,
    minDistance: state.minDistance,
    maxDistance: state.maxDistance,
  };
}

function unpackView(state) {
  if (!state || typeof state !== "object") return null;
  const position = vec3(state.position);
  const aim = vec3(state.target);
  const up = unitVec3(state.up);
  if (!position || !aim || !up) return null;
  const near = Number(state.near);
  const far = Number(state.far);
  const min = Number(state.minDistance);
  const max = Number(state.maxDistance);
  if (![near, far, min, max].every((value) => Number.isFinite(value) && value > 0)) return null;
  if (!(far > near) || !(max >= min)) return null;
  return { position, target: aim, up, near, far, minDistance: min, maxDistance: max };
}

function frameFromRecord(frame) {
  const center = vec3(frame && frame.center);
  const xAxis = unitVec3(frame && frame.xAxis);
  const yAxis = unitVec3(frame && frame.yAxis);
  const normal = unitVec3(frame && frame.normal);
  const width = Number(frame && frame.width);
  const height = Number(frame && frame.height);
  if (!center || !xAxis || !yAxis || !normal) return null;
  if (!(width > 0) || !(height > 0)) return null;
  const aspect = Number(frame.aspect) > 0 ? Number(frame.aspect) : width / height;
  return { center, xAxis, yAxis, normal, width, height, aspect };
}

function capturePartsDocument() {
  const listed = new Set(partsDocument.parts || []);
  const parts = (partsDocument.parts || []).map((part) => {
    const mesh = meshes.find((item) => item.userData.part === part);
    if (!mesh) return part;
    return {
      ...part,
      visible: mesh.visible,
      seeThrough: !!mesh.userData.seeThrough,
    };
  });
  for (const mesh of meshes) {
    if (listed.has(mesh.userData.part)) continue;
    parts.push({
      ...mesh.userData.part,
      visible: mesh.visible,
      seeThrough: !!mesh.userData.seeThrough,
    });
  }
  return { ...partsDocument, parts };
}

function captureImage(mesh) {
  const frame = mesh.userData.frame;
  return {
    ...mesh.userData.recordExtras,
    id: mesh.userData.id,
    name: mesh.userData.name,
    mime: mesh.userData.mime,
    data: mesh.userData.dataUrl,
    placedMode: mesh.userData.placedMode,
    hidden: !!mesh.userData.hiddenByUser,
    seeThrough: !!mesh.userData.seeThrough,
    frame: {
      ...mesh.userData.frameExtras,
      center: frame.center.toArray(),
      xAxis: frame.xAxis.toArray(),
      yAxis: frame.yAxis.toArray(),
      normal: frame.normal.toArray(),
      width: frame.width,
      height: frame.height,
      aspect: frame.aspect,
    },
  };
}

function projectDocument() {
  if (mode !== "svg") viewState[mode] = captureView();
  return {
    format: PROJECT_FORMAT,
    version: projectVersion,
    parts: capturePartsDocument(),
    images: [...imageMeshes.map(captureImage), ...retainedImages],
    objects: projectObjects,
    parameters: projectParameters,
    view: {
      ...viewExtras,
      mode,
      "3d": packView(viewState["3d"]),
      sheet: packView(viewState.sheet),
      svg: svgFitted ? { x: svgPan.x, y: svgPan.y, k: svgPan.k } : null,
    },
    ...projectExtras,
  };
}

function rememberView(view) {
  viewExtras = {};
  if (!view || typeof view !== "object") return;
  for (const key of Object.keys(view)) {
    if (key !== "mode" && key !== "3d" && key !== "sheet" && key !== "svg") viewExtras[key] = view[key];
  }
}

function rememberProject(doc) {
  projectExtras = {};
  for (const key of Object.keys(doc)) {
    if (!PROJECT_KEYS.has(key)) projectExtras[key] = doc[key];
  }
  const version = Number(doc.version);
  projectVersion = Number.isFinite(version) && version >= 1 ? version : PROJECT_VERSION;
  projectObjects = Array.isArray(doc.objects) ? doc.objects : [];
  projectParameters = doc.parameters && typeof doc.parameters === "object" && !Array.isArray(doc.parameters)
    ? doc.parameters
    : {};
  rememberView(doc.view);
}

function clearSceneContent() {
  cancelPlace();
  selectMesh(null);
  selectImage(null);
  selectedSvgId = null;
  for (const sprite of [...labels.children]) {
    labels.remove(sprite);
    const material = sprite.material;
    if (material.map) material.map.dispose();
    material.dispose();
  }
  for (const mesh of meshes) {
    partsGroup.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  meshes.length = 0;
  for (const mesh of [...imageMeshes]) deleteImage(mesh);
  svgSheet.replaceChildren();
  svgFitted = false;
  svgPan = { x: 0, y: 0, k: 1 };
  viewState["3d"] = null;
  viewState.sheet = null;
}

function installParts(payload) {
  partsDocument = payload && typeof payload === "object" ? payload : { parts: [] };
  const list = Array.isArray(partsDocument.parts) ? partsDocument.parts : [];
  list.forEach((part, index) => {
    if (!part || typeof part !== "object" || !part.plane) return;
    let mesh = null;
    try {
      mesh = meshFromPart(part, index);
    } catch (error) {
      console.error(error);
    }
    if (!mesh) return;
    partsGroup.add(mesh);
    meshes.push(mesh);
    if (part.visible === false) setPartVisible(mesh, false);
    if (part.seeThrough) setPartTransparent(mesh, true);
  });
  partsGroup.updateMatrixWorld(true);
  layoutSheet();
  for (const mesh of meshes) {
    if (mesh.userData.label) mesh.userData.label.visible = mesh.visible;
  }
}

async function installImages(records, token) {
  retainedImages = [];
  let failed = 0;
  for (const record of records) {
    if (token !== projectToken) return failed;
    if (!record || typeof record !== "object") continue;
    const dataUrl = typeof record.data === "string" ? record.data : "";
    const frame = frameFromRecord(record.frame);
    if (!dataUrl || !frame) {
      retainedImages.push(record);
      failed += 1;
      continue;
    }
    try {
      const image = await loadImageElement(dataUrl);
      if (token !== projectToken) return failed;
      if (!image.naturalWidth || !image.naturalHeight) throw new Error(IMAGE_ERROR);
      addImageMesh({
        texture: textureFromImage(image),
        dataUrl,
        name: typeof record.name === "string" ? record.name : "image",
        mime: typeof record.mime === "string" ? record.mime : "",
        placedMode: record.placedMode,
        hidden: !!record.hidden,
        seeThrough: !!record.seeThrough,
        frame,
        id: typeof record.id === "string" && record.id ? record.id : newId(),
        extras: splitRecord(record, IMAGE_KEYS),
        frameExtras: splitRecord(record.frame, FRAME_KEYS),
      });
    } catch (error) {
      if (token !== projectToken) return failed;
      retainedImages.push(record);
      failed += 1;
      console.error(error);
    }
  }
  if (token === projectToken) imagesGroup.updateMatrixWorld(true);
  return failed;
}

function applyProjectView(view) {
  viewState["3d"] = unpackView(view && view["3d"]);
  viewState.sheet = unpackView(view && view.sheet);
  const svg = view && view.svg;
  if (svg && [svg.x, svg.y, svg.k].every(Number.isFinite) && svg.k > 0) {
    svgPan = { x: svg.x, y: svg.y, k: svg.k };
    svgFitted = true;
  } else {
    svgPan = { x: 0, y: 0, k: 1 };
    svgFitted = false;
  }
  const requested = view && view.mode;
  mode = requested === "sheet" || requested === "svg" ? requested : "3d";
  closeMenu();
  const showSvg = mode === "svg";
  svgView.hidden = !showSvg;
  viewport.classList.toggle("svg-mode", showSvg);
  for (const button of tabButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === mode));
  }
  setHint(mode);
  if (!meshes.length) {
    syncNameplate();
    return;
  }
  if (showSvg) {
    dropHandleDrag();
    handles.hidden = true;
    rebuildSvg({ fit: !svgFitted });
    return;
  }
  applyLayout();
  if (viewState[mode]) restoreView(viewState[mode]);
  else if (mode === "sheet") frameSheet();
  else frameCamera();
  if (mode === "3d" && !viewState["3d"]) viewState["3d"] = captureView();
  if (selectedImage) layoutHandles();
  renderer.render(scene, camera);
  syncNameplate();
}

function asProject(data) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(NOT_PROJECT);
  if (data.format === PROJECT_FORMAT) {
    if (!data.parts || typeof data.parts !== "object" || !Array.isArray(data.parts.parts)) {
      throw new Error(NO_PARTS);
    }
    return data;
  }
  if (Array.isArray(data.parts)) {
    return {
      format: PROJECT_FORMAT,
      version: PROJECT_VERSION,
      parts: data,
      images: [],
      objects: [],
      parameters: {},
    };
  }
  throw new Error(NOT_PROJECT);
}

async function installProject(doc) {
  const token = ++projectToken;
  clearSceneContent();
  rememberProject(doc);
  installParts(doc.parts);
  const images = Array.isArray(doc.images) ? doc.images : [];
  const failed = await installImages(images, token);
  if (token !== projectToken) return failed;
  applyProjectView(doc.view);
  return failed;
}

function downloadProject(json, name) {
  const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function saveProject() {
  if (projectBusy) return;
  projectBusy = true;
  try {
    const json = JSON.stringify(projectDocument(), null, 2);
    if (typeof window.showSaveFilePicker === "function") {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: projectName,
          types: PROJECT_TYPES,
        });
        const writable = await handle.createWritable();
        await writable.write(json);
        await writable.close();
        if (handle.name) projectName = handle.name;
        if (status.textContent === SAVE_ERROR) status.textContent = "";
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
        console.error(error);
      }
    }
    downloadProject(json, projectName);
    if (status.textContent === SAVE_ERROR) status.textContent = "";
  } catch (error) {
    status.textContent = SAVE_ERROR;
    console.error(error);
  } finally {
    projectBusy = false;
  }
}

async function openProjectFile(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch (error) {
    status.textContent = OPEN_ERROR;
    console.error(error);
    return;
  }
  let project;
  try {
    project = asProject(data);
  } catch (error) {
    status.textContent = error.message || OPEN_ERROR;
    return;
  }
  try {
    const token = projectToken + 1;
    const failed = await installProject(project);
    if (projectToken !== token) return;
    const name = file.name || projectName;
    projectName = name.toLowerCase().endsWith(".json") ? name : `${name}.json`;
    status.textContent = failed ? IMAGE_KEEP : "";
  } catch (error) {
    status.textContent = OPEN_ERROR;
    console.error(error);
  }
}

async function openProject() {
  if (projectBusy) return;
  projectBusy = true;
  try {
    if (typeof window.showOpenFilePicker === "function") {
      try {
        const [handle] = await window.showOpenFilePicker({
          multiple: false,
          types: PROJECT_TYPES,
        });
        await openProjectFile(await handle.getFile());
        return;
      } catch (error) {
        if (error && error.name === "AbortError") return;
        console.error(error);
      }
    }
    projectFileInput.click();
  } finally {
    projectBusy = false;
  }
}

function openFileMenu() {
  menu.replaceChildren();
  menu.append(
    menuItem("Save", () => { saveProject(); }, null, "Ctrl+S"),
    menuItem("Open", () => { openProject(); }, null, "Ctrl+O")
  );
  const rect = fileMenuButton.getBoundingClientRect();
  placeMenu(rect.left, rect.bottom + 4);
  fileMenuButton.setAttribute("aria-expanded", "true");
}

fileMenuButton.addEventListener("click", () => {
  if (fileMenuButton.getAttribute("aria-expanded") === "true") closeMenu();
  else openFileMenu();
});

projectFileInput.addEventListener("change", () => {
  const file = projectFileInput.files && projectFileInput.files[0];
  projectFileInput.value = "";
  if (file) openProjectFile(file);
});

async function main() {
  resize();
  animate();
  try {
    const response = await fetch("parts.json");
    if (!response.ok) throw new Error(`parts.json returned ${response.status}`);
    await installProject(asProject(await response.json()));
  } catch (error) {
    status.textContent = "Could not load parts.json. Open this page from a local server in the project folder.";
    console.error(error);
  }
}

main();
