import * as THREE from "three";

const status = document.getElementById("status");
const nameplate = document.getElementById("nameplate");

const scene = new THREE.Scene();
scene.background = new THREE.Color("#1a1c1e");

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.prepend(renderer.domElement);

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
const meshes = [];
let selected = null;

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
  return mesh;
}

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

function selectMesh(mesh) {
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

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / Math.max(height, 1);
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let press = null;

const view = renderer.domElement;
let drag = null;

view.addEventListener("contextmenu", (event) => event.preventDefault());
view.addEventListener("pointerdown", (event) => {
  if (event.button === 1 || event.button === 2) {
    event.preventDefault();
    drag = {
      button: event.button,
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
    };
    view.setPointerCapture(event.pointerId);
    return;
  }
  if (event.button !== 0) return;
  press = { x: event.clientX, y: event.clientY };
});
view.addEventListener("pointermove", (event) => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (drag.button === 2) rotateBy(dx, dy);
  else panBy(dx, dy);
});
function endDrag(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  drag = null;
  if (view.hasPointerCapture(event.pointerId)) view.releasePointerCapture(event.pointerId);
}
view.addEventListener("pointerup", endDrag);
view.addEventListener("pointercancel", endDrag);
view.addEventListener("wheel", (event) => {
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
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(meshes, false)[0];
  selectMesh(hit ? hit.object : null);
});

window.addEventListener("resize", resize);

function animate() {
  requestAnimationFrame(animate);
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
  frameCamera();
}

main();
