import * as THREE from "three";

const status = document.getElementById("status");
const nameplate = document.getElementById("nameplate");
const hint = document.getElementById("hint");
const menu = document.getElementById("menu");
const viewport = document.getElementById("view");
const tabButtons = [...document.querySelectorAll("#tabs button")];
const addImageButton = document.getElementById("add-image");
const imageFileInput = document.getElementById("image-file");
const placePrompt = document.getElementById("place-prompt");
const placePromptText = document.getElementById("place-prompt-text");

const HINTS = {
  "3d": ["Right drag rotates", "Right-click a part or image for options", "Scroll zooms", "Wheel drag pans", "Click a part to name it", "Click an image to move or scale it"],
  sheet: ["Laid flat on one plane", "Right drag rotates", "Right-click a part or image for options", "Scroll zooms", "Wheel drag pans", "Click a part to name it", "Click an image to move or scale it"],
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
  if (!items.length) return;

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

function setMode(next) {
  if (next === mode || !meshes.length || (next !== "3d" && next !== "sheet")) return;
  closeMenu();
  viewState[mode] = captureView();
  mode = next;
  applyLayout();
  if (viewState[mode]) restoreView(viewState[mode]);
  else frameSheet();
  for (const button of tabButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === mode));
  }
  setHint(mode);
}

document.getElementById("tabs").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  closeMenu();
  setMode(button.dataset.tab);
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
let placeState = "idle";
let pendingImage = null;
let loadToken = 0;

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

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(IMAGE_ERROR));
    };
    image.src = url;
  });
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
  const token = ++loadToken;
  if (pendingImage) {
    pendingImage.texture.dispose();
    pendingImage = null;
  }
  placeState = "loading";
  showPlacePrompt("Reading image…");
  try {
    const image = await loadImageFile(file);
    if (token !== loadToken) return;
    if (!image.naturalWidth || !image.naturalHeight) throw new Error(IMAGE_ERROR);
    const texture = new THREE.Texture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    pendingImage = { texture, aspect: image.naturalWidth / image.naturalHeight };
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
  const material = new THREE.MeshBasicMaterial({
    map: source.texture,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(imageUnitGeometry, material);
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 2 + imageMeshes.length;
  mesh.userData.kind = "image";
  mesh.userData.seeThrough = false;
  mesh.userData.placedMode = mode;
  mesh.userData.hiddenByUser = false;
  mesh.userData.frame = {
    xAxis: xAxis.clone(),
    yAxis: yAxis.clone(),
    normal: normal.clone(),
    center,
    width: size.width,
    height: size.height,
    aspect: source.aspect,
  };
  writeImageMatrix(mesh);
  imagesGroup.add(mesh);
  imageMeshes.push(mesh);
  imagesGroup.updateMatrixWorld(true);
  pendingImage = null;
  placeState = "idle";
  hidePlacePrompt();
  selectImage(mesh);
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
}

function menuItem(label, action, className) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("role", "menuitem");
  button.textContent = label;
  if (className) button.className = className;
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

function openImageMenu(event, hit) {
  menu.replaceChildren();
  const mesh = hit.mesh;
  selectImage(mesh);
  menu.append(menuItem("Normal to face", () => lookNormalTo(mesh, hit.faceNormal || new THREE.Vector3(0, 0, 1), hit.point)));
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
  if (event.key !== "Delete") return;
  if (!selectedImage || placeState !== "idle") return;
  const tag = event.target && event.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  event.preventDefault();
  closeMenu();
  deleteImage(selectedImage);
});
window.addEventListener("pointerdown", (event) => {
  if (menu.hidden || menu.contains(event.target)) return;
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

function animate() {
  requestAnimationFrame(animate);
  if (selectedImage) layoutHandles();
  renderer.render(scene, camera);
}

async function main() {
  resize();
  animate();
  let payload;
  try {
    const response = await fetch("parts.json");
    if (!response.ok) throw new Error(`parts.json returned ${response.status}`);
    payload = await response.json();
  } catch (error) {
    status.textContent = "Could not load parts.json. Open this page from a local server in the project folder.";
    console.error(error);
    return;
  }
  payload.parts.forEach((part, index) => {
    const mesh = meshFromPart(part, index);
    if (!mesh) return;
    partsGroup.add(mesh);
    meshes.push(mesh);
  });
  partsGroup.updateMatrixWorld(true);
  layoutSheet();
  frameCamera();
  viewState["3d"] = captureView();
}

main();
