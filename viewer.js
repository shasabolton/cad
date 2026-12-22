import * as THREE from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { ADDITION, SUBTRACTION, INTERSECTION, Brush, Evaluator } from "three-bvh-csg";
import { buildJpegPdf, canvasToJpeg, closedLoopsFromSegments, paintImageTile } from "./tile-pdf.js";
import {
  clearToken as clearGithubToken,
  cleanProjectPath as cleanGithubPath,
  fileSha as githubFileSha,
  getRepo as getGithubRepo,
  getToken as getGithubToken,
  pickGithubLocation,
  readFile as readGithubFile,
  setToken as setGithubToken,
  whoami as githubWhoami,
  writeFile as writeGithubFile,
} from "./github.js";

const status = document.getElementById("status");
const nameplate = document.getElementById("nameplate");
const hint = document.getElementById("hint");
const menu = document.getElementById("menu");
const viewport = document.getElementById("view");
const tabButtons = [...document.querySelectorAll("#tabs button")];
const addSketchButton = document.getElementById("add-sketch");
const extrudeButton = document.getElementById("extrude-tool");
const planeButton = document.getElementById("plane-tool");
const booleanButton = document.getElementById("boolean-tool");
const mirrorButton = document.getElementById("mirror-tool");
const variableButton = document.getElementById("variable-tool");
const imageFileInput = document.getElementById("image-file");
const fileMenuButton = document.getElementById("file-menu");
const undoButton = document.getElementById("undo");
const redoButton = document.getElementById("redo");
const projectFileInput = document.getElementById("project-file");
const projectPathLabel = document.getElementById("project-path");
const placePrompt = document.getElementById("place-prompt");
const placePromptText = document.getElementById("place-prompt-text");
const svgView = document.getElementById("svg-view");
const svgCamera = document.getElementById("svg-camera");
const svgSheet = document.getElementById("svg-sheet");
const treeBody = document.getElementById("tree-body");
const sketchOverlay = document.getElementById("sketch-overlay");
const sketchToolbar = document.getElementById("sketch-toolbar");
const sketchToolbarName = document.getElementById("sketch-toolbar-name");
const sketchConfirm = document.getElementById("sketch-confirm");
const sketchConfirmName = document.getElementById("sketch-confirm-name");
const sketchSaveButton = document.getElementById("sketch-save");
const sketchCancelButton = document.getElementById("sketch-cancel");
const pointButton = document.getElementById("point-tool");
const pointHint = document.getElementById("point-hint");
const lineButton = document.getElementById("line-tool");
const constructionButton = document.getElementById("construction-tool");
const constructionMoreButton = document.getElementById("construction-tool-more");
const constructionMenu = document.getElementById("construction-menu");
const trimHint = document.getElementById("trim-hint");
const lineHint = document.getElementById("line-hint");
const circleButton = document.getElementById("circle-tool");
const circleHint = document.getElementById("circle-hint");
const arcButton = document.getElementById("arc-tool");
const arcHint = document.getElementById("arc-hint");
const splineButton = document.getElementById("spline-tool");
const splineHint = document.getElementById("spline-hint");
const rectButton = document.getElementById("rect-tool");
const rectMoreButton = document.getElementById("rect-tool-more");
const rectMenu = document.getElementById("rect-menu");
const rectHint = document.getElementById("rect-hint");
const imageButton = document.getElementById("image-tool");
const imageHint = document.getElementById("image-hint");
const edgeButton = document.getElementById("edge-tool");
const edgeHint = document.getElementById("edge-hint");
const edgeFit = document.getElementById("edge-fit");
const edgeFitInput = document.getElementById("edge-fit-mm");
const designSketch = document.getElementById("design-sketch");
const perspectiveButton = document.getElementById("perspective");
const exportPdfButton = document.getElementById("export-pdf");
const pdfPrompt = document.getElementById("pdf-prompt");
const pdfImageSelect = document.getElementById("pdf-image");
const pdfSketchSelect = document.getElementById("pdf-sketch");
const pdfNote = document.getElementById("pdf-note");
const pdfGoButton = document.getElementById("pdf-go");
const extrudePrompt = document.getElementById("extrude-prompt");
const extrudePromptText = document.getElementById("extrude-prompt-text");
const extrudeOperationSelect = document.getElementById("extrude-operation");
const extrudeEndSelect = document.getElementById("extrude-end");
const extrudeDepthLabel = document.getElementById("extrude-depth-label");
const extrudeDepthInput = document.getElementById("extrude-depth");
const extrudeTargetNote = document.getElementById("extrude-target");
const extrudeOffsetLabel = document.getElementById("extrude-offset-label");
const extrudeOffsetInput = document.getElementById("extrude-offset");
const extrudeOffsetReverseInput = document.getElementById("extrude-offset-reverse");
const extrudeOffsetReverseLabel = document.getElementById("extrude-offset-reverse-label");
const extrudeStartOffsetInput = document.getElementById("extrude-start-offset");
const extrudeStartReverseInput = document.getElementById("extrude-start-reverse");
const extrudeReverseInput = document.getElementById("extrude-reverse");
const extrudeReverseLabel = document.getElementById("extrude-reverse-label");
const extrudeNote = document.getElementById("extrude-note");
const extrudeGoButton = document.getElementById("extrude-go");
const planePrompt = document.getElementById("plane-prompt");
const planePromptText = document.getElementById("plane-prompt-text");
const planeMethodSelect = document.getElementById("plane-method");
const planeTargetNote = document.getElementById("plane-target");
const planeOffsetLabel = document.getElementById("plane-offset-label");
const planeOffsetInput = document.getElementById("plane-offset");
const planeOffsetReverseInput = document.getElementById("plane-offset-reverse");
const planeOffsetReverseLabel = document.getElementById("plane-offset-reverse-label");
const planeAngleLabel = document.getElementById("plane-angle-label");
const planeAngleInput = document.getElementById("plane-angle");
const planeAngleReverseInput = document.getElementById("plane-angle-reverse");
const planeAngleReverseLabel = document.getElementById("plane-angle-reverse-label");
const planeNote = document.getElementById("plane-note");
const planeGoButton = document.getElementById("plane-go");
const booleanPrompt = document.getElementById("boolean-prompt");
const booleanPromptText = document.getElementById("boolean-prompt-text");
const booleanOperationSelect = document.getElementById("boolean-operation");
const booleanPickNote = document.getElementById("boolean-pick-note");
const booleanToolsList = document.getElementById("boolean-tools");
const booleanTargetsList = document.getElementById("boolean-targets");
const booleanTargetsField = document.getElementById("boolean-targets-field");
const booleanKeepToolsInput = document.getElementById("boolean-keep-tools");
const booleanKeepToolsLabel = document.getElementById("boolean-keep-tools-label");
const booleanNote = document.getElementById("boolean-note");
const booleanGoButton = document.getElementById("boolean-go");
const mirrorPrompt = document.getElementById("mirror-prompt");
const mirrorPromptText = document.getElementById("mirror-prompt-text");
const mirrorPickPartsButton = document.getElementById("mirror-pick-parts");
const mirrorPickPlaneButton = document.getElementById("mirror-pick-plane");
const mirrorPickNote = document.getElementById("mirror-pick-note");
const mirrorPartsList = document.getElementById("mirror-parts");
const mirrorPlaneText = document.getElementById("mirror-plane");
const mirrorUniteInput = document.getElementById("mirror-unite");
const mirrorNote = document.getElementById("mirror-note");
const mirrorGoButton = document.getElementById("mirror-go");
const variablePrompt = document.getElementById("variable-prompt");
const variablePromptText = document.getElementById("variable-prompt-text");
const variableNameInput = document.getElementById("variable-name");
const variableValueInput = document.getElementById("variable-value");
const variableNote = document.getElementById("variable-note");

const THEME_STORAGE_KEY = "talkingHeadTheme";
const THEME_COLORS = {
  light: {
    bg: "#e1e3e5",
    panel: "#e7e9eb",
    ink: "#110e09",
    origin: "#15120b",
    idle: "#656a72",
    sheet: "#d5d7db",
  },
  dark: {
    bg: "#1a1c1e",
    panel: "#141618",
    ink: "#f6f3ee",
    origin: "#f4f1ea",
    idle: "#8d929a",
    sheet: "#24262a",
  },
};

function themeName() {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function themeColors() {
  return THEME_COLORS[themeName()];
}

function setSketchOverlayHidden(hidden) {
  sketchOverlay.toggleAttribute("hidden", hidden);
}
const expandedParts = new Set();
let editingKey = null;
let sketchDrag = null;
let sketchMeshFrame = 0;
const sketchWorld = new THREE.Vector3();
const sketchCam = new THREE.Vector3();
const sketchOrigin = new THREE.Vector3();
const sketchCap = new THREE.Vector3();
const sketchNormal = new THREE.Vector3();
const sketchPlane = new THREE.Plane();
const sketchHit = new THREE.Vector3();

const HINTS = {
  "3d": ["Right drag rotates", "Right-click a part, image, plane, feature, or the origin for options", "Scroll zooms", "Wheel drag pans", "Click a part, feature, edge, vertex, or face plane to select it", "Double-click a feature to edit it", "Click an image to move, scale, or rotate it. Shift snaps a right angle", "Click a plane, a feature face, a construction plane, or the origin to select it", "Drag a box to select. Shift adds, Alt removes", "Boolean picks tool parts and target parts, then adds, subtracts, or intersects", "Mirror picks parts and a plane, then copies them across it or unites each part with its mirror", "Ctrl+Z undoes, Ctrl+Shift+Z redoes"],
  sheet: ["Laid flat on one plane", "Right drag rotates", "Right-click a part for options", "Scroll zooms", "Wheel drag pans", "Click a part to name it", "Drag a box to select. Shift adds, Alt removes", "Ctrl+Z undoes, Ctrl+Shift+Z redoes"],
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
scene.background = new THREE.Color(themeColors().bg);

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 5000);
const orthoCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000);
let perspectiveOn = false;

// Orbit stays on the perspective camera. The flat view copies that pose and
// sizes its frustum to the same frame, so side-facing walls disappear when
// the camera looks straight at a face.
function viewCamera() {
  camera.updateMatrixWorld();
  if (perspectiveOn) return camera;
  const distance = Math.max(camera.position.distanceTo(target), 1e-4);
  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance;
  const halfW = halfH * Math.max(camera.aspect, 0.05);
  orthoCamera.left = -halfW;
  orthoCamera.right = halfW;
  orthoCamera.top = halfH;
  orthoCamera.bottom = -halfH;
  orthoCamera.near = camera.near;
  orthoCamera.far = camera.far;
  orthoCamera.position.copy(camera.position);
  orthoCamera.quaternion.copy(camera.quaternion);
  orthoCamera.up.copy(camera.up);
  orthoCamera.updateProjectionMatrix();
  orthoCamera.updateMatrixWorld();
  return orthoCamera;
}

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

// Front is the view from -Y ( +X to the right, +Z up ). Right is +X, top is +Z.
// This canvas has its own renderer so the cube cannot change the main view's
// viewport, scissor, or pointer target.
const orientationCanvas = document.getElementById("orientation");
const orientationRenderer = new THREE.WebGLRenderer({
  canvas: orientationCanvas,
  alpha: true,
  antialias: true,
});
orientationRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
orientationRenderer.setSize(108, 108, false);
orientationRenderer.setClearColor(0x000000, 0);
const orientationScene = new THREE.Scene();
const orientationCamera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
const orientationOffset = new THREE.Vector3();
const orientationCore = new THREE.Mesh(
  new THREE.BoxGeometry(0.98, 0.98, 0.98),
  new THREE.MeshBasicMaterial({ color: themeColors().panel })
);
orientationScene.add(orientationCore);

function orientationFaceTexture(label, background, ink) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = "rgba(0, 0, 0, 0.4)";
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 246, 246);
  ctx.fillStyle = ink;
  ctx.font = "600 52px Segoe UI, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 128, 132);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addOrientationFace(label, background, ink, normal, up) {
  const n = normal.clone().normalize();
  const u = up.clone().addScaledVector(n, -up.dot(n)).normalize();
  const right = new THREE.Vector3().crossVectors(u, n).normalize();
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.9, 0.9),
    new THREE.MeshBasicMaterial({ map: orientationFaceTexture(label, background, ink) })
  );
  mesh.position.copy(n).multiplyScalar(0.5);
  mesh.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, u, n));
  orientationScene.add(mesh);
}

addOrientationFace("Right", "#e07a6a", "#2a1210", new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1));
addOrientationFace("Left", "#7a3e36", "#f8ebe8", new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, 1));
addOrientationFace("Front", "#6aaf78", "#102016", new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1));
addOrientationFace("Back", "#2f5a3c", "#e7f3ea", new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1));
addOrientationFace("Top", "#6aa0e0", "#101820", new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0));
addOrientationFace("Bottom", "#2c4d78", "#e8f1fb", new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0));

function renderOrientationCube() {
  orientationOffset.set(0, 0, 1).applyQuaternion(camera.quaternion).setLength(3.55);
  orientationCamera.position.copy(orientationOffset);
  orientationCamera.quaternion.copy(camera.quaternion);
  orientationCamera.updateMatrixWorld();
  orientationRenderer.render(orientationScene, orientationCamera);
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

const OBJECT_COLORS = [
  "#b7c3c8",
  "#c4bdb0",
  "#b5c0b4",
  "#c3b6b4",
  "#b4bcc6",
  "#c2c0b2",
  "#b8c2be",
  "#c0b8c2",
  "#bcc4b0",
  "#c4bbb6",
  "#b3c0c4",
  "#c1bdb8",
];
const SELECTED = new THREE.Color("#ff4d2e");
const PART_EDGE_MATERIAL = new THREE.LineBasicMaterial({ color: "#111111" });

const partsGroup = new THREE.Group();
scene.add(partsGroup);
const imagesGroup = new THREE.Group();
scene.add(imagesGroup);
const labels = new THREE.Group();
labels.visible = false;
scene.add(labels);
const sheetPad = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1),
  new THREE.MeshStandardMaterial({ color: themeColors().sheet, roughness: 1, metalness: 0 })
);
sheetPad.position.z = -0.8;
sheetPad.visible = false;
scene.add(sheetPad);
const meshes = [];
const imageMeshes = [];
const imageUnitGeometry = new THREE.PlaneGeometry(1, 1);
let selected = null;
let selectedImage = null;
let selectedPlane = null;
let selectedOrigin = false;
let selectedSketch = null;
let sketchEditing = false;
let sketchSession = null;
let originHidden = false;
let objectSelection = [];
let objectSketchPick = "";
let sketchNodeSelection = [];
let sketchArm = false;
const sketches = [];
const features = [];
const designOrder = [];
let designInstall = 0;
const topology = {
  ready: false,
  vertices: new Map(),
  edges: new Map(),
};
let selectedTopology = null;
let hoverTopology = null;
const topologyGroup = new THREE.Group();
topologyGroup.name = "topology";
scene.add(topologyGroup);
const extrudePreview = new THREE.Group();
extrudePreview.name = "extrude-preview";
scene.add(extrudePreview);
let selectedFeature = null;
let extrudeSession = null;
let planeSession = null;
let booleanSession = null;
let mirrorSession = null;
let featureRebuildLock = 0;
let pointTool = false;
let pointSelection = [];
let pointDrag = null;
let pointHover = null;
let lineTool = false;
let constructionDraw = false;
let constructionMode = "line";
let trimTool = false;
let trimHover = null;
let trimTarget = null;
let trimStroke = null;
let circleTool = false;
let arcTool = false;
let lineSelection = [];
let arcSelection = [];
let arcDrag = null;
let roundAnchor = null;
let roundCursor = null;
let roundHover = null;
let sketchOriginSelected = false;
let lineDrag = null;
let lineAnchor = null;
let lineCursor = null;
let lineHover = null;
let activeSketchSnap = null;
let lastLineStamp = 0;
let lastLineX = 0;
let lastLineY = 0;
let splineTool = false;
let rectangleTool = false;
let rectangleMode = "center";
let rectangleAnchor = null;
let rectangleCursor = null;
let rectangleHover = null;
let splineSketchId = null;
let splineDraft = null;
let splineRedo = [];
let splineCursor = null;
let splineCursorClose = false;
let splineCursorMerge = null;
let splineHover = null;
let splineDrag = null;
let splineSelection = [];
let splineSuppressUntil = 0;
let splineHistory = false;
let lastSplineStamp = 0;
let lastSplineX = 0;
let lastSplineY = 0;
let designSketchSignature = "";
let edgeTool = false;
let edgePreview = null;
let edgeHover = null;
let edgeHoverKey = "";
let edgeFitMm = 1;
let edgeCorner = null;
let edgeStroke = null;
let edgeAnchor = null;
const edgeMaps = new Map();
const splinePoint = new THREE.Vector3();
const splineFrames = new Map();
const planeLocal = new THREE.Vector3();
const sketchLineMaterial = new THREE.LineBasicMaterial({ color: "#4da3ff" });
const sketchLineDefinedMaterial = new THREE.LineBasicMaterial({ color: themeColors().ink });
const sketchLineOverMaterial = new THREE.LineBasicMaterial({ color: "#ff3b30" });
const sketchLineSelectedMaterial = new THREE.LineBasicMaterial({ color: "#ff4d2e" });
const sketchLineIdleMaterial = new THREE.LineBasicMaterial({ color: themeColors().idle });
const sketchDash = { dashSize: 2.2, gapSize: 1.5 };
const sketchLineDashedMaterial = new THREE.LineDashedMaterial({ color: "#4da3ff", ...sketchDash });
const sketchLineDashedDefinedMaterial = new THREE.LineDashedMaterial({ color: themeColors().ink, ...sketchDash });
const sketchLineDashedOverMaterial = new THREE.LineDashedMaterial({ color: "#ff3b30", ...sketchDash });
const sketchLineDashedSelectedMaterial = new THREE.LineDashedMaterial({ color: "#ff4d2e", ...sketchDash });
const sketchLineDashedIdleMaterial = new THREE.LineDashedMaterial({ color: themeColors().idle, ...sketchDash });
const sketchPointTexture = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(16, 16, 14, 0, Math.PI * 2);
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
})();
const sketchPointMaterial = new THREE.PointsMaterial({
  color: "#4da3ff",
  map: sketchPointTexture,
  size: 8,
  sizeAttenuation: false,
  transparent: true,
  alphaTest: 0.5,
  depthWrite: false,
});
const sketchPointSelectedMaterial = new THREE.PointsMaterial({
  color: "#ff4d2e",
  map: sketchPointTexture,
  size: 8,
  sizeAttenuation: false,
  transparent: true,
  alphaTest: 0.5,
  depthWrite: false,
});
const sketchStatusColors = {
  under: new THREE.Color("#4da3ff"),
  full: new THREE.Color(themeColors().ink),
  over: new THREE.Color("#ff3b30"),
};
const sketchIdleColor = new THREE.Color(themeColors().idle);

function sketchStatusColor(status) {
  return sketchStatusColors[status] || sketchStatusColors.under;
}

function sketchPointStatusMaterial() {
  const material = sketchPointMaterial.clone();
  material.color.set("#ffffff");
  material.vertexColors = true;
  material.userData.owned = true;
  return material;
}
const sketchLines = new THREE.Group();
sketchLines.name = "sketches";
scene.add(sketchLines);
let handleDrag = null;

// X is the YZ plane (right), Y is the ZX plane (front), and Z is the XY plane
// (top). The front view looks from -Y with +Z up, so +X is to the right.
// Each plane stays at the origin and grows to cover the parts.
const DATUM_SPECS = [
  { axis: "x", name: "X plane · Right", color: "#d46a5c", rotation: [0, Math.PI / 2, 0] },
  { axis: "y", name: "Y plane · Front", color: "#5ea36e", rotation: [-Math.PI / 2, 0, 0] },
  { axis: "z", name: "Z plane · Top", color: "#5b8fd6", rotation: [0, 0, 0] },
];
const datumGeometry = new THREE.PlaneGeometry(1, 1);
const datumEdgeGeometry = new THREE.BufferGeometry().setFromPoints([
  new THREE.Vector3(-0.5, -0.5, 0),
  new THREE.Vector3(0.5, -0.5, 0),
  new THREE.Vector3(0.5, 0.5, 0),
  new THREE.Vector3(-0.5, 0.5, 0),
]);
const planesGroup = new THREE.Group();
scene.add(planesGroup);
const datumPlanes = DATUM_SPECS.map((spec) => {
  const color = new THREE.Color(spec.color);
  const mesh = new THREE.Mesh(datumGeometry, new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  }));
  mesh.renderOrder = -1;
  mesh.rotation.set(spec.rotation[0], spec.rotation[1], spec.rotation[2]);
  mesh.userData.kind = "plane";
  mesh.userData.axis = spec.axis;
  mesh.userData.name = spec.name;
  mesh.userData.baseColor = color;
  const edge = new THREE.LineLoop(datumEdgeGeometry, new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
  }));
  edge.position.z = 0.35;
  edge.renderOrder = 3;
  edge.raycast = () => {};
  mesh.add(edge);
  mesh.userData.edge = edge;
  planesGroup.add(mesh);
  mesh.userData.origin = new THREE.Vector3();
  mesh.userData.xAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(mesh.quaternion);
  mesh.userData.yAxis = new THREE.Vector3(0, 1, 0).applyQuaternion(mesh.quaternion);
  mesh.userData.normal = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion);
  return mesh;
});
const featurePlanes = [];
const constructionPlanes = [];
let planePreview = null;
fitDatumPlanes();

// The origin is a datum, like the planes. It is not stored in a project file,
// so every project has the same point at (0, 0, 0).
const ORIGIN_KEY = "origin";
const PENDING_ANCHOR = "pending-anchor";
const ORIGIN_PICK_PX = 14;
const originGroup = new THREE.Group();
originGroup.name = "origin";
scene.add(originGroup);
const originView = new THREE.Vector3();

function makeOriginAxis(start, end, color) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  const material = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;
  line.renderOrder = 4;
  line.raycast = () => {};
  line.userData.baseColor = new THREE.Color(color);
  originGroup.add(line);
  return line;
}

const originAxes = [
  makeOriginAxis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(1, 0, 0), "#e07a6a"),
  makeOriginAxis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1, 0), "#6aaf78"),
  makeOriginAxis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, 1), "#6aa0e0"),
];
const originPoint = new THREE.Points(
  new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3)),
  new THREE.PointsMaterial({
    color: themeColors().origin,
    map: sketchPointTexture,
    size: 9,
    sizeAttenuation: false,
    transparent: true,
    alphaTest: 0.5,
    depthTest: false,
    depthWrite: false,
  })
);
originPoint.frustumCulled = false;
originPoint.renderOrder = 5;
originPoint.raycast = () => {};
originGroup.add(originPoint);

function layoutOrigin() {
  const distance = perspectiveOn
    ? Math.max(camera.position.length(), 1e-3)
    : Math.max(camera.position.distanceTo(target), 1e-3);
  const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance;
  const pixels = Math.max(viewport.clientHeight, 1);
  originGroup.scale.setScalar((halfH * 2 / pixels) * 12);
}

layoutOrigin();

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

function objectColorFor(part, index) {
  const key = String((part && (part.id || part.featureId || part.name)) || index || 0);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return new THREE.Color(OBJECT_COLORS[(hash >>> 0) % OBJECT_COLORS.length]);
}

function attachPartEdges(mesh) {
  if (!mesh || !mesh.geometry) return;
  const previous = mesh.userData.edges;
  if (previous) {
    mesh.remove(previous);
    if (previous.geometry) previous.geometry.dispose();
  }
  const geometry = mesh.userData.meshSolid
    ? meshFeatureEdgeGeometry(mesh)
    : new THREE.EdgesGeometry(mesh.geometry, 18);
  const edges = new THREE.LineSegments(geometry, PART_EDGE_MATERIAL);
  edges.raycast = () => {};
  edges.renderOrder = 1;
  mesh.userData.edges = edges;
  mesh.add(edges);
}

function meshFromPart(part, index) {
  const shape = shapeFromPart(part);
  if (!shape) return null;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: part.thickness,
    bevelEnabled: false,
  });
  const color = objectColorFor(part, index);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  const mesh = new THREE.Mesh(geometry, material);
  attachPartEdges(mesh);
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
  mesh.userData.treeKey = String(part.id || `part-${index}`);
  if (part.featureId) mesh.userData.featureId = part.featureId;
  return mesh;
}

function meshSolidBounds(mesh) {
  if (!mesh || !mesh.geometry) return null;
  mesh.geometry.computeBoundingBox();
  const box = mesh.geometry.boundingBox;
  if (!box) return null;
  const min = box.min.clone().applyMatrix4(mesh.userData.assemblyMatrix || mesh.matrix);
  const max = box.max.clone().applyMatrix4(mesh.userData.assemblyMatrix || mesh.matrix);
  const minX = Math.min(min.x, max.x);
  const minY = Math.min(min.y, max.y);
  return {
    minX,
    minY,
    w: Math.max(Math.abs(max.x - min.x), 1e-3),
    h: Math.max(Math.abs(max.y - min.y), 1e-3),
  };
}

function outerBounds(part) {
  if (!part || !Array.isArray(part.loops)) return null;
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
  ctx.fillStyle = themeColors().ink;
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
  for (const sprite of [...labels.children]) {
    labels.remove(sprite);
    const material = sprite.material;
    if (material) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
  }
  const GAP = 16;
  const LABEL_GAP = 3.5;
  const items = [];
  for (const mesh of meshes) {
    const bounds = mesh.userData.meshSolid ? meshSolidBounds(mesh) : outerBounds(mesh.userData.part);
    if (!bounds) continue;
    const sprite = makeLabel(mesh.userData.part.name);
    sprite.userData.mesh = mesh;
    mesh.userData.label = sprite;
    labels.add(sprite);
    items.push({ mesh, sprite, ...bounds, meshSolid: !!mesh.userData.meshSolid, labelW: sprite.scale.x, labelH: sprite.scale.y });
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
    const matrix = item.meshSolid
      ? (item.mesh.userData.assemblyMatrix || item.mesh.matrix).clone()
      : new THREE.Matrix4().makeBasis(
        new THREE.Vector3(1, 0, 0),
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1)
      );
    if (!item.meshSolid) matrix.setPosition(partX - item.minX, y - item.minY, 0);
    item.mesh.userData.sheetMatrix = matrix;
    item.sprite.position.set(
      x + cw / 2,
      y + item.h + LABEL_GAP,
      (Number(item.mesh.userData.part.thickness) || 0) + 0.4
    );
    x += cw + GAP;
    rowH = Math.max(rowH, ch);
    maxX = Math.max(maxX, x - GAP);
  }

  const margin = 18;
  sheetPad.scale.set(Math.max(maxX, 1) + margin * 2, Math.max(y + rowH, 1) + margin * 2, 1);
  sheetPad.position.set(maxX / 2, (y + rowH) / 2, -0.8);
  for (const mesh of meshes) {
    if (mesh.userData.label) mesh.userData.label.visible = mesh.visible;
  }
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
  if (objectSelection.length > 1) {
    nameplate.hidden = false;
    nameplate.textContent = `${objectSelection.length} selected`;
    return;
  }
  if (selectedImage) {
    nameplate.hidden = false;
    nameplate.textContent = selectedImage.userData.name || "Image";
    return;
  }
  if (selected) {
    nameplate.hidden = false;
    nameplate.textContent = selected.userData.part.name;
    return;
  }
  if (selectedFeature) {
    nameplate.hidden = false;
    nameplate.textContent = selectedFeature.name;
    return;
  }
  if (selectedSketch) {
    nameplate.hidden = false;
    nameplate.textContent = selectedSketch.name;
    return;
  }
  if (selectedPlane) {
    nameplate.hidden = false;
    nameplate.textContent = selectedPlane.userData.name;
    return;
  }
  if (selectedOrigin) {
    nameplate.hidden = false;
    nameplate.textContent = "Origin";
    return;
  }
  if (selectedTopology) {
    const item = topologyItem(selectedTopology);
    nameplate.hidden = !item;
    nameplate.textContent = item ? item.label : "";
    return;
  }
  nameplate.hidden = true;
  nameplate.textContent = "";
}

function setMode(next) {
  if (next === mode || !meshes.length) return;
  if (next !== "3d" && next !== "sheet" && next !== "svg") return;
  closeMenu();
  if (next !== "3d") cancelSketchArm();
  if (mode !== "svg") viewState[mode] = captureView();
  mode = next;
  planesGroup.visible = mode === "3d";
  originGroup.visible = mode === "3d" && !originHidden;
  topologyGroup.visible = mode === "3d";
  layoutOrigin();
  syncSketchChrome();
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
    setSketchOverlayHidden(true);
    if (!svgSheet.querySelector(".part")) rebuildSvg({ fit: !svgFitted });
    syncNameplate();
    return;
  }
  applyLayout();
  if (viewState[mode]) restoreView(viewState[mode]);
  else frameSheet();
  if (selectedImage) layoutHandles();
  renderer.render(scene, viewCamera());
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
  const root = meshes.length ? partsGroup : planesGroup;
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const span = Math.max(size.x, size.y, size.z, 1);
  if (meshes.length) {
    camera.position.set(center.x + span * 0.15, center.y + span * 1.7, center.z + span * 0.05);
  } else {
    camera.position.set(center.x + span * 1.05, center.y + span * 1.45, center.z + span * 0.85);
  }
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
  if (handleDrag.mesh) commitImageFrame(handleDrag.mesh);
  if (handleDrag.button) handleDrag.button.removeAttribute("data-dragging");
  document.body.style.cursor = "";
  handleDrag = null;
  historyClose();
}

function editingMesh() {
  if (!editingKey) return null;
  return meshes.find((item) => item.userData.treeKey === editingKey) || null;
}

function paintPartHighlight() {
  paintObjectSelection();
}

function paintObjectSelection() {
  const parts = new Set();
  const images = new Set();
  for (const item of objectSelection) {
    if (item.kind === "part") parts.add(item.key);
    else if (item.kind === "image") images.add(item.key);
  }
  const featureKeys = new Set();
  if (selectedFeature) {
    for (const mesh of meshesOfFeature(selectedFeature)) featureKeys.add(mesh.userData.treeKey);
  }
  for (const item of objectSelection) {
    if (item.kind !== "feature") continue;
    const feature = featureById(item.key);
    if (!feature) continue;
    for (const mesh of meshesOfFeature(feature)) featureKeys.add(mesh.userData.treeKey);
  }
  const toolKeys = new Set(booleanSession ? booleanSession.toolIds : mirrorSession ? mirrorSession.sourceIds : []);
  const targetKeys = new Set(booleanSession ? booleanSession.targetIds : []);
  const picking = !!(booleanSession || mirrorSession);
  for (const mesh of meshes) {
    const editingThis = editingKey && mesh.userData.treeKey === editingKey;
    const key = mesh.userData.treeKey;
    if (picking && toolKeys.has(key) && !editingThis) {
      mesh.material.color.set("#4da3ff");
      mesh.material.emissive.set("#12324d");
    } else if (booleanSession && targetKeys.has(key) && !editingThis) {
      mesh.material.color.copy(SELECTED);
      mesh.material.emissive.set("#6e1c0c");
    } else if ((parts.has(key) || featureKeys.has(key)) && !editingThis) {
      mesh.material.color.copy(SELECTED);
      mesh.material.emissive.set("#6e1c0c");
    } else {
      mesh.material.color.copy(mesh.userData.baseColor);
      mesh.material.emissive.setHex(0x000000);
    }
  }
  const tint = objectSelection.length > 1;
  for (const mesh of imageMeshes) {
    mesh.material.color.set(tint && images.has(mesh.userData.id) ? "#ffb199" : "#ffffff");
  }
  const signature = objectSelection.length > 1
    ? objectSelection.filter((item) => item.kind === "sketch").map((item) => item.key).sort().join("|")
    : "";
  if (signature !== objectSketchPick) {
    objectSketchPick = signature;
    rebuildSketchLines();
  }
  paintPlanes();
  paintOrigin();
}

function rememberExclusiveSelection() {
  if (selected) objectSelection = [{ kind: "part", key: selected.userData.treeKey }];
  else if (selectedFeature) objectSelection = [{ kind: "feature", key: selectedFeature.id }];
  else if (selectedImage) objectSelection = [{ kind: "image", key: selectedImage.userData.id }];
  else if (selectedSketch) objectSelection = [{ kind: "sketch", key: selectedSketch.id }];
  else if (selectedPlane) objectSelection = [{ kind: "plane", key: planeKey(selectedPlane.userData.axis) }];
  else if (selectedOrigin) objectSelection = [{ kind: "origin", key: ORIGIN_KEY }];
  else objectSelection = [];
  paintObjectSelection();
}

function selectMesh(mesh, { reveal = true, skipSvg = false } = {}) {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  selectedFeature = null;
  selectedTopology = null;
  sketchEditing = false;
  clearDatumSelection();
  if (selected && selected !== mesh) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
  }
  selected = mesh;
  const key = mesh ? mesh.userData.treeKey : null;
  if (editingKey && editingKey !== key) exitSketchEdit();
  if (!skipSvg) paintSvgSelection(key);
  rememberExclusiveSelection();
  syncTreeSelection(key, { reveal: !!(mesh && reveal) });
  syncNameplate();
}

function selectImage(mesh) {
  selectedFeature = null;
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  paintSvgSelection(null);
  if (editingKey) exitSketchEdit();
  if (handleDrag && handleDrag.mesh !== mesh) dropHandleDrag();
  selectedPlane = null;
  selectedOrigin = false;
  selectedImage = mesh || null;
  if (mesh) {
    const sketch = sketchOfImage(mesh);
    if (sketch) {
      selectedSketch = sketch;
      sketchEditing = true;
    }
  } else {
    sketchEditing = false;
  }
  paintPlanes();
  paintOrigin();
  rememberExclusiveSelection();
  syncTreeSelection(selectionKey());
  syncNameplate();
  syncSketchChrome();
  layoutHandles();
}

function selectionKey() {
  if (selected) return selected.userData.treeKey;
  if (selectedFeature) return selectedFeature.id;
  if (selectedSketch) return selectedSketch.id;
  if (selectedPlane) return planeKey(selectedPlane.userData.axis);
  if (selectedOrigin) return ORIGIN_KEY;
  return null;
}

function fitDatumPlanes() {
  let reach = 80;
  if (meshes.length) {
    const box = new THREE.Box3().setFromObject(partsGroup);
    if (!box.isEmpty()) {
      reach = Math.max(
        Math.abs(box.min.x), Math.abs(box.max.x),
        Math.abs(box.min.y), Math.abs(box.max.y),
        Math.abs(box.min.z), Math.abs(box.max.z),
        40
      );
    }
  }
  const includePoint = (axis, point) => {
    if (!point) return;
    splineWorldAt(axis, point[0], point[1], splinePoint);
    reach = Math.max(reach, Math.abs(splinePoint.x), Math.abs(splinePoint.y), Math.abs(splinePoint.z));
  };
  for (const sketch of sketches) {
    for (const point of sketch.points || []) includePoint(sketch.plane, point && point.at);
    for (const image of sketch.images || []) {
      if (!image || image.retained || !image.center) continue;
      for (const role of ["nw", "ne", "se", "sw"]) includePoint(sketch.plane, imageAnchorAt(image, role));
    }
  }
  if (splineDraft && selectedSketch) {
    for (const point of splineDraft.points) includePoint(selectedSketch.plane, point);
  }
  const size = reach * 2.2;
  for (const plane of datumPlanes) plane.scale.set(size, size, 1);
  for (const plane of constructionPlanes) plane.scale.set(size, size, 1);
  if (planePreview) planePreview.scale.set(size, size, 1);
}

function paintPlanes() {
  const sketchAxis = selectedSketch ? selectedSketch.plane : null;
  const picked = new Set(
    objectSelection.filter((item) => item.kind === "plane").map((item) => item.key)
  );
  for (const plane of allPlanes()) {
    const material = plane.material;
    const edge = plane.userData.edge.material;
    const featurePlane = !!plane.userData.featurePlane;
    if (featurePlane) {
      const host = meshes.find((mesh) => mesh.userData.part && mesh.userData.part.id === plane.userData.partId);
      const show = mode === "3d" && planesGroup.visible && host && host.visible && (
        selectedPlane === plane
        || picked.has(planeKey(plane.userData.axis))
        || sketchAxis === plane.userData.axis
        || sketchArm
        || !!planeSession
        || !!(mirrorSession && mirrorSession.pick === "plane")
      );
      plane.visible = !!show;
      if (plane.userData.edge) plane.userData.edge.visible = !!show;
    }
    if (plane.userData.constructionPlane) {
      const feature = featureById(plane.userData.planeFeatureId);
      const show = mode === "3d" && planesGroup.visible && !(feature && (feature.hidden || itemIsRolled("feature", feature.id)));
      plane.visible = !!show;
      if (plane.userData.edge) plane.userData.edge.visible = !!show;
    }
    if (selectedPlane === plane || picked.has(planeKey(plane.userData.axis))) {
      material.opacity = 0.48;
      material.color.set("#ff4d2e");
      edge.color.set("#ff4d2e");
    } else if (sketchAxis === plane.userData.axis) {
      material.opacity = 0.4;
      material.color.copy(plane.userData.baseColor);
      edge.color.set("#4da3ff");
    } else {
      material.opacity = featurePlane ? 0.22 : 0.32;
      material.color.copy(plane.userData.baseColor);
      edge.color.copy(plane.userData.baseColor);
    }
  }
}

function paintOrigin() {
  const datum = selectedOrigin || objectSelection.some((item) => item.kind === "origin");
  const inSketch = sketchOriginSelected && sketchEditActive();
  const color = datum ? "#ff4d2e" : inSketch ? "#ffb020" : themeColors().origin;
  originPoint.material.color.set(color);
  originPoint.material.size = datum || inSketch ? 11 : 9;
  for (const axis of originAxes) {
    axis.material.color.copy(datum ? SELECTED : axis.userData.baseColor);
  }
}

function clearDatumSelection() {
  if (!selectedPlane && !selectedSketch && !selectedOrigin && !selectedFeature) return;
  selectedPlane = null;
  selectedSketch = null;
  sketchEditing = false;
  selectedOrigin = false;
  selectedFeature = null;
  paintPlanes();
  paintOrigin();
  syncSketchChrome();
}

function selectPlane(plane, { reveal = true } = {}) {
  if (!plane) {
    selectedPlane = null;
    rememberExclusiveSelection();
    syncTreeSelection(selectionKey());
    syncNameplate();
    syncSketchChrome();
    return;
  }
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  selectedFeature = null;
  if (editingKey) exitSketchEdit();
  selectedSketch = null;
  sketchEditing = false;
  selectedOrigin = false;
  selectedPlane = plane;
  selectedFeature = plane.userData.planeFeatureId ? featureById(plane.userData.planeFeatureId) : null;
  paintSvgSelection(null);
  rememberExclusiveSelection();
  if (mode !== "3d") setMode("3d");
  syncTreeSelection(selectedFeature ? selectedFeature.id : planeKey(plane.userData.axis), { reveal });
  syncNameplate();
  syncSketchChrome();
}

function selectSketch(sketch, { reveal = true, edit = false } = {}) {
  if (!sketch) {
    selectedSketch = null;
    sketchEditing = false;
    rememberExclusiveSelection();
    syncTreeSelection(selectionKey());
    syncNameplate();
    syncSketchChrome();
    paintTopology();
    return;
  }
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  selectedFeature = null;
  if (editingKey) exitSketchEdit();
  selectedPlane = null;
  selectedOrigin = false;
  selectedSketch = sketch;
  sketchEditing = !!edit;
  selectedTopology = null;
  paintSvgSelection(null);
  rememberExclusiveSelection();
  if (mode !== "3d") setMode("3d");
  syncTreeSelection(sketch.id, { reveal });
  syncNameplate();
  syncSketchChrome();
  syncImages();
  rebuildSketchLines();
  paintTopology();
  markDesignSketching();
}

function editSketch(sketch, options = {}) {
  if (!sketch) return;
  selectSketch(sketch, { ...options, edit: true });
}

function exitDesignSketchEdit() {
  if (!sketchEditing) return;
  sketchEditing = false;
  sketchSession = null;
  syncSketchChrome();
  syncImages();
  rebuildSketchLines();
  paintTopology();
  paintPlanes();
  markDesignSketching();
}

function beginSketchSession() {
  if (!sketchEditing || !selectedSketch) {
    sketchSession = null;
    return;
  }
  if (sketchSession && sketchSession.id === selectedSketch.id) return;
  flushHistoryNote();
  sketchSession = {
    id: selectedSketch.id,
    packed: structuredClone(packSketch(selectedSketch)),
    past: historyState.past.slice(),
    future: historyState.future.slice(),
  };
}

function restoreSketchSession() {
  if (!sketchSession || !selectedSketch) return;
  const packed = sketchSession.packed;
  const id = sketchSession.id;
  const list = sketches.map((sketch) => (sketch.id === id ? packed : packSketch(sketch)));
  if (!sketches.some((sketch) => sketch.id === id)) list.push(packed);
  const generation = ++historyState.generation;
  historySuspend();
  try {
    applySketchesHistory(list);
    selectedSketch = sketches.find((sketch) => sketch.id === id) || selectedSketch;
    if (selectedImage && !imageMeshes.some((mesh) => mesh.userData.id === selectedImage.userData.id)) {
      selectedImage = null;
    }
    rebuildFeatures();
    rebuildTree();
    applyConsumedSketchVisibility();
    fitDatumPlanes();
    const restored = applySketchImages(generation);
    if (selectedImage && !imageMeshes.includes(selectedImage)) selectedImage = null;
    if (restored.pending.length) {
      void finishImageLoads(restored.pending, generation, captureSelection(), restored.ids);
    }
  } finally {
    historyResume();
  }
  historyState.past = sketchSession.past.slice();
  historyState.future = sketchSession.future.slice();
  historyState.before = null;
  historyState.queued = false;
  syncHistoryControls();
  rebuildSketchLines();
  syncImages();
  paintTopology();
}

function cancelDesignSketchEdit() {
  if (!sketchEditing) return;
  settleHistoryGesture();
  flushHistoryNote();
  restoreSketchSession();
  sketchSession = null;
  exitDesignSketchEdit();
}

function clearSketchEditSelection() {
  if (splineSelection.length) {
    splineSelection = [];
    paintSplineSelection();
  }
  if (pointSelection.length) {
    pointSelection = [];
    paintPointSelection();
  }
  if (lineSelection.length) {
    lineSelection = [];
    paintLineSelection();
  }
  if (arcSelection.length) {
    arcSelection = [];
    paintArcSelection();
  }
  if (sketchOriginSelected) {
    sketchOriginSelected = false;
    paintOrigin();
  }
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
    rememberExclusiveSelection();
    syncTreeSelection(selectionKey());
    syncNameplate();
  }
  if (selectedTopology) selectTopology(null);
}

function lookNormalToPlane(plane) {
  if (!plane) return false;
  const focus = plane.userData.origin
    ? plane.userData.origin.clone()
    : plane.getWorldPosition(new THREE.Vector3());
  lookNormalTo(plane, new THREE.Vector3(0, 0, 1), focus);
  return true;
}

function lookNormalToActiveSketch() {
  if (!selectedSketch) return false;
  return lookNormalToPlane(planeMeshByAxis(selectedSketch.plane));
}

function selectOrigin({ reveal = true } = {}) {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  selectedFeature = null;
  if (editingKey) exitSketchEdit();
  selectedSketch = null;
  sketchEditing = false;
  selectedPlane = null;
  selectedOrigin = true;
  paintSvgSelection(null);
  rememberExclusiveSelection();
  if (mode !== "3d") setMode("3d");
  syncTreeSelection(ORIGIN_KEY, { reveal });
  syncNameplate();
  syncSketchChrome();
}

function lookAtOrigin() {
  offset.copy(camera.position).sub(target);
  target.set(0, 0, 0);
  placeCamera(offset);
}

function nextSketchName() {
  const used = new Set(sketches.map((sketch) => sketch.name));
  let n = 1;
  while (used.has(`Sketch ${n}`)) n += 1;
  return `Sketch ${n}`;
}

function createSketch(axis) {
  historyNote();
  const sketch = {
    id: newId(),
    name: nextSketchName(),
    plane: axis,
    planeFrame: storesPlaneFrame(axis) ? packPlaneAxes(livePlaneAxes(axis) || storedPlaneAxes(axis)) : null,
    points: [],
    lines: [],
    arcs: [],
    curves: [],
    relations: [],
    images: [],
    topologyRefs: {},
    extras: {},
    hidden: false,
  };
  sketches.push(sketch);
  rememberDesignItem("sketch", sketch.id);
  rebuildTree();
  editSketch(sketch);
  return sketch;
}

function deleteSketch(sketch) {
  const index = sketches.indexOf(sketch);
  if (index < 0) return;
  historyNote();
  for (const mesh of imageMeshes.filter((item) => item.userData.sketchId === sketch.id)) removeImageMesh(mesh);
  sketches.splice(index, 1);
  forgetDesignItem("sketch", sketch.id);
  const doomed = features.filter((feature) => feature.sketchId === sketch.id || featureDependsOn(feature, "sketch", sketch.id));
  for (const feature of doomed) deleteFeature(feature, { history: false, rebuild: false });
  if (selectedSketch === sketch) {
    selectedSketch = null;
    sketchEditing = false;
  }
  objectSelection = objectSelection.filter((item) => item.kind !== "sketch" || item.key !== sketch.id);
  paintPlanes();
  rebuildFeatures();
  rebuildTree();
  syncNameplate();
  syncSketchChrome();
  paintObjectSelection();
}

function askItemName(title, current) {
  const entered = window.prompt(title, current || "");
  if (entered == null) return "";
  return String(entered).trim();
}

function setSketchVisible(sketch, visible) {
  if (!sketch) return;
  historyNote();
  sketch.hidden = !visible;
  if (!visible && selectedSketch === sketch && sketchEditing) exitDesignSketchEdit();
  rebuildTree();
  rebuildSketchLines();
  syncImages();
  paintTopology();
}

function renameSketch(sketch) {
  if (!sketch) return;
  const name = askItemName("Sketch name", sketch.name);
  if (!name || name === sketch.name) return;
  historyNote();
  sketch.name = name;
  rebuildTree();
  syncNameplate();
  syncSketchChrome();
}

function meshesOfFeature(feature) {
  if (!feature) return [];
  const ids = new Set(feature.partIds || []);
  return meshes.filter((mesh) => {
    if (mesh.userData.featureId === feature.id) return true;
    const partId = mesh.userData.part && mesh.userData.part.id;
    return !!(partId && ids.has(partId));
  });
}

function setFeatureVisible(feature, visible) {
  if (!feature) return;
  historyNote();
  feature.hidden = !visible;
  if (isPlaneFeature(feature)) {
    rebuildConstructionPlanes();
    paintPlanes();
    rebuildTree();
    return;
  }
  if (isBooleanFeature(feature) || (isMirrorFeature(feature) && feature.unite) || solidOperation(feature) !== "new") {
    rebuildFeatures();
    rebuildTree();
    return;
  }
  for (const mesh of meshesOfFeature(feature)) setPartVisible(mesh, visible);
  rebuildTree();
}

function renameFeature(feature) {
  if (!feature) return;
  const name = askItemName("Feature name", feature.name);
  if (!name || name === feature.name) return;
  historyNote();
  feature.name = name;
  for (const mesh of meshesOfFeature(feature)) {
    if (isMirrorFeature(feature) && mesh.userData.featureId !== feature.id) continue;
    if (mesh.userData.part) mesh.userData.part.name = name;
  }
  rebuildTree();
  syncNameplate();
}

function renamePart(mesh) {
  if (!mesh || !mesh.userData.part) return;
  const part = mesh.userData.part;
  const name = askItemName("Part name", part.name || mesh.userData.treeKey);
  if (!name || name === part.name) return;
  historyNote();
  part.name = name;
  if (mesh.userData.label) {
    labels.remove(mesh.userData.label);
    const sprite = makeLabel(name);
    sprite.userData.mesh = mesh;
    mesh.userData.label = sprite;
    labels.add(sprite);
  }
  rebuildTree();
  layoutSheet();
  syncNameplate();
}

function deletePart(mesh) {
  if (!mesh) return;
  if (mesh.userData.featureId) {
    const feature = featureById(mesh.userData.featureId);
    if (feature) deleteFeature(feature);
    return;
  }
  historyNote();
  const part = mesh.userData.part;
  if (mesh.userData.label) {
    labels.remove(mesh.userData.label);
    const material = mesh.userData.label.material;
    if (material) {
      if (material.map) material.map.dispose();
      material.dispose();
    }
  }
  disposePartMesh(mesh);
  const listed = partsDocument.parts || [];
  const index = listed.indexOf(part);
  if (index >= 0) listed.splice(index, 1);
  objectSelection = objectSelection.filter((item) => item.kind !== "part" || item.key !== mesh.userData.treeKey);
  rebuildTopology();
  rebuildTree();
  syncNameplate();
  paintObjectSelection();
}

function setDatumVisible(object, visible) {
  if (!object) return;
  object.userData.hiddenByUser = !visible;
  object.visible = visible;
  if (object.userData && object.userData.edge) object.userData.edge.visible = visible;
  rebuildTree();
}

function choosePlane(axis, options) {
  if (sketchArm) {
    sketchArm = false;
    hidePlacePrompt();
    createSketch(axis);
    return;
  }
  const plane = planeMeshByAxis(axis);
  if (plane) selectPlane(plane, options);
}

const faceQuery = new THREE.Vector3();

function setPartVisible(mesh, visible) {
  mesh.visible = visible;
  if (mesh.userData.label) mesh.userData.label.visible = visible;
  const node = treeBody.querySelector(`.node[data-part-id="${CSS.escape(mesh.userData.treeKey)}"]`);
  if (node) node.classList.toggle("is-hidden", !visible);
}

function chevronIcon() {
  const svg = svgEl("svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M6 4.2 10 8 6 11.8");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.6");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

function partGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M2.5 5.2 8 2.8l5.5 2.4L8 7.6 2.5 5.2ZM2.5 5.2V10.8L8 13.2l5.5-2.4V5.2M8 7.6V13.2");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.3");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-linecap", "round");
  svg.append(path);
  return svg;
}

function originGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph origin");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const circle = svgEl("circle");
  circle.setAttribute("cx", "8");
  circle.setAttribute("cy", "8");
  circle.setAttribute("r", "2.1");
  circle.setAttribute("fill", "currentColor");
  const path = svgEl("path");
  path.setAttribute("d", "M8 1.6v3.1M8 11.3v3.1M1.6 8h3.1M11.3 8h3.1");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.4");
  path.setAttribute("stroke-linecap", "round");
  svg.append(circle, path);
  return svg;
}

function planeGlyph(axis) {
  const svg = svgEl("svg");
  svg.setAttribute("class", `glyph axis-${axis}`);
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M1.8 8 8 4.2 14.2 8 8 11.8Z");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.4");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

function featureGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph feature");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M3.2 11.4 8 13.4l4.8-2V6.6L8 4.6 3.2 6.6zM3.2 6.6 8 8.6l4.8-2M8 8.6v4.8");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.3");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

function booleanFeatureGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph feature");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const a = svgEl("rect");
  a.setAttribute("x", "2.1");
  a.setAttribute("y", "3.4");
  a.setAttribute("width", "7.4");
  a.setAttribute("height", "7.4");
  a.setAttribute("rx", "1.1");
  a.setAttribute("fill", "none");
  a.setAttribute("stroke", "currentColor");
  a.setAttribute("stroke-width", "1.3");
  const b = svgEl("rect");
  b.setAttribute("x", "6.5");
  b.setAttribute("y", "5.2");
  b.setAttribute("width", "7.4");
  b.setAttribute("height", "7.4");
  b.setAttribute("rx", "1.1");
  b.setAttribute("fill", "none");
  b.setAttribute("stroke", "currentColor");
  b.setAttribute("stroke-width", "1.3");
  svg.append(a, b);
  return svg;
}

function mirrorFeatureGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph feature");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const axis = svgEl("path");
  axis.setAttribute("d", "M8 1.8v12.4");
  axis.setAttribute("fill", "none");
  axis.setAttribute("stroke", "currentColor");
  axis.setAttribute("stroke-width", "1.3");
  axis.setAttribute("stroke-linecap", "round");
  axis.setAttribute("stroke-dasharray", "1.6 1.4");
  const left = svgEl("path");
  left.setAttribute("d", "M6 4.2 2.2 11.8H6z");
  left.setAttribute("fill", "none");
  left.setAttribute("stroke", "currentColor");
  left.setAttribute("stroke-width", "1.3");
  left.setAttribute("stroke-linejoin", "round");
  const right = svgEl("path");
  right.setAttribute("d", "M10 4.2l3.8 7.6H10z");
  right.setAttribute("fill", "currentColor");
  right.setAttribute("stroke", "currentColor");
  right.setAttribute("stroke-width", "1.3");
  right.setAttribute("stroke-linejoin", "round");
  svg.append(axis, left, right);
  return svg;
}

function planeFeatureGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph feature");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M1.8 8 8 4.2 14.2 8 8 11.8Z");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.4");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

function sketchGlyph() {
  const svg = svgEl("svg");
  svg.setAttribute("class", "glyph");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = svgEl("path");
  path.setAttribute("d", "M2.2 11.6c2.4-5 4.2-7.4 6.4-7.4 2.5 0 3.1 2.8 5.2 2.8");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.4");
  path.setAttribute("stroke-linecap", "round");
  svg.append(path);
  return svg;
}

function sketchPreview(part) {
  const commands = (part.loops || []).map(pathFromLoop).filter(Boolean);
  const viewBox = sketchViewBox(part, false);
  if (!commands.length || !viewBox) return null;
  const svg = svgEl("svg");
  svg.setAttribute("class", "preview");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", viewBox);
  const group = svgEl("g");
  group.setAttribute("transform", "scale(1 -1)");
  const path = svgEl("path");
  path.setAttribute("class", "profile");
  path.setAttribute("d", commands.join(" "));
  const handles = svgEl("g");
  handles.setAttribute("class", "edit-handles");
  group.append(path, handles);
  svg.append(group);
  return svg;
}

function ensureSketchPreview(node) {
  const sketch = node.querySelector(":scope > .branch .sketch");
  if (!sketch || sketch.dataset.ready === "1") return;
  sketch.dataset.ready = "1";
  const mesh = meshes.find((item) => item.userData.treeKey === node.dataset.partId);
  if (!mesh) return;
  const preview = sketchPreview(mesh.userData.part);
  if (preview) sketch.append(preview);
}

function selectionKeySet() {
  const keys = new Set(objectSelection.map((item) => item.key));
  const key = selectionKey();
  if (key) keys.add(key);
  return keys;
}

function syncTreeSelection(key, { reveal = false } = {}) {
  const keys = selectionKeySet();
  if (key) keys.add(key);
  for (const node of treeBody.querySelectorAll(".node")) {
    node.setAttribute("aria-selected", keys.has(node.dataset.partId) ? "true" : "false");
  }
  const revealKey = key || (objectSelection.length === 1 ? objectSelection[0].key : null);
  if (!reveal || !revealKey) return;
  const row = treeBody.querySelector(`.node[data-part-id="${CSS.escape(revealKey)}"] > .row`);
  if (row) row.scrollIntoView({ block: "nearest" });
}

function appendDesignLeaf({ key, kind, axis, name, title, glyph, selectedKeys, bare = false, value = "", variableId = "", hidden = false }) {
  const node = document.createElement("div");
  node.className = bare ? "node bare" : "node";
  if (kind === "feature") node.classList.add("feature");
  if (hidden) node.classList.add("is-hidden");
  if ((kind === "sketch" || kind === "feature") && itemIsRolled(kind, key)) node.classList.add("rolled");
  node.setAttribute("role", "treeitem");
  node.dataset.partId = key;
  node.dataset.kind = kind;
  node.dataset.partName = name;
  if (axis) node.dataset.axis = axis;
  if (variableId) node.dataset.variableId = variableId;
  node.setAttribute("aria-selected", selectedKeys.has(key) ? "true" : "false");
  const row = document.createElement("div");
  row.className = "row";
  const pad = document.createElement("span");
  pad.className = "pad";
  pad.setAttribute("aria-hidden", "true");
  const label = document.createElement("button");
  label.type = "button";
  label.className = "label";
  label.title = title || name;
  const nameText = document.createElement("span");
  nameText.textContent = name;
  if (glyph) label.append(glyph);
  label.append(nameText);
  if (value !== "") {
    const valueText = document.createElement("span");
    valueText.className = "value";
    valueText.textContent = value;
    label.append(valueText);
  }
  row.append(pad, label);
  node.append(row);
  treeBody.append(node);
}

function appendTreeHeading(text) {
  const heading = document.createElement("p");
  heading.className = "heading";
  heading.textContent = text;
  treeBody.append(heading);
}

function appendRollbackBar() {
  if (!rollbackRecord()) return;
  const bar = document.createElement("div");
  bar.className = "rollback";
  bar.setAttribute("aria-hidden", "true");
  treeBody.append(bar);
}

function rebuildTree() {
  const selectedKeys = selectionKeySet();
  treeBody.replaceChildren();
  appendDesignLeaf({
    key: ORIGIN_KEY,
    kind: "origin",
    name: "Origin",
    glyph: originGlyph(),
    selectedKeys,
    hidden: originHidden,
  });
  for (const plane of datumPlanes) {
    appendDesignLeaf({
      key: planeKey(plane.userData.axis),
      kind: "plane",
      axis: plane.userData.axis,
      name: plane.userData.name,
      glyph: planeGlyph(plane.userData.axis),
      selectedKeys,
      hidden: !!plane.userData.hiddenByUser,
    });
  }
  for (const variable of variableList()) {
    const source = variableSource(variable);
    const shown = formatVariableValue(variable.value);
    const live = source && source !== shown;
    const assignment = `$.${variable.name}=${source}`;
    appendDesignLeaf({
      key: `variable:${variable.id}`,
      kind: "variable",
      name: assignment,
      title: live ? `${assignment} (${shown})` : assignment,
      selectedKeys,
      bare: true,
      variableId: variable.id,
    });
  }
  ensureDesignOrder();
  normalizeRollback();
  const rolled = rollbackRecord();
  if (rolled && rolled.kind === "start") appendRollbackBar();
  for (const item of designOrder) {
    if (item.kind === "sketch") {
      const sketch = sketches.find((entry) => entry.id === item.id);
      if (!sketch) continue;
      const host = planeMeshByAxis(sketch.plane);
      appendDesignLeaf({
        key: sketch.id,
        kind: "sketch",
        name: sketch.name,
        title: host ? `${sketch.name} on ${host.userData.name}` : sketch.name,
        glyph: sketchGlyph(),
        selectedKeys,
        bare: true,
        hidden: !!sketch.hidden && !(sketchEditing && selectedSketch && selectedSketch.id === sketch.id),
      });
      if (rolled && rolled.kind === "sketch" && rolled.id === sketch.id) appendRollbackBar();
      continue;
    }
    if (item.kind !== "feature") continue;
    const feature = features.find((entry) => entry.id === item.id);
    if (!feature) continue;
    appendDesignLeaf({
      key: feature.id,
      kind: "feature",
      name: feature.name,
      title: featureTitle(feature),
      glyph: isPlaneFeature(feature) ? planeFeatureGlyph()
        : isBooleanFeature(feature) ? booleanFeatureGlyph()
        : isMirrorFeature(feature) ? mirrorFeatureGlyph()
        : featureGlyph(),
      selectedKeys,
      bare: true,
      hidden: !!feature.hidden,
    });
    if (rolled && rolled.kind === "feature" && rolled.id === feature.id) appendRollbackBar();
  }
  appendTreeHeading("Parts");
  if (!meshes.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No parts";
    treeBody.append(empty);
    markDesignSketching();
    return;
  }
  for (const mesh of meshes) {
    const part = mesh.userData.part;
    const key = mesh.userData.treeKey;
    const name = part.name || key;
    const open = expandedParts.has(key);
    const node = document.createElement("div");
    node.className = "node";
    node.setAttribute("role", "treeitem");
    node.dataset.partId = key;
    node.dataset.kind = "part";
    node.dataset.partName = name;
    node.setAttribute("aria-expanded", open ? "true" : "false");
    node.setAttribute("aria-selected", selectedKeys.has(key) ? "true" : "false");
    if (!mesh.visible) node.classList.add("is-hidden");
    if (editingKey === key) node.classList.add("sketching");

    const row = document.createElement("div");
    row.className = "row";
    const twist = document.createElement("button");
    twist.type = "button";
    twist.className = "twist";
    twist.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${name}`);
    twist.append(chevronIcon());
    const label = document.createElement("button");
    label.type = "button";
    label.className = "label";
    label.title = name;
    const nameText = document.createElement("span");
    nameText.textContent = name;
    label.append(partGlyph(), nameText);

    const branch = document.createElement("div");
    branch.className = "branch";
    branch.hidden = !open;
    const sketch = document.createElement("div");
    sketch.className = "sketch";
    sketch.tabIndex = 0;
    sketch.setAttribute("role", "button");
    sketch.setAttribute("aria-label", `Sketch of ${name}`);
    const sketchLabel = document.createElement("span");
    sketchLabel.className = "sketch-label";
    const sketchText = document.createElement("span");
    sketchText.textContent = "Sketch";
    sketchLabel.append(sketchGlyph(), sketchText);
    sketch.append(sketchLabel);
    branch.append(sketch);
    row.append(twist, label);
    node.append(row, branch);
    if (open) ensureSketchPreview(node);
    treeBody.append(node);
  }
  markDesignSketching();
}

treeBody.addEventListener("click", (event) => {
  const node = event.target.closest(".node");
  if (!node || !treeBody.contains(node)) return;
  const key = node.dataset.partId;
  if (node.dataset.kind === "variable") {
    if (!event.target.closest(".label")) return;
    const variable = variableById(node.dataset.variableId);
    if (variable) editVariable(variable);
    return;
  }
  if (node.dataset.kind === "plane" || node.dataset.kind === "sketch" || node.dataset.kind === "origin" || node.dataset.kind === "feature" || node.dataset.kind === "part") {
    if (!event.target.closest(".label")) return;
    if (planeSession && takePlaneSessionTreePick(node)) return;
    if (booleanSession && takeBooleanSessionTreePick(node)) return;
    if (mirrorSession && takeMirrorSessionTreePick(node)) return;
    if (node.dataset.kind === "origin") selectOrigin({ reveal: false });
    else if (node.dataset.kind === "plane") choosePlane(node.dataset.axis, { reveal: false });
    else if (node.dataset.kind === "feature") {
      const feature = features.find((item) => item.id === key);
      if (feature) selectFeature(feature, { reveal: false });
    } else if (node.dataset.kind === "part") {
      const mesh = meshes.find((item) => item.userData.treeKey === key);
      if (mesh) selectMesh(mesh, { reveal: false });
    } else if (!sketchArm) {
      const sketch = sketches.find((item) => item.id === key);
      if (sketch) selectSketch(sketch, { reveal: false });
    }
    return;
  }
  if (event.target.closest(".twist")) {
    const open = !expandedParts.has(key);
    if (open) expandedParts.add(key);
    else expandedParts.delete(key);
    node.setAttribute("aria-expanded", open ? "true" : "false");
    const branch = node.querySelector(":scope > .branch");
    if (open) ensureSketchPreview(node);
    if (branch) branch.hidden = !open;
    const twist = node.querySelector(":scope > .row .twist");
    if (twist) twist.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${node.dataset.partName}`);
    return;
  }
  if (event.target.closest(".sketch-node, .sketch-control")) return;
  if (!event.target.closest(".label, .sketch")) return;
  const mesh = meshes.find((item) => item.userData.treeKey === key);
  if (mesh) selectMesh(mesh, { reveal: false });
});

treeBody.addEventListener("contextmenu", (event) => {
  const node = event.target.closest(".node");
  if (!node || !treeBody.contains(node)) {
    if (!treeBody.contains(event.target) && event.target !== treeBody) return;
    event.preventDefault();
    menu.replaceChildren(treeRollItem("origin", ORIGIN_KEY));
    placeMenu(event.clientX, event.clientY);
    return;
  }
  event.preventDefault();
  const kind = node.dataset.kind;
  const key = node.dataset.partId;
  if (kind === "feature") {
    const feature = features.find((item) => item.id === key);
    if (!feature) return;
    selectFeature(feature, { reveal: false });
    menu.replaceChildren(
      menuItem("Edit", () => beginFeatureEdit(feature)),
      menuItem(feature.hidden ? "Show" : "Hide", () => setFeatureVisible(feature, !!feature.hidden)),
      treeRollItem("feature", key),
      menuItem("Rename", () => renameFeature(feature)),
      menuItem("Delete", () => deleteFeature(feature), "danger"),
    );
    placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "variable") {
    const variable = variableById(node.dataset.variableId);
    if (!variable) return;
    menu.replaceChildren(
      menuItem("Edit", () => editVariable(variable)),
      treeRollItem("variable", key),
      menuItem("Delete", () => deleteVariable(variable), "danger"),
    );
    placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "origin") {
    selectOrigin({ reveal: false });
    menu.replaceChildren(
      menuItem("Edit", lookAtOrigin),
      menuItem(originHidden ? "Show" : "Hide", () => {
        originHidden = !originHidden;
        originGroup.visible = mode === "3d" && !originHidden;
        rebuildTree();
      }),
      treeRollItem("origin", key),
    );
    placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "plane") {
    const plane = planeMeshByAxis(node.dataset.axis);
    if (!plane) return;
    selectPlane(plane, { reveal: false });
    const focus = plane.userData.origin ? plane.userData.origin.clone() : plane.getWorldPosition(new THREE.Vector3());
    const items = [
      menuItem("Edit", () => lookNormalTo(plane, new THREE.Vector3(0, 0, 1), focus)),
    ];
    if (plane.userData.planeFeatureId) {
      const feature = featureById(plane.userData.planeFeatureId);
      if (feature) {
        items.push(
          menuItem("Edit", () => beginPlaneEdit(feature)),
          menuItem(feature.hidden ? "Show" : "Hide", () => setFeatureVisible(feature, !!feature.hidden)),
          menuItem("Rename", () => renameFeature(feature)),
          menuItem("Delete", () => deleteFeature(feature), "danger"),
        );
      }
    } else if (!plane.userData.featurePlane) {
      items.push(menuItem(plane.visible ? "Hide" : "Show", () => setDatumVisible(plane, !plane.visible)));
    }
    items.push(treeRollItem("plane", key, node.dataset.axis));
    menu.replaceChildren(...items);
    placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "part") {
    const mesh = meshes.find((item) => item.userData.treeKey === key);
    if (!mesh) return;
    selectMesh(mesh, { reveal: false });
    const feature = mesh.userData.featureId ? featureById(mesh.userData.featureId) : null;
    menu.replaceChildren(
      menuItem("Edit", () => {
        if (feature) beginFeatureEdit(feature);
        else beginSketchEdit(mesh);
      }),
      menuItem(mesh.visible ? "Hide" : "Show", () => {
        historyNote();
        setPartVisible(mesh, !mesh.visible);
      }),
      treeRollItem("part", key),
      menuItem("Rename", () => renamePart(mesh)),
      menuItem("Delete", () => deletePart(mesh), "danger"),
    );
    placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind !== "sketch" || sketchArm) return;
  const sketch = sketches.find((item) => item.id === key);
  if (!sketch) return;
  selectSketch(sketch, { reveal: false });
  menu.replaceChildren(
    menuItem("Edit", () => editSketch(sketch, { reveal: false })),
    menuItem(sketch.hidden ? "Show" : "Hide", () => setSketchVisible(sketch, !!sketch.hidden)),
    treeRollItem("sketch", key),
    menuItem("Rename", () => renameSketch(sketch)),
    menuItem("Delete", () => deleteSketch(sketch), "danger"),
  );
  placeMenu(event.clientX, event.clientY);
});

treeBody.addEventListener("dblclick", (event) => {
  const featureNode = event.target.closest(".node[data-kind='feature']");
  if (featureNode && treeBody.contains(featureNode)) {
    event.preventDefault();
    const feature = features.find((item) => item.id === featureNode.dataset.partId);
    if (feature) beginFeatureEdit(feature);
    return;
  }
  const sketchNode = event.target.closest(".node[data-kind='sketch']");
  if (sketchNode && treeBody.contains(sketchNode)) {
    event.preventDefault();
    const sketch = sketches.find((item) => item.id === sketchNode.dataset.partId);
    if (sketch) editSketch(sketch, { reveal: false });
    return;
  }
  const sketch = event.target.closest(".sketch");
  if (!sketch || !treeBody.contains(sketch)) return;
  event.preventDefault();
  const node = sketch.closest(".node");
  const mesh = node && meshes.find((item) => item.userData.treeKey === node.dataset.partId);
  if (!mesh) return;
  if (mesh.userData.featureId) {
    const feature = featureById(mesh.userData.featureId);
    if (feature) beginFeatureEdit(feature);
    return;
  }
  beginSketchEdit(mesh);
});

// A sketch edit draws the profile in the 3D view. One node sits on each
// profile corner, and a control handle sits on each Bézier control and arc
// center. Dragging writes the curves, then the solid is rebuilt from a fresh
// sampling of those curves. The part keeps its own color; the sketch is blue.
function sketchBounds(part) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (point) => {
    if (!point || point.length < 2) return;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  };
  for (const loop of part.loops || []) {
    const curves = loop.curves || [];
    if (!curves.length) {
      for (const point of loop.points || []) add(point);
      continue;
    }
    for (const curve of curves) {
      add(curveStart(curve));
      add(curveEnd(curve));
      if (curve.center) add(curve.center);
      for (const point of curve.points || []) add(point);
    }
  }
  if (!Number.isFinite(minX)) return null;
  return { minX, minY, w: Math.max(maxX - minX, 1e-3), h: Math.max(maxY - minY, 1e-3) };
}

function sketchViewBox(part, editing) {
  const bounds = sketchBounds(part);
  if (!bounds) return null;
  const pad = Math.max(bounds.w, bounds.h, 1) * (editing ? 0.22 : 0.08);
  const x = bounds.minX - pad;
  const y = -(bounds.minY + bounds.h + pad);
  const w = bounds.w + pad * 2;
  const h = bounds.h + pad * 2;
  return `${x} ${y} ${w} ${h}`;
}

function pointOf(link) {
  if (link.kind === "point") return link.loop.points[link.index];
  if (link.kind === "bezier") return link.curve.points[link.index];
  return link.curve[link.kind];
}

function collectSketchPoints(part) {
  const nodes = [];
  const controls = [];
  const byKey = new Map();
  const nodeAt = (point, link) => {
    if (!point) return;
    const key = `${Number(point[0]).toFixed(3)},${Number(point[1]).toFixed(3)}`;
    let node = byKey.get(key);
    if (!node) {
      node = { x: point[0], y: point[1], links: [] };
      byKey.set(key, node);
      nodes.push(node);
    }
    node.links.push(link);
  };
  for (const loop of part.loops || []) {
    const curves = loop.curves || [];
    if (!curves.length) {
      (loop.points || []).forEach((point, index) => nodeAt(point, { kind: "point", loop, index }));
      continue;
    }
    for (const curve of curves) {
      if (curve.type === "bezier" && curve.points && curve.points.length >= 2) {
        nodeAt(curve.points[0], { kind: "bezier", curve, index: 0 });
        nodeAt(curve.points[curve.points.length - 1], {
          kind: "bezier",
          curve,
          index: curve.points.length - 1,
        });
        for (let i = 1; i < curve.points.length - 1; i++) {
          controls.push({ kind: "bezier", curve, index: i });
        }
      } else if (curve.start || curve.end) {
        if (curve.start) nodeAt(curve.start, { kind: "start", curve });
        if (curve.end) nodeAt(curve.end, { kind: "end", curve });
        if ((curve.type === "arc" || curve.type === "ellipse") && curve.center) {
          controls.push({ kind: "center", curve });
        }
      }
    }
  }
  return { nodes, controls };
}

function arcSweep(curve) {
  const cx = curve.center[0];
  const cy = curve.center[1];
  const a0 = Math.atan2(curve.start[1] - cy, curve.start[0] - cx);
  const a1 = Math.atan2(curve.end[1] - cy, curve.end[0] - cx);
  let sweep = curve.clockwise ? a0 - a1 : a1 - a0;
  sweep = ((sweep % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  if (sweep < 1e-6) sweep = Math.PI * 2;
  return { a0, sweep };
}

function refreshArcLarge(curve) {
  if (!curve.center || !curve.start || !curve.end) return;
  curve.large = arcSweep(curve).sweep > Math.PI + 1e-4;
}

function refitArcKeepingBulge(curve) {
  if (curve.type !== "arc" || !curve.center || !curve.start || !curve.end) return;
  const x1 = curve.start[0];
  const y1 = curve.start[1];
  const x2 = curve.end[0];
  const y2 = curve.end[1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const chord = Math.hypot(dx, dy);
  if (chord < 1e-6) return;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const px = -dy / chord;
  const py = dx / chord;
  const signed = (curve.center[0] - mx) * px + (curve.center[1] - my) * py;
  curve.center[0] = mx + px * signed;
  curve.center[1] = my + py * signed;
  curve.radius = Math.hypot(chord / 2, signed);
  refreshArcLarge(curve);
}

function moveNode(node, x, y) {
  const arcs = new Set();
  for (const link of node.links) {
    const point = pointOf(link);
    if (!point) continue;
    point[0] = x;
    point[1] = y;
    if (link.curve && link.curve.type === "arc") arcs.add(link.curve);
  }
  node.x = x;
  node.y = y;
  for (const curve of arcs) refitArcKeepingBulge(curve);
}

function moveArcCenter(curve, x, y, nodes) {
  const dx = x - curve.center[0];
  const dy = y - curve.center[1];
  if (!dx && !dy) return;
  curve.center[0] = x;
  curve.center[1] = y;
  const seen = new Set();
  const others = new Set();
  for (const end of ["start", "end"]) {
    const node = nodes.find((item) => item.links.some((link) => pointOf(link) === curve[end]));
    if (!node || seen.has(node)) continue;
    seen.add(node);
    for (const link of node.links) {
      const point = pointOf(link);
      if (!point) continue;
      point[0] += dx;
      point[1] += dy;
      if (link.curve && link.curve !== curve && link.curve.type === "arc") others.add(link.curve);
    }
    node.x += dx;
    node.y += dy;
  }
  for (const other of others) refitArcKeepingBulge(other);
}

function moveControl(control, x, y, nodes) {
  if (control.kind === "bezier") {
    const point = control.curve.points[control.index];
    point[0] = x;
    point[1] = y;
    return;
  }
  if (control.kind === "center") moveArcCenter(control.curve, x, y, nodes);
}

function leaderEnds(control) {
  if (control.kind === "center") {
    return [
      [control.curve.center, control.curve.start],
      [control.curve.center, control.curve.end],
    ];
  }
  const points = control.curve.points;
  const here = points[control.index];
  if (points.length === 3) return [[points[0], here], [points[points.length - 1], here]];
  const anchor = control.index < points.length / 2 ? points[0] : points[points.length - 1];
  return [[anchor, here]];
}

function mountSketchHandles(svg, part) {
  const group = svg.querySelector(".edit-handles");
  if (!group) return null;
  group.replaceChildren();
  const model = collectSketchPoints(part);
  model.controls.forEach((control, index) => {
    control.leaders = leaderEnds(control).map(() => {
      const line = svgEl("line");
      line.setAttribute("class", "leader");
      group.append(line);
      return line;
    });
    const dot = svgEl("circle");
    dot.setAttribute("class", "sketch-control");
    dot.setAttribute("role", "button");
    dot.setAttribute("aria-label", "Control handle");
    dot.dataset.index = String(index);
    group.append(dot);
    control.el = dot;
  });
  model.nodes.forEach((node, index) => {
    const dot = svgEl("circle");
    dot.setAttribute("class", "sketch-node");
    dot.setAttribute("role", "button");
    dot.setAttribute("aria-label", "Node");
    dot.dataset.index = String(index);
    group.append(dot);
    node.el = dot;
  });
  svg.__sketchModel = model;
  return model;
}

function paintSketchProfile(svg, part) {
  const path = svg.querySelector(".profile");
  if (!path) return;
  const commands = (part.loops || []).map(pathFromLoop).filter(Boolean);
  path.setAttribute("d", commands.join(" "));
}

function sampleBezier(points) {
  if (!points || points.length < 2) return [];
  const steps = Math.max(8, (points.length - 1) * 6);
  const sampled = [];
  for (let i = 0; i <= steps; i++) sampled.push(bezierPoint(points, i / steps));
  sampled[0] = [points[0][0], points[0][1]];
  sampled[sampled.length - 1] = [points[points.length - 1][0], points[points.length - 1][1]];
  return sampled;
}

function sampleArc(curve) {
  const start = curve.start;
  const end = curve.end;
  if (!start || !end || !curve.center || !(curve.radius > 0)) {
    return start && end ? [[start[0], start[1]], [end[0], end[1]]] : [];
  }
  const { a0, sweep } = arcSweep(curve);
  const signed = curve.clockwise ? -sweep : sweep;
  const steps = Math.max(2, Math.ceil(Math.abs(signed) / (Math.PI / 18)));
  const cx = curve.center[0];
  const cy = curve.center[1];
  const radius = curve.radius;
  const sampled = [];
  for (let i = 0; i <= steps; i++) {
    const angle = a0 + signed * (i / steps);
    sampled.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
  }
  sampled[0] = [start[0], start[1]];
  sampled[sampled.length - 1] = [end[0], end[1]];
  return sampled;
}

function loopPolyline(loop) {
  const curves = loop.curves || [];
  if (!curves.length) return (loop.points || []).map((point) => [point[0], point[1]]);
  const points = [];
  const same = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4;
  for (const curve of curves) {
    let segment = [];
    if (curve.type === "line" && curve.start && curve.end) {
      segment = [[curve.start[0], curve.start[1]], [curve.end[0], curve.end[1]]];
    } else if (curve.type === "arc") segment = sampleArc(curve);
    else if (curve.type === "bezier") segment = sampleBezier(curve.points);
    else {
      const start = curveStart(curve);
      const end = curveEnd(curve);
      if (start && end) segment = [[start[0], start[1]], [end[0], end[1]]];
    }
    if (!segment.length) continue;
    if (points.length && same(points[points.length - 1], segment[0])) segment = segment.slice(1);
    for (const point of segment) points.push(point);
  }
  if (points.length > 2 && !same(points[0], points[points.length - 1])) {
    points.push([points[0][0], points[0][1]]);
  }
  return points;
}

function sampleLoopPoints(loop) {
  if (!(loop.curves || []).length) return;
  const points = loopPolyline(loop);
  if (points.length >= 3) loop.points = points;
}

function rebuildPartGeometry(mesh) {
  if (!mesh || mesh.userData.meshSolid) return;
  const part = mesh.userData.part;
  if (!part) return;
  for (const loop of part.loops || []) sampleLoopPoints(loop);
  let geometry;
  try {
    const shape = shapeFromPart(part);
    if (!shape) return;
    geometry = new THREE.ExtrudeGeometry(shape, {
      depth: part.thickness,
      bevelEnabled: false,
    });
  } catch (error) {
    console.error(error);
    return;
  }
  const previous = mesh.geometry;
  mesh.geometry = geometry;
  previous.dispose();
  attachPartEdges(mesh);
}

function scheduleSketchMesh(mesh) {
  if (sketchMeshFrame) return;
  sketchMeshFrame = requestAnimationFrame(() => {
    sketchMeshFrame = 0;
    if (editingKey === mesh.userData.treeKey) rebuildPartGeometry(mesh);
  });
}

function refreshTreeSketch(mesh) {
  const node = treeBody.querySelector(`.node[data-part-id="${CSS.escape(mesh.userData.treeKey)}"]`);
  const svg = node && node.querySelector(".preview");
  if (!svg) return;
  paintSketchProfile(svg, mesh.userData.part);
  const viewBox = sketchViewBox(mesh.userData.part, false);
  if (viewBox) svg.setAttribute("viewBox", viewBox);
}

function sketchFaceZ(mesh) {
  const thickness = Number(mesh.userData.part.thickness) || 0;
  sketchOrigin.set(0, 0, 0).applyMatrix4(mesh.matrixWorld);
  sketchCap.set(0, 0, thickness).applyMatrix4(mesh.matrixWorld);
  return camera.position.distanceToSquared(sketchCap) < camera.position.distanceToSquared(sketchOrigin)
    ? thickness
    : 0;
}

function projectSketchPoint(mesh, u, v, z, width, height) {
  sketchWorld.set(u, v, z).applyMatrix4(mesh.matrixWorld);
  sketchCam.copy(sketchWorld).applyMatrix4(viewCamera().matrixWorldInverse);
  if (sketchCam.z > -0.05) return null;
  sketchCam.copy(sketchWorld).project(viewCamera());
  if (!Number.isFinite(sketchCam.x) || !Number.isFinite(sketchCam.y)) return null;
  return {
    x: (sketchCam.x * 0.5 + 0.5) * width,
    y: (-sketchCam.y * 0.5 + 0.5) * height,
  };
}

function placeSketchDot(el, mesh, u, v, z, width, height, radius) {
  const at = projectSketchPoint(mesh, u, v, z, width, height);
  if (!at) {
    el.setAttribute("visibility", "hidden");
    return;
  }
  el.setAttribute("visibility", "visible");
  el.setAttribute("cx", at.x);
  el.setAttribute("cy", at.y);
  el.setAttribute("r", radius);
}

function layoutSketchOverlay() {
  const mesh = editingMesh();
  if (!mesh || mode === "svg") {
    setSketchOverlayHidden(true);
    return;
  }
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (width < 2 || height < 2) return;
  mesh.updateWorldMatrix(true, false);
  setSketchOverlayHidden(false);
  sketchOverlay.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const z = sketchFaceZ(mesh);
  const commands = [];
  for (const loop of mesh.userData.part.loops || []) {
    let pen = false;
    for (const point of loopPolyline(loop)) {
      const at = projectSketchPoint(mesh, point[0], point[1], z, width, height);
      if (!at) {
        pen = false;
        continue;
      }
      commands.push(`${pen ? "L" : "M"}${at.x.toFixed(2)} ${at.y.toFixed(2)}`);
      pen = true;
    }
  }
  const path = sketchOverlay.querySelector(".profile");
  if (path) path.setAttribute("d", commands.join(" "));
  const model = sketchOverlay.__sketchModel;
  if (!model) return;
  for (const control of model.controls) {
    const at = control.kind === "center" ? control.curve.center : control.curve.points[control.index];
    placeSketchDot(control.el, mesh, at[0], at[1], z, width, height, 3.75);
    const ends = leaderEnds(control);
    control.leaders.forEach((line, index) => {
      const pair = ends[index];
      const a = pair && pair[0] && projectSketchPoint(mesh, pair[0][0], pair[0][1], z, width, height);
      const b = pair && pair[1] && projectSketchPoint(mesh, pair[1][0], pair[1][1], z, width, height);
      if (!a || !b) {
        line.setAttribute("visibility", "hidden");
        return;
      }
      line.setAttribute("visibility", "visible");
      line.setAttribute("x1", a.x);
      line.setAttribute("y1", a.y);
      line.setAttribute("x2", b.x);
      line.setAttribute("y2", b.y);
    });
  }
  const chosen = new Set(sketchNodeSelection);
  model.nodes.forEach((node, index) => {
    placeSketchDot(node.el, mesh, node.x, node.y, z, width, height, 4.5);
    if (node.el) node.el.classList.toggle("selected", chosen.has(index));
  });
}

function clearSketchOverlay() {
  setSketchOverlayHidden(true);
  sketchOverlay.__sketchModel = null;
  const handles = sketchOverlay.querySelector(".edit-handles");
  if (handles) handles.replaceChildren();
  const path = sketchOverlay.querySelector(".profile");
  if (path) path.setAttribute("d", "");
}

function markSketching(key) {
  for (const node of treeBody.querySelectorAll(".node.sketching")) node.classList.remove("sketching");
  if (!key) return;
  const node = treeBody.querySelector(`.node[data-part-id="${CSS.escape(key)}"]`);
  if (node) node.classList.add("sketching");
}

function markDesignSketching() {
  for (const node of treeBody.querySelectorAll(".node[data-kind='sketch']")) {
    node.classList.toggle("sketching", !!(sketchEditing && selectedSketch && node.dataset.partId === selectedSketch.id));
  }
}

function commitSketchGeometry(mesh) {
  if (sketchMeshFrame) {
    cancelAnimationFrame(sketchMeshFrame);
    sketchMeshFrame = 0;
  }
  rebuildPartGeometry(mesh);
  refreshTreeSketch(mesh);
  layoutSheet();
  if (mode === "sheet") applyLayout();
  if (editingKey === mesh.userData.treeKey) layoutSketchOverlay();
  if (svgSheet.querySelector(".part")) rebuildSvg({ fit: false, quiet: true });
}

function beginSketchEdit(mesh) {
  sketchNodeSelection = [];
  const key = mesh.userData.treeKey;
  if (editingKey === key) return;
  exitSketchEdit();
  if (mode === "svg") setMode("3d");
  editingKey = key;
  if (selected !== mesh) selectMesh(mesh, { reveal: false });
  else paintPartHighlight();
  const node = treeBody.querySelector(`.node[data-part-id="${CSS.escape(key)}"]`);
  if (node && !expandedParts.has(key)) {
    expandedParts.add(key);
    node.setAttribute("aria-expanded", "true");
    const branch = node.querySelector(":scope > .branch");
    if (branch) branch.hidden = false;
    const twist = node.querySelector(":scope > .row .twist");
    if (twist) twist.setAttribute("aria-label", `Collapse ${node.dataset.partName}`);
  }
  if (node) ensureSketchPreview(node);
  markSketching(key);
  if (!mountSketchHandles(sketchOverlay, mesh.userData.part)) {
    editingKey = null;
    markSketching(null);
    paintPartHighlight();
    return;
  }
  layoutSketchOverlay();
}

function exitSketchEdit() {
  const drag = sketchDrag;
  sketchDrag = null;
  if (sketchMeshFrame) {
    cancelAnimationFrame(sketchMeshFrame);
    sketchMeshFrame = 0;
  }
  if (drag && drag.handle && drag.handle.hasPointerCapture(drag.pointerId)) {
    drag.handle.releasePointerCapture(drag.pointerId);
  }
  if (drag && drag.mesh) commitSketchGeometry(drag.mesh);
  const mesh = editingMesh();
  editingKey = null;
  sketchNodeSelection = [];
  clearSketchOverlay();
  markSketching(null);
  if (mesh) refreshTreeSketch(mesh);
  if (selected) paintPartHighlight();
  if (drag) historyClose();
}

function eventToSketchPoint(event, mesh) {
  mesh.updateWorldMatrix(true, false);
  const z = sketchFaceZ(mesh);
  sketchNormal.set(0, 0, 1).transformDirection(mesh.matrixWorld);
  sketchOrigin.set(0, 0, z).applyMatrix4(mesh.matrixWorld);
  sketchPlane.setFromNormalAndCoplanarPoint(sketchNormal, sketchOrigin);
  const hit = pointerOnPlane(event, sketchPlane, sketchHit);
  if (!hit) return null;
  mesh.worldToLocal(hit);
  if (!Number.isFinite(hit.x) || !Number.isFinite(hit.y)) return null;
  return [hit.x, hit.y];
}

function beginSketchHandleDrag(handle, event) {
  const svg = handle.ownerSVGElement;
  const model = svg && svg.__sketchModel;
  const mesh = meshes.find((item) => item.userData.treeKey === editingKey);
  if (!model || !mesh) return;
  closeMenu();
  const index = Number(handle.dataset.index);
  const kind = handle.classList.contains("sketch-node") ? "node" : "control";
  const grab = eventToSketchPoint(event, mesh);
  const group = kind === "node" && sketchNodeSelection.includes(index) && sketchNodeSelection.length > 1
    ? sketchNodeSelection.map((nodeIndex) => {
      const node = model.nodes[nodeIndex];
      return node ? { index: nodeIndex, x: node.x, y: node.y } : null;
    }).filter(Boolean)
    : null;
  sketchDrag = {
    kind,
    index,
    pointerId: event.pointerId,
    svg,
    mesh,
    handle,
    grab,
    group,
  };
  handle.setAttribute("data-dragging", "true");
  handle.setPointerCapture(event.pointerId);
  historyOpen();
}

function onSketchPointerMove(event) {
  const drag = sketchDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const point = eventToSketchPoint(event, drag.mesh);
  if (!point) return;
  const model = drag.svg.__sketchModel;
  if (!model) return;
  if (drag.kind === "node" && drag.group && drag.grab) {
    const dx = point[0] - drag.grab[0];
    const dy = point[1] - drag.grab[1];
    for (const item of drag.group) {
      const node = model.nodes[item.index];
      if (node) moveNode(node, item.x + dx, item.y + dy);
    }
  } else if (drag.kind === "node") moveNode(model.nodes[drag.index], point[0], point[1]);
  else moveControl(model.controls[drag.index], point[0], point[1], model.nodes);
  refreshTreeSketch(drag.mesh);
  layoutSketchOverlay();
  scheduleSketchMesh(drag.mesh);
}

function endSketchPointer(event) {
  const drag = sketchDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  sketchDrag = null;
  if (drag.handle) {
    drag.handle.removeAttribute("data-dragging");
    if (drag.handle.hasPointerCapture(event.pointerId)) drag.handle.releasePointerCapture(event.pointerId);
  }
  try {
    commitSketchGeometry(drag.mesh);
  } finally {
    historyClose();
  }
}

// A sketch spline is a cubic through the clicked points. Each knot has two
// control arms: construction lines from the knot to handle points. Those
// points are the Bézier controls. A new spline seeds the arms from a
// curvature-continuous solve, then the arms stay as sketch geometry.
// Tangent lock is collinear plus equal on the two arms, so they stay on one
// line and the same length. Unlocking removes those relations and each arm
// moves alone. Angles, lengths, and point constraints can then fully define
// the curve.
function dedupePoints(points, closed) {
  const clean = [];
  for (const point of points || []) {
    if (!point) continue;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = clean[clean.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) <= 1e-5) continue;
    clean.push(point.length === 2 && point[0] === x && point[1] === y ? point : [x, y]);
  }
  if (closed && clean.length > 1) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-5) clean.pop();
  }
  return clean;
}

function keepSplinePoints(points, closed, handles) {
  const kept = [];
  const keptHandles = [];
  for (let i = 0; i < (points || []).length; i++) {
    const point = points[i];
    if (!point) continue;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = kept[kept.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) <= 1e-5) continue;
    kept.push([x, y]);
    keptHandles.push(copyHandle(handles && handles[i]));
  }
  if (closed && kept.length > 1) {
    const first = kept[0];
    const last = kept[kept.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-5) {
      kept.pop();
      keptHandles.pop();
    }
  }
  return { points: kept, handles: keptHandles };
}

function solveTridiagonal(lower, diag, upper, rhs) {
  const n = diag.length;
  const cp = new Array(n);
  const dp = new Array(n);
  if (Math.abs(diag[0]) < 1e-12) return null;
  cp[0] = upper[0] / diag[0];
  dp[0] = [rhs[0][0] / diag[0], rhs[0][1] / diag[0]];
  for (let i = 1; i < n; i++) {
    const denom = diag[i] - lower[i] * cp[i - 1];
    if (Math.abs(denom) < 1e-12) return null;
    cp[i] = upper[i] / denom;
    dp[i] = [
      (rhs[i][0] - lower[i] * dp[i - 1][0]) / denom,
      (rhs[i][1] - lower[i] * dp[i - 1][1]) / denom,
    ];
  }
  const solved = new Array(n);
  solved[n - 1] = dp[n - 1];
  for (let i = n - 2; i >= 0; i--) {
    solved[i] = [
      dp[i][0] - cp[i] * solved[i + 1][0],
      dp[i][1] - cp[i] * solved[i + 1][1],
    ];
  }
  return solved;
}

function solveDense(matrix, rhs) {
  const n = matrix.length;
  const rows = matrix.map((row, index) => [...row, rhs[index][0], rhs[index][1]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let best = Math.abs(rows[col][col]);
    for (let row = col + 1; row < n; row++) {
      const value = Math.abs(rows[row][col]);
      if (value > best) {
        best = value;
        pivot = row;
      }
    }
    if (best < 1e-12) return null;
    if (pivot !== col) {
      const swap = rows[col];
      rows[col] = rows[pivot];
      rows[pivot] = swap;
    }
    const div = rows[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = rows[row][col] / div;
      if (factor === 0) continue;
      for (let k = col; k < n + 2; k++) rows[row][k] -= factor * rows[col][k];
    }
  }
  const solved = new Array(n);
  for (let row = n - 1; row >= 0; row--) {
    let x = rows[row][n];
    let y = rows[row][n + 1];
    for (let k = row + 1; k < n; k++) {
      x -= rows[row][k] * solved[k][0];
      y -= rows[row][k] * solved[k][1];
    }
    const div = rows[row][row];
    if (Math.abs(div) < 1e-12) return null;
    solved[row] = [x / div, y / div];
  }
  return solved;
}

function chordScale(points, closed, index) {
  const n = points.length;
  let total = 0;
  let count = 0;
  const add = (a, b) => {
    const length = Math.hypot(points[b][0] - points[a][0], points[b][1] - points[a][1]);
    if (length <= 0) return;
    total += length;
    count += 1;
  };
  if (closed) {
    add((index + n - 1) % n, index);
    add(index, (index + 1) % n);
  } else {
    if (index > 0) add(index - 1, index);
    if (index < n - 1) add(index, index + 1);
  }
  return count ? total / count : 1;
}

function isSplitHandle(record) {
  return !!record && !Array.isArray(record) && record.locked === false;
}

function copyHandle(handle) {
  if (!handle) return null;
  if (Array.isArray(handle)) {
    if (handle.length < 2 || !Number.isFinite(Number(handle[0])) || !Number.isFinite(Number(handle[1]))) return null;
    return [Number(handle[0]), Number(handle[1])];
  }
  if (isSplitHandle(handle)) {
    const pos = Array.isArray(handle.pos) ? [Number(handle.pos[0]), Number(handle.pos[1])] : [0, 0];
    const neg = Array.isArray(handle.neg) ? [Number(handle.neg[0]), Number(handle.neg[1])] : [0, 0];
    if (pos.some((value) => !Number.isFinite(value)) || neg.some((value) => !Number.isFinite(value))) return null;
    return { locked: false, pos, neg };
  }
  return null;
}

function lockedHandleList(handles, count) {
  const list = new Array(count).fill(null);
  if (!handles) return list;
  for (let i = 0; i < count; i++) {
    if (Array.isArray(handles[i])) list[i] = handles[i];
  }
  return list;
}

function explicitHandlePair(record) {
  const handle = copyHandle(record);
  if (!handle) return null;
  if (Array.isArray(handle)) return { pos: handle, neg: [-handle[0], -handle[1]] };
  return { pos: handle.pos, neg: handle.neg };
}

function clampedTangent(points, closed, handles, index) {
  const offset = handles && handles[index];
  if (!Array.isArray(offset)) return null;
  const scale = chordScale(points, closed, index);
  if (scale < 1e-8) return null;
  return [3 * offset[0] / scale, 3 * offset[1] / scale];
}

function solveOpenTangents(points, handles) {
  const n = points.length - 1;
  if (n < 1) return null;
  const h = [];
  for (let i = 0; i < n; i++) {
    const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    if (length < 1e-5) return null;
    h.push(length);
  }
  const lower = new Array(n + 1).fill(0);
  const diag = new Array(n + 1).fill(0);
  const upper = new Array(n + 1).fill(0);
  const rhs = new Array(n + 1);
  const slope = (index) => [
    (points[index + 1][0] - points[index][0]) / h[index],
    (points[index + 1][1] - points[index][1]) / h[index],
  ];
  for (let i = 0; i <= n; i++) {
    const clamped = clampedTangent(points, false, handles, i);
    if (clamped) {
      diag[i] = 1;
      rhs[i] = clamped;
      continue;
    }
    if (i === 0) {
      diag[0] = 2;
      upper[0] = 1;
      const endSlope = slope(0);
      rhs[0] = [3 * endSlope[0], 3 * endSlope[1]];
      continue;
    }
    if (i === n) {
      lower[n] = 1;
      diag[n] = 2;
      const endSlope = slope(n - 1);
      rhs[n] = [3 * endSlope[0], 3 * endSlope[1]];
      continue;
    }
    const left = slope(i - 1);
    const right = slope(i);
    lower[i] = h[i];
    diag[i] = 2 * (h[i - 1] + h[i]);
    upper[i] = h[i - 1];
    rhs[i] = [
      3 * (h[i] * left[0] + h[i - 1] * right[0]),
      3 * (h[i] * left[1] + h[i - 1] * right[1]),
    ];
  }
  return solveTridiagonal(lower, diag, upper, rhs);
}

function solveClosedTangents(points, handles) {
  const n = points.length;
  if (n < 3) return null;
  const h = [];
  for (let i = 0; i < n; i++) {
    const next = points[(i + 1) % n];
    const length = Math.hypot(next[0] - points[i][0], next[1] - points[i][1]);
    if (length < 1e-5) return null;
    h.push(length);
  }
  const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
  const rhs = new Array(n);
  for (let i = 0; i < n; i++) {
    const clamped = clampedTangent(points, true, handles, i);
    if (clamped) {
      matrix[i][i] = 1;
      rhs[i] = clamped;
      continue;
    }
    const prev = (i + n - 1) % n;
    const next = (i + 1) % n;
    const hLeft = h[prev];
    const hRight = h[i];
    const left = [
      (points[i][0] - points[prev][0]) / hLeft,
      (points[i][1] - points[prev][1]) / hLeft,
    ];
    const right = [
      (points[next][0] - points[i][0]) / hRight,
      (points[next][1] - points[i][1]) / hRight,
    ];
    matrix[i][prev] += hRight;
    matrix[i][i] += 2 * (hLeft + hRight);
    matrix[i][next] += hLeft;
    rhs[i] = [
      3 * (hRight * left[0] + hLeft * right[0]),
      3 * (hRight * left[1] + hLeft * right[1]),
    ];
  }
  return solveDense(matrix, rhs);
}

function hermitePoint(p0, p1, m0, m1, h, u) {
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return [
    h00 * p0[0] + h10 * h * m0[0] + h01 * p1[0] + h11 * h * m1[0],
    h00 * p0[1] + h10 * h * m0[1] + h01 * p1[1] + h11 * h * m1[1],
  ];
}

function solveSpanTangents(allPoints, closed, handles, indices) {
  const span = indices.map((index) => allPoints[index]);
  const spanHandles = indices.map(() => null);
  const last = indices.length - 1;
  const hStart = Math.hypot(span[1][0] - span[0][0], span[1][1] - span[0][1]);
  const hEnd = Math.hypot(span[last][0] - span[last - 1][0], span[last][1] - span[last - 1][1]);
  for (let k = 0; k < indices.length; k++) {
    const index = indices[k];
    const record = handles && handles[index];
    if (k === 0 && isSplitHandle(record)) {
      const scale = chordScale(allPoints, closed, index);
      const pos = record.pos || [0, 0];
      spanHandles[k] = [pos[0] * hStart / scale, pos[1] * hStart / scale];
    } else if (k === last && isSplitHandle(record)) {
      const scale = chordScale(allPoints, closed, index);
      const neg = record.neg || [0, 0];
      spanHandles[k] = [-neg[0] * hEnd / scale, -neg[1] * hEnd / scale];
    } else if (Array.isArray(record)) {
      spanHandles[k] = record;
    }
  }
  return solveOpenTangents(span, spanHandles);
}

function applySpan(allPoints, closed, handles, indices, inn, out) {
  const tangents = solveSpanTangents(allPoints, closed, handles, indices);
  if (!tangents) return false;
  const last = indices.length - 1;
  for (let k = 0; k < indices.length; k++) {
    const index = indices[k];
    const split = isSplitHandle(handles && handles[index]);
    if (k === 0) {
      out[index] = tangents[k];
      if (!split) inn[index] = tangents[k];
    } else if (k === last) {
      inn[index] = tangents[k];
      if (!split) out[index] = tangents[k];
    } else {
      inn[index] = tangents[k];
      out[index] = tangents[k];
    }
  }
  return true;
}

function splineDerivatives(points, closed, handles) {
  const n = points.length;
  if (n < 2 || (closed && n < 3)) return null;
  const inn = new Array(n);
  const out = new Array(n);
  const breaks = [];
  for (let i = 0; i < n; i++) if (isSplitHandle(handles && handles[i])) breaks.push(i);
  if (breaks.length === 0) {
    const list = lockedHandleList(handles, n);
    const tangents = closed ? solveClosedTangents(points, list) : solveOpenTangents(points, list);
    if (!tangents) return null;
    for (let i = 0; i < n; i++) {
      inn[i] = tangents[i];
      out[i] = tangents[i];
    }
    return { inn, out };
  }
  if (!closed) {
    const knots = [0, ...breaks, n - 1].filter((value, index, all) => all.indexOf(value) === index);
    for (let s = 0; s < knots.length - 1; s++) {
      const indices = [];
      for (let i = knots[s]; i <= knots[s + 1]; i++) indices.push(i);
      if (!applySpan(points, false, handles, indices, inn, out)) return null;
    }
  } else {
    for (let s = 0; s < breaks.length; s++) {
      const start = breaks[s];
      const end = breaks[(s + 1) % breaks.length];
      const indices = [start];
      for (let i = (start + 1) % n; i !== end; i = (i + 1) % n) indices.push(i);
      indices.push(end);
      if (!applySpan(points, true, handles, indices, inn, out)) return null;
    }
  }
  return { inn, out };
}

function sampleSplineCurve(points, closed, handles) {
  const clean = [];
  const cleanHandles = [];
  for (let i = 0; i < (points || []).length; i++) {
    const point = points[i];
    if (!point) continue;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = clean[clean.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) <= 1e-5) continue;
    clean.push(point.length === 2 && point[0] === x && point[1] === y ? point : [x, y]);
    cleanHandles.push(copyHandle(handles && handles[i]));
  }
  if (closed && clean.length > 1) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-5) {
      clean.pop();
      cleanHandles.pop();
    }
  }
  if (clean.length < 2) return clean.map((point) => [point[0], point[1]]);
  if (closed && clean.length < 3) return clean.map((point) => [point[0], point[1]]);
  const derivatives = splineDerivatives(clean, closed, cleanHandles);
  if (!derivatives) return clean.map((point) => [point[0], point[1]]);
  const samples = [];
  const segments = closed ? clean.length : clean.length - 1;
  for (let i = 0; i < segments; i++) {
    const i1 = (i + 1) % clean.length;
    const p0 = clean[i];
    const p1 = clean[i1];
    const leaving = derivatives.out[i];
    const arriving = derivatives.inn[i1];
    if (!leaving || !arriving) return clean.map((point) => [point[0], point[1]]);
    const h = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
    const steps = Math.min(64, Math.max(8, Math.ceil(h / 4)));
    for (let step = 0; step < steps; step++) {
      samples.push(hermitePoint(p0, p1, leaving, arriving, h, step / steps));
    }
  }
  const end = closed ? clean[0] : clean[clean.length - 1];
  samples.push([end[0], end[1]]);
  return samples;
}

// A spline is an ordered list of sketch points, plus a tangent handle at each
// one. The point carries the position, so a relation or a drag moves the knot.
function splineCoords(sketch, curve) {
  if (!sketch || !curve || !Array.isArray(curve.pointIds)) return [];
  return curve.pointIds.map((id) => {
    const point = sketchPointById(sketch, id);
    return point && point.at ? point.at : null;
  });
}

function splineKnotAt(sketch, curve, index) {
  const coords = splineCoords(sketch, curve);
  return coords[index] || null;
}

function splineKnotId(curve, index) {
  if (!curve || !Array.isArray(curve.pointIds)) return null;
  const id = curve.pointIds[index];
  return typeof id === "string" && id ? id : null;
}

function splineKnotIdSet(sketch) {
  const ids = new Set();
  for (const curve of (sketch && sketch.curves) || []) {
    if (!curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
    for (const id of curve.pointIds) if (id) ids.add(id);
    for (const id of splineArmPointIds(curve)) ids.add(id);
  }
  return ids;
}

function splineHandleList(curve) {
  const count = curve && Array.isArray(curve.pointIds) ? curve.pointIds.length : 0;
  if (!curve.handles || curve.handles.length !== count) {
    const next = [];
    for (let i = 0; i < count; i++) next.push(copyHandle(curve.handles && curve.handles[i]));
    curve.handles = next;
  }
  return curve.handles;
}

function assembleSpline(sketch, ids, handles, closed) {
  const pointIds = [];
  const kept = [];
  for (let i = 0; i < (ids || []).length; i++) {
    const id = ids[i];
    const point = sketchPointById(sketch, id);
    if (!point || !point.at) continue;
    if (pointIds[pointIds.length - 1] === id) continue;
    const previous = pointIds.length ? sketchPointById(sketch, pointIds[pointIds.length - 1]) : null;
    if (previous && previous.at && Math.hypot(previous.at[0] - point.at[0], previous.at[1] - point.at[1]) <= 1e-5) continue;
    pointIds.push(id);
    kept.push(copyHandle(handles && handles[i]));
  }
  if (closed && pointIds.length > 1 && pointIds[0] === pointIds[pointIds.length - 1]) {
    pointIds.pop();
    kept.pop();
  }
  return {
    pointIds,
    handles: kept,
    closed: !!closed && pointIds.length >= 3,
  };
}

// Coords may include ids already. A missing id becomes a new point. Snap
// relations apply only to those new points, after every knot exists.
function adoptSplineKnots(sketch, coords, handles, closed, reuseIds, snapSpecs) {
  const pointIds = [];
  const kept = [];
  const pending = [];
  const created = [];
  for (let i = 0; i < (coords || []).length; i++) {
    const raw = coords[i];
    if (!raw) continue;
    const x = Number(raw[0]);
    const y = Number(raw[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const previous = pointIds.length ? sketchPointById(sketch, pointIds[pointIds.length - 1]) : null;
    if (previous && previous.at && Math.hypot(previous.at[0] - x, previous.at[1] - y) <= 1e-5) continue;
    const reuse = reuseIds && reuseIds[i];
    let point = reuse && sketchPointById(sketch, reuse);
    const fresh = !point;
    if (!point) {
      point = ensureSketchPointAt(sketch, [x, y], null);
      if (point) created.push(point.id);
    }
    if (!point || !point.at || pointIds[pointIds.length - 1] === point.id) continue;
    pointIds.push(point.id);
    kept.push(copyHandle(handles && handles[i]));
    const specs = fresh && snapSpecs && snapSpecs[i];
    if (specs && specs.length) pending.push({ id: point.id, specs });
  }
  if (closed && pointIds.length > 1 && pointIds[0] === pointIds[pointIds.length - 1]) {
    pointIds.pop();
    kept.pop();
  }
  const isClosed = !!closed && pointIds.length >= 3;
  for (const item of pending) {
    if (!pointIds.includes(item.id)) continue;
    applySnapRelations(sketch, item.id, item.specs);
  }
  return { pointIds, handles: kept, closed: isClosed, created };
}

function dropSketchPoint(sketch, id) {
  const point = sketchPointById(sketch, id);
  if (!sketch || !point || point.imageId) return;
  sketch.points = (sketch.points || []).filter((item) => item && item.id !== id);
  sketch.relations = (sketch.relations || []).filter((relation) => (
    relationPointRefs(relation).every((ref) => ref === ORIGIN_KEY || ref !== id)
  ));
  sketch.lines = (sketch.lines || []).filter((line) => line && line.a !== id && line.b !== id);
  detachSketchArcs(sketch, new Set([id]));
}

function beginSplineHistory() {
  if (splineHistory) return;
  historyOpen();
  splineHistory = true;
}

function endSplineHistory() {
  if (!splineHistory) return;
  splineHistory = false;
  historyClose();
}

function discardSplineDraft() {
  const draft = splineDraft;
  splineDraft = null;
  splineRedo = [];
  if (draft && draft.created && draft.created.length) {
    const sketch = sketches.find((item) => item.id === draft.sketchId) || null;
    if (sketch) {
      for (const id of draft.created) dropSketchPoint(sketch, id);
    }
  }
  endSplineHistory();
}

function splineArmOffsets(sketch, curve) {
  if (!sketch || !curve || !Array.isArray(curve.arms) || !Array.isArray(curve.pointIds)) return null;
  if (curve.arms.length !== curve.pointIds.length) return null;
  const points = splineCoords(sketch, curve);
  if (!points || points.length < 2 || points.some((point) => !point)) return null;
  const offsets = points.map((point, index) => {
    const arm = curve.arms[index];
    const posAt = arm && sketchEndpoint(sketch, arm.pos);
    const negAt = arm && sketchEndpoint(sketch, arm.neg);
    if (!point || !posAt || !negAt) return null;
    return {
      pos: [posAt[0] - point[0], posAt[1] - point[1]],
      neg: [negAt[0] - point[0], negAt[1] - point[1]],
    };
  });
  if (offsets.some((pair) => !pair)) return null;
  return { points, offsets };
}

function solvedSplineHandleOffsets(sketch, curve) {
  const points = splineCoords(sketch, curve);
  if (!points || points.length < 2 || points.some((point) => !point)) return null;
  if (curve.closed && points.length < 3) return null;
  const derivatives = splineDerivatives(points, !!curve.closed, curve.handles);
  if (!derivatives) return null;
  const offsets = points.map((point, index) => {
    const given = explicitHandlePair(curve.handles && curve.handles[index]);
    if (given) return given;
    const tangent = derivatives.out[index] || derivatives.inn[index];
    if (!tangent) return null;
    const scale = chordScale(points, !!curve.closed, index);
    const pos = [tangent[0] * scale / 3, tangent[1] * scale / 3];
    return { pos, neg: [-pos[0], -pos[1]] };
  });
  if (offsets.some((pair) => !pair)) return null;
  return { points, offsets };
}

function splineHandleOffsets(curve, sketch = selectedSketch) {
  return splineArmOffsets(sketch, curve) || solvedSplineHandleOffsets(sketch, curve);
}

function sampleSplineHandles(sketch, curve) {
  const frame = splineArmOffsets(sketch, curve);
  if (!frame) return curve && curve.handles;
  return frame.offsets.map((pair) => ({
    locked: false,
    pos: [pair.pos[0], pair.pos[1]],
    neg: [pair.neg[0], pair.neg[1]],
  }));
}

function splineArmPointIds(curve) {
  const ids = [];
  for (const arm of (curve && curve.arms) || []) {
    if (!arm) continue;
    if (arm.pos) ids.push(arm.pos);
    if (arm.neg) ids.push(arm.neg);
  }
  return ids;
}

function splineArmLineIds(sketch) {
  const ids = new Set();
  for (const curve of (sketch && sketch.curves) || []) {
    if (!curve || curve.type !== "spline") continue;
    for (const arm of curve.arms || []) {
      if (!arm) continue;
      if (arm.posLine) ids.add(arm.posLine);
      if (arm.negLine) ids.add(arm.negLine);
    }
  }
  return ids;
}

function splineArmByHandle(sketch, pointId) {
  if (!sketch || !pointId) return null;
  for (const curve of sketch.curves || []) {
    if (!curve || curve.type !== "spline") continue;
    const arms = curve.arms || [];
    for (let index = 0; index < arms.length; index++) {
      const arm = arms[index];
      if (!arm) continue;
      if (arm.pos === pointId) return { curve, index, side: "pos", arm };
      if (arm.neg === pointId) return { curve, index, side: "neg", arm };
    }
  }
  return null;
}

function refreshSplineHandleCache(sketch, curve) {
  const frame = splineArmOffsets(sketch, curve);
  if (!frame) return;
  const handles = [];
  for (let i = 0; i < frame.offsets.length; i++) {
    const pair = frame.offsets[i];
    const locked = splineNodeLocked(curve, i);
    if (locked) handles.push([pair.pos[0], pair.pos[1]]);
    else handles.push({ locked: false, pos: [pair.pos[0], pair.pos[1]], neg: [pair.neg[0], pair.neg[1]] });
  }
  curve.handles = handles;
}

function dropSplineArm(sketch, arm) {
  if (!sketch || !arm) return;
  const dropLines = new Set([arm.posLine, arm.negLine].filter(Boolean));
  const dropRels = new Set([arm.collinear, arm.equal].filter(Boolean));
  if (dropLines.size) {
    sketch.lines = (sketch.lines || []).filter((line) => line && !dropLines.has(line.id));
  }
  if (dropRels.size) {
    sketch.relations = (sketch.relations || []).filter((relation) => relation && !dropRels.has(relation.id));
  }
  const keep = new Set();
  for (const curve of sketch.curves || []) {
    if (!curve || curve.type !== "spline") continue;
    for (const id of curve.pointIds || []) if (id) keep.add(id);
    for (const other of curve.arms || []) {
      if (!other || other === arm) continue;
      if (other.pos) keep.add(other.pos);
      if (other.neg) keep.add(other.neg);
    }
  }
  for (const line of sketch.lines || []) {
    if (!line) continue;
    keep.add(line.a);
    keep.add(line.b);
  }
  for (const arc of sketch.arcs || []) {
    if (!arc) continue;
    keep.add(arc.center);
    keep.add(arc.start);
    keep.add(arc.end);
  }
  for (const id of [arm.pos, arm.neg]) {
    if (!id || keep.has(id)) continue;
    dropSketchPoint(sketch, id);
  }
}

function dropSplineArms(sketch, curve) {
  if (!sketch || !curve || !Array.isArray(curve.arms)) return;
  const arms = curve.arms.slice();
  curve.arms = [];
  for (const arm of arms) dropSplineArm(sketch, arm);
}

function ensureArmPoint(sketch, id, at) {
  const found = id && sketchPointById(sketch, id);
  if (found && found.at) return found;
  return ensureSketchPointAt(sketch, at, null);
}

function ensureArmLine(sketch, id, a, b) {
  if (!sketch.lines) sketch.lines = [];
  let line = id && sketchLineById(sketch, id);
  if (!line) {
    line = (sketch.lines || []).find((item) => (
      item && ((item.a === a && item.b === b) || (item.a === b && item.b === a))
    )) || null;
  }
  if (!line) {
    line = { id: newId(), a, b, construction: true };
    sketch.lines.push(line);
  } else {
    line.a = a;
    line.b = b;
    line.construction = true;
  }
  return line;
}

function removeSplineArmLock(sketch, arm) {
  if (!sketch || !arm) return;
  const drop = new Set([arm.collinear, arm.equal].filter(Boolean));
  if (drop.size) {
    sketch.relations = (sketch.relations || []).filter((relation) => relation && !drop.has(relation.id));
  }
  delete arm.collinear;
  delete arm.equal;
  arm.locked = false;
}

function addSplineArmLock(sketch, curve, index) {
  const arm = curve && curve.arms && curve.arms[index];
  const knot = curve && curve.pointIds && curve.pointIds[index];
  if (!sketch || !arm || !knot || !arm.pos || !arm.neg) return;
  if (!sketch.relations) sketch.relations = [];
  if (!arm.collinear || !sketchRelationById(sketch, arm.collinear)) {
    const existing = findSketchCollinear(sketch, knot, arm.pos, knot, arm.neg);
    if (existing) arm.collinear = existing.id;
    else {
      const relation = { id: newId(), type: "collinear", a: knot, b: arm.pos, c: knot, d: arm.neg };
      sketch.relations.push(relation);
      arm.collinear = relation.id;
    }
  }
  if (!arm.equal || !sketchRelationById(sketch, arm.equal)) {
    const existing = findSketchEqual(sketch, knot, arm.pos, knot, arm.neg);
    if (existing) arm.equal = existing.id;
    else {
      const relation = { id: newId(), type: "equal", a: knot, b: arm.pos, c: knot, d: arm.neg };
      sketch.relations.push(relation);
      arm.equal = relation.id;
    }
  }
  arm.locked = true;
}

function placeSplineArmPoints(sketch, curve, index, pair) {
  const knotId = curve.pointIds[index];
  const knot = sketchPointById(sketch, knotId);
  const arm = curve.arms[index];
  if (!knot || !knot.at || !arm || !pair) return;
  const pos = ensureArmPoint(sketch, arm.pos, [knot.at[0] + pair.pos[0], knot.at[1] + pair.pos[1]]);
  const neg = ensureArmPoint(sketch, arm.neg, [knot.at[0] + pair.neg[0], knot.at[1] + pair.neg[1]]);
  if (!pos || !neg) return;
  let px = pair.pos[0];
  let py = pair.pos[1];
  let nx = pair.neg[0];
  let ny = pair.neg[1];
  if (Math.hypot(px, py) < 1e-4) {
    px = 1;
    py = 0;
  }
  if (Math.hypot(nx, ny) < 1e-4) {
    nx = -px;
    ny = -py;
  }
  pos.at[0] = knot.at[0] + px;
  pos.at[1] = knot.at[1] + py;
  neg.at[0] = knot.at[0] + nx;
  neg.at[1] = knot.at[1] + ny;
  arm.pos = pos.id;
  arm.neg = neg.id;
  arm.knot = knotId;
  const posLine = ensureArmLine(sketch, arm.posLine, knotId, pos.id);
  const negLine = ensureArmLine(sketch, arm.negLine, knotId, neg.id);
  arm.posLine = posLine.id;
  arm.negLine = negLine.id;
}

function seedSplineArmPair(sketch, curve, index, frame) {
  const pair = frame && frame.offsets && frame.offsets[index];
  if (pair) return pair;
  const points = splineCoords(sketch, curve);
  const point = points[index];
  if (!point) return { pos: [1, 0], neg: [-1, 0] };
  const next = points[index + 1] || points[index - 1] || [point[0] + 1, point[1]];
  const dx = next[0] - point[0];
  const dy = next[1] - point[1];
  const len = Math.hypot(dx, dy) || 1;
  const pos = [dx / len, dy / len];
  return { pos, neg: [-pos[0], -pos[1]] };
}

function reconcileSplineArms(sketch, curve) {
  if (!sketch || !curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) return;
  const previous = Array.isArray(curve.arms) ? curve.arms : [];
  const byKnot = new Map();
  for (const arm of previous) {
    if (arm && arm.knot && !byKnot.has(arm.knot)) byKnot.set(arm.knot, arm);
  }
  const next = [];
  const kept = new Set();
  const frame = curve.armsFromHandles || !previous.length
    ? solvedSplineHandleOffsets(sketch, curve)
    : null;
  for (let index = 0; index < curve.pointIds.length; index++) {
    const knotId = curve.pointIds[index];
    let arm = byKnot.get(knotId) || null;
    if (arm) kept.add(arm);
    else arm = { knot: knotId, locked: !isSplitHandle(curve.handles && curve.handles[index]) };
    next.push(arm);
    const knotPoint = sketchPointById(sketch, knotId);
    const posLive = arm.pos && sketchPointById(sketch, arm.pos);
    const negLive = arm.neg && sketchPointById(sketch, arm.neg);
    const host = { pointIds: curve.pointIds, arms: next };
    if (!knotPoint || !knotPoint.at || curve.armsFromHandles || !posLive || !posLive.at || !negLive || !negLive.at) {
      placeSplineArmPoints(sketch, host, index, seedSplineArmPair(sketch, curve, index, frame || solvedSplineHandleOffsets(sketch, curve)));
    } else {
      placeSplineArmPoints(sketch, host, index, {
        pos: [posLive.at[0] - knotPoint.at[0], posLive.at[1] - knotPoint.at[1]],
        neg: [negLive.at[0] - knotPoint.at[0], negLive.at[1] - knotPoint.at[1]],
      });
    }
    if (arm.locked !== false) addSplineArmLock(sketch, { ...curve, arms: next }, index);
    else removeSplineArmLock(sketch, arm);
  }
  curve.arms = next;
  for (const arm of previous) {
    if (!kept.has(arm)) dropSplineArm(sketch, arm);
  }
  delete curve.armsFromHandles;
  refreshSplineHandleCache(sketch, curve);
}

function ensureSplineArms(sketch, curve) {
  if (!sketch || !curve || curve.type !== "spline") return;
  reconcileSplineArms(sketch, curve);
}

function ensureSketchSplineArms(sketch) {
  if (!sketch) return;
  for (const curve of sketch.curves || []) ensureSplineArms(sketch, curve);
}

function markSplineArmsFromHandles(curve) {
  if (curve) curve.armsFromHandles = true;
}

function lockSplineArm(sketch, curve, index) {
  const frame = splineHandleOffsets(curve, sketch);
  const pair = frame && frame.offsets[index];
  if (!pair) return;
  const forward = [-pair.neg[0], -pair.neg[1]];
  let avg = [(pair.pos[0] + forward[0]) / 2, (pair.pos[1] + forward[1]) / 2];
  if (Math.hypot(avg[0], avg[1]) < 1e-6) {
    const posLen = Math.hypot(pair.pos[0], pair.pos[1]);
    const forwardLen = Math.hypot(forward[0], forward[1]);
    avg = posLen >= forwardLen ? [pair.pos[0], pair.pos[1]] : forward;
  }
  placeSplineArmPoints(sketch, curve, index, { pos: avg, neg: [-avg[0], -avg[1]] });
  addSplineArmLock(sketch, curve, index);
  refreshSplineHandleCache(sketch, curve);
}

function isDatumAxis(axis) {
  return axis === "x" || axis === "y" || axis === "z";
}

function isFeaturePlaneId(axis) {
  return typeof axis === "string" && axis.startsWith("face:");
}

function isConstructionPlaneId(axis) {
  return typeof axis === "string" && axis.startsWith("cplane:");
}

function constructionPlaneAxis(featureId) {
  return featureId ? `cplane:${featureId}` : "";
}

function constructionPlaneFeatureId(axis) {
  if (!isConstructionPlaneId(axis)) return "";
  return axis.slice("cplane:".length);
}

function storesPlaneFrame(axis) {
  return isFeaturePlaneId(axis) || isConstructionPlaneId(axis);
}

function isSketchPlaneId(axis) {
  return isDatumAxis(axis) || isFeaturePlaneId(axis) || isConstructionPlaneId(axis);
}

function planeMeshByAxis(axis) {
  return datumPlanes.find((plane) => plane.userData.axis === axis)
    || featurePlanes.find((plane) => plane.userData.axis === axis)
    || constructionPlanes.find((plane) => plane.userData.axis === axis)
    || (planePreview && planePreview.userData.axis === axis ? planePreview : null)
    || null;
}

function allPlanes() {
  return datumPlanes.concat(featurePlanes, constructionPlanes, planePreview ? [planePreview] : []);
}

function planeKey(axis) {
  return `plane:${axis}`;
}

function readPlaneAxes(record) {
  if (!record || typeof record !== "object") return null;
  const origin = readVec3(record.origin);
  const x = readVec3(record.x || record.xAxis);
  const y = readVec3(record.y || record.yAxis);
  const normal = readVec3(record.normal);
  if (!origin || !x || !y || !normal) return null;
  if (x.lengthSq() < 1e-12 || y.lengthSq() < 1e-12 || normal.lengthSq() < 1e-12) return null;
  return {
    origin,
    x: x.normalize(),
    y: y.normalize(),
    normal: normal.normalize(),
  };
}

function readVec3(value) {
  if (!Array.isArray(value) || value.length < 3) return null;
  const point = new THREE.Vector3(Number(value[0]), Number(value[1]), Number(value[2]));
  if (![point.x, point.y, point.z].every(Number.isFinite)) return null;
  return point;
}

function packPlaneAxes(frame) {
  if (!frame) return null;
  const origin = frame.origin || new THREE.Vector3();
  const x = frame.xAxis || frame.x;
  const y = frame.yAxis || frame.y;
  const normal = frame.normal;
  if (!x || !y || !normal) return null;
  return {
    origin: origin.toArray(),
    x: x.toArray(),
    y: y.toArray(),
    normal: normal.toArray(),
  };
}

function storedPlaneAxes(axis) {
  for (const sketch of sketches) {
    if (sketch && sketch.plane === axis && sketch.planeFrame) return readPlaneAxes(sketch.planeFrame);
  }
  return null;
}

function livePlaneAxes(axis) {
  const mesh = planeMeshByAxis(axis);
  if (!mesh) return null;
  mesh.updateMatrixWorld(true);
  if (mesh.userData.origin && mesh.userData.xAxis && mesh.userData.yAxis && mesh.userData.normal) {
    return {
      origin: mesh.userData.origin.clone(),
      x: mesh.userData.xAxis.clone(),
      y: mesh.userData.yAxis.clone(),
      normal: mesh.userData.normal.clone(),
    };
  }
  return {
    origin: new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld),
    x: new THREE.Vector3(1, 0, 0).transformDirection(mesh.matrixWorld).normalize(),
    y: new THREE.Vector3(0, 1, 0).transformDirection(mesh.matrixWorld).normalize(),
    normal: new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld).normalize(),
  };
}

function planeUv(frame, world) {
  planeLocal.copy(world).sub(frame.origin);
  return [planeLocal.dot(frame.xAxis), planeLocal.dot(frame.yAxis)];
}

function planeFrame(axis) {
  let frame = splineFrames.get(axis);
  if (frame) return frame;
  const axes = livePlaneAxes(axis) || storedPlaneAxes(axis) || livePlaneAxes("z");
  const origin = axes.origin.clone();
  const xAxis = axes.x.clone().normalize();
  const yAxis = axes.y.clone().normalize();
  const normal = axes.normal.clone().normalize();
  frame = {
    origin,
    xAxis,
    yAxis,
    normal,
    plane: new THREE.Plane().setFromNormalAndCoplanarPoint(normal, origin),
  };
  splineFrames.set(axis, frame);
  return frame;
}

function splineWorldAt(axis, u, v, target) {
  const frame = planeFrame(axis);
  return target.copy(frame.origin).addScaledVector(frame.xAxis, u).addScaledVector(frame.yAxis, v).addScaledVector(frame.normal, 0.9);
}

const projectedPoint = new THREE.Vector3();

function projectOntoSketchPlane(fromAxis, at, toAxis) {
  if (!at) return null;
  if (!fromAxis || !toAxis || fromAxis === toAxis) return [at[0], at[1]];
  const from = planeFrame(fromAxis);
  const to = planeFrame(toAxis);
  projectedPoint.copy(from.origin).addScaledVector(from.xAxis, at[0]).addScaledVector(from.yAxis, at[1]);
  return planeUv(to, projectedPoint);
}

function eventToPlanePoint(event, axis) {
  const frame = planeFrame(axis);
  const hit = pointerOnPlane(event, frame.plane, splinePoint);
  if (!hit) return null;
  return planeUv(frame, hit);
}

function projectPlanePoint(axis, u, v, width, height) {
  splineWorldAt(axis, u, v, splinePoint);
  sketchCam.copy(splinePoint).applyMatrix4(viewCamera().matrixWorldInverse);
  if (sketchCam.z > -0.05) return null;
  sketchCam.copy(splinePoint).project(viewCamera());
  if (!Number.isFinite(sketchCam.x) || !Number.isFinite(sketchCam.y)) return null;
  return {
    x: (sketchCam.x * 0.5 + 0.5) * width,
    y: (-sketchCam.y * 0.5 + 0.5) * height,
  };
}

function pathFromSamples(axis, samples, width, height) {
  let commands = "";
  let pen = false;
  for (const sample of samples) {
    const at = projectPlanePoint(axis, sample[0], sample[1], width, height);
    if (!at) {
      pen = false;
      continue;
    }
    commands += `${pen ? "L" : "M"}${at.x.toFixed(2)} ${at.y.toFixed(2)}`;
    pen = true;
  }
  return commands;
}

const SKETCH_SNAP_PX = 14;

function screenNearPoint(axis, point, event) {
  const at = screenPoint(axis, point, event);
  return !!at && at.dist <= SKETCH_SNAP_PX;
}

function screenPoint(axis, point, event) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const at = projectPlanePoint(axis, point[0], point[1], width, height);
  if (!at) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  return { dist: Math.hypot(x - at.x, y - at.y) };
}

function splineKnotHit(pointId) {
  if (!selectedSketch || !pointId) return null;
  let endHit = null;
  let anyHit = null;
  for (const curve of selectedSketch.curves || []) {
    if (!curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
    if (splineDraft && splineDraft.sourceId === curve.id) continue;
    const last = curve.pointIds.length - 1;
    curve.pointIds.forEach((id, index) => {
      if (id !== pointId) return;
      const point = splineKnotAt(selectedSketch, curve, index);
      if (!point) return;
      const hit = {
        curve,
        index,
        point,
        pointId,
        end: !curve.closed && (index === 0 || index === last),
      };
      if (!anyHit) anyHit = hit;
      if (hit.end && !endHit) endHit = hit;
    });
  }
  return endHit || anyHit;
}

function mergeTargetAt(event) {
  if (!selectedSketch || event.shiftKey) return null;
  let best = null;
  let bestDist = SKETCH_SNAP_PX;
  for (const point of selectedSketch.points || []) {
    if (!point || !point.at) continue;
    const at = screenPoint(selectedSketch.plane, point.at, event);
    if (!at || at.dist > bestDist) continue;
    bestDist = at.dist;
    const knot = splineKnotHit(point.id);
    best = knot || { curve: null, index: -1, point: point.at, pointId: point.id, end: false };
  }
  return best;
}

function flipHandle(handle) {
  const copy = copyHandle(handle);
  if (!copy) return null;
  if (Array.isArray(copy)) return [-copy[0], -copy[1]];
  return { locked: false, pos: copy.neg, neg: copy.pos };
}

function orientedChain(curve, index, atStart) {
  if (selectedSketch) refreshSplineHandleCache(selectedSketch, curve);
  const points = splineCoords(selectedSketch, curve).map((point) => (point ? [point[0], point[1]] : null));
  const pointIds = (curve.pointIds || []).slice();
  const handles = pointIds.map((_, pointIndex) => copyHandle(curve.handles && curve.handles[pointIndex]));
  if ((index === 0) !== atStart) {
    points.reverse();
    pointIds.reverse();
    handles.reverse();
    for (let i = 0; i < handles.length; i++) handles[i] = flipHandle(handles[i]);
  }
  return { points, handles, pointIds };
}

function clearSplineCursor() {
  splineCursor = null;
  splineCursorClose = false;
  splineCursorMerge = null;
  activeSketchSnap = null;
  viewport.classList.remove("spline-merge");
}

function sketchEditActive() {
  return !!(sketchEditing && selectedSketch && mode === "3d");
}

function sketchUsedByFeature(sketchId) {
  return features.some((feature) => feature.sketchId === sketchId && !itemIsRolled("feature", feature.id));
}

function sketchIsVisible(sketch) {
  if (!sketch) return false;
  if (sketchEditing && selectedSketch && selectedSketch.id === sketch.id) return true;
  if (itemIsRolled("sketch", sketch.id)) return false;
  return !sketch.hidden;
}

function sketchShownIdle(sketch) {
  return !!(sketch && !(sketchEditActive() && selectedSketch && selectedSketch.id === sketch.id));
}

function sketchLineMaterialFor(status, picked, idle, construction) {
  if (construction) {
    if (picked) return sketchLineDashedSelectedMaterial;
    if (idle) return sketchLineDashedIdleMaterial;
    if (status === "full") return sketchLineDashedDefinedMaterial;
    if (status === "over") return sketchLineDashedOverMaterial;
    return sketchLineDashedMaterial;
  }
  if (picked) return sketchLineSelectedMaterial;
  if (idle) return sketchLineIdleMaterial;
  if (status === "full") return sketchLineDefinedMaterial;
  if (status === "over") return sketchLineOverMaterial;
  return sketchLineMaterial;
}

function addSketchPolyline(sketch, samples, status, construction) {
  if (!samples || samples.length < 2) return;
  const positions = new Float32Array(samples.length * 3);
  for (let i = 0; i < samples.length; i++) {
    splineWorldAt(sketch.plane, samples[i][0], samples[i][1], splinePoint);
    positions[i * 3] = splinePoint.x;
    positions[i * 3 + 1] = splinePoint.y;
    positions[i * 3 + 2] = splinePoint.z;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const picked = (selectedSketch && selectedSketch.id === sketch.id && !sketchEditing)
    || (objectSelection.length > 1
      && objectSelection.some((item) => item.kind === "sketch" && item.key === sketch.id));
  const line = new THREE.Line(geometry, sketchLineMaterialFor(status, picked, sketchShownIdle(sketch), construction));
  if (construction) line.computeLineDistances();
  line.userData.sketchId = sketch.id;
  line.visible = sketchIsVisible(sketch) && !(sketchEditActive() && selectedSketch.id === sketch.id);
  line.frustumCulled = false;
  line.raycast = () => {};
  line.renderOrder = 2;
  sketchLines.add(line);
}

function addSketchPointCloud(sketch, pointStatus) {
  const list = (sketch.points || []).filter((point) => point && point.at);
  if (!list.length) return;
  const positions = new Float32Array(list.length * 3);
  const colors = new Float32Array(list.length * 3);
  for (let i = 0; i < list.length; i++) {
    splineWorldAt(sketch.plane, list[i].at[0], list[i].at[1], splinePoint);
    positions[i * 3] = splinePoint.x;
    positions[i * 3 + 1] = splinePoint.y;
    positions[i * 3 + 2] = splinePoint.z;
    const color = sketchShownIdle(sketch)
      ? sketchIdleColor
      : sketchStatusColor(pointStatus && pointStatus.get(list[i].id));
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const picked = (selectedSketch && selectedSketch.id === sketch.id && !sketchEditing)
    || (objectSelection.length > 1
      && objectSelection.some((item) => item.kind === "sketch" && item.key === sketch.id));
  const material = picked ? sketchPointSelectedMaterial : sketchPointStatusMaterial();
  const cloud = new THREE.Points(geometry, material);
  cloud.userData.sketchId = sketch.id;
  cloud.visible = sketchIsVisible(sketch) && !(sketchEditActive() && selectedSketch.id === sketch.id);
  cloud.frustumCulled = false;
  cloud.raycast = () => {};
  cloud.renderOrder = 3;
  sketchLines.add(cloud);
}

function rebuildSketchLines() {
  for (const child of [...sketchLines.children]) {
    sketchLines.remove(child);
    child.geometry.dispose();
    if (child.material && child.material.userData.owned) child.material.dispose();
  }
  for (const sketch of sketches) {
    ensureSketchSplineArms(sketch);
    if (!sketchIsVisible(sketch)) continue;
    for (const curve of sketch.curves || []) {
      if (curve.type === "spline") addSketchPolyline(sketch, sampleSplineCurve(splineCoords(sketch, curve), curve.closed, sampleSplineHandles(sketch, curve)));
    }
    const status = sketchShownIdle(sketch) ? { lines: new Map(), points: new Map(), arcs: new Map() } : sketchConstraintStatuses(sketch);
    for (const line of sketch.lines || []) {
      const ends = sketchLineEnds(sketch, line);
      if (ends) addSketchPolyline(sketch, ends, status.lines.get(line.id), !!line.construction);
    }
    for (const arc of sketch.arcs || []) {
      const samples = sketchArcSamples(sketch, arc);
      if (samples) addSketchPolyline(sketch, samples, status.arcs && status.arcs.get(arc.id));
    }
    addSketchPointCloud(sketch, status.points);
  }
  sketchLines.visible = mode === "3d";
  if (!featureRebuildLock && features.length) {
    const before = meshes.filter((mesh) => mesh.userData.featureId).map((mesh) => mesh.userData.treeKey).join("|");
    rebuildFeatures({ skipId: editingFeatureSkipId() });
    const after = meshes.filter((mesh) => mesh.userData.featureId).map((mesh) => mesh.userData.treeKey).join("|");
    if (before !== after) rebuildTree();
  }
  if (extrudeSession) syncExtrudePrompt();
  if (booleanSession) syncBooleanPrompt();
  if (mirrorSession) syncMirrorPrompt();
}

function paintSplineTool() {
  const show = sketchEditActive();
  if (sketchToolbar) sketchToolbar.hidden = !show;
  if (sketchToolbarName) sketchToolbarName.textContent = show ? selectedSketch.name : "";
  if (sketchConfirm) sketchConfirm.hidden = !show;
  if (sketchConfirmName) sketchConfirmName.textContent = show ? selectedSketch.name : "";
  if (splineButton) splineButton.setAttribute("aria-pressed", splineTool && show ? "true" : "false");
  if (pointButton) pointButton.setAttribute("aria-pressed", pointTool && show ? "true" : "false");
  if (lineButton) lineButton.setAttribute("aria-pressed", lineTool && show ? "true" : "false");
  paintConstructionButton(show);
  if (circleButton) circleButton.setAttribute("aria-pressed", circleTool && show ? "true" : "false");
  if (arcButton) arcButton.setAttribute("aria-pressed", arcTool && show ? "true" : "false");
  if (rectButton) {
    rectButton.setAttribute("aria-pressed", rectangleTool && show ? "true" : "false");
    rectButton.title = rectangleMode === "center"
      ? "Rectangle: centre and corner (R)"
      : "Rectangle: corner corner (G)";
    const centerIcon = rectButton.querySelector(".rect-icon-center");
    const cornerIcon = rectButton.querySelector(".rect-icon-corner");
    if (centerIcon) centerIcon.toggleAttribute("hidden", rectangleMode !== "center");
    if (cornerIcon) cornerIcon.toggleAttribute("hidden", rectangleMode !== "corner");
  }
  if (rectMenu) {
    for (const item of rectMenu.querySelectorAll("[data-rect-mode]")) {
      item.setAttribute("aria-checked", item.dataset.rectMode === rectangleMode ? "true" : "false");
    }
  }
  if (!show) {
    closeRectMenu();
    closeConstructionMenu();
  }
  if (imageButton) imageButton.setAttribute("aria-pressed", placeState === "loading" && show ? "true" : "false");
  if (edgeButton) edgeButton.setAttribute("aria-pressed", edgeTool && show ? "true" : "false");
  viewport.classList.toggle("spline-tool", !!(splineTool && show));
  viewport.classList.toggle("point-tool", !!(pointTool && show));
  viewport.classList.toggle("line-tool", !!(lineTool && show));
  viewport.classList.toggle("circle-tool", !!(circleTool && show));
  viewport.classList.toggle("arc-tool", !!(arcTool && show));
  viewport.classList.toggle("rect-tool", !!(rectangleTool && show));
  viewport.classList.toggle("edge-tool", !!(edgeTool && show));
  viewport.classList.toggle("trim-tool", !!(trimTool && show));
  if (!(trimTool && show)) viewport.classList.remove("trim-snap");
  if (!(edgeTool && show)) viewport.classList.remove("edge-snap");
  if (!(rectangleTool && show)) viewport.classList.remove("rect-snap");
  if (!(pointTool && show)) viewport.classList.remove("point-snap");
  if (!(lineTool && show)) viewport.classList.remove("line-snap");
  if (!(circleTool && show)) viewport.classList.remove("circle-snap");
  if (!(arcTool && show)) viewport.classList.remove("arc-snap");
  if (splineHint) splineHint.hidden = !(splineTool && show);
  if (pointHint) pointHint.hidden = !(pointTool && show);
  if (lineHint) lineHint.hidden = !(lineTool && show);
  if (circleHint) circleHint.hidden = !(circleTool && show);
  if (arcHint) arcHint.hidden = !(arcTool && show);
  if (rectHint) {
    rectHint.hidden = !(rectangleTool && show);
    rectHint.textContent = rectangleMode === "center"
      ? "Click the centre, then a corner. The rectangle is four lines with horizontal and vertical relations. A dashed diagonal joins two opposite corners, and the centre stays on its midpoint. Delete the diagonal, the centre, or the midpoint if you do not want them. Nearby points snap, including the projection of other sketches onto this plane, and so do lines and horizontal and vertical alignments, once the pointer is close enough. That projection can be selected. The other sketch stays where it is. A new point keeps that relation. Landing on an existing point reuses it. Hold Shift to leave the pointer free. Escape or Backspace cancels. G switches to corner corner."
      : "Click one corner, then the opposite corner. The rectangle is four lines with horizontal and vertical relations. Nearby points snap, including the projection of other sketches onto this plane, and so do lines and horizontal and vertical alignments, once the pointer is close enough. That projection can be selected. The other sketch stays where it is. A new corner keeps that relation. Landing on an existing point reuses it. Hold Shift to leave the pointer free. Escape or Backspace cancels. R switches to centre and corner.";
  }
  if (trimHint) trimHint.hidden = !(trimTool && show);
  if (imageHint) imageHint.hidden = !(placeState === "loading" && show);
  if (edgeHint) edgeHint.hidden = !(edgeTool && show);
  if (edgeFit) edgeFit.hidden = !(edgeTool && show);
  if (designSketch) designSketch.toggleAttribute("hidden", !show);
}

function syncSketchChrome() {
  beginSketchSession();
  const id = sketchEditActive() ? selectedSketch.id : null;
  if (id !== splineSketchId) {
    splineSketchId = id;
    discardSplineDraft();
    clearSplineCursor();
    splineDrag = null;
    splineTool = false;
    splineSelection = [];
    activeSketchSnap = null;
    pointDrag = null;
    pointHover = null;
    pointTool = false;
    pointSelection = [];
    viewport.classList.remove("point-snap");
    lineDrag = null;
    lineHover = null;
    lineAnchor = null;
    lineCursor = null;
    lineTool = false;
    constructionDraw = false;
    trimTool = false;
    trimHover = null;
    trimTarget = null;
    if (trimStroke && trimStroke.opened) historyClose();
    trimStroke = null;
    lineSelection = [];
    circleTool = false;
    arcTool = false;
    arcSelection = [];
    arcDrag = null;
    roundAnchor = null;
    roundCursor = null;
    roundHover = null;
    sketchOriginSelected = false;
    viewport.classList.remove("line-snap", "circle-snap", "arc-snap");
    rectangleTool = false;
    rectangleAnchor = null;
    rectangleCursor = null;
    rectangleHover = null;
    edgeTool = false;
    clearEdgePreview();
    designSketchSignature = "*";
    document.body.style.cursor = "";
  }
  paintSplineTool();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
  paintOrigin();
  paintPlanes();
}

// A sketch point is the primitive. A line is two of those points. A spline is
// an ordered list of those points, plus a tangent handle at each knot. An arc
// is a centre and two points on one radius. A circle is that arc constrained
// to a full turn, so the two points are one. The line, spline, and arc can be
// selected on their own. A relation is stored on the points. Deleting the
// curve can leave the points, or delete points no other curve uses.
function setPointTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) {
    pointHover = null;
    activeSketchSnap = null;
    viewport.classList.remove("point-snap");
  }
  pointTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

function updatePointCursor(event) {
  if (!pointTool || !sketchEditActive() || pointDrag) return;
  if (event && Number.isFinite(event.clientX)) {
    pointHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  }
  const hit = pointerOnSketch(event);
  viewport.classList.toggle("point-snap", !!(hit && hit.snapped));
}

function placeSketchPoint(event) {
  if (!pointTool || !sketchEditActive()) return;
  const hit = pointerOnSketch(event);
  if (!hit) return;
  historyNote();
  const point = { id: newId(), at: [hit.point[0], hit.point[1]] };
  if (!selectedSketch.points) selectedSketch.points = [];
  selectedSketch.points.push(point);
  applySnapRelations(selectedSketch, point.id, hit.relations);
  pointSelection = [point.id];
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function sketchLineById(sketch, id) {
  if (!sketch || !id) return null;
  return (sketch.lines || []).find((line) => line && line.id === id) || null;
}

function sketchLineEnds(sketch, line) {
  if (!line) return null;
  const a = sketchPointById(sketch, line.a);
  const b = sketchPointById(sketch, line.b);
  if (!a || !a.at || !b || !b.at || line.a === line.b) return null;
  return [a.at, b.at];
}

function findSketchLine(sketch, a, b) {
  if (!sketch || !a || !b || a === b) return null;
  return (sketch.lines || []).find((line) => (
    line && ((line.a === a && line.b === b) || (line.a === b && line.b === a))
  )) || null;
}

// A circle is an arc constrained to a full turn. The arc stores a centre and
// two points that share one radius. The circle uses one point for both ends,
// and the full flag is what makes the sweep a whole turn instead of nothing.
// A partial arc keeps those ends apart with an equal-radius relation.
function sketchArcById(sketch, id) {
  if (!sketch || !id) return null;
  return (sketch.arcs || []).find((arc) => arc && arc.id === id) || null;
}

function sketchLineRecord(id) {
  if (!id) return null;
  for (const sketch of sketches) {
    const line = sketchLineById(sketch, id);
    if (line) return { sketch, line };
  }
  const resolved = topologyEdge(id) || resolveTopologyRef(id);
  const edge = resolved && resolved.kind === "edge" ? resolved : null;
  if (edge && edge.line && edge.a !== edge.b) return { sketch: null, line: { id: edge.id, a: edge.a, b: edge.b }, solid: edge };
  return null;
}

function sketchArcRecord(id) {
  if (!id) return null;
  for (const sketch of sketches) {
    const arc = sketchArcById(sketch, id);
    if (arc) return { sketch, arc };
  }
  return null;
}

function sketchCurveRecord(id) {
  if (!id) return null;
  for (const sketch of sketches) {
    const curve = (sketch.curves || []).find((item) => item && item.id === id);
    if (curve) return { sketch, curve };
  }
  return null;
}

function arcClockwiseOf(center, start, end) {
  const a0 = Math.atan2(start[1] - center[1], start[0] - center[0]);
  const a1 = Math.atan2(end[1] - center[1], end[0] - center[0]);
  let sweep = a1 - a0;
  while (sweep <= -Math.PI) sweep += Math.PI * 2;
  while (sweep > Math.PI) sweep -= Math.PI * 2;
  return sweep < 0;
}

function pointOnCircle(center, rim, toward) {
  if (!center || !rim || !toward) return null;
  const radius = Math.hypot(rim[0] - center[0], rim[1] - center[1]);
  const dx = toward[0] - center[0];
  const dy = toward[1] - center[1];
  const len = Math.hypot(dx, dy);
  if (!(radius > 1e-6) || len < 1e-8) return null;
  const scale = radius / len;
  return [center[0] + dx * scale, center[1] + dy * scale];
}

function arcPointSamples(center, start, end, full, clockwise) {
  if (!center || !start) return null;
  const radius = Math.hypot(start[0] - center[0], start[1] - center[1]);
  if (!(radius > 1e-6)) return null;
  const a0 = Math.atan2(start[1] - center[1], start[0] - center[0]);
  let sweep;
  if (full) sweep = clockwise ? -Math.PI * 2 : Math.PI * 2;
  else {
    if (!end) return null;
    sweep = Math.atan2(end[1] - center[1], end[0] - center[0]) - a0;
    if (clockwise) {
      while (sweep >= -1e-6) sweep -= Math.PI * 2;
    } else {
      while (sweep <= 1e-6) sweep += Math.PI * 2;
    }
    if (Math.abs(sweep) < 1e-4 || Math.abs(Math.abs(sweep) - Math.PI * 2) < 1e-4) return null;
  }
  const steps = Math.max(16, Math.ceil(Math.abs(sweep) / (Math.PI / 32)));
  const samples = [];
  for (let i = 0; i <= steps; i++) {
    const angle = a0 + sweep * (i / steps);
    samples.push([
      center[0] + radius * Math.cos(angle),
      center[1] + radius * Math.sin(angle),
    ]);
  }
  return samples;
}

function sketchArcSamples(sketch, arc) {
  if (!sketch || !arc) return null;
  const center = sketchEndpoint(sketch, arc.center);
  const start = sketchEndpoint(sketch, arc.start);
  if (!center || !start) return null;
  const end = arc.full ? start : sketchEndpoint(sketch, arc.end);
  if (!end) return null;
  return arcPointSamples(center, start, end, !!arc.full, !!arc.clockwise);
}

function detachSketchArcs(sketch, drop) {
  if (!sketch || !drop || !drop.size) return;
  const before = sketch.arcs || [];
  sketch.arcs = before.filter((arc) => (
    arc && !drop.has(arc.center) && !drop.has(arc.start) && !drop.has(arc.end)
  ));
  if (sketch.arcs.length !== before.length) {
    const live = new Set(sketch.arcs.map((arc) => arc.id));
    arcSelection = arcSelection.filter((id) => live.has(id));
  }
}

function findRadiusRelation(sketch, center, start, end) {
  return (sketch.relations || []).find((relation) => (
    relation
    && relation.type === "radius"
    && relation.center === center
    && ((relation.start === start && relation.end === end) || (relation.start === end && relation.end === start))
  )) || null;
}

function bindSnapThrough(specs, pendingId) {
  const bound = [];
  for (const spec of specs || []) {
    if (!spec) continue;
    const through = spec.through === PENDING_ANCHOR ? pendingId : spec.through;
    const toward = spec.toward === PENDING_ANCHOR ? pendingId : spec.toward;
    if (!through) continue;
    const next = { through };
    if (spec.axis) next.axis = spec.axis;
    if (toward) next.toward = toward;
    bound.push(next);
  }
  return bound;
}

function applySnapRelations(sketch, pointId, specs) {
  if (!sketch || !pointId || !specs || !specs.length) return;
  const accepted = [];
  for (const spec of specs) {
    if (!spec || !spec.through || spec.through === pointId || spec.through === PENDING_ANCHOR) continue;
    if (spec.toward) {
      if (spec.toward === pointId || spec.toward === spec.through || spec.toward === PENDING_ANCHOR) continue;
      if (!sketchEndpoint(sketch, spec.through) || !sketchEndpoint(sketch, spec.toward)) continue;
      if (findLineRelation(sketch, { point: pointId, through: spec.through, toward: spec.toward })) continue;
      accepted.push({ through: spec.through, toward: spec.toward });
      continue;
    }
    if (spec.axis !== "x" && spec.axis !== "y") continue;
    if (!sketchEndpoint(sketch, spec.through)) continue;
    if (findLineRelation(sketch, { point: pointId, through: spec.through, axis: spec.axis })) continue;
    accepted.push({ through: spec.through, axis: spec.axis });
  }
  if (!accepted.length) return;
  if (!sketch.relations) sketch.relations = [];
  for (const spec of accepted) {
    const relation = {
      id: newId(),
      type: "line",
      point: pointId,
      through: spec.through,
    };
    if (spec.axis) relation.axis = spec.axis;
    if (spec.toward) relation.toward = spec.toward;
    sketch.relations.push(relation);
    rememberSketchTopologyRefs(sketch);
    snapOntoLine(sketch, relation);
  }
  const preferred = new Map();
  const point = sketchPointById(sketch, pointId);
  if (point && point.at) preferred.set(point.id, [point.at[0], point.at[1]]);
  const held = new Map();
  const hold = (id) => {
    if (!id || id === pointId || id === ORIGIN_KEY || held.has(id)) return;
    const other = sketchPointById(sketch, id);
    if (!other || !other.at) return;
    held.set(id, [other.at[0], other.at[1]]);
  };
  for (const spec of accepted) {
    hold(spec.through);
    if (spec.toward) hold(spec.toward);
  }
  for (const item of sketch.points || []) {
    if (!item || !item.at || item.id === pointId) continue;
    if (!pointHasRelation(sketch, item.id)) continue;
    hold(item.id);
  }
  solveSketchDistances(sketch, preferred, held);
}

function ensureSketchPointAt(sketch, at, pointId) {
  const found = pointId && sketchPointById(sketch, pointId);
  if (found) return found;
  const point = { id: newId(), at: [at[0], at[1]] };
  if (!sketch.points) sketch.points = [];
  sketch.points.push(point);
  return point;
}

function selectedConstructionLines() {
  if (!sketchEditActive()) return [];
  return liveLineSelection().map((id) => sketchLineById(selectedSketch, id)).filter(Boolean);
}

function paintConstructionButton(show = sketchEditActive()) {
  if (!constructionButton) return;
  const trimming = constructionMode === "trim";
  const lines = selectedConstructionLines();
  const pressed = !!(show && (trimming ? trimTool : (lines.length ? lines.every((line) => line.construction) : constructionDraw)));
  constructionButton.setAttribute("aria-pressed", pressed ? "true" : "false");
  constructionButton.setAttribute("aria-label", trimming ? "Trim to construction" : "Construction");
  if (trimming) constructionButton.title = "Trim to construction (T). Click a line between two of its points or crossings";
  else {
    constructionButton.title = lines.length
      ? "Construction (Q). Toggle the selected lines"
      : "Construction (Q). New lines and rectangles are dashed";
  }
  const lineIcon = constructionButton.querySelector(".construction-icon-line");
  const trimIcon = constructionButton.querySelector(".construction-icon-trim");
  if (lineIcon) lineIcon.toggleAttribute("hidden", trimming);
  if (trimIcon) trimIcon.toggleAttribute("hidden", !trimming);
  if (constructionMenu) {
    for (const item of constructionMenu.querySelectorAll("[data-construction-mode]")) {
      item.setAttribute("aria-checked", item.dataset.constructionMode === constructionMode ? "true" : "false");
    }
  }
}

function toggleConstruction() {
  if (!sketchEditActive() || placeState !== "idle" || sketchArm) return false;
  const lines = selectedConstructionLines();
  if (lines.length) {
    historyNote();
    const armLines = splineArmLineIds(selectedSketch);
    const editable = lines.filter((line) => line && !armLines.has(line.id));
    if (!editable.length) return true;
    const makeConstruction = !editable.every((line) => line.construction);
    for (const line of editable) {
      if (makeConstruction) line.construction = true;
      else delete line.construction;
    }
    rebuildSketchLines();
    layoutDesignSketch();
    paintSplineTool();
    return true;
  }
  constructionDraw = !constructionDraw;
  paintSplineTool();
  layoutDesignSketch();
  return true;
}

// Trim to construction splits a solid line at its two nearest points or
// crossings around the pointer. Relations live on points, so the pieces keep
// every relation the line's points had. A split point that was not already
// held on the line gets a point-on-line relation through the original ends,
// unless that relation would repeat one the sketch already implies. A crossing
// becomes a new point, also held on the curve that crosses there.
const TRIM_PICK_PX = 10;
const TRIM_DRAG_PX = 4;

function setTrimTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on) constructionMode = "trim";
  else {
    trimHover = null;
    trimTarget = null;
    viewport.classList.remove("trim-snap");
  }
  trimTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

// Where a crossing line or arc meets the segment a + t(b - a), strictly inside
// it. Each hit is { t, at }.
function lineCrossings(a, b, cutter) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const hits = [];
  if (cutter.line) {
    const [c, d] = cutter.ends;
    const ex = d[0] - c[0];
    const ey = d[1] - c[1];
    const elen = Math.hypot(ex, ey);
    const denom = dx * ey - dy * ex;
    if (elen < 1e-8 || Math.abs(denom) < 1e-9 * len * elen) return hits;
    const fx = c[0] - a[0];
    const fy = c[1] - a[1];
    const t = (fx * ey - fy * ex) / denom;
    const u = (fx * dy - fy * dx) / denom;
    const uTol = 1e-4 / elen;
    if (u >= -uTol && u <= 1 + uTol) hits.push(t);
  } else {
    const { center, radius, a0, sweep, clockwise } = cutter;
    const fx = a[0] - center[0];
    const fy = a[1] - center[1];
    const qa = len * len;
    const qb = 2 * (fx * dx + fy * dy);
    const qc = fx * fx + fy * fy - radius * radius;
    const disc = qb * qb - 4 * qa * qc;
    if (disc < 0) return hits;
    const root = Math.sqrt(disc);
    const angTol = 1e-4 / radius;
    for (const t of root < 1e-12 ? [-qb / (2 * qa)] : [(-qb - root) / (2 * qa), (-qb + root) / (2 * qa)]) {
      if (sweep < Math.PI * 2) {
        const angle = Math.atan2(fy + dy * t, fx + dx * t);
        let along = clockwise ? a0 - angle : angle - a0;
        along = ((along % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        if (along > sweep + angTol && along < Math.PI * 2 - angTol) continue;
      }
      hits.push(t);
    }
  }
  return hits.map((t) => ({ t, at: [a[0] + dx * t, a[1] + dy * t] }));
}

// Every other line and arc of the sketch, construction included, that can
// bound a trim. Spline handles are not geometry and are left out.
function trimCutters(sketch, line) {
  const cutters = [];
  const arms = splineArmLineIds(sketch);
  for (const other of sketch.lines || []) {
    if (!other || other === line || arms.has(other.id)) continue;
    const ends = sketchLineEnds(sketch, other);
    if (ends) cutters.push({ line: other, ends });
  }
  for (const arc of sketch.arcs || []) {
    if (!arc) continue;
    const center = sketchEndpoint(sketch, arc.center);
    const start = sketchEndpoint(sketch, arc.start);
    const end = arc.full ? start : sketchEndpoint(sketch, arc.end);
    if (!center || !start || !end) continue;
    const radius = Math.hypot(start[0] - center[0], start[1] - center[1]);
    if (!(radius > 1e-6)) continue;
    const a0 = Math.atan2(start[1] - center[1], start[0] - center[0]);
    let sweep = Math.PI * 2;
    if (!arc.full) {
      sweep = Math.atan2(end[1] - center[1], end[0] - center[0]) - a0;
      if (arc.clockwise) {
        while (sweep >= -1e-6) sweep -= Math.PI * 2;
      } else {
        while (sweep <= 1e-6) sweep += Math.PI * 2;
      }
      sweep = Math.abs(sweep);
    }
    cutters.push({ arc, center, radius, a0, sweep, clockwise: !!arc.clockwise });
  }
  return cutters;
}

// The ends of the line, every other point of this sketch lying on it, and
// every place another line or arc crosses it, ordered from line.a to line.b.
// A crossing node has no point yet: it carries where it is and what crosses
// there. Nodes stacked on one spot count once, and a point wins over a crossing.
function lineTrimNodes(sketch, line) {
  const ends = sketchLineEnds(sketch, line);
  if (!ends) return null;
  const [a, b] = ends;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) return null;
  const gapTol = Math.max(1e-4, len * 1e-6);
  const endTol = 1e-4 / len;
  const handles = new Set();
  for (const curve of sketch.curves || []) {
    if (curve && curve.type === "spline") for (const id of splineArmPointIds(curve)) handles.add(id);
  }
  const inner = [];
  for (const point of sketch.points || []) {
    if (!point || !point.at || point.imageId || handles.has(point.id)) continue;
    if (point.id === line.a || point.id === line.b) continue;
    const px = point.at[0] - a[0];
    const py = point.at[1] - a[1];
    if (Math.abs(px * dy - py * dx) / len > gapTol) continue;
    const t = (px * dx + py * dy) / (len * len);
    if (t <= endTol || t >= 1 - endTol) continue;
    inner.push({ id: point.id, t });
  }
  for (const cutter of trimCutters(sketch, line)) {
    for (const hit of lineCrossings(a, b, cutter)) {
      if (hit.t <= endTol || hit.t >= 1 - endTol) continue;
      inner.push({ t: hit.t, at: hit.at, cut: cutter.line ? { line: cutter.line.id } : { arc: cutter.arc.id } });
    }
  }
  inner.sort((p, q) => p.t - q.t || (p.id ? -1 : 0) - (q.id ? -1 : 0));
  const nodes = [{ id: line.a, t: 0 }];
  for (const node of inner) {
    const last = nodes[nodes.length - 1];
    if (node.t - last.t > endTol) nodes.push(node);
    else if (node.id && !last.id) nodes[nodes.length - 1] = node;
  }
  nodes.push({ id: line.b, t: 1 });
  return nodes;
}

function trimNodeAt(sketch, node) {
  return node.id ? sketchEndpoint(sketch, node.id) : node.at;
}

function trimTargetAt(clientX, clientY) {
  if (!sketchEditActive() || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return null;
  const sketch = selectedSketch;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const host = viewport.getBoundingClientRect();
  const arms = splineArmLineIds(sketch);
  let best = null;
  let bestDist = TRIM_PICK_PX;
  let bestT = 0;
  for (const line of sketch.lines || []) {
    if (!line || line.construction || arms.has(line.id)) continue;
    const segment = sketchLineClientSegment(sketch, line, width, height, host);
    if (!segment) continue;
    const dx = segment[2] - segment[0];
    const dy = segment[3] - segment[1];
    const len2 = dx * dx + dy * dy;
    const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((clientX - segment[0]) * dx + (clientY - segment[1]) * dy) / len2));
    const dist = Math.hypot(clientX - (segment[0] + dx * t), clientY - (segment[1] + dy * t));
    if (dist <= bestDist) {
      bestDist = dist;
      best = line;
      bestT = t;
    }
  }
  if (!best) return null;
  const nodes = lineTrimNodes(sketch, best);
  if (!nodes) return null;
  const ends = sketchLineEnds(sketch, best);
  const at = eventToPlanePoint({ clientX, clientY }, sketch.plane);
  let t = bestT;
  if (at) {
    const dx = ends[1][0] - ends[0][0];
    const dy = ends[1][1] - ends[0][1];
    t = Math.max(0, Math.min(1, ((at[0] - ends[0][0]) * dx + (at[1] - ends[0][1]) * dy) / (dx * dx + dy * dy)));
  }
  let index = 0;
  while (index < nodes.length - 2 && nodes[index + 1].t <= t) index += 1;
  return { lineId: best.id, from: nodes[index], to: nodes[index + 1] };
}

function trimNodeKey(node) {
  return node.id || `${node.at[0].toFixed(5)},${node.at[1].toFixed(5)}`;
}

function trimTargetKey(target) {
  return target ? `${target.lineId}:${trimNodeKey(target.from)}:${trimNodeKey(target.to)}` : "";
}

function updateTrimCursor(event) {
  if (!trimTool || !sketchEditActive()) return;
  if (event && Number.isFinite(event.clientX)) trimHover = { clientX: event.clientX, clientY: event.clientY };
  const next = trimHover ? trimTargetAt(trimHover.clientX, trimHover.clientY) : null;
  if (trimTargetKey(next) === trimTargetKey(trimTarget)) return;
  trimTarget = next;
  viewport.classList.toggle("trim-snap", !!next);
  layoutDesignSketch();
}

// Adds one relation through push, and takes it back if it only repeats what
// the sketch already implies.
function keepTrimRelation(sketch, pointId, ids, push) {
  const point = sketchPointById(sketch, pointId);
  if (!point || !point.at) return;
  const was = [point.at[0], point.at[1]];
  const before = sketchConstraintStatuses(sketch).points;
  if (!push()) return;
  const after = sketchConstraintStatuses(sketch).points;
  const repeated = ids.some((id) => after.get(id) === "over" && before.get(id) !== "over");
  if (!repeated) return;
  sketch.relations.pop();
  point.at[0] = was[0];
  point.at[1] = was[1];
}

function holdTrimNodeOnLine(sketch, pointId, throughId, towardId) {
  if (findLineRelation(sketch, { point: pointId, through: throughId, toward: towardId })) return;
  keepTrimRelation(sketch, pointId, [pointId, throughId, towardId], () => pushOnLineRelation(sketch, pointId, throughId, towardId));
}

function holdTrimNodeOnArc(sketch, pointId, arc) {
  if (pointId === arc.center || pointId === arc.start || pointId === arc.end) return;
  if (findRadiusRelation(sketch, arc.center, arc.start, pointId)) return;
  keepTrimRelation(sketch, pointId, [pointId, arc.center, arc.start], () => {
    if (!sketch.relations) sketch.relations = [];
    const relation = { id: newId(), type: "radius", center: arc.center, start: arc.start, end: pointId, driven: "end" };
    sketch.relations.push(relation);
    snapOntoRadius(sketch, relation, pointId);
    return true;
  });
}

function holdTrimNodeOnCut(sketch, pointId, cut) {
  const line = cut.line && sketchLineById(sketch, cut.line);
  if (line) holdTrimNodeOnLine(sketch, pointId, line.a, line.b);
  const arc = cut.arc && sketchArcById(sketch, cut.arc);
  if (arc) holdTrimNodeOnArc(sketch, pointId, arc);
}

function trimLineToConstruction(target) {
  if (!sketchEditActive() || !target) return false;
  const sketch = selectedSketch;
  const line = sketchLineById(sketch, target.lineId);
  if (!line || line.construction || !sketchLineEnds(sketch, line)) return false;
  if (!target.from || !target.to || trimNodeKey(target.from) === trimNodeKey(target.to)) return false;
  const startId = line.a;
  const endId = line.b;
  historyNote();
  const from = target.from.id || ensureSketchPointAt(sketch, target.from.at).id;
  const to = target.to.id || ensureSketchPointAt(sketch, target.to.at).id;
  const pieces = [];
  if (from !== startId) pieces.push({ a: startId, b: from });
  pieces.push({ a: from, b: to, construction: true });
  if (to !== endId) pieces.push({ a: to, b: endId });
  const fresh = [];
  for (const piece of pieces) {
    const existing = findSketchLine(sketch, piece.a, piece.b);
    if (existing && existing !== line) {
      if (piece.construction) existing.construction = true;
      continue;
    }
    fresh.push(piece);
  }
  const keep = fresh.find((piece) => !piece.construction) || fresh[0] || null;
  const replacement = fresh.map((piece) => {
    if (piece === keep) {
      line.a = piece.a;
      line.b = piece.b;
      if (piece.construction) line.construction = true;
      return line;
    }
    const next = { id: newId(), a: piece.a, b: piece.b };
    if (piece.construction) next.construction = true;
    return next;
  });
  sketch.lines.splice(sketch.lines.indexOf(line), 1, ...replacement);
  for (const [id, node] of [[from, target.from], [to, target.to]]) {
    if (id === startId || id === endId) continue;
    holdTrimNodeOnLine(sketch, id, startId, endId);
    if (node.cut) holdTrimNodeOnCut(sketch, id, node.cut);
  }
  liveLineSelection();
  trimTarget = null;
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
  return true;
}

function trimAtClient(clientX, clientY) {
  const target = trimTargetAt(clientX, clientY);
  if (!target) return false;
  if (trimStroke && !trimStroke.opened) {
    historyOpen();
    trimStroke.opened = true;
  }
  return trimLineToConstruction(target);
}

function beginTrimStroke(event) {
  if (!trimTool || !sketchEditActive() || event.button !== 0) return false;
  event.preventDefault();
  trimStroke = {
    pointerId: event.pointerId,
    downX: event.clientX,
    downY: event.clientY,
    x: event.clientX,
    y: event.clientY,
    dragging: false,
    opened: false,
    capture: event.currentTarget,
  };
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (error) {
    // A pointer that already ended has no capture target.
  }
  trimAtClient(event.clientX, event.clientY);
  updateTrimCursor(event);
  return true;
}

// A drag trims each section the pointer crosses. Short steps keep a fast
// stroke from skipping a short section.
function moveTrimStroke(event) {
  const stroke = trimStroke;
  if (!stroke || event.pointerId !== stroke.pointerId) return false;
  if (!stroke.dragging && Math.hypot(event.clientX - stroke.downX, event.clientY - stroke.downY) <= TRIM_DRAG_PX) return true;
  stroke.dragging = true;
  const dx = event.clientX - stroke.x;
  const dy = event.clientY - stroke.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
  for (let i = 1; i <= steps; i++) trimAtClient(stroke.x + (dx * i) / steps, stroke.y + (dy * i) / steps);
  stroke.x = event.clientX;
  stroke.y = event.clientY;
  updateTrimCursor(event);
  return true;
}

function finishTrimStroke(event) {
  const stroke = trimStroke;
  if (!stroke || event.pointerId !== stroke.pointerId) return false;
  trimStroke = null;
  if (stroke.capture && stroke.capture.hasPointerCapture(event.pointerId)) {
    stroke.capture.releasePointerCapture(event.pointerId);
  }
  if (stroke.opened) historyClose();
  return true;
}

function chooseConstructionMode(next) {
  closeConstructionMenu();
  if (!sketchEditActive()) return;
  if (next === "trim") {
    constructionMode = "trim";
    setTrimTool(true);
    return;
  }
  constructionMode = "line";
  if (trimTool) setTrimTool(false);
  toggleConstruction();
  paintSplineTool();
}

function setLineTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) {
    lineAnchor = null;
    lineCursor = null;
    lineHover = null;
    lastLineStamp = 0;
    activeSketchSnap = null;
    viewport.classList.remove("line-snap");
  }
  lineTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

function updateLineCursor(event) {
  if (!lineTool || !sketchEditActive() || lineDrag) return;
  if (event && Number.isFinite(event.clientX)) {
    lineHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  }
  const hit = pointerOnSketch(event);
  lineCursor = hit ? [hit.point[0], hit.point[1]] : null;
  viewport.classList.toggle("line-snap", !!(hit && hit.snapped));
  if (lineAnchor) layoutDesignSketch();
}

function releaseLineAnchor(keepStamp) {
  if (!keepStamp) lastLineStamp = 0;
  if (!lineAnchor) return;
  lineAnchor = null;
  layoutDesignSketch();
}

function placeLinePoint(event) {
  if (!lineTool || !sketchEditActive()) return;
  const now = performance.now();
  const repeat = lastLineStamp
    && now - lastLineStamp < 500
    && Math.hypot(event.clientX - lastLineX, event.clientY - lastLineY) <= 14;
  if (repeat) {
    releaseLineAnchor(false);
    return;
  }
  const hit = pointerOnSketch(event);
  if (!hit) return;
  const pointId = hit.reuseId || null;
  const at = [hit.point[0], hit.point[1]];
  lastLineStamp = now;
  lastLineX = event.clientX;
  lastLineY = event.clientY;
  if (!lineAnchor) {
    lineAnchor = { at, pointId, axes: pointId ? [] : (hit.relations || []) };
    lineCursor = at.slice();
    layoutDesignSketch();
    return;
  }
  const samePoint = !!(lineAnchor.pointId && pointId && lineAnchor.pointId === pointId);
  const tiny = Math.hypot(at[0] - lineAnchor.at[0], at[1] - lineAnchor.at[1]) < 1e-4;
  if (samePoint || tiny) return;
  if (lineAnchor.pointId && pointId) {
    const existing = findSketchLine(selectedSketch, lineAnchor.pointId, pointId);
    if (existing) {
      lineSelection = [existing.id];
      releaseLineAnchor(true);
      return;
    }
  }
  historyNote();
  const startIsNew = !lineAnchor.pointId;
  const endIsNew = !pointId;
  const startAxes = lineAnchor.axes;
  const start = ensureSketchPointAt(selectedSketch, lineAnchor.at, lineAnchor.pointId);
  const end = ensureSketchPointAt(selectedSketch, at, pointId);
  lineCursor = at.slice();
  if (!start || !end || start.id === end.id) {
    layoutDesignSketch();
    return;
  }
  if (startIsNew) applySnapRelations(selectedSketch, start.id, startAxes);
  if (endIsNew) applySnapRelations(selectedSketch, end.id, bindSnapThrough(hit.relations, start.id));
  const duplicate = findSketchLine(selectedSketch, start.id, end.id);
  if (pointId) lineAnchor = null;
  else lineAnchor = { at: [end.at[0], end.at[1]], pointId: end.id };
  if (duplicate) {
    lineSelection = [duplicate.id];
    layoutDesignSketch();
    return;
  }
  if (!selectedSketch.lines) selectedSketch.lines = [];
  const line = { id: newId(), a: start.id, b: end.id };
  if (constructionDraw) line.construction = true;
  selectedSketch.lines.push(line);
  lineSelection = [line.id];
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function clearRoundAnchor() {
  roundAnchor = null;
  roundCursor = null;
  roundHover = null;
  viewport.classList.remove("circle-snap", "arc-snap");
}

function setCircleTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) clearRoundAnchor();
  circleTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

function setArcTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) clearRoundAnchor();
  arcTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

function updateRoundCursor(event) {
  if ((!circleTool && !arcTool) || !sketchEditActive() || arcDrag) return;
  if (event && Number.isFinite(event.clientX)) {
    roundHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  }
  const hit = pointerOnSketch(event);
  roundCursor = hit ? [hit.point[0], hit.point[1]] : null;
  viewport.classList.toggle("circle-snap", !!(circleTool && hit && hit.snapped));
  viewport.classList.toggle("arc-snap", !!(arcTool && hit && hit.snapped));
  if (roundAnchor) layoutDesignSketch();
}

function roundClick(hit) {
  return {
    at: [hit.point[0], hit.point[1]],
    pointId: hit.reuseId || null,
    axes: hit.reuseId ? [] : (hit.relations || []),
  };
}

function commitRound(spec) {
  const sketch = selectedSketch;
  if (!sketch) return;
  if (Math.hypot(spec.start.at[0] - spec.center.at[0], spec.start.at[1] - spec.center.at[1]) < 1e-4) return;
  if (!spec.full) {
    const aimed = spec.end.pointId
      ? spec.end.at
      : pointOnCircle(spec.center.at, spec.start.at, spec.end.at);
    if (!aimed) return;
    if (Math.hypot(aimed[0] - spec.start.at[0], aimed[1] - spec.start.at[1]) < 1e-4) return;
    if (Math.hypot(aimed[0] - spec.center.at[0], aimed[1] - spec.center.at[1]) < 1e-4) return;
  }
  historyNote();
  const centerFresh = !spec.center.pointId;
  const startFresh = !spec.start.pointId;
  const center = ensureSketchPointAt(sketch, spec.center.at, spec.center.pointId);
  const start = ensureSketchPointAt(sketch, spec.start.at, spec.start.pointId);
  if (!center || !start || center.id === start.id) {
    layoutDesignSketch();
    return;
  }
  if (centerFresh) applySnapRelations(sketch, center.id, spec.center.axes);
  if (startFresh) applySnapRelations(sketch, start.id, bindSnapThrough(spec.start.axes, center.id));
  let end = start;
  if (!spec.full) {
    const endFresh = !spec.end.pointId;
    const seeded = spec.end.at.slice();
    if (endFresh) {
      const onCircle = pointOnCircle(center.at, start.at, seeded);
      if (onCircle) {
        seeded[0] = onCircle[0];
        seeded[1] = onCircle[1];
      }
    }
    end = ensureSketchPointAt(sketch, seeded, spec.end.pointId);
    if (!end || end.id === center.id || end.id === start.id) {
      layoutDesignSketch();
      return;
    }
    if (!sketch.relations) sketch.relations = [];
    if (!findRadiusRelation(sketch, center.id, start.id, end.id)) {
      sketch.relations.push({
        id: newId(),
        type: "radius",
        center: center.id,
        start: start.id,
        end: end.id,
      });
    }
    if (endFresh) applySnapRelations(sketch, end.id, bindSnapThrough(spec.end.axes, center.id));
    else {
      const preferred = new Map([[end.id, [end.at[0], end.at[1]]]]);
      const held = new Map();
      for (const point of sketch.points || []) {
        if (!point || !point.at || point.id === end.id) continue;
        if (!pointHasRelation(sketch, point.id)) continue;
        held.set(point.id, [point.at[0], point.at[1]]);
      }
      solveSketchDistances(sketch, preferred, held);
    }
  }
  const clockwise = spec.full ? true : arcClockwiseOf(center.at, start.at, end.at);
  if (!sketch.arcs) sketch.arcs = [];
  const arc = {
    id: newId(),
    center: center.id,
    start: start.id,
    end: spec.full ? start.id : end.id,
    full: !!spec.full,
    clockwise,
  };
  sketch.arcs.push(arc);
  arcSelection = [arc.id];
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function placeRoundPoint(event, tool) {
  if (tool === "circle" && !circleTool) return;
  if (tool === "arc" && !arcTool) return;
  if (!sketchEditActive()) return;
  const hit = pointerOnSketch(event);
  if (!hit) return;
  const click = roundClick(hit);
  if (!roundAnchor || roundAnchor.tool !== tool) {
    roundAnchor = { tool, center: click, start: null };
    roundCursor = click.at.slice();
    layoutDesignSketch();
    return;
  }
  const center = roundAnchor.center;
  if (Math.hypot(click.at[0] - center.at[0], click.at[1] - center.at[1]) < 1e-4) return;
  if (click.pointId && click.pointId === center.pointId) return;
  if (tool === "circle") {
    commitRound({ full: true, center, start: click });
    roundAnchor = null;
    roundCursor = click.at.slice();
    return;
  }
  if (!roundAnchor.start) {
    roundAnchor = { tool, center, start: click };
    roundCursor = click.at.slice();
    layoutDesignSketch();
    return;
  }
  const start = roundAnchor.start;
  if (click.pointId && (click.pointId === start.pointId || click.pointId === center.pointId)) return;
  const aimed = click.pointId ? click.at : pointOnCircle(center.at, start.at, click.at);
  if (!aimed || Math.hypot(aimed[0] - start.at[0], aimed[1] - start.at[1]) < 1e-4) return;
  commitRound({
    full: false,
    center,
    start,
    end: { at: click.pointId ? click.at : aimed, pointId: click.pointId, axes: click.axes },
  });
  roundAnchor = null;
  roundCursor = aimed.slice();
}

function forwardRoundPlacement(event) {
  if (event.button !== 0 || (!circleTool && !arcTool)) return false;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  placeRoundPoint(event, circleTool ? "circle" : "arc");
  return true;
}

function setSplineTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && edgeTool) setEdgeTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) {
    discardSplineDraft();
    clearSplineCursor();
    lastSplineStamp = 0;
  }
  splineTool = !!on;
  paintSplineTool();
  syncDesignSketchModel();
  layoutDesignSketch();
}

// Edge detect places a node on a corner. Holding fits the image back to the
// previous node, and dragging left or right changes how many points that
// section uses. A later entity tool can consume the same trace. Thin strokes
// collapse to the centerline; thicker parallel edges stay separate.
const EDGE_LINE_PX = 12;
const EDGE_FIT_MIN_MM = 0.05;
const EDGE_FIT_MAX_MM = 50;
const EDGE_TANGENT_COS = Math.cos(15 * Math.PI / 180);
const EDGE_NODE_PX = 14;
const EDGE_HIGH = 22;
const EDGE_LOW = 8;
const edgeWorld = new THREE.Vector3();
const edgeHit = new THREE.Vector3();
const edgePlane = new THREE.Plane();

function formatFitMm(value) {
  return String(Math.round(value * 100) / 100);
}

function edgeFitTolerance() {
  if (!Number.isFinite(edgeFitMm)) return 1;
  return Math.min(EDGE_FIT_MAX_MM, Math.max(EDGE_FIT_MIN_MM, edgeFitMm));
}

async function applyEdgeFit(raw, writeBack) {
  const spec = { kind: "number", min: EDGE_FIT_MIN_MM, max: EDGE_FIT_MAX_MM, seed: edgeFitMm, fitError: "Enter a fit from 0.05 to 50." };
  const parsed = writeBack ? await settleMeasureInput(edgeFitInput, spec) : readMeasureText(raw, spec);
  if (!parsed.ok) {
    if (parsed.error) variableStatus(parsed.error);
    if (writeBack && edgeFitInput && !loneGlobalName(raw)) edgeFitInput.value = formatFitMm(edgeFitMm);
    return;
  }
  const next = parsed.value;
  if (writeBack && edgeFitInput) {
    edgeFitInput.value = parsed.expression ? parsed.expression : parsed.variable ? shownGlobal(parsed.name) : formatFitMm(next);
  }
  if (Math.abs(next - edgeFitMm) < 1e-6) return;
  edgeFitMm = next;
  if (edgeStroke) {
    edgeStroke.baseMm = edgeFitTolerance();
    refitEdgeStroke({ clientX: edgeStroke.startX, clientY: edgeStroke.startY });
    return;
  }
  if (edgeTool && edgeHover) updateEdgeCursor(edgeHover);
}

function clearEdgePreview() {
  if (edgeStroke && edgeStroke.capture && edgeStroke.capture.hasPointerCapture(edgeStroke.pointerId)) {
    edgeStroke.capture.releasePointerCapture(edgeStroke.pointerId);
  }
  edgePreview = null;
  edgeHover = null;
  edgeHoverKey = "";
  edgeCorner = null;
  edgeStroke = null;
  edgeAnchor = null;
  viewport.classList.remove("edge-snap", "edge-corner", "edge-drag");
}

function setEdgeTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && rectangleTool) setRectangleTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) {
    clearEdgePreview();
    activeSketchSnap = null;
  }
  edgeTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

// A rectangle is axis-aligned on the sketch plane. Centre and corner uses the
// first click as the centre and the second as a corner. Corner corner uses the
// two clicks as opposite corners. The committed shape is four lines: the
// horizontal edges share Y, and the vertical edges share X. R and G select
// those definitions.
function rectangleCorners(anchor, other, definition) {
  if (!anchor || !other) return null;
  const ax = anchor[0];
  const ay = anchor[1];
  const bx = other[0];
  const by = other[1];
  const width = Math.abs(bx - ax);
  const height = Math.abs(by - ay);
  if (width < 1e-4 || height < 1e-4) return null;
  let minX;
  let minY;
  let maxX;
  let maxY;
  if (definition === "center") {
    minX = ax - width;
    maxX = ax + width;
    minY = ay - height;
    maxY = ay + height;
  } else {
    minX = Math.min(ax, bx);
    maxX = Math.max(ax, bx);
    minY = Math.min(ay, by);
    maxY = Math.max(ay, by);
  }
  return [
    [minX, minY],
    [maxX, minY],
    [maxX, maxY],
    [minX, maxY],
  ];
}

function curveSnapPoints() {
  return [];
}

function sketchPointIdAt(sketch, at) {
  if (!sketch || !at) return null;
  for (const point of sketch.points || []) {
    if (!point || !point.id || !point.at) continue;
    if (Math.hypot(point.at[0] - at[0], point.at[1] - at[1]) < 1e-4) return point.id;
  }
  return null;
}

function pushAxisRelation(sketch, pointId, throughId, axis) {
  if (!sketch || !pointId || !throughId || pointId === throughId) return false;
  if (axis !== "x" && axis !== "y") return false;
  if (!sketchPointById(sketch, pointId)) return false;
  if (!sketchEndpoint(sketch, throughId)) return false;
  if (findLineRelation(sketch, { point: pointId, through: throughId, axis })) return false;
  if (!sketch.relations) sketch.relations = [];
  const relation = {
    id: newId(),
    type: "line",
    point: pointId,
    through: throughId,
    axis,
  };
  sketch.relations.push(relation);
  snapOntoLine(sketch, relation);
  return true;
}

function pushOnLineRelation(sketch, pointId, throughId, towardId) {
  if (!sketch || !pointId || !throughId || !towardId) return false;
  if (pointId === throughId || pointId === towardId || throughId === towardId) return false;
  if (!sketchPointById(sketch, pointId)) return false;
  if (!sketchEndpoint(sketch, throughId) || !sketchEndpoint(sketch, towardId)) return false;
  if (findLineRelation(sketch, { point: pointId, through: throughId, toward: towardId })) return false;
  if (!sketch.relations) sketch.relations = [];
  const relation = {
    id: newId(),
    type: "line",
    point: pointId,
    through: throughId,
    toward: towardId,
  };
  sketch.relations.push(relation);
  snapOntoLine(sketch, relation);
  return true;
}

// Centre and corner also keeps a construction diagonal and a centre point
// constrained to that diagonal's midpoint. Those can be deleted later.
function attachRectangleCenter(sketch, cornerIds, centerClick, fresh) {
  if (!sketch || !cornerIds || cornerIds.length < 4 || !centerClick || !centerClick.at) return;
  const a = cornerIds[0];
  const c = cornerIds[2];
  if (!a || !c || a === c) return;
  let reuse = null;
  if (centerClick.reuseId && sketchPointById(sketch, centerClick.reuseId) && !cornerIds.includes(centerClick.reuseId)) {
    reuse = centerClick.reuseId;
  } else {
    const atId = sketchPointIdAt(sketch, centerClick.at);
    if (atId && !cornerIds.includes(atId)) reuse = atId;
  }
  const point = ensureSketchPointAt(sketch, centerClick.at, reuse);
  if (!reuse) {
    fresh.add(point.id);
    for (const spec of centerClick.axes || []) {
      if (!spec) continue;
      if (spec.toward) pushOnLineRelation(sketch, point.id, spec.through, spec.toward);
      else pushAxisRelation(sketch, point.id, spec.through, spec.axis);
    }
  }
  if (!sketch.lines) sketch.lines = [];
  if (!findSketchLine(sketch, a, c)) {
    sketch.lines.push({ id: newId(), a, b: c, construction: true });
  }
  if (midpointRefsOk(point.id, a, c) && !findSketchMidpoint(sketch, point.id, a, c)) {
    if (!sketch.relations) sketch.relations = [];
    sketch.relations.push({
      id: newId(),
      type: "midpoint",
      point: point.id,
      a,
      b: c,
    });
  }
}

// Corners run anti-clockwise from the minimum. Even edges are horizontal.
// A click can reuse the point it landed on and keep that snap's relations.
// Passing solve settles those relations against the rest of the sketch.
function commitRectangleCorners(sketch, corners, clicks, solve, centerClick) {
  const ids = [];
  const fresh = new Set();
  for (const at of corners) {
    const click = (clicks || []).find((item) => (
      item && Math.hypot(item.at[0] - at[0], item.at[1] - at[1]) < 1e-4
    ));
    const reuse = (click && click.reuseId) || sketchPointIdAt(sketch, at) || null;
    const point = ensureSketchPointAt(sketch, at, reuse);
    ids.push(point.id);
    if (!reuse) fresh.add(point.id);
    if (click) click.pointId = point.id;
  }
  if (!sketch.lines) sketch.lines = [];
  const lineIds = [];
  for (let i = 0; i < 4; i++) {
    const a = ids[i];
    const b = ids[(i + 1) % 4];
    if (!a || !b || a === b) continue;
    let line = findSketchLine(sketch, a, b);
    if (!line) {
      line = { id: newId(), a, b };
      if (constructionDraw) line.construction = true;
      sketch.lines.push(line);
    }
    lineIds.push(line.id);
    pushAxisRelation(sketch, a, b, i % 2 === 0 ? "y" : "x");
  }
  for (const click of clicks || []) {
    if (!click || !click.pointId || !fresh.has(click.pointId)) continue;
    for (const spec of click.axes || []) {
      if (!spec) continue;
      if (spec.toward) pushOnLineRelation(sketch, click.pointId, spec.through, spec.toward);
      else pushAxisRelation(sketch, click.pointId, spec.through, spec.axis);
    }
  }
  if (centerClick) attachRectangleCenter(sketch, ids, centerClick, fresh);
  if (solve) {
    const preferred = new Map();
    const held = new Map();
    for (const id of fresh) {
      const point = sketchPointById(sketch, id);
      if (point && point.at) preferred.set(id, [point.at[0], point.at[1]]);
    }
    for (const point of sketch.points || []) {
      if (!point || !point.at || preferred.has(point.id)) continue;
      if (!pointHasRelation(sketch, point.id)) continue;
      held.set(point.id, [point.at[0], point.at[1]]);
    }
    solveSketchDistances(sketch, preferred, held);
  }
  return lineIds;
}

function blankSnap(raw) {
  return {
    point: raw ? [raw[0], raw[1]] : null,
    snapped: false,
    reuseId: null,
    relations: [],
    guides: [],
  };
}

function snapRank(ref) {
  if (!ref || !ref.id) return 0;
  if (ref.id === PENDING_ANCHOR) return 4;
  if (ref.local) return 3;
  if (ref.id === ORIGIN_KEY) return 1;
  return 2;
}

function ownedSnapId(ref) {
  if (!ref || !ref.local || !ref.id || ref.id === PENDING_ANCHOR || ref.id === ORIGIN_KEY) return null;
  return ref.id;
}

function takeSnap(best, candidate) {
  if (!best) return true;
  if (candidate.dist < best.dist - 0.5) return true;
  if (candidate.dist > best.dist + 0.5) return false;
  if (candidate.along + 0.5 < best.along) return true;
  if (candidate.along > best.along + 0.5) return false;
  return candidate.rank > best.rank;
}

function sketchSnapRefs(sketch, extra) {
  const refs = [{ id: ORIGIN_KEY, at: [0, 0] }];
  const pushPoints = (source, local) => {
    for (const point of source.points || []) {
      if (!point || !point.id) continue;
      const at = sketchEndpoint(sketch, point.id);
      if (!at) continue;
      refs.push({ id: point.id, at: [at[0], at[1]], local: !!local });
    }
  };
  pushPoints(sketch, true);
  for (const other of sketches) {
    if (!other || other === sketch) continue;
    pushPoints(other, false);
  }
  for (const vertex of topology.vertices.values()) {
    if (!topologyShownInSketch(vertex, sketch)) continue;
    const at = topologySketchPoint(sketch, vertex.id);
    if (!at) continue;
    refs.push({ id: vertex.id, at: [at[0], at[1]], local: false });
  }
  for (const curve of sketch.curves || []) {
    for (const point of curveSnapPoints(curve)) {
      if (!point) continue;
      refs.push({ id: null, at: [point[0], point[1]] });
    }
  }
  for (const ref of extra || []) {
    if (!ref || !ref.at) continue;
    refs.push({ id: ref.id || null, at: [ref.at[0], ref.at[1]] });
  }
  return refs;
}

function segmentClosest(a, b, p) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return null;
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len2));
  return { at: [a[0] + t * dx, a[1] + t * dy], t };
}

function closestSketchLine(plane, raw) {
  if (!selectedSketch) return null;
  let best = null;
  const consider = (line) => {
    if (!line || line.a === line.b) return;
    const ends = [sketchEndpoint(selectedSketch, line.a), sketchEndpoint(selectedSketch, line.b)];
    if (!ends[0] || !ends[1]) return;
    const foot = segmentClosest(ends[0], ends[1], raw);
    if (!foot) return;
    const dist = screenSpan(plane, raw, foot.at);
    if (dist > SKETCH_SNAP_PX) return;
    const along = Math.min(screenSpan(plane, foot.at, ends[0]), screenSpan(plane, foot.at, ends[1]));
    if (best && (dist > best.dist + 0.5 || (dist >= best.dist - 0.5 && along >= best.along))) return;
    best = { line, ends, at: foot.at, dist, along };
  };
  for (const line of selectedSketch.lines || []) consider(line);
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    for (const line of other.lines || []) consider(line);
  }
  for (const edge of topology.edges.values()) {
    if (!edge.line || !topologyShownInSketch(edge, selectedSketch)) continue;
    consider({ id: edge.id, a: edge.a, b: edge.b });
  }
  return best;
}

function axisRestatesLine(axisSnap, ends) {
  if (!axisSnap || !axisSnap.ref || !axisSnap.ref.at || !ends) return false;
  const a = ends[0];
  const b = ends[1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) return false;
  const parallel = axisSnap.axis === "x" ? Math.abs(dx) / len < 1e-3 : Math.abs(dy) / len < 1e-3;
  if (!parallel) return false;
  const ref = axisSnap.ref.at;
  const cross = Math.abs((ref[0] - a[0]) * dy - (ref[1] - a[1]) * dx) / len;
  return cross <= 1e-3;
}

function intersectSegmentAxis(lineSnap, axisSnap, plane, raw) {
  if (!axisSnap || !axisSnap.ref || !axisSnap.ref.id) return null;
  if (axisRestatesLine(axisSnap, lineSnap.ends)) return null;
  const a = lineSnap.ends[0];
  const b = lineSnap.ends[1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  if (Math.hypot(dx, dy) < 1e-8) return null;
  let t;
  if (axisSnap.axis === "x") {
    if (Math.abs(dx) < 1e-9) return null;
    t = (axisSnap.ref.at[0] - a[0]) / dx;
  } else {
    if (Math.abs(dy) < 1e-9) return null;
    t = (axisSnap.ref.at[1] - a[1]) / dy;
  }
  if (t < -1e-4 || t > 1 + 1e-4) return null;
  t = Math.max(0, Math.min(1, t));
  const at = [a[0] + t * dx, a[1] + t * dy];
  const endGap = Math.min(screenSpan(plane, at, a), screenSpan(plane, at, b));
  if (endGap < 2) return null;
  return { at, dist: screenSpan(plane, raw, at) };
}

function onOpenSegment(plane, ends, at) {
  const foot = segmentClosest(ends[0], ends[1], at);
  if (!foot) return false;
  if (screenSpan(plane, at, foot.at) > 1.5) return false;
  const endGap = Math.min(screenSpan(plane, foot.at, ends[0]), screenSpan(plane, foot.at, ends[1]));
  return endGap >= 2;
}

// The pointer snaps to a point, a line, or a horizontal or vertical alignment,
// only inside SKETCH_SNAP_PX. A point wins. A line wins a tie with an alignment.
// Shift leaves the raw pointer. Relations are the coincident, on-line,
// horizontal, or vertical constraint that matches the snap; a curve point can
// move the pointer without a relation. Points and lines of other sketches are
// included by their projection onto this plane, including a perpendicular
// plane. Landing on one does not reuse that point: the new point keeps the
// relation, and the other sketch is not moved.
function resolveSketchSnap(event, raw, options) {
  if (!selectedSketch || !raw) return blankSnap(raw);
  if (!event || event.shiftKey) return blankSnap(raw);
  const plane = selectedSketch.plane;
  const extra = options && options.extra || [];
  const axisOnly = options && options.axisOnly || [];
  const refs = sketchSnapRefs(selectedSketch, extra);
  const axisRefs = axisOnly.reduce((list, ref) => {
    if (ref && ref.at) list.push({ id: null, at: [ref.at[0], ref.at[1]] });
    return list;
  }, refs.slice());
  let bestPoint = null;
  for (const ref of refs) {
    const dist = screenSpan(plane, raw, ref.at);
    if (dist > SKETCH_SNAP_PX) continue;
    const candidate = { ref, dist, along: dist, rank: snapRank(ref) };
    if (takeSnap(bestPoint, candidate)) bestPoint = candidate;
  }
  let bestX = null;
  let bestY = null;
  for (const ref of axisRefs) {
    for (const axis of ["x", "y"]) {
      const at = axis === "x" ? [ref.at[0], raw[1]] : [raw[0], ref.at[1]];
      const dist = screenSpan(plane, raw, at);
      if (dist > SKETCH_SNAP_PX) continue;
      const along = screenSpan(plane, ref.at, at);
      const candidate = { ref, dist, along, rank: snapRank(ref), axis };
      const best = axis === "x" ? bestX : bestY;
      if (!takeSnap(best, candidate)) continue;
      if (axis === "x") bestX = candidate;
      else bestY = candidate;
    }
  }
  const finish = (at, relationList, guideList, reuseId, lineId) => ({
    point: [at[0], at[1]],
    snapped: true,
    reuseId: reuseId || null,
    relations: relationList,
    guides: guideList,
    lineId: lineId || null,
  });
  if (bestPoint) {
    const ref = bestPoint.ref;
    const landed = ref.at;
    const relations = [];
    if (ref.id) {
      relations.push({ through: ref.id, axis: "x" }, { through: ref.id, axis: "y" });
    }
    for (const candidate of [bestX, bestY]) {
      if (!candidate || !candidate.ref.id || candidate.ref.id === ref.id) continue;
      const mismatch = candidate.axis === "x"
        ? Math.abs(landed[0] - candidate.ref.at[0])
        : Math.abs(landed[1] - candidate.ref.at[1]);
      if (mismatch <= 1e-4) relations.push({ through: candidate.ref.id, axis: candidate.axis });
    }
    return finish(landed, relations, [], ownedSnapId(ref));
  }
  const guidesFor = (candidates) => candidates.filter(Boolean).map((candidate) => ({
    at: [candidate.ref.at[0], candidate.ref.at[1]],
    axis: candidate.axis,
  }));
  const relationsFor = (candidates) => candidates.filter((candidate) => candidate && candidate.ref.id).map((candidate) => ({
    through: candidate.ref.id,
    axis: candidate.axis,
  }));
  let legacy = null;
  if (bestX && bestY) {
    const at = [bestX.ref.at[0], bestY.ref.at[1]];
    if (screenSpan(plane, raw, at) <= SKETCH_SNAP_PX * Math.SQRT2) {
      const same = bestX.ref === bestY.ref || (
        bestX.ref.id && bestX.ref.id === bestY.ref.id
      );
      const reuseId = same ? ownedSnapId(bestX.ref) : null;
      legacy = finish(same ? bestX.ref.at : at, relationsFor([bestX, bestY]), guidesFor([bestX, bestY]), reuseId);
    }
  }
  if (!legacy) {
    const one = !bestX ? bestY : !bestY ? bestX : bestX.dist <= bestY.dist ? bestX : bestY;
    if (one) {
      const at = one.axis === "x" ? [one.ref.at[0], raw[1]] : [raw[0], one.ref.at[1]];
      legacy = finish(at, relationsFor([one]), guidesFor([one]), null);
    }
  }
  const lineSnap = closestSketchLine(plane, raw);
  if (!lineSnap) return legacy || blankSnap(raw);
  const onLine = [{ through: lineSnap.line.a, toward: lineSnap.line.b }];
  const axisCount = (list) => (list || []).filter((spec) => spec && (spec.axis === "x" || spec.axis === "y")).length;
  let lineBest = {
    at: lineSnap.at,
    dist: lineSnap.dist,
    relations: onLine,
    guides: [],
    rank: 2,
  };
  for (const axis of [bestX, bestY]) {
    const hit = intersectSegmentAxis(lineSnap, axis, plane, raw);
    if (!hit || hit.dist > SKETCH_SNAP_PX * Math.SQRT2) continue;
    const candidate = {
      at: hit.at,
      dist: hit.dist,
      relations: onLine.concat(relationsFor([axis])),
      guides: guidesFor([axis]),
      rank: 3,
    };
    const better = candidate.dist < lineBest.dist - 0.5
      || (candidate.dist <= lineBest.dist + 0.5 && candidate.rank > lineBest.rank);
    if (better) lineBest = candidate;
  }
  if (!legacy) return finish(lineBest.at, lineBest.relations, lineBest.guides, null, lineSnap.line.id);
  const legacyDist = screenSpan(plane, raw, legacy.point);
  const samePlace = screenSpan(plane, legacy.point, lineBest.at) <= 1.5;
  if (samePlace && axisCount(legacy.relations) >= 2) return legacy;
  if (!samePlace && legacyDist < lineBest.dist - 0.5) {
    if (!legacy.reuseId && axisCount(legacy.relations) < 2 && onOpenSegment(plane, lineSnap.ends, legacy.point)) {
      return finish(legacy.point, legacy.relations.concat(onLine), legacy.guides, null, lineSnap.line.id);
    }
    return legacy;
  }
  if (samePlace) {
    const relations = lineBest.relations.slice();
    for (const spec of legacy.relations) {
      if (!spec || spec.toward || (spec.axis !== "x" && spec.axis !== "y")) continue;
      const axis = spec.axis === "x" ? bestX : bestY;
      if (axis && axis.axis === spec.axis && axisRestatesLine(axis, lineSnap.ends)) continue;
      const dup = relations.some((item) => item.axis === spec.axis && item.through === spec.through && !item.toward);
      if (!dup) relations.push(spec);
    }
    const guides = lineBest.guides.concat(legacy.guides).slice(0, 2);
    return finish(lineBest.at, relations, guides, legacy.reuseId, lineSnap.line.id);
  }
  return finish(lineBest.at, lineBest.relations, lineBest.guides, null, lineSnap.line.id);
}

function pointerOnSketch(event) {
  if (!selectedSketch || !event || !Number.isFinite(event.clientX)) {
    activeSketchSnap = null;
    return null;
  }
  const raw = eventToPlanePoint(event, selectedSketch.plane);
  if (!raw) {
    activeSketchSnap = null;
    return null;
  }
  const extra = [];
  if (lineTool && lineAnchor && !lineAnchor.pointId && lineAnchor.at) {
    extra.push({ id: PENDING_ANCHOR, at: lineAnchor.at });
  }
  const snap = resolveSketchSnap(event, raw, { extra });
  activeSketchSnap = snap.snapped ? snap : null;
  return snap;
}

function setRectangleTool(on) {
  if (!sketchEditActive()) on = false;
  if (on && splineTool) setSplineTool(false);
  if (on && edgeTool) setEdgeTool(false);
  if (on && pointTool) setPointTool(false);
  if (on && lineTool) setLineTool(false);
  if (on && circleTool) setCircleTool(false);
  if (on && arcTool) setArcTool(false);
  if (on && trimTool) setTrimTool(false);
  if (!on) {
    rectangleAnchor = null;
    rectangleCursor = null;
    rectangleHover = null;
    activeSketchSnap = null;
    viewport.classList.remove("rect-snap");
  }
  rectangleTool = !!on;
  paintSplineTool();
  layoutDesignSketch();
}

function useRectangleShortcut(definition) {
  if (!sketchEditActive() || placeState !== "idle" || sketchArm) return false;
  const next = definition === "corner" ? "corner" : "center";
  if (rectangleTool && rectangleMode === next) {
    if (rectangleAnchor) {
      rectangleAnchor = null;
      layoutDesignSketch();
      return true;
    }
    setRectangleTool(false);
    return true;
  }
  rectangleMode = next;
  closeRectMenu();
  rectangleAnchor = null;
  if (!rectangleTool) setRectangleTool(true);
  else {
    paintSplineTool();
    if (rectangleHover) updateRectangleCursor(rectangleHover);
    else layoutDesignSketch();
  }
  return true;
}

function updateRectangleCursor(event) {
  if (!rectangleTool || !sketchEditActive()) return;
  if (event && Number.isFinite(event.clientX)) {
    rectangleHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  }
  const hit = pointerOnSketch(event);
  rectangleCursor = hit ? hit.point : null;
  viewport.classList.toggle("rect-snap", !!(hit && hit.snapped));
  layoutDesignSketch();
}

function placeRectanglePoint(event) {
  if (!rectangleTool || !sketchEditActive()) return;
  const hit = pointerOnSketch(event);
  if (!hit) return;
  if (!rectangleAnchor) {
    rectangleAnchor = {
      at: [hit.point[0], hit.point[1]],
      pointId: hit.reuseId || null,
      axes: hit.reuseId ? [] : (hit.relations || []).slice(),
    };
    rectangleCursor = rectangleAnchor.at.slice();
    layoutDesignSketch();
    return;
  }
  const corners = rectangleCorners(rectangleAnchor.at, hit.point, rectangleMode);
  if (!corners) return;
  historyNote();
  const clicks = [];
  if (rectangleMode === "corner") {
    clicks.push({
      at: rectangleAnchor.at,
      reuseId: rectangleAnchor.pointId,
      axes: rectangleAnchor.axes,
    });
  }
  clicks.push({
    at: [hit.point[0], hit.point[1]],
    reuseId: hit.reuseId || null,
    axes: hit.reuseId ? [] : (hit.relations || []),
  });
  const centerClick = rectangleMode === "center" ? {
    at: rectangleAnchor.at,
    reuseId: rectangleAnchor.pointId,
    axes: rectangleAnchor.axes,
  } : null;
  lineSelection = commitRectangleCorners(selectedSketch, corners, clicks, true, centerClick);
  rectangleAnchor = null;
  rectangleCursor = [hit.point[0], hit.point[1]];
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function tangentsParallel(a, b) {
  if (!a || !b) return false;
  return Math.abs(a[0] * b[0] + a[1] * b[1]) >= EDGE_TANGENT_COS;
}

function alignTangent(base, other) {
  if (!other) return base;
  const dot = base[0] * other[0] + base[1] * other[1];
  return dot < 0 ? [-other[0], -other[1]] : [other[0], other[1]];
}

function averageTangent(a, b) {
  const other = alignTangent(a, b);
  const x = a[0] + other[0];
  const y = a[1] + other[1];
  const len = Math.hypot(x, y);
  if (len < 1e-6) return [a[0], a[1]];
  return [x / len, y / len];
}

function endChord(points, atStart) {
  if (!points || points.length < 2) return 0;
  if (atStart) return Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]);
  const n = points.length;
  return Math.hypot(points[n - 1][0] - points[n - 2][0], points[n - 1][1] - points[n - 2][1]);
}

function unitTangentAtEnd(points, handles, atStart) {
  if (!points || points.length < 2) return null;
  const deriv = splineDerivatives(points, false, handles);
  const raw = deriv && (atStart ? deriv.out[0] : deriv.inn[points.length - 1]);
  if (raw) {
    const len = Math.hypot(raw[0], raw[1]);
    if (len >= 1e-8) return [raw[0] / len, raw[1] / len];
  }
  const chord = atStart ? endChord(points, true) : endChord(points, false);
  if (chord < 1e-8) return null;
  if (atStart) return [(points[1][0] - points[0][0]) / chord, (points[1][1] - points[0][1]) / chord];
  const n = points.length;
  return [(points[n - 1][0] - points[n - 2][0]) / chord, (points[n - 1][1] - points[n - 2][1]) / chord];
}

function unitNodeTangent(curve, index) {
  const points = splineCoords(selectedSketch, curve);
  if (!points || points.length < 2 || points.some((point) => !point)) return null;
  const deriv = splineDerivatives(points, !!curve.closed, curve.handles);
  const raw = deriv && (deriv.out[index] || deriv.inn[index]);
  if (!raw) return null;
  const len = Math.hypot(raw[0], raw[1]);
  if (len < 1e-8) return null;
  return [raw[0] / len, raw[1] / len];
}

function makeJunctionHandle(tIn, tOut, parallel, scale) {
  if (!tIn || !tOut || !(scale > 1e-8)) return null;
  if (parallel) {
    const dir = averageTangent(tIn, tOut);
    return [dir[0] * scale / 3, dir[1] * scale / 3];
  }
  return {
    locked: false,
    pos: [tOut[0] * scale / 3, tOut[1] * scale / 3],
    neg: [-tIn[0] * scale / 3, -tIn[1] * scale / 3],
  };
}

function screenSpan(axis, a, b) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const pa = projectPlanePoint(axis, a[0], a[1], width, height);
  const pb = projectPlanePoint(axis, b[0], b[1], width, height);
  if (!pa || !pb) return Infinity;
  return Math.hypot(pa.x - pb.x, pa.y - pb.y);
}

function findEndSnaps(points, event) {
  const snaps = [null, null];
  if (!selectedSketch || !event || event.shiftKey || points.length < 2) return snaps;
  const ends = [0, points.length - 1];
  for (let end = 0; end < ends.length; end++) {
    const at = points[ends[end]];
    let best = null;
    let bestDist = EDGE_NODE_PX;
    for (const curve of selectedSketch.curves || []) {
      if (!curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
      const last = curve.pointIds.length - 1;
      curve.pointIds.forEach((id, index) => {
        const point = splineKnotAt(selectedSketch, curve, index);
        if (!point) return;
        const dist = screenSpan(selectedSketch.plane, at, point);
        if (dist > bestDist) return;
        bestDist = dist;
        best = {
          curve,
          index,
          point,
          pointId: id,
          end: !curve.closed && (index === 0 || index === last),
          dist,
          tangent: false,
        };
      });
    }
    snaps[end] = best;
  }
  const a = snaps[0];
  const b = snaps[1];
  if (a && b && a.curve === b.curve && a.index === b.index) {
    if (a.dist <= b.dist) snaps[1] = null;
    else snaps[0] = null;
  }
  return snaps;
}

function lockEnd(points, handles, atStart, snap) {
  const index = atStart ? 0 : points.length - 1;
  const travel = unitTangentAtEnd(points, handles, atStart);
  const existing = unitNodeTangent(snap.curve, snap.index);
  const parallel = tangentsParallel(travel, existing);
  const scale = endChord(points, atStart);
  if (travel && scale > 1e-8) {
    if (parallel) {
      const dir = alignTangent(travel, existing);
      handles[index] = [dir[0] * scale / 3, dir[1] * scale / 3];
    } else {
      const pos = [travel[0] * scale / 3, travel[1] * scale / 3];
      handles[index] = { locked: false, pos, neg: [-pos[0], -pos[1]] };
    }
  }
  snap.tangent = parallel;
  return parallel;
}

function shapeEnds(points, handles, snaps) {
  if (snaps[0]) points[0] = [snaps[0].point[0], snaps[0].point[1]];
  if (snaps[1]) {
    const last = points.length - 1;
    points[last] = [snaps[1].point[0], snaps[1].point[1]];
  }
  if (snaps[0]) lockEnd(points, handles, true, snaps[0]);
  if (snaps[1]) lockEnd(points, handles, false, snaps[1]);
}

function prependChain(points, handles, chain, joinHandle, ids) {
  const chainPoints = chain.points.map((point) => [point[0], point[1]]);
  const chainHandles = chain.handles.map((handle) => copyHandle(handle));
  const chainIds = (chain.pointIds || []).slice();
  const traceIds = (ids || points.map(() => null)).slice();
  if (chainPoints.length && points.length && Math.hypot(chainPoints[chainPoints.length - 1][0] - points[0][0], chainPoints[chainPoints.length - 1][1] - points[0][1]) <= 1e-4) {
    const junctionId = chainIds.pop() || traceIds[0] || null;
    chainPoints.pop();
    chainHandles.pop();
    if (traceIds.length) traceIds[0] = junctionId;
  }
  const junction = chainPoints.length;
  const nextPoints = chainPoints.concat(points);
  const nextHandles = chainHandles.concat(handles);
  const nextIds = chainIds.concat(traceIds);
  if (junction < nextHandles.length) nextHandles[junction] = joinHandle;
  return { points: nextPoints, handles: nextHandles, pointIds: nextIds };
}

function appendChain(points, handles, chain, joinHandle, ids) {
  const chainPoints = chain.points;
  const chainHandles = chain.handles;
  const chainIds = chain.pointIds || [];
  let start = 0;
  const last = points.length - 1;
  if (chainPoints.length && Math.hypot(points[last][0] - chainPoints[0][0], points[last][1] - chainPoints[0][1]) <= 1e-4) {
    start = 1;
    if (ids && chainIds[0]) ids[last] = chainIds[0];
  }
  handles[last] = joinHandle;
  for (let i = start; i < chainPoints.length; i++) {
    points.push([chainPoints[i][0], chainPoints[i][1]]);
    handles.push(copyHandle(chainHandles[i]));
    if (ids) ids.push(chainIds[i] || null);
  }
}

function presentTrace(rawPoints, closed, event) {
  const kept = keepSplinePoints(rawPoints, !!closed, null);
  const points = kept.points.map((point) => [point[0], point[1]]);
  const handles = points.map(() => null);
  const isClosed = !!closed && points.length >= 3;
  const snaps = [null, null];
  if (!isClosed && points.length >= 2) {
    const found = findEndSnaps(points, event);
    shapeEnds(points, handles, found);
    snaps[0] = found[0];
    snaps[1] = found[1];
  }
  return { points, handles, closed: isClosed, snaps };
}

function placeTracedSpline(rawPoints, closed, event) {
  if (!selectedSketch) return;
  historyNote();
  let points = rawPoints.map((point) => [point[0], point[1]]);
  let handles = points.map(() => null);
  let ids = points.map(() => null);
  const remove = new Set();
  if (!closed && points.length >= 2 && !(event && event.shiftKey)) {
    const snaps = findEndSnaps(points, event);
    if (snaps[0]) {
      points[0] = [snaps[0].point[0], snaps[0].point[1]];
      ids[0] = snaps[0].pointId || null;
    }
    if (snaps[1]) {
      const last = points.length - 1;
      points[last] = [snaps[1].point[0], snaps[1].point[1]];
      ids[last] = snaps[1].pointId || null;
    }
    const startJoins = snaps[0] && snaps[0].end;
    const endJoins = snaps[1] && snaps[1].end && (!snaps[0] || snaps[1].curve !== snaps[0].curve || snaps[1].index !== snaps[0].index);
    if (startJoins) {
      const chain = orientedChain(snaps[0].curve, snaps[0].index, false);
      const tIn = unitTangentAtEnd(chain.points, chain.handles, false);
      const tOut = unitTangentAtEnd(points, handles, true);
      const parallel = tangentsParallel(tIn, tOut);
      const handle = makeJunctionHandle(tIn, tOut, parallel, (endChord(chain.points, false) + endChord(points, true)) / 2);
      const joined = prependChain(points, handles, chain, handle, ids);
      points = joined.points;
      handles = joined.handles;
      ids = joined.pointIds;
      remove.add(snaps[0].curve.id);
      if (endJoins && snaps[1].curve === snaps[0].curve && Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) <= 1e-4) {
        const arriving = unitTangentAtEnd(points, handles, false);
        const leaving = unitTangentAtEnd(points, handles, true);
        handles[0] = makeJunctionHandle(
          arriving,
          leaving,
          tangentsParallel(arriving, leaving),
          (endChord(points, false) + endChord(points, true)) / 2
        );
        points.pop();
        handles.pop();
        ids.pop();
        closed = points.length >= 3;
      }
    }
    if (endJoins && !remove.has(snaps[1].curve.id)) {
      const chain = orientedChain(snaps[1].curve, snaps[1].index, true);
      const tIn = unitTangentAtEnd(points, handles, false);
      const tOut = unitTangentAtEnd(chain.points, chain.handles, true);
      const handle = makeJunctionHandle(
        tIn,
        tOut,
        tangentsParallel(tIn, tOut),
        (endChord(points, false) + endChord(chain.points, true)) / 2
      );
      appendChain(points, handles, chain, handle, ids);
      remove.add(snaps[1].curve.id);
    }
    if (snaps[0] && !remove.has(snaps[0].curve.id)) lockEnd(points, handles, true, snaps[0]);
    if (snaps[1] && !remove.has(snaps[1].curve.id)) lockEnd(points, handles, false, snaps[1]);
  }
  const adopted = adoptSplineKnots(selectedSketch, points, handles, !!closed, ids, null);
  if (adopted.pointIds.length < 2 || (closed && !adopted.closed)) {
    for (const id of adopted.created) dropSketchPoint(selectedSketch, id);
    return;
  }
  const curves = selectedSketch.curves;
  for (let i = curves.length - 1; i >= 0; i--) {
    if (!remove.has(curves[i].id)) continue;
    dropSplineArms(selectedSketch, curves[i]);
    curves.splice(i, 1);
  }
  const joined = {
    id: newId(),
    type: "spline",
    pointIds: adopted.pointIds,
    closed: adopted.closed,
    handles: adopted.handles,
  };
  markSplineArmsFromHandles(joined);
  curves.push(joined);
  ensureSplineArms(selectedSketch, joined);
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function sourceImageOf(mesh) {
  const image = mesh.material && mesh.material.map && mesh.material.map.image;
  const width = image && (image.naturalWidth || image.width);
  const height = image && (image.naturalHeight || image.height);
  if (!width || !height) return null;
  return image;
}

function blurGray(src, w, h) {
  const tmp = new Float32Array(src.length);
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const left = src[row + (x > 0 ? x - 1 : x)];
      const right = src[row + (x + 1 < w ? x + 1 : x)];
      tmp[row + x] = (left + src[row + x] * 2 + right) * 0.25;
    }
  }
  for (let y = 0; y < h; y++) {
    const up = (y > 0 ? y - 1 : y) * w;
    const down = (y + 1 < h ? y + 1 : y) * w;
    const row = y * w;
    for (let x = 0; x < w; x++) out[row + x] = (tmp[up + x] + tmp[row + x] * 2 + tmp[down + x]) * 0.25;
  }
  return out;
}

function buildEdgeMap(mesh) {
  const image = sourceImageOf(mesh);
  if (!image) return { failed: true };
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const fit = Math.min(1, 1400 / Math.max(srcW, srcH));
  const w = Math.max(2, Math.round(srcW * fit));
  const h = Math.max(2, Math.round(srcH * fit));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, w, h);
  const data = context.getImageData(0, 0, w, h).data;
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    const alpha = data[p + 3] / 255;
    const lum = data[p] * 0.2126 + data[p + 1] * 0.7152 + data[p + 2] * 0.0722;
    gray[i] = lum * alpha + 255 * (1 - alpha);
  }
  const blurred = blurGray(gray, w, h);
  const mag = new Float32Array(w * h);
  const angle = new Uint8Array(w * h);
  const sample = (x, y) => blurred[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = (
        -sample(x - 1, y - 1) + sample(x + 1, y - 1)
        - 2 * sample(x - 1, y) + 2 * sample(x + 1, y)
        - sample(x - 1, y + 1) + sample(x + 1, y + 1)
      ) * 0.25;
      const gy = (
        -sample(x - 1, y - 1) - 2 * sample(x, y - 1) - sample(x + 1, y - 1)
        + sample(x - 1, y + 1) + 2 * sample(x, y + 1) + sample(x + 1, y + 1)
      ) * 0.25;
      const i = y * w + x;
      mag[i] = Math.hypot(gx, gy);
      angle[i] = Math.round((Math.atan2(gy, gx) + Math.PI) * 255 / (Math.PI * 2)) & 255;
    }
  }
  const at = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return 0;
    return mag[y * w + x];
  };
  const mask = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (mag[i] < EDGE_LOW) continue;
      const gx = Math.cos(angle[i] * Math.PI * 2 / 255 - Math.PI);
      const gy = Math.sin(angle[i] * Math.PI * 2 / 255 - Math.PI);
      const ax = Math.abs(gx);
      const ay = Math.abs(gy);
      let ox = ay >= ax ? 0 : 1;
      let oy = ay >= ax ? 1 : 0;
      if (ax > 1e-6 && ay > 1e-6 && Math.min(ax, ay) > 0.414 * Math.max(ax, ay)) {
        ox = 1;
        oy = gx * gy < 0 ? -1 : 1;
      }
      if (mag[i] < at(x + ox, y + oy) || mag[i] < at(x - ox, y - oy)) continue;
      mask[i] = mag[i] >= EDGE_HIGH ? 2 : 1;
    }
  }
  const edge = new Uint8Array(w * h);
  const stack = [];
  for (let i = 0; i < mask.length; i++) {
    if (mask[i] === 2) {
      edge[i] = 2;
      stack.push(i);
    }
  }
  while (stack.length) {
    const i = stack.pop();
    const x = i % w;
    const y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx;
        if (!mask[j] || edge[j]) continue;
        edge[j] = 1;
        stack.push(j);
      }
    }
  }
  return {
    w,
    h,
    scale: w / srcW,
    srcW,
    srcH,
    linePx: Math.max(2, EDGE_LINE_PX * (w / srcW)),
    edge,
    angle,
  };
}

function edgeMapFor(mesh) {
  const id = mesh.userData.id;
  let map = edgeMaps.get(id);
  if (map) return map.failed ? null : map;
  try {
    map = buildEdgeMap(mesh);
  } catch (error) {
    console.error(error);
    map = { failed: true };
  }
  edgeMaps.set(id, map);
  return map.failed ? null : map;
}

function gradientUnit(map, index) {
  const angle = map.angle[index] * Math.PI * 2 / 255 - Math.PI;
  return [Math.cos(angle), Math.sin(angle)];
}

function edgeNeighbors(map, index) {
  const w = map.w;
  const x = index % w;
  const y = (index / w) | 0;
  const found = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const xx = x + dx;
      const yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= map.h) continue;
      const j = yy * w + xx;
      if (!map.edge[j]) continue;
      const [ax, ay] = gradientUnit(map, index);
      const [bx, by] = gradientUnit(map, j);
      if (ax * bx + ay * by < -0.3) continue;
      found.push(j);
    }
  }
  return found;
}

function startDirections(map, seed) {
  const neighbors = edgeNeighbors(map, seed);
  if (!neighbors.length) return [];
  if (neighbors.length === 1) return [neighbors[0]];
  const w = map.w;
  const sx = seed % w;
  const sy = (seed / w) | 0;
  let best = null;
  let bestDot = Infinity;
  for (let a = 0; a < neighbors.length; a++) {
    for (let b = a + 1; b < neighbors.length; b++) {
      const ax = (neighbors[a] % w) - sx;
      const ay = ((neighbors[a] / w) | 0) - sy;
      const bx = (neighbors[b] % w) - sx;
      const by = ((neighbors[b] / w) | 0) - sy;
      const dot = (ax * bx + ay * by) / ((Math.hypot(ax, ay) || 1) * (Math.hypot(bx, by) || 1));
      if (dot < bestDot) {
        bestDot = dot;
        best = [neighbors[a], neighbors[b]];
      }
    }
  }
  if (!best || bestDot > -0.45) return [neighbors[0]];
  return best;
}

function pickNextEdge(map, prev, curr, nexts) {
  const w = map.w;
  const dx = (curr % w) - (prev % w);
  const dy = ((curr / w) | 0) - ((prev / w) | 0);
  const dlen = Math.hypot(dx, dy) || 1;
  let best = null;
  let bestDot = -Infinity;
  let second = null;
  let secondDot = -Infinity;
  for (const j of nexts) {
    const jx = (j % w) - (curr % w);
    const jy = ((j / w) | 0) - ((curr / w) | 0);
    const dot = (dx * jx + dy * jy) / (dlen * (Math.hypot(jx, jy) || 1));
    if (dot > bestDot) {
      second = best;
      secondDot = bestDot;
      best = j;
      bestDot = dot;
    } else if (dot > secondDot) {
      second = j;
      secondDot = dot;
    }
  }
  if (best == null || bestDot < 0.34) return null;
  if (second != null && secondDot > 0.75) {
    const adjacent = Math.abs((best % w) - (second % w)) <= 1 && Math.abs(((best / w) | 0) - ((second / w) | 0)) <= 1;
    if (!adjacent) return null;
  }
  return best;
}

function bridgeEdge(map, prev, curr, seen) {
  const w = map.w;
  const px = prev % w;
  const py = (prev / w) | 0;
  const cx = curr % w;
  const cy = (curr / w) | 0;
  const dx = Math.sign(cx - px);
  const dy = Math.sign(cy - py);
  if (!dx && !dy) return null;
  let best = null;
  let bestDot = 0.55;
  for (let sy = -1; sy <= 1; sy++) {
    for (let sx = -1; sx <= 1; sx++) {
      const xx = cx + dx * 2 + sx;
      const yy = cy + dy * 2 + sy;
      if (xx < 0 || yy < 0 || xx >= w || yy >= map.h) continue;
      const j = yy * w + xx;
      if (!map.edge[j] || seen.has(j)) continue;
      const [ax, ay] = gradientUnit(map, curr);
      const [bx, by] = gradientUnit(map, j);
      if (ax * bx + ay * by < -0.3) continue;
      const jx = xx - cx;
      const jy = yy - cy;
      const dot = (jx * dx + jy * dy) / (Math.hypot(jx, jy) || 1);
      if (dot > bestDot) {
        bestDot = dot;
        best = j;
      }
    }
  }
  return best;
}

// A thin stroke comes back beside pixels already walked. A corner turns
// away from the recent heading; a gentle curve does not, so it stays one edge.
function besideEarlier(map, chain, next) {
  if (chain.length < 16) return false;
  const w = map.w;
  const x = next % w;
  const y = (next / w) | 0;
  const last = chain.length - 14;
  for (let i = 0; i < last; i++) {
    const px = chain[i] % w;
    const py = (chain[i] / w) | 0;
    if (Math.abs(px - x) <= 4 && Math.abs(py - y) <= 4 && Math.hypot(px - x, py - y) <= 4) return true;
  }
  return false;
}

function turnedAway(map, chain, curr, next) {
  if (chain.length < 10) return false;
  const w = map.w;
  const back = chain[chain.length - 10];
  const bx = (curr % w) - (back % w);
  const by = ((curr / w) | 0) - ((back / w) | 0);
  const sx = (next % w) - (curr % w);
  const sy = ((next / w) | 0) - ((curr / w) | 0);
  const scale = Math.hypot(bx, by) * Math.hypot(sx, sy);
  if (scale < 1e-6) return false;
  return (bx * sx + by * sy) / scale < 0.5;
}

function walkEdge(map, seed, first, seen) {
  const chain = [];
  let prev = seed;
  let curr = first;
  while (curr != null && chain.length < 12000) {
    if (seen.has(curr)) {
      if (curr === seed && chain.length > 8) return { chain, closed: true };
      break;
    }
    if (besideEarlier(map, chain, curr) || turnedAway(map, chain, prev, curr)) break;
    seen.add(curr);
    chain.push(curr);
    const nexts = edgeNeighbors(map, curr).filter((j) => j !== prev && !seen.has(j));
    if (!nexts.length) {
      const bridged = bridgeEdge(map, prev, curr, seen);
      if (bridged == null || besideEarlier(map, chain, bridged) || turnedAway(map, chain, curr, bridged)) break;
      prev = curr;
      curr = bridged;
      continue;
    }
    const next = pickNextEdge(map, prev, curr, nexts);
    if (next == null || besideEarlier(map, chain, next) || turnedAway(map, chain, curr, next)) break;
    prev = curr;
    curr = next;
  }
  return { chain, closed: false };
}

function traceEdgeChain(map, seed) {
  const dirs = startDirections(map, seed);
  if (!dirs.length) return null;
  const seen = new Set([seed]);
  const forward = walkEdge(map, seed, dirs[0], seen);
  let indices;
  let closed = false;
  if (forward.closed) {
    indices = [seed, ...forward.chain];
    closed = true;
  } else {
    let backward = [];
    if (dirs[1] != null && !seen.has(dirs[1])) backward = walkEdge(map, seed, dirs[1], seen).chain;
    indices = [...backward.reverse(), seed, ...forward.chain];
  }
  if (indices.length < 8) return null;
  const w = map.w;
  const points = indices.map((index) => ({ x: index % w, y: (index / w) | 0 }));
  return { points, closed, indices };
}

function walkToTarget(map, seed, first, target) {
  const chain = [seed];
  let prev = seed;
  let curr = first;
  const seen = new Set([seed]);
  const w = map.w;
  const tx = target % w;
  const ty = (target / w) | 0;
  while (curr != null && chain.length < 8000) {
    if (seen.has(curr)) break;
    seen.add(curr);
    chain.push(curr);
    const x = curr % w;
    const y = (curr / w) | 0;
    if (Math.hypot(x - tx, y - ty) <= 5) return chain;
    const nexts = edgeNeighbors(map, curr).filter((j) => j !== prev && !seen.has(j));
    let next = null;
    if (nexts.length) {
      let bestScore = -Infinity;
      const dx = x - (prev % w);
      const dy = y - ((prev / w) | 0);
      const heading = Math.hypot(dx, dy) || 1;
      for (const j of nexts) {
        const jx = (j % w) - x;
        const jy = ((j / w) | 0) - y;
        const align = (jx * dx + jy * dy) / ((Math.hypot(jx, jy) || 1) * heading);
        if (align < -0.15) continue;
        const dist = Math.hypot((j % w) - tx, ((j / w) | 0) - ty);
        const score = align * 4 - dist * 0.03;
        if (score > bestScore) {
          bestScore = score;
          next = j;
        }
      }
    }
    if (next == null) next = bridgeEdge(map, prev, curr, seen);
    if (next == null) break;
    prev = curr;
    curr = next;
  }
  return null;
}

function pathBetween(map, from, to) {
  if (from == null || to == null || from === to) return null;
  const dirs = startDirections(map, from);
  let best = null;
  for (const first of dirs) {
    const chain = walkToTarget(map, from, first, to);
    if (!chain) continue;
    if (!best || chain.length < best.length) best = chain;
  }
  return best;
}

function chainStepsApart(pos, length, closed, index, other) {
  const a = pos.get(index);
  const b = pos.get(other);
  if (a == null || b == null) return Infinity;
  let steps = Math.abs(a - b);
  if (closed) steps = Math.min(steps, length - steps);
  return steps;
}

function findMate(map, index, pos, length, closed, limit) {
  const w = map.w;
  const px = index % w;
  const py = (index / w) | 0;
  const [nx, ny] = gradientUnit(map, index);
  let best = null;
  for (const sign of [1, -1]) {
    for (let d = 2; d <= limit; d++) {
      const x = Math.round(px + nx * sign * d);
      const y = Math.round(py + ny * sign * d);
      if (x < 0 || y < 0 || x >= w || y >= map.h) break;
      const j = y * w + x;
      if (!map.edge[j]) continue;
      if (chainStepsApart(pos, length, closed, index, j) < 10) continue;
      const [mx, my] = gradientUnit(map, j);
      if (nx * mx + ny * my > -0.5) continue;
      const dist = d * sign;
      if (!best || Math.abs(dist) < Math.abs(best.dist)) best = { dist };
      break;
    }
  }
  return best;
}

function centerlinePoints(map, traced) {
  const limit = map.linePx;
  const length = traced.indices.length;
  const pos = new Map();
  traced.indices.forEach((index, i) => pos.set(index, i));
  const step = Math.max(1, Math.floor(length / 90));
  const dists = [];
  for (let i = 0; i < length; i += step) {
    const mate = findMate(map, traced.indices[i], pos, length, traced.closed, limit);
    if (mate) dists.push(mate.dist);
  }
  if (dists.length < Math.max(4, (traced.indices.length / step) * 0.55)) return null;
  const abs = dists.map((dist) => Math.abs(dist)).sort((a, b) => a - b);
  const median = abs[abs.length >> 1];
  if (median > limit) return null;
  let mad = 0;
  for (const dist of abs) mad += Math.abs(dist - median);
  mad /= abs.length;
  if (mad > Math.max(1.6, median * 0.45)) return null;
  let positive = 0;
  for (const dist of dists) if (dist > 0) positive += 1;
  const frac = positive / dists.length;
  if (frac > 0.25 && frac < 0.75) return null;
  const sign = frac >= 0.75 ? 1 : -1;
  const signedMedian = median * sign;
  const w = map.w;
  return traced.indices.map((index, i) => {
    const mate = findMate(map, index, pos, length, traced.closed, limit);
    let signed = signedMedian;
    if (mate && Math.sign(mate.dist) === sign && Math.abs(Math.abs(mate.dist) - median) <= Math.max(2, median * 0.6)) {
      signed = mate.dist;
    }
    const [nx, ny] = gradientUnit(map, index);
    return {
      x: (index % w) + nx * signed * 0.5,
      y: ((index / w) | 0) + ny * signed * 0.5,
    };
  });
}

function decimatePoints(points, maxCount, closed) {
  if (points.length <= maxCount) return points;
  const out = [];
  const steps = closed ? maxCount : maxCount - 1;
  const span = closed ? points.length : points.length - 1;
  for (let i = 0; i < (closed ? maxCount : maxCount); i++) {
    if (!closed && i === maxCount - 1) {
      out.push(points[points.length - 1]);
      break;
    }
    out.push(points[Math.round((i * span) / steps) % points.length]);
  }
  return out;
}

function simplifyOpen(points, epsilon) {
  const n = points.length;
  if (n < 3) return points.map((point) => [point[0], point[1]]);
  const keep = new Uint8Array(n);
  keep[0] = 1;
  keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  const limit = epsilon * epsilon;
  while (stack.length) {
    const [a, b] = stack.pop();
    const ax = points[a][0];
    const ay = points[a][1];
    const dx = points[b][0] - ax;
    const dy = points[b][1] - ay;
    const len2 = dx * dx + dy * dy;
    let best = -1;
    let bestDist = limit;
    for (let i = a + 1; i < b; i++) {
      let dist;
      if (len2 < 1e-12) {
        const ex = points[i][0] - ax;
        const ey = points[i][1] - ay;
        dist = ex * ex + ey * ey;
      } else {
        const t = ((points[i][0] - ax) * dx + (points[i][1] - ay) * dy) / len2;
        const ex = points[i][0] - (ax + dx * t);
        const ey = points[i][1] - (ay + dy * t);
        dist = ex * ex + ey * ey;
      }
      if (dist > bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    if (best >= 0) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  const out = [];
  for (let i = 0; i < n; i++) if (keep[i]) out.push([points[i][0], points[i][1]]);
  return out;
}

function simplifyClosed(points, epsilon) {
  if (points.length < 3) return points.map((point) => [point[0], point[1]]);
  let far = 1;
  let best = -1;
  for (let i = 1; i < points.length; i++) {
    const dist = Math.hypot(points[i][0] - points[0][0], points[i][1] - points[0][1]);
    if (dist > best) {
      best = dist;
      far = i;
    }
  }
  const left = simplifyOpen(points.slice(0, far + 1), epsilon);
  const right = simplifyOpen(points.slice(far).concat([points[0]]), epsilon);
  return left.concat(right.slice(1, -1));
}

function fitTrace(points, closed, epsilon) {
  const eps = Math.max(epsilon, 1e-4);
  const fit = closed ? simplifyClosed(points, eps) : simplifyOpen(points, eps);
  if (closed && fit.length < 3) return null;
  if (!closed && fit.length < 2) return null;
  return fit;
}

function imagePixelToSketch(mesh, srcX, srcY, axis) {
  const frame = mesh.userData.frame;
  const image = sourceImageOf(mesh);
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const localX = (srcX + 0.5) / srcW - 0.5;
  const localY = 0.5 - (srcY + 0.5) / srcH;
  edgeWorld.copy(frame.center);
  edgeWorld.addScaledVector(frame.xAxis, localX * frame.width);
  edgeWorld.addScaledVector(frame.yAxis, localY * frame.height);
  const sketch = planeFrame(axis);
  edgeWorld.sub(sketch.origin);
  edgeWorld.addScaledVector(sketch.normal, -edgeWorld.dot(sketch.normal));
  return [edgeWorld.dot(sketch.xAxis), edgeWorld.dot(sketch.yAxis)];
}

function workToSource(x, y, map) {
  return [(x + 0.5) / map.scale - 0.5, (y + 0.5) / map.scale - 0.5];
}

function imageUnderCursor(event, axis) {
  const sketch = planeFrame(axis);
  eventToPointer(event);
  raycaster.setFromCamera(pointer, viewCamera());
  let best = null;
  let bestDist = Infinity;
  for (const mesh of imageMeshes) {
    if (!mesh.visible) continue;
    const frame = mesh.userData.frame;
    if (Math.abs(frame.normal.dot(sketch.normal)) < 0.96) continue;
    edgePlane.setFromNormalAndCoplanarPoint(frame.normal, frame.center);
    if (!raycaster.ray.intersectPlane(edgePlane, edgeHit)) continue;
    const dist = raycaster.ray.origin.distanceToSquared(edgeHit);
    edgeHit.sub(frame.center);
    const localX = edgeHit.dot(frame.xAxis) / frame.width;
    const localY = edgeHit.dot(frame.yAxis) / frame.height;
    if (localX < -0.5 || localX > 0.5 || localY < -0.5 || localY > 0.5) continue;
    if (dist >= bestDist) continue;
    bestDist = dist;
    best = { mesh, localX, localY };
  }
  return best;
}

function nearestEdgePixel(map, x, y, radius) {
  const r = Math.min(48, Math.ceil(radius));
  const x0 = Math.max(1, Math.round(x) - r);
  const x1 = Math.min(map.w - 2, Math.round(x) + r);
  const y0 = Math.max(1, Math.round(y) - r);
  const y1 = Math.min(map.h - 2, Math.round(y) + r);
  let any = null;
  let anyDist = Infinity;
  let strong = null;
  let strongDist = Infinity;
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const i = yy * map.w + xx;
      if (!map.edge[i]) continue;
      const dist = Math.hypot(xx - x, yy - y);
      if (dist > radius) continue;
      if (dist < anyDist) {
        anyDist = dist;
        any = i;
      }
      if (map.edge[i] === 2 && dist < strongDist) {
        strongDist = dist;
        strong = i;
      }
    }
  }
  if (strong != null && strongDist <= anyDist + 3) return strong;
  return any;
}

function traceAt(mesh, map, workX, workY, axis) {
  let radius = Math.max(map.linePx * 0.65 + 2, 8);
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const near = imagePixelToSketch(mesh, ...workToSource(workX, workY, map), axis);
  const over = imagePixelToSketch(mesh, ...workToSource(workX + 1, workY, map), axis);
  const nearScreen = projectPlanePoint(axis, near[0], near[1], width, height);
  const overScreen = projectPlanePoint(axis, over[0], over[1], width, height);
  if (nearScreen && overScreen) {
    const screenPerPx = Math.max(0.15, Math.hypot(overScreen.x - nearScreen.x, overScreen.y - nearScreen.y));
    radius = Math.max(radius, 16 / screenPerPx);
  }
  radius = Math.min(48, radius);
  const seed = nearestEdgePixel(map, workX, workY, radius);
  if (seed == null) return null;
  const traced = traceEdgeChain(map, seed);
  if (!traced) return null;
  const centered = centerlinePoints(map, traced);
  const pixels = decimatePoints(centered || traced.points, 700, traced.closed);
  const frame = mesh.userData.frame;
  const worldPerPx = ((frame.width / map.srcW) + (frame.height / map.srcH)) / 2;
  const sketchPts = pixels.map((point) => {
    const src = workToSource(point.x, point.y, map);
    return imagePixelToSketch(mesh, src[0], src[1], axis);
  });
  const fit = fitTrace(sketchPts, traced.closed, edgeFitTolerance());
  if (!fit) return null;
  let length = 0;
  const count = traced.closed ? fit.length : fit.length - 1;
  for (let i = 0; i < count; i++) {
    const next = fit[(i + 1) % fit.length];
    length += Math.hypot(next[0] - fit[i][0], next[1] - fit[i][1]);
  }
  if (length < worldPerPx * 4) return null;
  return { points: fit, closed: traced.closed && fit.length >= 3 };
}

function walkHeading(map, seed, first) {
  const w = map.w;
  let prev = seed;
  let curr = first;
  let last = first;
  const seen = new Set([seed, first]);
  let steps = 1;
  for (; steps < 12; steps++) {
    const nexts = edgeNeighbors(map, curr).filter((j) => j !== prev && !seen.has(j));
    const next = pickNextEdge(map, prev, curr, nexts);
    if (next == null) break;
    seen.add(next);
    prev = curr;
    curr = next;
    last = next;
  }
  return {
    x: (last % w) - (seed % w),
    y: ((last / w) | 0) - ((seed / w) | 0),
    steps,
    stopped: steps < 12,
  };
}

function pixelIsCorner(map, index) {
  if (!map.cornerOf) map.cornerOf = new Int8Array(map.edge.length);
  const cached = map.cornerOf[index];
  if (cached) return cached === 1;
  let corner = false;
  const dirs = startDirections(map, index);
  if (dirs.length === 1) corner = true;
  else if (dirs.length >= 2) {
    const a = walkHeading(map, index, dirs[0]);
    const b = walkHeading(map, index, dirs[1]);
    if ((a.stopped && a.steps < 8) || (b.stopped && b.steps < 8)) corner = true;
    else {
      const scale = Math.hypot(a.x, a.y) * Math.hypot(b.x, b.y);
      const dot = scale > 1 ? (a.x * b.x + a.y * b.y) / scale : 1;
      corner = dot > -0.7;
    }
  }
  map.cornerOf[index] = corner ? 1 : 2;
  return corner;
}

function imageScreenPerPx(mesh, map, workX, workY, axis) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const near = imagePixelToSketch(mesh, ...workToSource(workX, workY, map), axis);
  const over = imagePixelToSketch(mesh, ...workToSource(workX + 1, workY, map), axis);
  const nearScreen = projectPlanePoint(axis, near[0], near[1], width, height);
  const overScreen = projectPlanePoint(axis, over[0], over[1], width, height);
  if (!nearScreen || !overScreen) return 1;
  return Math.max(0.15, Math.hypot(overScreen.x - nearScreen.x, overScreen.y - nearScreen.y));
}

function findCorner(map, workX, workY, radius) {
  const r = Math.ceil(radius);
  const x0 = Math.max(1, Math.round(workX) - r);
  const x1 = Math.min(map.w - 2, Math.round(workX) + r);
  const y0 = Math.max(1, Math.round(workY) - r);
  const y1 = Math.min(map.h - 2, Math.round(workY) + r);
  let best = null;
  let bestDist = radius;
  for (let yy = y0; yy <= y1; yy++) {
    for (let xx = x0; xx <= x1; xx++) {
      const i = yy * map.w + xx;
      if (!map.edge[i]) continue;
      const dist = Math.hypot(xx - workX, yy - workY);
      if (dist > bestDist) continue;
      if (!pixelIsCorner(map, i)) continue;
      bestDist = dist;
      best = i;
    }
  }
  return best;
}

function indexToSketch(mesh, map, index, axis) {
  return imagePixelToSketch(mesh, ...workToSource(index % map.w, (index / map.w) | 0, map), axis);
}

function sectionSamples(corner) {
  if (!edgeAnchor || edgeAnchor.meshId !== corner.meshId || edgeAnchor.index == null) return null;
  const indices = pathBetween(corner.map, edgeAnchor.index, corner.index);
  if (!indices || indices.length < 2) {
    return [edgeAnchor.point.slice(), corner.point.slice()];
  }
  const traced = {
    indices,
    closed: false,
    points: indices.map((index) => ({ x: index % corner.map.w, y: (index / corner.map.w) | 0 })),
  };
  const centered = centerlinePoints(corner.map, traced);
  const pixels = decimatePoints(centered || traced.points, 800, false);
  const samples = pixels.map((point) => imagePixelToSketch(corner.mesh, ...workToSource(point.x, point.y, corner.map), selectedSketch.plane));
  if (samples.length < 2) return [edgeAnchor.point.slice(), corner.point.slice()];
  samples[0] = [edgeAnchor.point[0], edgeAnchor.point[1]];
  samples[samples.length - 1] = [corner.point[0], corner.point[1]];
  return samples;
}

function strokeTolerance(stroke, event) {
  const steps = Math.round((event.clientX - stroke.startX) / 14);
  return Math.min(EDGE_FIT_MAX_MM, Math.max(EDGE_FIT_MIN_MM, stroke.baseMm * Math.pow(0.72, steps)));
}

function sameCorner(corner) {
  if (!edgeAnchor || !corner || edgeAnchor.meshId !== corner.meshId) return false;
  return Math.hypot(edgeAnchor.workX - corner.workX, edgeAnchor.workY - corner.workY) <= 6;
}

function nearbyNode(point, event) {
  if (!selectedSketch || !point || (event && event.shiftKey)) return null;
  let best = null;
  let bestDist = EDGE_NODE_PX;
  for (const curve of selectedSketch.curves || []) {
    if (!curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
    const last = curve.pointIds.length - 1;
    curve.pointIds.forEach((id, index) => {
      const node = splineKnotAt(selectedSketch, curve, index);
      if (!node) return;
      if (edgeAnchor && curve.id === edgeAnchor.curveId && index === last) return;
      const dist = screenSpan(selectedSketch.plane, point, node);
      if (dist > bestDist) return;
      bestDist = dist;
      best = {
        curve,
        index,
        point: node,
        pointId: id,
        end: !curve.closed && (index === 0 || index === last),
      };
    });
  }
  return best;
}

function splineFromSection(section) {
  const adopted = adoptSplineKnots(selectedSketch, section, section.map(() => null), false, null, null);
  if (adopted.pointIds.length < 2) {
    for (const id of adopted.created) dropSketchPoint(selectedSketch, id);
    return null;
  }
  const curve = {
    id: newId(),
    type: "spline",
    pointIds: adopted.pointIds,
    handles: adopted.handles,
    closed: false,
  };
  markSplineArmsFromHandles(curve);
  return curve;
}

function reverseSplineKnots(curve) {
  if (selectedSketch) refreshSplineHandleCache(selectedSketch, curve);
  curve.pointIds.reverse();
  splineHandleList(curve).reverse();
  for (let i = 0; i < curve.handles.length; i++) curve.handles[i] = flipHandle(curve.handles[i]);
  if (Array.isArray(curve.arms)) {
    curve.arms.reverse();
    for (const arm of curve.arms) {
      if (!arm) continue;
      const pos = arm.pos;
      const posLine = arm.posLine;
      arm.pos = arm.neg;
      arm.posLine = arm.negLine;
      arm.neg = pos;
      arm.negLine = posLine;
    }
  }
  markSplineArmsFromHandles(curve);
}

function appendFittedSection(section) {
  const curves = selectedSketch.curves;
  let curve = edgeAnchor && edgeAnchor.curveId ? curves.find((item) => item.id === edgeAnchor.curveId) : null;
  if (curve) refreshSplineHandleCache(selectedSketch, curve);
  if (curve && curve.closed) curve = null;
  if (!curve || !curve.pointIds || !curve.pointIds.length) {
    curve = splineFromSection(section);
    if (curve) curves.push(curve);
    return curve;
  }
  splineHandleList(curve);
  const anchor = section[0];
  const coords = splineCoords(selectedSketch, curve);
  const start = coords[0];
  const end = coords[coords.length - 1];
  const atStart = start && Math.hypot(start[0] - anchor[0], start[1] - anchor[1]) <= 0.05;
  const atEnd = end && Math.hypot(end[0] - anchor[0], end[1] - anchor[1]) <= 0.05;
  if (!atStart && !atEnd) {
    curve = splineFromSection(section);
    if (curve) curves.push(curve);
    return curve;
  }
  if (atStart && !atEnd) reverseSplineKnots(curve);
  const live = splineCoords(selectedSketch, curve);
  const handles = section.map(() => null);
  const tIn = unitTangentAtEnd(live, curve.handles, false);
  const tOut = unitTangentAtEnd(section, handles, true);
  curve.handles[curve.pointIds.length - 1] = makeJunctionHandle(
    tIn,
    tOut,
    tangentsParallel(tIn, tOut),
    (endChord(live, false) + endChord(section, true)) / 2
  );
  for (let i = 1; i < section.length; i++) {
    const point = ensureSketchPointAt(selectedSketch, section[i], null);
    if (!point || curve.pointIds[curve.pointIds.length - 1] === point.id) continue;
    curve.pointIds.push(point.id);
    curve.handles.push(null);
  }
  markSplineArmsFromHandles(curve);
  return curve;
}

function rememberAnchor(point, corner, curveId) {
  edgeAnchor = {
    point: [point[0], point[1]],
    meshId: corner.meshId,
    index: corner.index,
    workX: corner.workX,
    workY: corner.workY,
    curveId: curveId || null,
  };
}

function commitEdgeStroke(preview, corner, event) {
  historyNote();
  if (!preview || !corner || !selectedSketch || !preview.points.length) {
    edgePreview = null;
    layoutDesignSketch();
    return;
  }
  const points = preview.points.map((point) => [point[0], point[1]]);
  if (points.length < 2) {
    const snap = nearbyNode(points[0], event);
    const at = snap ? [snap.point[0], snap.point[1]] : points[0];
    rememberAnchor(at, corner, snap && snap.end ? snap.curve.id : null);
    edgePreview = null;
    layoutDesignSketch();
    return;
  }
  const snap = nearbyNode(points[points.length - 1], event);
  if (snap) points[points.length - 1] = [snap.point[0], snap.point[1]];
  const curve = appendFittedSection(points);
  if (!curve) {
    edgePreview = null;
    layoutDesignSketch();
    return;
  }
  const coords = splineCoords(selectedSketch, curve);
  const end = coords[coords.length - 1];
  const start = coords[0];
  const closes = snap && snap.curve.id === curve.id && snap.index === 0
    && curve.pointIds.length >= 4
    && end && start
    && Math.hypot(end[0] - start[0], end[1] - start[1]) <= 0.05;
  if (closes) {
    const dropped = curve.pointIds.pop();
    curve.handles.pop();
    const live = splineCoords(selectedSketch, curve);
    const arriving = unitTangentAtEnd(live, curve.handles, false);
    const leaving = unitTangentAtEnd(live, curve.handles, true);
    curve.handles[0] = makeJunctionHandle(
      arriving,
      leaving,
      tangentsParallel(arriving, leaving),
      (endChord(live, false) + endChord(live, true)) / 2
    );
    curve.closed = curve.pointIds.length >= 3;
    markSplineArmsFromHandles(curve);
    if (dropped && pointsUnusedByLines([dropped]).includes(dropped)) dropSketchPoint(selectedSketch, dropped);
    edgeAnchor = null;
  } else {
    rememberAnchor(end, corner, curve.id);
  }
  edgePreview = null;
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function refitEdgeStroke(event) {
  const stroke = edgeStroke;
  if (!stroke) return;
  const corner = stroke.corner;
  if (!stroke.samples) {
    edgePreview = { points: [[corner.point[0], corner.point[1]]], handles: [null], closed: false };
    layoutDesignSketch();
    return;
  }
  const fit = fitTrace(stroke.samples, false, strokeTolerance(stroke, event));
  const points = fit && fit.length >= 2
    ? fit.map((point) => [point[0], point[1]])
    : [stroke.samples[0].slice(), stroke.samples[stroke.samples.length - 1].slice()];
  points[0] = [stroke.samples[0][0], stroke.samples[0][1]];
  points[points.length - 1] = [corner.point[0], corner.point[1]];
  edgePreview = { points, handles: points.map(() => null), closed: false };
  layoutDesignSketch();
}

function beginEdgeStroke(event) {
  const corner = edgeCorner;
  if (!corner || sameCorner(corner)) return false;
  let samples = null;
  try {
    samples = sectionSamples(corner);
  } catch (error) {
    console.error(error);
    samples = edgeAnchor ? [edgeAnchor.point.slice(), corner.point.slice()] : null;
  }
  edgeStroke = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    baseMm: edgeFitTolerance(),
    corner,
    samples,
    capture: event.currentTarget,
  };
  if (edgeStroke.capture && edgeStroke.capture.setPointerCapture) {
    edgeStroke.capture.setPointerCapture(event.pointerId);
  }
  viewport.classList.remove("edge-corner");
  if (samples) viewport.classList.add("edge-drag");
  refitEdgeStroke(event);
  return true;
}

function finishEdgeStroke(event) {
  const stroke = edgeStroke;
  if (!stroke || event.pointerId !== stroke.pointerId) return false;
  if (stroke.capture && stroke.capture.hasPointerCapture(event.pointerId)) {
    stroke.capture.releasePointerCapture(event.pointerId);
  }
  const preview = edgePreview;
  const corner = stroke.corner;
  const commit = event.type === "pointerup";
  edgeStroke = null;
  viewport.classList.remove("edge-drag");
  if (commit) commitEdgeStroke(preview, corner, event);
  else {
    edgePreview = null;
    layoutDesignSketch();
  }
  return true;
}

function updateEdgeCursor(event) {
  if (!edgeTool || !sketchEditActive() || !event) return;
  if (edgeStroke) return;
  edgeHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  const hit = imageUnderCursor(event, selectedSketch.plane);
  if (!hit) {
    if (edgeCorner) {
      edgeCorner = null;
      edgeHoverKey = "";
      viewport.classList.remove("edge-corner");
      layoutDesignSketch();
    }
    return;
  }
  const map = edgeMapFor(hit.mesh);
  if (!map) {
    edgeCorner = null;
    viewport.classList.remove("edge-corner");
    layoutDesignSketch();
    return;
  }
  const srcX = (hit.localX + 0.5) * map.srcW - 0.5;
  const srcY = (0.5 - hit.localY) * map.srcH - 0.5;
  const workX = srcX * map.scale;
  const workY = srcY * map.scale;
  const key = `${hit.mesh.userData.id}:${workX.toFixed(0)}:${workY.toFixed(0)}`;
  if (key === edgeHoverKey) return;
  edgeHoverKey = key;
  const screenPerPx = imageScreenPerPx(hit.mesh, map, workX, workY, selectedSketch.plane);
  const radius = Math.min(28, Math.max(4, 14 / screenPerPx));
  let corner = null;
  try {
    const index = findCorner(map, workX, workY, radius);
    if (index != null) {
      const point = indexToSketch(hit.mesh, map, index, selectedSketch.plane);
      corner = {
        mesh: hit.mesh,
        meshId: hit.mesh.userData.id,
        map,
        index,
        workX: index % map.w,
        workY: (index / map.w) | 0,
        point,
      };
    }
  } catch (error) {
    console.error(error);
  }
  edgeCorner = corner;
  viewport.classList.toggle("edge-corner", !!corner);
  layoutDesignSketch();
}

function blankSplineDraft() {
  return {
    points: [],
    handles: [],
    ids: [],
    created: [],
    closed: false,
    sourceId: null,
    removeId: null,
    steps: [],
    sketchId: selectedSketch ? selectedSketch.id : null,
  };
}

function liveKnotPositions(ids, fallback) {
  return (ids || []).map((id, index) => {
    const point = sketchPointById(selectedSketch, id);
    if (point && point.at) return point.at;
    const copy = fallback && fallback[index];
    return copy ? [copy[0], copy[1]] : [0, 0];
  });
}

function finishSplineDraft() {
  if (!splineHistory) beginSplineHistory();
  splineRedo = [];
  const draft = splineDraft;
  splineDraft = null;
  splineSelection = [];
  clearSplineCursor();
  lastSplineStamp = 0;
  if (draft && selectedSketch) {
    const closed = !!draft.closed;
    const assembled = assembleSpline(selectedSketch, draft.ids, draft.handles, closed);
    const keep = new Set(assembled.pointIds);
    for (const id of draft.created || []) {
      if (!keep.has(id)) dropSketchPoint(selectedSketch, id);
    }
    const curves = selectedSketch.curves;
    if (draft.removeId) {
      const removeAt = curves.findIndex((curve) => curve.id === draft.removeId);
      if (removeAt >= 0) {
        dropSplineArms(selectedSketch, curves[removeAt]);
        curves.splice(removeAt, 1);
      }
    }
    const source = draft.sourceId ? curves.find((curve) => curve.id === draft.sourceId) : null;
    if (assembled.pointIds.length >= 2 && (!closed || assembled.closed)) {
      if (source) {
        source.pointIds = assembled.pointIds;
        source.handles = assembled.handles;
        source.closed = assembled.closed;
        delete source.points;
        markSplineArmsFromHandles(source);
        ensureSplineArms(selectedSketch, source);
      } else {
        const created = {
          id: newId(),
          type: "spline",
          pointIds: assembled.pointIds,
          closed: assembled.closed,
          handles: assembled.handles,
        };
        markSplineArmsFromHandles(created);
        curves.push(created);
        ensureSplineArms(selectedSketch, created);
      }
      fitDatumPlanes();
    }
  }
  endSplineHistory();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function cancelSplineDraft() {
  if (!splineDraft && !splineCursor && !splineRedo.length) return;
  discardSplineDraft();
  clearSplineCursor();
  lastSplineStamp = 0;
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function refreshOpenSpline() {
  lastSplineStamp = 0;
  syncDesignSketchModel();
  layoutDesignSketch();
}

function undoSplinePlacement() {
  const draft = splineDraft;
  if (!draft || !draft.points.length) return false;
  const step = (draft.steps && draft.steps.pop()) || { kind: "point" };
  if (step.kind === "chain" && step.started) {
    splineRedo.push({
      kind: "chain",
      started: true,
      points: draft.points.map((point) => [point[0], point[1]]),
      handles: draft.handles.map((handle) => copyHandle(handle)),
      ids: (draft.ids || []).slice(),
      sourceId: draft.sourceId,
    });
    splineDraft = null;
    clearSplineCursor();
    endSplineHistory();
    refreshOpenSpline();
    return true;
  }
  const count = step.kind === "chain" ? Math.max(1, step.count || 1) : 1;
  const points = draft.points.splice(Math.max(0, draft.points.length - count), count);
  const handles = draft.handles.splice(Math.max(0, draft.handles.length - count), count);
  const ids = (draft.ids || []).splice(Math.max(0, (draft.ids || []).length - count), count);
  if (step.created) {
    for (const id of ids) dropSketchPoint(selectedSketch, id);
    const dropped = new Set(ids);
    draft.created = (draft.created || []).filter((id) => !dropped.has(id));
  }
  splineRedo.push({
    kind: step.kind === "chain" ? "chain" : "point",
    started: false,
    count,
    created: !!step.created,
    relations: step.relations || null,
    points: points.map((point) => [point[0], point[1]]),
    handles: handles.map((handle) => copyHandle(handle)),
    ids,
  });
  if (!draft.points.length) {
    splineDraft = null;
    clearSplineCursor();
    endSplineHistory();
  }
  refreshOpenSpline();
  rebuildSketchLines();
  return true;
}

function redoSplinePlacement() {
  const step = splineRedo.pop();
  if (!step || !selectedSketch || !splineTool) {
    if (step) splineRedo.push(step);
    return false;
  }
  if (!splineDraft) splineDraft = blankSplineDraft();
  if (!splineDraft.steps) splineDraft.steps = [];
  if (!splineDraft.handles) splineDraft.handles = [];
  if (!splineDraft.ids) splineDraft.ids = [];
  if (!splineDraft.created) splineDraft.created = [];
  if (step.started) {
    splineDraft.ids = (step.ids || []).slice();
    splineDraft.points = liveKnotPositions(splineDraft.ids, step.points);
    splineDraft.handles = step.handles.map((handle) => copyHandle(handle));
    splineDraft.sourceId = step.sourceId || null;
    splineDraft.steps.push({ kind: "chain", count: step.points.length, started: true });
  } else if (step.created) {
    beginSplineHistory();
    const at = step.points[0];
    const point = ensureSketchPointAt(selectedSketch, at, null);
    if (step.relations && step.relations.length) applySnapRelations(selectedSketch, point.id, step.relations);
    splineDraft.created.push(point.id);
    splineDraft.points.push(point.at);
    splineDraft.ids.push(point.id);
    splineDraft.handles.push(copyHandle(step.handles && step.handles[0]));
    splineDraft.steps.push({ kind: "point", created: true, relations: step.relations || [] });
  } else {
    const ids = step.ids || [];
    for (let i = 0; i < step.points.length; i++) {
      const id = ids[i] || null;
      const point = id && sketchPointById(selectedSketch, id);
      splineDraft.points.push(point && point.at ? point.at : step.points[i].slice());
      splineDraft.ids.push(id);
      splineDraft.handles.push(copyHandle(step.handles[i]));
    }
    splineDraft.steps.push(step.kind === "chain"
      ? { kind: "chain", count: step.count || step.points.length, started: false }
      : { kind: "point", created: false });
  }
  rebuildSketchLines();
  refreshOpenSpline();
  return true;
}

function placeSplinePoint(event) {
  if (!selectedSketch || performance.now() < splineSuppressUntil) return;
  const now = performance.now();
  if (
    lastSplineStamp &&
    now - lastSplineStamp < 500 &&
    Math.hypot(event.clientX - lastSplineX, event.clientY - lastSplineY) <= 14
  ) {
    lastSplineStamp = 0;
    if (splineDraft && splineDraft.points.length >= 2) finishSplineDraft();
    else cancelSplineDraft();
    return;
  }
  const aimed = splinePointerPoint(event);
  if (!aimed) return;
  if (!splineDraft) splineDraft = blankSplineDraft();
  if (!splineDraft.handles) splineDraft.handles = splineDraft.points.map(() => null);
  if (!splineDraft.ids) splineDraft.ids = [];
  if (!splineDraft.created) splineDraft.created = [];
  if (!splineDraft.steps) splineDraft.steps = [];
  if (aimed.close) {
    splineDraft.closed = true;
    splineSuppressUntil = performance.now() + 450;
    finishSplineDraft();
    return;
  }
  const target = aimed.merge;
  if (target && target.end && target.curve && target.curve.id !== splineDraft.sourceId) {
    if (!splineDraft.points.length) {
      const chain = orientedChain(target.curve, target.index, false);
      splineDraft.ids = chain.pointIds.slice();
      splineDraft.points = liveKnotPositions(splineDraft.ids, chain.points);
      splineDraft.handles = chain.handles;
      splineDraft.sourceId = target.curve.id;
      splineDraft.steps = [{ kind: "chain", count: chain.points.length, started: true }];
      splineRedo = [];
      lastSplineStamp = now;
      lastSplineX = event.clientX;
      lastSplineY = event.clientY;
      syncDesignSketchModel();
      layoutDesignSketch();
      return;
    }
    const chain = orientedChain(target.curve, target.index, true);
    splineDraft.ids.push(...chain.pointIds);
    splineDraft.points.push(...liveKnotPositions(chain.pointIds, chain.points));
    splineDraft.handles.push(...chain.handles);
    if (!splineDraft.sourceId) splineDraft.sourceId = target.curve.id;
    else splineDraft.removeId = target.curve.id;
    finishSplineDraft();
    lastSplineStamp = now;
    lastSplineX = event.clientX;
    lastSplineY = event.clientY;
    return;
  }
  const placed = aimed.point;
  const last = splineDraft.points[splineDraft.points.length - 1];
  const lastId = splineDraft.ids[splineDraft.ids.length - 1];
  if (lastId && aimed.reuseId && lastId === aimed.reuseId) return;
  if (last && Math.hypot(last[0] - placed[0], last[1] - placed[1]) < 1e-5) return;
  beginSplineHistory();
  const reuse = aimed.reuseId && sketchPointById(selectedSketch, aimed.reuseId);
  const created = !reuse;
  const specs = created && aimed.snap && aimed.snap.relations ? aimed.snap.relations : [];
  const point = reuse || ensureSketchPointAt(selectedSketch, placed, null);
  if (!point) return;
  if (created && specs.length) applySnapRelations(selectedSketch, point.id, specs);
  if (created) splineDraft.created.push(point.id);
  splineDraft.points.push(point.at);
  splineDraft.ids.push(point.id);
  splineDraft.handles.push(null);
  splineDraft.steps.push({ kind: "point", created, relations: specs });
  splineRedo = [];
  lastSplineStamp = now;
  lastSplineX = event.clientX;
  lastSplineY = event.clientY;
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function splinePointerPoint(event) {
  if (!selectedSketch || !event) return null;
  const raw = eventToPlanePoint(event, selectedSketch.plane);
  if (!raw) return null;
  const points = splineDraft && splineDraft.points;
  const close = !!(points && points.length >= 3 && screenNearPoint(selectedSketch.plane, points[0], event));
  if (close) return { point: [points[0][0], points[0][1]], close: true, merge: null, reuseId: null, snap: null };
  if (event.shiftKey) return { point: [raw[0], raw[1]], close: false, merge: null, reuseId: null, snap: null };
  const found = mergeTargetAt(event);
  if (found && found.point) {
    const point = [found.point[0], found.point[1]];
    return {
      point,
      close: false,
      merge: found.curve ? found : null,
      reuseId: found.pointId || null,
      snap: { snapped: true, point, guides: [], relations: [] },
    };
  }
  const axisOnly = [];
  const last = points && points[points.length - 1];
  if (last) axisOnly.push({ at: last });
  const snap = resolveSketchSnap(event, raw, { axisOnly });
  return {
    point: snap.point,
    close: false,
    merge: null,
    reuseId: snap.reuseId || null,
    snap: snap.snapped ? snap : null,
  };
}

function updateSplineCursor(event) {
  if (!splineTool || !sketchEditActive() || splineDrag) return;
  if (event && Number.isFinite(event.clientX)) {
    splineHover = { clientX: event.clientX, clientY: event.clientY, shiftKey: !!event.shiftKey };
  }
  const aimed = splinePointerPoint(event);
  if (!aimed) {
    clearSplineCursor();
    return;
  }
  splineCursorClose = aimed.close;
  splineCursorMerge = aimed.merge;
  splineCursor = aimed.point;
  activeSketchSnap = aimed.snap && aimed.snap.snapped ? aimed.snap : null;
  viewport.classList.toggle("spline-merge", !!activeSketchSnap);
}

function designSketchKey() {
  if (!sketchEditActive()) return "";
  const pointKey = (selectedSketch.points || []).map((point) => point.id).join(",");
  const relationKey = (selectedSketch.relations || []).map((relation) => relation.id).join(",");
  const lineKey = (selectedSketch.lines || []).map((line) => line && line.id).join(",");
  const arcKey = (selectedSketch.arcs || []).map((arc) => arc && `${arc.id}:${arc.full ? "f" : "a"}`).join(",");
  const referenceKey = `${referenceSketchKey()}#${topologySketchKey()}`;
  if (splineDraft) return `draft:${splineDraft.points.length}:${splineDraft.sourceId || ""}#${pointKey}#${relationKey}#${lineKey}#${arcKey}#${referenceKey}`;
  const curveKey = (selectedSketch.curves || [])
    .filter((curve) => curve.type === "spline")
    .map((curve) => `${curve.id}:${(curve.pointIds || []).length}:${curve.closed ? "c" : "o"}`)
    .join("|");
  return `${curveKey}#${pointKey}#${relationKey}#${lineKey}#${arcKey}#${referenceKey}`;
}

function referenceSketchKey() {
  if (!selectedSketch) return "";
  const parts = [];
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    const points = (other.points || []).map((point) => point && point.id).join(",");
    const lines = (other.lines || []).map((line) => line && line.id).join(",");
    const arcs = (other.arcs || []).map((arc) => arc && arc.id).join(",");
    const curves = (other.curves || [])
      .filter((curve) => curve && curve.type === "spline")
      .map((curve) => `${curve.id}:${(curve.pointIds || []).length}`)
      .join(",");
    parts.push(`${other.id}|${points}|${lines}|${arcs}|${curves}`);
  }
  return parts.join(";");
}

function topologySketchKey() {
  if (!selectedSketch) return "";
  const ids = [];
  for (const vertex of topology.vertices.values()) {
    if (topologyShownInSketch(vertex, selectedSketch)) ids.push(vertex.id);
  }
  for (const edge of topology.edges.values()) {
    if (topologyShownInSketch(edge, selectedSketch)) ids.push(edge.id);
  }
  return ids.join(",");
}

function overlayPair(className, label) {
  const hit = svgEl("circle");
  hit.setAttribute("class", className);
  hit.setAttribute("r", "12");
  hit.setAttribute("role", "button");
  hit.setAttribute("aria-label", label);
  hit.setAttribute("pointer-events", "all");
  const dot = svgEl("circle");
  dot.setAttribute("class", `${className} dot`);
  dot.setAttribute("r", className === "spline-handle" ? "4.25" : "5");
  dot.setAttribute("pointer-events", "none");
  return { hit, dot };
}

function tagManipulator(el, fields) {
  for (const [key, value] of Object.entries(fields)) el.dataset[key] = value;
}

function appendSketchPointHandles(manipulators, interactive) {
  const knots = splineKnotIdSet(selectedSketch);
  for (const point of selectedSketch.points || []) {
    if (!point || !point.at || knots.has(point.id)) continue;
    if (!interactive) {
      const dot = svgEl("circle");
      dot.setAttribute("class", "sketch-point dot");
      dot.setAttribute("r", "5");
      tagManipulator(dot, { role: "sketch-point", pointId: point.id });
      dot.setAttribute("pointer-events", "none");
      manipulators.append(dot);
      continue;
    }
    const pair = overlayPair("sketch-point", point.imageId ? (point.role === "center" ? "Image center" : "Image corner") : "Point");
    const fields = { role: "sketch-point", pointId: point.id };
    tagManipulator(pair.hit, fields);
    tagManipulator(pair.dot, fields);
    pair.hit.addEventListener("pointerdown", onPointPointerDown);
    manipulators.append(pair.hit, pair.dot);
  }
}

function syncSketchLineElements() {
  const group = designSketch && designSketch.querySelector(".sketch-lines");
  if (!group) return;
  group.replaceChildren();
  if (!sketchEditActive()) return;
  for (const line of selectedSketch.lines || []) {
    if (!line || !line.id) continue;
    const casing = svgEl("line");
    casing.setAttribute("class", "sketch-line casing");
    tagManipulator(casing, { role: "sketch-line", lineId: line.id });
    const hit = svgEl("line");
    hit.setAttribute("class", "sketch-line hit");
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", "Line");
    tagManipulator(hit, { role: "sketch-line", lineId: line.id });
    if (splineDraft) hit.setAttribute("pointer-events", "none");
    else hit.addEventListener("pointerdown", onLinePointerDown);
    const visible = svgEl("line");
    visible.setAttribute("class", "sketch-line");
    tagManipulator(visible, { role: "sketch-line", lineId: line.id });
    group.append(casing, hit, visible);
  }
}

function syncSketchArcElements() {
  const group = designSketch && designSketch.querySelector(".sketch-arcs");
  if (!group) return;
  group.replaceChildren();
  if (!sketchEditActive()) return;
  for (const arc of selectedSketch.arcs || []) {
    if (!arc || !arc.id) continue;
    const label = arc.full ? "Circle" : "Arc";
    const casing = svgEl("path");
    casing.setAttribute("class", "sketch-arc casing");
    tagManipulator(casing, { role: "sketch-arc", arcId: arc.id });
    const hit = svgEl("path");
    hit.setAttribute("class", "sketch-arc hit");
    hit.setAttribute("role", "button");
    hit.setAttribute("aria-label", label);
    tagManipulator(hit, { role: "sketch-arc", arcId: arc.id });
    if (splineDraft) hit.setAttribute("pointer-events", "none");
    else hit.addEventListener("pointerdown", onArcPointerDown);
    const visible = svgEl("path");
    visible.setAttribute("class", "sketch-arc");
    tagManipulator(visible, { role: "sketch-arc", arcId: arc.id });
    group.append(casing, hit, visible);
  }
}

function tagReference(el, kind, id) {
  el.dataset.refKind = kind;
  el.dataset.refId = id;
}

function appendReferencePoint(group, id) {
  const hit = svgEl("circle");
  hit.setAttribute("class", "sketch-reference hit");
  hit.setAttribute("r", "12");
  hit.setAttribute("role", "button");
  hit.setAttribute("aria-label", "Point");
  tagReference(hit, "point", id);
  hit.addEventListener("pointerdown", onReferencePointerDown);
  const dot = svgEl("circle");
  dot.setAttribute("class", "sketch-reference dot");
  dot.setAttribute("r", "5");
  tagReference(dot, "point", id);
  group.append(hit, dot);
}

function appendReferenceLine(group, id) {
  const hit = svgEl("line");
  hit.setAttribute("class", "sketch-reference hit");
  hit.setAttribute("role", "button");
  hit.setAttribute("aria-label", "Line");
  tagReference(hit, "line", id);
  hit.addEventListener("pointerdown", onReferencePointerDown);
  const visible = svgEl("line");
  visible.setAttribute("class", "sketch-reference visible");
  tagReference(visible, "line", id);
  group.append(hit, visible);
}

function appendReferencePath(group, kind, id, label) {
  const hit = svgEl("path");
  hit.setAttribute("class", "sketch-reference hit");
  hit.setAttribute("role", "button");
  hit.setAttribute("aria-label", label);
  tagReference(hit, kind, id);
  hit.addEventListener("pointerdown", onReferencePointerDown);
  const visible = svgEl("path");
  visible.setAttribute("class", "sketch-reference visible");
  tagReference(visible, kind, id);
  group.append(hit, visible);
}

function syncReferenceSketchElements() {
  const group = designSketch && designSketch.querySelector(".sketch-references");
  if (!group) return;
  group.replaceChildren();
  if (!sketchEditActive()) return;
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    for (const line of other.lines || []) {
      if (line && line.id) appendReferenceLine(group, line.id);
    }
    for (const arc of other.arcs || []) {
      if (arc && arc.id) appendReferencePath(group, "arc", arc.id, arc.full ? "Circle" : "Arc");
    }
    for (const curve of other.curves || []) {
      if (curve && curve.type === "spline" && curve.id) appendReferencePath(group, "spline", curve.id, "Spline");
    }
    for (const point of other.points || []) {
      if (point && point.id && point.at) appendReferencePoint(group, point.id);
    }
  }
  for (const edge of topology.edges.values()) {
    if (!topologyShownInSketch(edge, selectedSketch)) continue;
    if (edge.line && topologySketchEdgeEnds(selectedSketch, edge.id)) {
      appendReferenceLine(group, edge.id);
      const visible = group.lastElementChild;
      if (visible) visible.classList.add("solid");
    } else if (edge.curve) {
      appendReferencePath(group, "solid", edge.id, "Edge");
      const visible = group.lastElementChild;
      if (visible) visible.classList.add("solid");
    }
  }
  for (const vertex of topology.vertices.values()) {
    if (!topologyShownInSketch(vertex, selectedSketch)) continue;
    appendReferencePoint(group, vertex.id);
    const dot = group.lastElementChild;
    if (dot) dot.classList.add("solid");
  }
}

function syncDesignSketchModel() {
  if (!designSketch) return;
  const key = designSketchKey();
  if (key === designSketchSignature) return;
  designSketchSignature = key;
  syncReferenceSketchElements();
  syncSketchLineElements();
  syncSketchArcElements();
  const leaders = designSketch.querySelector(".leaders");
  const manipulators = designSketch.querySelector(".manipulators");
  leaders.replaceChildren();
  manipulators.replaceChildren();
  if (!sketchEditActive()) {
    syncSketchRelations();
    return;
  }
  if (splineDraft) {
    splineDraft.points.forEach((point, index) => {
      const dot = svgEl("circle");
      dot.setAttribute("class", "draft-node");
      dot.setAttribute("r", "5");
      dot.dataset.draft = "1";
      dot.dataset.index = String(index);
      dot.setAttribute("pointer-events", "none");
      manipulators.append(dot);
    });
    const seen = new Set();
    for (const curve of selectedSketch.curves || []) {
      if (curve.type !== "spline" || curve.id === splineDraft.sourceId) continue;
      (curve.pointIds || []).forEach((id, index) => {
        const point = splineKnotAt(selectedSketch, curve, index);
        if (!point || seen.has(point)) return;
        seen.add(point);
        const dot = svgEl("circle");
        dot.setAttribute("class", "merge-node");
        dot.setAttribute("r", "5");
        tagManipulator(dot, { curveId: curve.id, index: String(index) });
        dot.setAttribute("pointer-events", "none");
        manipulators.append(dot);
      });
    }
    appendSketchPointHandles(manipulators, false);
    syncSketchRelations();
    return;
  }
  for (const curve of selectedSketch.curves || []) {
    if (curve.type !== "spline") continue;
    (curve.pointIds || []).forEach((id, index) => {
      if (!splineKnotAt(selectedSketch, curve, index)) return;
      const pair = overlayPair("spline-node", "Spline point");
      const fields = { curveId: curve.id, role: "node", index: String(index), pointId: id };
      tagManipulator(pair.hit, fields);
      tagManipulator(pair.dot, fields);
      pair.hit.addEventListener("pointerdown", onSplinePointerDown);
      manipulators.append(pair.hit, pair.dot);
    });
    if (!curve.pointIds || curve.pointIds.length < 2 || (curve.closed && curve.pointIds.length < 3)) continue;
    const armed = Array.isArray(curve.arms) && curve.arms.length === curve.pointIds.length;
    curve.pointIds.forEach((id, index) => {
      const arm = armed ? curve.arms[index] : null;
      if (!armed) {
        for (const side of ["pos", "neg"]) {
          const leader = svgEl("line");
          leader.setAttribute("class", "leader");
          tagManipulator(leader, { curveId: curve.id, index: String(index), side });
          leaders.append(leader);
        }
      }
      for (const side of ["pos", "neg"]) {
        const pair = overlayPair("spline-handle", "Tangent");
        const fields = {
          curveId: curve.id,
          role: "handle",
          index: String(index),
          side,
          pointId: arm ? (side === "neg" ? arm.neg : arm.pos) : "",
        };
        tagManipulator(pair.hit, fields);
        tagManipulator(pair.dot, fields);
        pair.hit.addEventListener("pointerdown", onSplinePointerDown);
        manipulators.append(pair.hit, pair.dot);
      }
    });
  }
  appendSketchPointHandles(manipulators, true);
  syncSketchRelations();
}

function placeOverlayDot(el, at) {
  if (!at) {
    el.setAttribute("visibility", "hidden");
    return;
  }
  el.setAttribute("visibility", "visible");
  el.setAttribute("cx", at.x.toFixed(2));
  el.setAttribute("cy", at.y.toFixed(2));
}

function referenceCurveSamples(kind, id) {
  if (!selectedSketch) return null;
  if (kind === "arc") {
    const found = sketchArcRecord(id);
    if (!found) return null;
    const samples = sketchArcSamples(found.sketch, found.arc);
    if (!samples) return null;
    return samples
      .map((at) => projectOntoSketchPlane(found.sketch.plane, at, selectedSketch.plane))
      .filter(Boolean);
  }
  if (kind === "spline") {
    const found = sketchCurveRecord(id);
    if (!found || found.curve.type !== "spline") return null;
    const raw = sampleSplineCurve(
      splineCoords(found.sketch, found.curve),
      found.curve.closed,
      sampleSplineHandles(found.sketch, found.curve)
    );
    return raw
      .map((at) => projectOntoSketchPlane(found.sketch.plane, at, selectedSketch.plane))
      .filter(Boolean);
  }
  if (kind === "solid") return topologySketchCurve(selectedSketch, id);
  return null;
}

function layoutReferenceSketches(axis, width, height) {
  if (!designSketch || !selectedSketch) return;
  for (const el of designSketch.querySelectorAll(".sketch-reference")) {
    const kind = el.dataset.refKind;
    const id = el.dataset.refId;
    if (kind === "point") {
      const at = sketchEndpoint(selectedSketch, id);
      placeOverlayDot(el, at ? projectPlanePoint(axis, at[0], at[1], width, height) : null);
      continue;
    }
    if (kind === "line") {
      const found = sketchLineRecord(id);
      const solidEnds = topologySketchEdgeEnds(selectedSketch, id);
      const a = solidEnds ? solidEnds[0] : found && sketchEndpoint(selectedSketch, found.line.a);
      const b = solidEnds ? solidEnds[1] : found && sketchEndpoint(selectedSketch, found.line.b);
      const pa = a && projectPlanePoint(axis, a[0], a[1], width, height);
      const pb = b && projectPlanePoint(axis, b[0], b[1], width, height);
      const snap = !!(activeSketchSnap && activeSketchSnap.lineId === id && el.classList.contains("visible"));
      el.classList.toggle("snap", snap);
      el.classList.toggle("construction", !!(found && found.line && found.line.construction && !solidEnds && el.classList.contains("visible")));
      if (!pa || !pb || Math.hypot(pa.x - pb.x, pa.y - pb.y) < 0.75) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x1", pa.x.toFixed(2));
      el.setAttribute("y1", pa.y.toFixed(2));
      el.setAttribute("x2", pb.x.toFixed(2));
      el.setAttribute("y2", pb.y.toFixed(2));
      continue;
    }
    const samples = referenceCurveSamples(kind, id);
    const d = samples && samples.length > 1 ? pathFromSamples(axis, samples, width, height) : "";
    if (!d) {
      el.setAttribute("visibility", "hidden");
      el.removeAttribute("d");
      continue;
    }
    el.setAttribute("visibility", "visible");
    el.setAttribute("d", d);
  }
}

function nearestReferencePointId(curveId, event) {
  const found = sketchCurveRecord(curveId);
  if (!found || !selectedSketch) return null;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return null;
  let best = null;
  let bestDist = Infinity;
  for (const id of found.curve.pointIds || []) {
    const projected = sketchEndpoint(selectedSketch, id);
    if (!projected) continue;
    const dist = (projected[0] - at[0]) ** 2 + (projected[1] - at[1]) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = id;
    }
  }
  return best;
}

function selectReferencePoint(id, shift) {
  if (!sketchEndpoint(selectedSketch, id)) return;
  if (shift) {
    pointSelection = pointSelectionHas(id)
      ? pointSelection.filter((pointId) => pointId !== id)
      : pointSelection.concat([id]);
  } else {
    pointSelection = [id];
  }
  paintPointSelection();
}

function selectReferenceLine(id, shift) {
  if (!sketchLineRecord(id)) return;
  if (shift) {
    lineSelection = lineSelectionHas(id)
      ? lineSelection.filter((lineId) => lineId !== id)
      : lineSelection.concat([id]);
  } else {
    lineSelection = [id];
  }
  paintLineSelection();
}

function selectReferenceArc(id, shift) {
  const solid = topologyEdge(id) || resolveTopologyRef(id);
  if (!sketchArcRecord(id) && !(solid && solid.kind === "edge" && solid.curve)) return;
  if (shift) {
    arcSelection = arcSelectionHas(id)
      ? arcSelection.filter((arcId) => arcId !== id)
      : arcSelection.concat([id]);
  } else {
    arcSelection = [id];
  }
  paintArcSelection();
}

function onReferencePointerDown(event) {
  if (forwardRoundPlacement(event)) return;
  if (forwardLinePlacement(event)) return;
  if (forwardPointPlacement(event)) return;
  if (splineTool && event.button === 0) {
    event.preventDefault();
    event.stopPropagation();
    placeSplinePoint(event);
    return;
  }
  if (rectangleTool || edgeTool) return;
  if (event.button !== 0 || !selectedSketch || splineDraft) return;
  const kind = event.currentTarget.dataset.refKind;
  const id = event.currentTarget.dataset.refId;
  if (!kind || !id) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  if (kind === "point") selectReferencePoint(id, event.shiftKey);
  else if (kind === "line") selectReferenceLine(id, event.shiftKey);
  else if (kind === "arc" || kind === "solid") selectReferenceArc(id, event.shiftKey);
  else if (kind === "spline") {
    const pointId = nearestReferencePointId(id, event);
    if (pointId) selectReferencePoint(pointId, event.shiftKey);
  }
}

function layoutDesignSketch() {
  if (!designSketch || designSketch.hidden || !sketchEditActive()) return;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (width < 2 || height < 2) return;
  designSketch.setAttribute("viewBox", `0 0 ${width} ${height}`);
  const axis = selectedSketch.plane;
  layoutReferenceSketches(axis, width, height);
  const curvePath = designSketch.querySelector(".curves");
  const draftPath = designSketch.querySelector(".draft");
  let committed = "";
  for (const curve of selectedSketch.curves || []) {
    if (curve.type !== "spline" || (splineDraft && splineDraft.sourceId === curve.id)) continue;
    committed += pathFromSamples(
      axis,
      sampleSplineCurve(splineCoords(selectedSketch, curve), curve.closed, sampleSplineHandles(selectedSketch, curve)),
      width,
      height
    );
  }
  if (curvePath) curvePath.setAttribute("d", committed);
  let draftCommands = "";
  if (splineDraft && splineDraft.points.length) {
    let samples = [];
    if (splineCursorClose && splineDraft.points.length >= 3) {
      samples = sampleSplineCurve(splineDraft.points, true, splineDraft.handles);
    } else if (splineCursor) {
      const last = splineDraft.points[splineDraft.points.length - 1];
      const preview = splineDraft.points.slice();
      if (Math.hypot(splineCursor[0] - last[0], splineCursor[1] - last[1]) > 1e-4) preview.push(splineCursor);
      samples = sampleSplineCurve(preview, false, splineDraft.handles);
    } else if (splineDraft.points.length >= 2) {
      samples = sampleSplineCurve(splineDraft.points, false, splineDraft.handles);
    }
    draftCommands = pathFromSamples(axis, samples, width, height);
  }
  let diagonalCommands = "";
  if (rectangleTool && rectangleAnchor && rectangleCursor) {
    const preview = rectangleCorners(rectangleAnchor.at, rectangleCursor, rectangleMode);
    if (preview) {
      draftCommands = pathFromSamples(axis, preview.concat([preview[0]]), width, height);
      if (rectangleMode === "center") {
        diagonalCommands = pathFromSamples(axis, [preview[0], preview[2]], width, height);
      }
    }
  }
  const diagonalPath = designSketch.querySelector(".draft-diagonal");
  if (diagonalPath) diagonalPath.setAttribute("d", diagonalCommands);
  let trimCommands = "";
  if (trimTool && trimTarget && sketchLineById(selectedSketch, trimTarget.lineId)) {
    const from = trimNodeAt(selectedSketch, trimTarget.from);
    const to = trimNodeAt(selectedSketch, trimTarget.to);
    if (from && to) trimCommands = pathFromSamples(axis, [from, to], width, height);
  }
  for (const el of designSketch.querySelectorAll(".trim-preview")) el.setAttribute("d", trimCommands);
  if (lineTool && lineAnchor && lineCursor) {
    const span = Math.hypot(lineCursor[0] - lineAnchor.at[0], lineCursor[1] - lineAnchor.at[1]);
    if (span > 1e-4) draftCommands = pathFromSamples(axis, [lineAnchor.at, lineCursor], width, height);
  }
  if ((circleTool || arcTool) && roundAnchor && roundCursor) {
    const center = roundAnchor.center.at;
    let samples = null;
    if (circleTool || !roundAnchor.start) {
      if (circleTool) samples = arcPointSamples(center, roundCursor, roundCursor, true, true);
      else if (Math.hypot(roundCursor[0] - center[0], roundCursor[1] - center[1]) > 1e-4) {
        samples = [center, roundCursor];
      }
    } else {
      const end = pointOnCircle(center, roundAnchor.start.at, roundCursor);
      if (end) samples = arcPointSamples(center, roundAnchor.start.at, end, false, arcClockwiseOf(center, roundAnchor.start.at, end));
    }
    if (samples) draftCommands = pathFromSamples(axis, samples, width, height);
  }
  if (draftPath) {
    draftPath.setAttribute("d", draftCommands);
    const draftConstruction = constructionDraw && !!(
      (lineTool && lineAnchor) || (rectangleTool && rectangleAnchor)
    );
    draftPath.classList.toggle("construction", draftConstruction);
  }
  const edgePath = designSketch.querySelector(".edge");
  const showEdge = !!(edgeTool && edgePreview && edgePreview.points && edgePreview.points.length >= 2);
  if (edgePath) {
    edgePath.setAttribute("d", showEdge
      ? pathFromSamples(axis, sampleSplineCurve(edgePreview.points, false, edgePreview.handles), width, height)
      : "");
  }
  const cornerDot = designSketch.querySelector(".edge-corner");
  const cornerPoint = edgeTool && !edgeStroke && edgeCorner ? edgeCorner.point : null;
  if (cornerDot) placeOverlayDot(cornerDot, cornerPoint ? projectPlanePoint(axis, cornerPoint[0], cornerPoint[1], width, height) : null);
  const anchorDot = designSketch.querySelector(".edge-anchor");
  const anchorPoint = edgeTool && !edgeStroke && edgeAnchor ? edgeAnchor.point : null;
  if (anchorDot) placeOverlayDot(anchorDot, anchorPoint ? projectPlanePoint(axis, anchorPoint[0], anchorPoint[1], width, height) : null);
  const rectAnchorDot = designSketch.querySelector(".rect-anchor");
  if (rectAnchorDot) {
    placeOverlayDot(
      rectAnchorDot,
      rectangleTool && rectangleAnchor
        ? projectPlanePoint(axis, rectangleAnchor.at[0], rectangleAnchor.at[1], width, height)
        : null
    );
  }
  const lineAnchorDot = designSketch.querySelector(".line-anchor");
  if (lineAnchorDot) {
    placeOverlayDot(
      lineAnchorDot,
      lineTool && lineAnchor
        ? projectPlanePoint(axis, lineAnchor.at[0], lineAnchor.at[1], width, height)
        : null
    );
  }
  const arcAnchorDot = designSketch.querySelector(".arc-anchor");
  if (arcAnchorDot) {
    placeOverlayDot(
      arcAnchorDot,
      (circleTool || arcTool) && roundAnchor
        ? projectPlanePoint(axis, roundAnchor.center.at[0], roundAnchor.center.at[1], width, height)
        : null
    );
  }
  const arcStartDot = designSketch.querySelector(".arc-start");
  if (arcStartDot) {
    placeOverlayDot(
      arcStartDot,
      arcTool && roundAnchor && roundAnchor.start
        ? projectPlanePoint(axis, roundAnchor.start.at[0], roundAnchor.start.at[1], width, height)
        : null
    );
  }
  for (const el of designSketch.querySelectorAll(".sketch-line")) {
    const line = sketchLineById(selectedSketch, el.dataset.lineId);
    const ends = line && sketchLineEnds(selectedSketch, line);
    const a = ends && projectPlanePoint(axis, ends[0][0], ends[0][1], width, height);
    const b = ends && projectPlanePoint(axis, ends[1][0], ends[1][1], width, height);
    const snapLine = !!(activeSketchSnap && activeSketchSnap.lineId && el.dataset.lineId === activeSketchSnap.lineId);
    el.classList.toggle("snap", snapLine && !el.classList.contains("hit") && !el.classList.contains("casing"));
    if (!a || !b) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    el.setAttribute("visibility", "visible");
    el.setAttribute("x1", a.x.toFixed(2));
    el.setAttribute("y1", a.y.toFixed(2));
    el.setAttribute("x2", b.x.toFixed(2));
    el.setAttribute("y2", b.y.toFixed(2));
  }
  for (const el of designSketch.querySelectorAll(".sketch-arc")) {
    const arc = sketchArcById(selectedSketch, el.dataset.arcId);
    const samples = arc && sketchArcSamples(selectedSketch, arc);
    const d = samples ? pathFromSamples(axis, samples, width, height) : "";
    if (!d) {
      el.setAttribute("visibility", "hidden");
      el.removeAttribute("d");
      continue;
    }
    el.setAttribute("visibility", "visible");
    el.setAttribute("d", d);
  }
  const nodeGroup = designSketch.querySelector(".edge-nodes");
  if (nodeGroup) {
    const nodes = edgeTool && edgeStroke && edgePreview ? edgePreview.points : [];
    while (nodeGroup.children.length < nodes.length) {
      const dot = svgEl("circle");
      dot.setAttribute("class", "edge-end");
      dot.setAttribute("r", "4");
      nodeGroup.append(dot);
    }
    for (let i = 0; i < nodeGroup.children.length; i++) {
      const point = nodes[i];
      placeOverlayDot(nodeGroup.children[i], point ? projectPlanePoint(axis, point[0], point[1], width, height) : null);
    }
  }
  for (const dot of designSketch.querySelectorAll(".edge-ends .edge-end")) placeOverlayDot(dot, null);
  for (const dot of designSketch.querySelectorAll(".draft-node")) {
    const point = splineDraft && splineDraft.points[Number(dot.dataset.index)];
    placeOverlayDot(dot, point ? projectPlanePoint(axis, point[0], point[1], width, height) : null);
    dot.classList.toggle("snap", !!(splineCursorClose && dot.dataset.index === "0"));
  }
  for (const dot of designSketch.querySelectorAll(".merge-node")) {
    const curve = (selectedSketch.curves || []).find((item) => item.id === dot.dataset.curveId);
    const point = curve && splineKnotAt(selectedSketch, curve, Number(dot.dataset.index));
    placeOverlayDot(dot, point ? projectPlanePoint(axis, point[0], point[1], width, height) : null);
    dot.classList.toggle("snap", !!(
      splineCursorMerge &&
      dot.dataset.curveId === splineCursorMerge.curve.id &&
      Number(dot.dataset.index) === splineCursorMerge.index
    ));
  }
  const byId = new Map((selectedSketch.curves || []).map((curve) => [curve.id, curve]));
  const placed = new Map();
  const frameOf = (curve) => {
    let frame = placed.get(curve.id);
    if (frame === undefined) {
      frame = splineHandleOffsets(curve);
      placed.set(curve.id, frame);
    }
    return frame;
  };
  const manipulatorAt = (curve, index, side) => {
    const frame = frameOf(curve);
    if (!frame) return null;
    const origin = frame.points[index];
    const pair = frame.offsets[index];
    const offset = pair && (side === "pos" ? pair.pos : pair.neg);
    if (!origin || !offset) return null;
    return [origin[0] + offset[0], origin[1] + offset[1]];
  };
  for (const el of designSketch.querySelectorAll(".manipulators circle, .leaders line")) {
    if (el.dataset.draft === "1" || el.classList.contains("merge-node")) continue;
    if (el.dataset.role === "sketch-point") {
      const point = (selectedSketch.points || []).find((item) => item.id === el.dataset.pointId);
      const at = point ? sketchEndpoint(selectedSketch, point.id) : null;
      placeOverlayDot(el, at ? projectPlanePoint(axis, at[0], at[1], width, height) : null);
      if (el.getAttribute("role") === "button") {
        const covered = !!(point && point.imageId && selectedImage && selectedImage.userData.id === point.imageId);
        el.setAttribute("pointer-events", covered ? "none" : "all");
      }
      continue;
    }
    const curve = byId.get(el.dataset.curveId);
    if (!curve) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    const index = Number(el.dataset.index);
    if (el.dataset.role === "node") {
      const point = splineKnotAt(selectedSketch, curve, index);
      el.classList.toggle("unlocked", !splineNodeLocked(curve, index));
      el.classList.toggle("snap", !!(
        splineCursorMerge &&
        el.dataset.curveId === splineCursorMerge.curve.id &&
        Number(el.dataset.index) === splineCursorMerge.index
      ));
      placeOverlayDot(el, point ? projectPlanePoint(axis, point[0], point[1], width, height) : null);
      continue;
    }
    if (el.tagName === "line") {
      const frame = frameOf(curve);
      const origin = frame && frame.points[index];
      const at = manipulatorAt(curve, index, el.dataset.side || "pos");
      const a = origin && projectPlanePoint(axis, origin[0], origin[1], width, height);
      const b = at && projectPlanePoint(axis, at[0], at[1], width, height);
      if (!a || !b) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x1", a.x.toFixed(2));
      el.setAttribute("y1", a.y.toFixed(2));
      el.setAttribute("x2", b.x.toFixed(2));
      el.setAttribute("y2", b.y.toFixed(2));
      continue;
    }
    const at = manipulatorAt(curve, index, el.dataset.side);
    placeOverlayDot(el, at ? projectPlanePoint(axis, at[0], at[1], width, height) : null);
  }
  const guideLines = designSketch.querySelectorAll(".snap-guide");
  const guides = activeSketchSnap && activeSketchSnap.guides || [];
  const cursor = activeSketchSnap && activeSketchSnap.point;
  for (let i = 0; i < guideLines.length; i++) {
    const spec = guides[i];
    const el = guideLines[i];
    if (!spec || !cursor || !spec.at) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    const end = spec.axis === "x" ? [spec.at[0], cursor[1]] : [cursor[0], spec.at[1]];
    const a = projectPlanePoint(axis, spec.at[0], spec.at[1], width, height);
    const b = projectPlanePoint(axis, end[0], end[1], width, height);
    if (!a || !b || Math.hypot(a.x - b.x, a.y - b.y) < 2) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    el.setAttribute("visibility", "visible");
    el.setAttribute("x1", a.x.toFixed(2));
    el.setAttribute("y1", a.y.toFixed(2));
    el.setAttribute("x2", b.x.toFixed(2));
    el.setAttribute("y2", b.y.toFixed(2));
  }
  const snapDot = designSketch.querySelector(".snap-dot");
  if (snapDot) {
    const show = activeSketchSnap && activeSketchSnap.lineId && activeSketchSnap.point;
    placeOverlayDot(
      snapDot,
      show ? projectPlanePoint(axis, activeSketchSnap.point[0], activeSketchSnap.point[1], width, height) : null
    );
  }
  layoutSketchRelations();
  paintSplineSelection();
  paintPointSelection();
  paintLineSelection();
  paintArcSelection();
}

function handleAnchor(curve, index, side) {
  const frame = splineHandleOffsets(curve);
  if (!frame) return null;
  const origin = frame.points[index];
  const pair = frame.offsets[index];
  const offset = pair && (side === "pos" ? pair.pos : pair.neg);
  if (!origin || !offset) return null;
  return [origin[0] + offset[0], origin[1] + offset[1]];
}

function offsetFromHandle(side, origin, at) {
  const rawX = at[0] - origin[0];
  const rawY = at[1] - origin[1];
  const sign = side === "pos" ? 1 : -1;
  return [rawX * sign, rawY * sign];
}

function splineSelectionKey(curveId, index) {
  return `${curveId}:${index}`;
}

function splineSelectionHas(curveId, index) {
  return splineSelection.some((node) => node.curveId === curveId && node.index === index);
}

function liveSplineSelection() {
  if (!selectedSketch) {
    splineSelection = [];
    return [];
  }
  const curves = new Map((selectedSketch.curves || []).map((curve) => [curve.id, curve]));
  splineSelection = splineSelection.filter((node) => {
    const curve = curves.get(node.curveId);
    return !!(curve && curve.type === "spline" && splineKnotAt(selectedSketch, curve, node.index));
  });
  return splineSelection;
}

function paintSplineSelection() {
  if (!designSketch) return;
  const live = new Set(liveSplineSelection().map((node) => splineSelectionKey(node.curveId, node.index)));
  const status = selectedSketch ? sketchConstraintStatuses(selectedSketch).points : new Map();
  for (const el of designSketch.querySelectorAll(".spline-node")) {
    const on = live.has(splineSelectionKey(el.dataset.curveId, el.dataset.index));
    el.classList.toggle("selected", on);
    if (el.getAttribute("role") === "button") el.setAttribute("aria-pressed", on ? "true" : "false");
    const state = status.get(el.dataset.pointId) || "under";
    el.classList.toggle("defined", state === "full");
    el.classList.toggle("over", state === "over");
  }
  for (const el of designSketch.querySelectorAll(".spline-handle")) {
    const curve = selectedSketch && (selectedSketch.curves || []).find((item) => item.id === el.dataset.curveId);
    const index = Number(el.dataset.index);
    el.classList.toggle("unlocked", !!(curve && !splineNodeLocked(curve, index)));
    const state = status.get(el.dataset.pointId) || "under";
    el.classList.toggle("defined", state === "full");
    el.classList.toggle("over", state === "over");
  }
}

function clearSplineDragStyle() {
  if (!designSketch) return;
  for (const el of designSketch.querySelectorAll("[data-dragging]")) el.removeAttribute("data-dragging");
}

function splineNodeLocked(curve, index) {
  const arm = curve && curve.arms && curve.arms[index];
  if (arm) return arm.locked !== false;
  return !isSplitHandle(curve && curve.handles && curve.handles[index]);
}

function startSplineNodeDrag(drag) {
  const curveId = drag.curve.id;
  const index = drag.index;
  if (drag.shiftKey) {
    if (!splineSelectionHas(curveId, index)) splineSelection = splineSelection.concat([{ curveId, index }]);
  } else if (!splineSelectionHas(curveId, index)) {
    splineSelection = [{ curveId, index }];
  }
  const seen = new Set();
  const addDragPoint = (id) => {
    if (!id || seen.has(id)) return [];
    const point = sketchPointById(selectedSketch, id);
    if (!point || !point.at) return [];
    seen.add(id);
    return [{ point, origin: [point.at[0], point.at[1]] }];
  };
  drag.group = liveSplineSelection().flatMap((node) => {
    const curve = (selectedSketch.curves || []).find((item) => item.id === node.curveId);
    const arm = curve && curve.arms && curve.arms[node.index];
    return addDragPoint(splineKnotId(curve, node.index))
      .concat(arm ? addDragPoint(arm.pos).concat(addDragPoint(arm.neg)) : []);
  });
  if (!drag.group.length) {
    const id = splineKnotId(drag.curve, index);
    const point = id && sketchPointById(selectedSketch, id);
    drag.group = point && point.at ? [{ point, origin: [point.at[0], point.at[1]] }] : [];
  }
  paintSplineSelection();
  if (designSketch) {
    const keys = new Set(liveSplineSelection().map((node) => splineSelectionKey(node.curveId, node.index)));
    for (const el of designSketch.querySelectorAll(".spline-node")) {
      if (el.classList.contains("dot")) continue;
      if (keys.has(splineSelectionKey(el.dataset.curveId, el.dataset.index))) el.setAttribute("data-dragging", "true");
    }
  }
  document.body.style.cursor = "grabbing";
}

function commitSplineNodeClick(drag) {
  const curveId = drag.curve.id;
  const index = drag.index;
  if (drag.shiftKey) {
    splineSelection = splineSelectionHas(curveId, index)
      ? splineSelection.filter((node) => node.curveId !== curveId || node.index !== index)
      : splineSelection.concat([{ curveId, index }]);
  } else {
    splineSelection = [{ curveId, index }];
  }
  paintSplineSelection();
}

function forwardLinePlacement(event) {
  if (!lineTool || event.button !== 0) return false;
  event.preventDefault();
  event.stopPropagation();
  placeLinePoint(event);
  return true;
}

function forwardPointPlacement(event) {
  if (!pointTool || event.button !== 0) return false;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  placeSketchPoint(event);
  return true;
}

function onSplinePointerDown(event) {
  if (forwardRoundPlacement(event)) return;
  if (forwardLinePlacement(event)) return;
  if (event.button !== 0 || !selectedSketch || splineDraft || edgeTool || rectangleTool || pointTool || circleTool || arcTool) return;
  const el = event.currentTarget;
  const curve = (selectedSketch.curves || []).find((item) => item.id === el.dataset.curveId);
  if (!curve) return;
  const point = eventToPlanePoint(event, selectedSketch.plane);
  if (!point) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  const role = el.dataset.role;
  const index = Number(el.dataset.index);
  const side = el.dataset.side || "";
  const knot = splineKnotAt(selectedSketch, curve, index);
  if (!knot) return;
  splineDrag = {
    pointerId: event.pointerId,
    curve,
    role,
    side,
    index,
    shiftKey: !!event.shiftKey,
    origin: role === "node" ? [knot[0], knot[1]] : null,
    anchor: role === "node" ? null : handleAnchor(curve, index, side),
    pointOrigin: role === "node" ? null : [knot[0], knot[1]],
    grab: point,
    downX: event.clientX,
    downY: event.clientY,
    el,
    group: null,
  };
  if (role !== "node" && !splineDrag.anchor) {
    splineDrag = null;
    return;
  }
  el.setPointerCapture(event.pointerId);
  if (role !== "node") {
    el.setAttribute("data-dragging", "true");
    document.body.style.cursor = "grabbing";
  }
  historyOpen();
}

function onSplinePointerMove(event) {
  const drag = splineDrag;
  if (!drag || event.pointerId !== drag.pointerId || !selectedSketch) return;
  const point = eventToPlanePoint(event, selectedSketch.plane);
  if (!point) return;
  const dx = point[0] - drag.grab[0];
  const dy = point[1] - drag.grab[1];
  if (drag.role === "node") {
    if (Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY) <= 4) return;
    if (!drag.group) startSplineNodeDrag(drag);
    if (drag.group.length) moveSketchDrag(drag.group, dx, dy);
  } else {
    const arm = drag.curve.arms && drag.curve.arms[drag.index];
    const handleId = arm && (drag.side === "neg" ? arm.neg : arm.pos);
    const handle = handleId && sketchPointById(selectedSketch, handleId);
    if (handle && handle.at) {
      if (!drag.group) drag.group = [{ point: handle, origin: [handle.at[0], handle.at[1]] }];
      moveSketchDrag(drag.group, dx, dy);
      refreshSplineHandleCache(selectedSketch, drag.curve);
    } else if (drag.anchor && drag.pointOrigin) {
      const at = [drag.anchor[0] + dx, drag.anchor[1] + dy];
      const offset = offsetFromHandle(drag.side, drag.pointOrigin, at);
      splineHandleList(drag.curve);
      const current = drag.curve.handles[drag.index];
      if (isSplitHandle(current)) {
        if (drag.side === "pos") current.pos = offset;
        else current.neg = [-offset[0], -offset[1]];
      } else {
        drag.curve.handles[drag.index] = offset;
      }
    }
  }
  rebuildSketchLines();
  layoutDesignSketch();
}

function onSplinePointerUp(event) {
  const drag = splineDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const travel = Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY);
  const nodeClick = drag.role === "node" && travel <= 4;
  const place = nodeClick && splineTool && !drag.shiftKey && event.type === "pointerup";
  splineDrag = null;
  clearSplineDragStyle();
  if (drag.el.hasPointerCapture(event.pointerId)) drag.el.releasePointerCapture(event.pointerId);
  document.body.style.cursor = "";
  try {
    if (place) {
      placeSplinePoint(event);
      return;
    }
    if (nodeClick && event.type === "pointerup") {
      commitSplineNodeClick(drag);
      return;
    }
    if (nodeClick) return;
    fitDatumPlanes();
    rebuildSketchLines();
    layoutDesignSketch();
  } finally {
    historyClose();
  }
}

if (pointButton) {
  pointButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setPointTool(!pointTool);
  });
}

if (lineButton) {
  lineButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setLineTool(!lineTool);
  });
}

if (constructionButton) {
  constructionButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    if (constructionMode === "trim") setTrimTool(!trimTool);
    else toggleConstruction();
  });
}

function closeConstructionMenu() {
  if (constructionMenu) constructionMenu.hidden = true;
  if (constructionMoreButton) constructionMoreButton.setAttribute("aria-expanded", "false");
}

if (constructionMoreButton) {
  constructionMoreButton.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!sketchEditActive()) return;
    if (constructionMenu && !constructionMenu.hidden) {
      closeConstructionMenu();
      return;
    }
    closeMenu();
    paintSplineTool();
    if (constructionMenu) constructionMenu.hidden = false;
    constructionMoreButton.setAttribute("aria-expanded", "true");
  });
}

if (constructionMenu) {
  constructionMenu.addEventListener("click", (event) => {
    const item = event.target.closest("[data-construction-mode]");
    if (!item) return;
    chooseConstructionMode(item.dataset.constructionMode);
  });
}

if (circleButton) {
  circleButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setCircleTool(!circleTool);
  });
}

if (arcButton) {
  arcButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setArcTool(!arcTool);
  });
}

if (splineButton) {
  splineButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setSplineTool(!splineTool);
  });
}

function closeRectMenu() {
  if (rectMenu) rectMenu.hidden = true;
  if (rectMoreButton) rectMoreButton.setAttribute("aria-expanded", "false");
}

function openRectMenu() {
  if (!rectMenu || !sketchEditActive()) return;
  closeMenu();
  paintSplineTool();
  rectMenu.hidden = false;
  if (rectMoreButton) rectMoreButton.setAttribute("aria-expanded", "true");
}

function chooseRectangleMode(definition) {
  const next = definition === "corner" ? "corner" : "center";
  rectangleMode = next;
  rectangleAnchor = null;
  closeRectMenu();
  if (!rectangleTool) setRectangleTool(true);
  else {
    paintSplineTool();
    if (rectangleHover) updateRectangleCursor(rectangleHover);
    else layoutDesignSketch();
  }
}

if (rectButton) {
  rectButton.addEventListener("click", () => {
    closeMenu();
    closeRectMenu();
    if (!sketchEditActive()) return;
    setRectangleTool(!rectangleTool);
  });
}

if (rectMoreButton) {
  rectMoreButton.addEventListener("click", (event) => {
    event.stopPropagation();
    if (!sketchEditActive()) return;
    if (rectMenu && !rectMenu.hidden) closeRectMenu();
    else openRectMenu();
  });
}

if (rectMenu) {
  rectMenu.addEventListener("click", (event) => {
    const item = event.target.closest("[data-rect-mode]");
    if (!item) return;
    chooseRectangleMode(item.dataset.rectMode);
  });
}

if (edgeButton) {
  edgeButton.addEventListener("click", () => {
    closeMenu();
    if (!sketchEditActive()) return;
    setEdgeTool(!edgeTool);
  });
}

if (edgeFitInput) {
  edgeFitInput.addEventListener("input", () => applyEdgeFit(edgeFitInput.value, false));
  edgeFitInput.addEventListener("change", () => applyEdgeFit(edgeFitInput.value, true));
  edgeFitInput.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    edgeFitInput.blur();
  });
}

if (designSketch) {
  designSketch.addEventListener("pointerdown", (event) => {
    if (!rectangleTool || event.button !== 0) return;
    closeMenu();
    press = { x: event.clientX, y: event.clientY };
  });
  designSketch.addEventListener("pointermove", (event) => {
    if (splineTool && !splineDrag) updateSplineCursor(event);
    if (pointTool && !pointDrag) updatePointCursor(event);
    if (lineTool && !lineDrag) updateLineCursor(event);
    if ((circleTool || arcTool) && !arcDrag) updateRoundCursor(event);
    if (edgeTool && sketchEditActive()) updateEdgeCursor(event);
    if (rectangleTool && sketchEditActive()) updateRectangleCursor(event);
    if (trimTool && sketchEditActive() && !trimStroke) updateTrimCursor(event);
    onSplinePointerMove(event);
    onPointPointerMove(event);
    onLinePointerMove(event);
    onArcPointerMove(event);
  });
  designSketch.addEventListener("pointerup", onSplinePointerUp);
  designSketch.addEventListener("pointerup", onPointPointerUp);
  designSketch.addEventListener("pointerup", onLinePointerUp);
  designSketch.addEventListener("pointerup", onArcPointerUp);
  designSketch.addEventListener("pointerup", (event) => {
    if (!rectangleTool || event.button !== 0) return;
    onViewClick(event);
  });
  designSketch.addEventListener("pointercancel", onSplinePointerUp);
  designSketch.addEventListener("pointercancel", onPointPointerUp);
  designSketch.addEventListener("pointercancel", onLinePointerUp);
  designSketch.addEventListener("pointercancel", onArcPointerUp);
  designSketch.addEventListener("wheel", (event) => onViewWheel(event), { passive: false });
  designSketch.addEventListener("contextmenu", (event) => {
    const relationHit = event.target.closest && event.target.closest(".relation-label");
    if (relationHit) {
      openSketchRelationMenu(event, relationHit.dataset.relationId);
      return;
    }
    const refHit = event.target.closest && event.target.closest(".sketch-reference.hit");
    if (refHit) {
      openReferenceMenu(event, refHit);
      return;
    }
    const lineHit = event.target.closest && event.target.closest(".sketch-line.hit");
    if (lineHit) {
      openSketchLineMenu(event, lineHit);
      return;
    }
    const arcHit = event.target.closest && event.target.closest(".sketch-arc.hit");
    if (arcHit) {
      openSketchArcMenu(event, arcHit);
      return;
    }
    const pointHit = event.target.closest && event.target.closest(".sketch-point");
    if (pointHit && !pointHit.classList.contains("dot")) {
      openSketchPointMenu(event, pointHit);
      return;
    }
    const handleHit = event.target.closest && event.target.closest(".spline-handle");
    if (handleHit && !handleHit.classList.contains("dot")) {
      openSplineHandleMenu(event, handleHit);
      return;
    }
    const hit = event.target.closest && event.target.closest(".spline-node");
    if (hit && !hit.classList.contains("dot")) openSplineNodeMenu(event, hit);
    else event.preventDefault();
  });
}

function toggleSplineTangentLock(curve, index, refresh = true) {
  if (!selectedSketch) return;
  ensureSplineArms(selectedSketch, curve);
  const arm = curve.arms && curve.arms[index];
  if (!arm) return;
  historyNote();
  if (arm.locked !== false) removeSplineArmLock(selectedSketch, arm);
  else lockSplineArm(selectedSketch, curve, index);
  if (!refresh) return;
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function deleteSplineNodes(nodes) {
  if (!selectedSketch || splineDraft || !nodes || !nodes.length) return;
  historyNote();
  const grouped = new Map();
  for (const node of nodes) {
    if (!node || !node.curveId) continue;
    let drop = grouped.get(node.curveId);
    if (!drop) {
      drop = new Set();
      grouped.set(node.curveId, drop);
    }
    drop.add(node.index);
  }
  const curves = selectedSketch.curves || [];
  const removedIds = [];
  let changed = false;
  for (let i = curves.length - 1; i >= 0; i--) {
    const curve = curves[i];
    const drop = grouped.get(curve.id);
    if (!drop || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
    refreshSplineHandleCache(selectedSketch, curve);
    const pointIds = [];
    const handles = [];
    const arms = [];
    let removed = 0;
    curve.pointIds.forEach((id, index) => {
      if (drop.has(index)) {
        removed += 1;
        if (id) removedIds.push(id);
        const arm = curve.arms && curve.arms[index];
        if (arm) {
          if (arm.pos) removedIds.push(arm.pos);
          if (arm.neg) removedIds.push(arm.neg);
          dropSplineArm(selectedSketch, arm);
        }
        return;
      }
      pointIds.push(id);
      handles.push(copyHandle(curve.handles && curve.handles[index]));
      if (curve.arms && curve.arms[index]) arms.push(curve.arms[index]);
    });
    if (!removed) continue;
    changed = true;
    if (pointIds.length < 2 || (curve.closed && pointIds.length < 3)) {
      for (const id of pointIds) if (id) removedIds.push(id);
      dropSplineArms(selectedSketch, curve);
      curves.splice(i, 1);
      continue;
    }
    curve.pointIds = pointIds;
    curve.handles = handles;
    curve.arms = arms;
    curve.closed = !!curve.closed && pointIds.length >= 3;
  }
  const unused = pointsUnusedByLines(removedIds);
  for (const id of unused) dropSketchPoint(selectedSketch, id);
  splineSelection = [];
  if (!changed) {
    paintSplineSelection();
    return;
  }
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function splineMenuTargets(curve, index) {
  if (!splineSelectionHas(curve.id, index)) splineSelection = [{ curveId: curve.id, index }];
  paintSplineSelection();
  return liveSplineSelection().slice();
}

function openSplineHandleMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  const curve = (selectedSketch.curves || []).find((item) => item.id === el.dataset.curveId);
  if (!curve) return;
  const index = Number(el.dataset.index);
  const pointId = el.dataset.pointId;
  if (!pointId || !splineKnotAt(selectedSketch, curve, index)) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  appendSketchPointRelations([pointId], pointId);
  menu.append(document.createElement("hr"));
  menu.append(menuItem("Tangent lock", () => {
    toggleSplineTangentLock(curve, index);
  }, null, splineNodeLocked(curve, index) ? "✓" : ""));
  placeMenu(event.clientX, event.clientY);
}

function openSplineNodeMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  const curve = (selectedSketch.curves || []).find((item) => item.id === el.dataset.curveId);
  if (!curve) return;
  const index = Number(el.dataset.index);
  if (!splineKnotAt(selectedSketch, curve, index)) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  const targets = splineMenuTargets(curve, index);
  const locked = targets.every((node) => {
    const item = (selectedSketch.curves || []).find((entry) => entry.id === node.curveId);
    return item && splineNodeLocked(item, node.index);
  });
  const pointIds = [];
  const seenPoints = new Set();
  for (const node of targets) {
    const item = (selectedSketch.curves || []).find((entry) => entry.id === node.curveId);
    const id = splineKnotId(item, node.index);
    if (!id || seenPoints.has(id)) continue;
    seenPoints.add(id);
    pointIds.push(id);
  }
  appendSketchPointRelations(pointIds, splineKnotId(curve, index));
  if (pointIds.length) menu.append(document.createElement("hr"));
  menu.append(
    menuItem("Tangent lock", () => {
      const wantLocked = !locked;
      for (const node of targets) {
        const item = (selectedSketch.curves || []).find((entry) => entry.id === node.curveId);
        if (!item || !splineKnotAt(selectedSketch, item, node.index) || splineNodeLocked(item, node.index) === wantLocked) continue;
        toggleSplineTangentLock(item, node.index, false);
      }
      rebuildSketchLines();
      layoutDesignSketch();
    }, null, locked ? "✓" : ""),
    document.createElement("hr"),
    menuItem("Delete", () => deleteSplineNodes(targets), "danger")
  );
  placeMenu(event.clientX, event.clientY);
}

function referenceIds(kind) {
  const ids = new Set();
  if (!selectedSketch) return ids;
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    const list = kind === "point" ? other.points : kind === "line" ? other.lines : other.arcs;
    for (const item of list || []) if (item && item.id) ids.add(item.id);
  }
  if (selectedSketch && kind === "point") {
    for (const vertex of topology.vertices.values()) {
      if (topologyShownInSketch(vertex, selectedSketch)) ids.add(vertex.id);
    }
  }
  if (selectedSketch && kind === "line") {
    for (const edge of topology.edges.values()) {
      if (edge.line && topologyShownInSketch(edge, selectedSketch)) ids.add(edge.id);
    }
  }
  if (selectedSketch && kind === "arc") {
    for (const edge of topology.edges.values()) {
      if (edge.curve && topologyShownInSketch(edge, selectedSketch)) ids.add(edge.id);
    }
  }
  return ids;
}

function livePointSelection() {
  if (!selectedSketch) {
    pointSelection = [];
    return [];
  }
  const ids = new Set((selectedSketch.points || []).map((point) => point && point.id));
  for (const id of referenceIds("point")) ids.add(id);
  pointSelection = pointSelection.filter((id) => ids.has(id));
  return pointSelection;
}

function pointSelectionHas(id) {
  return pointSelection.includes(id);
}

function paintReferenceSelection() {
  if (!designSketch) return;
  const points = new Set(pointSelection);
  const lines = new Set(lineSelection);
  const arcs = new Set(arcSelection);
  for (const el of designSketch.querySelectorAll(".sketch-reference")) {
    const kind = el.dataset.refKind;
    const id = el.dataset.refId;
    const on = kind === "point" ? points.has(id) : kind === "line" ? lines.has(id) : (kind === "arc" || kind === "solid") ? arcs.has(id) : false;
    el.classList.toggle("selected", on);
    if (el.getAttribute("role") === "button") el.setAttribute("aria-pressed", on ? "true" : "false");
  }
}

function paintPointSelection() {
  if (!designSketch) return;
  const live = new Set(livePointSelection());
  const status = selectedSketch ? sketchConstraintStatuses(selectedSketch).points : new Map();
  for (const el of designSketch.querySelectorAll(".sketch-point")) {
    const on = live.has(el.dataset.pointId);
    el.classList.toggle("selected", on);
    if (el.getAttribute("role") === "button") el.setAttribute("aria-pressed", on ? "true" : "false");
    const state = status.get(el.dataset.pointId) || "under";
    el.classList.toggle("defined", state === "full");
    el.classList.toggle("over", state === "over");
  }
  paintReferenceSelection();
  paintImageHandleSelection();
}

function paintImageHandleSelection() {
  const live = new Set(selectedSketch ? livePointSelection() : []);
  const status = selectedSketch ? sketchConstraintStatuses(selectedSketch).points : new Map();
  for (const button of handleButtons) {
    const id = button.dataset.pointId || "";
    button.setAttribute("aria-pressed", id && live.has(id) ? "true" : "false");
    const state = (id && status.get(id)) || "";
    if (state) button.dataset.state = state;
    else button.removeAttribute("data-state");
  }
}

// Distance is the squared length dx² + dy² − L². A line relation is the
// signed gap (P − A) · n. Horizontal and vertical use a fixed normal.
// On a line uses the normal perpendicular to two other points. An angle
// is the absolute turn |φ| − θ between two directed segments. Perpendicular
// is that angle with θ = π/2: the turn still has a gradient when the lines
// are parallel, where a dot product does not. Zero is a separate parallel
// constraint. |φ| = 0 only accepts one heading, and its derivative flips
// across zero, so the opposite heading is a full turn away. Parallel drives
// the acute angle to zero, so either heading is solved and a right angle
// still has a gradient. Equal is the difference of two squared lengths,
// divided by a frozen scale so the residual is a length, the same way a
// distance is. That covers two lines, two radii, or a line and a radius.
// Midpoint is the point minus the average of two ends, once on each axis,
// which is linear. Concentric is the same match on both axes for two
// centres. Tangent is the gap from a centre to a line, or the gap between
// two centres, set against the radii. Normal is the centre's gap to a line,
// the same signed distance as a point on that line. Collinear puts each
// end of one line on the other line, the same signed distance twice, so
// the two segments share one infinite line. A shared end is already on
// that line and drops out. Fix stores the point's
// coordinates and locks both axes there. The same
// Levenberg-Marquardt loop drives every residual to zero. The origin is the
// sketch point (0, 0).
function sketchPointById(sketch, id) {
  if (!sketch || !id) return null;
  return (sketch.points || []).find((point) => point && point.id === id) || null;
}

const IMAGE_ANCHOR_ROLES = ["center", "nw", "ne", "se", "sw"];

function imageAnchorOf(sketch, id) {
  if (!sketch || !id || !sketch.images) return null;
  for (const image of sketch.images) {
    const anchors = image && image.anchors;
    if (!anchors || !image.center) continue;
    for (const role of IMAGE_ANCHOR_ROLES) {
      if (anchors[role] === id) return { image, role };
    }
  }
  return null;
}

function imageAspectOf(image) {
  if (image.aspect > 0) return image.aspect;
  return image.width / Math.max(image.height, 1e-6);
}

function imageAnchorLocals(image, role, width) {
  const aspect = imageAspectOf(image);
  const xSign = image.flipX ? -1 : 1;
  const ySign = image.flipY ? -1 : 1;
  const su = role === "ne" || role === "se" ? 1 : role === "nw" || role === "sw" ? -1 : 0;
  const sv = role === "nw" || role === "ne" ? 1 : role === "sw" || role === "se" ? -1 : 0;
  const height = width / aspect;
  return {
    lx: su * xSign * width / 2,
    ly: sv * ySign * height / 2,
    dlx: su * xSign / 2,
    dly: sv * ySign / (2 * aspect),
  };
}

function imageAnchorAt(image, role) {
  const angle = image.angle || 0;
  const locals = imageAnchorLocals(image, role, image.width);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    image.center[0] + c * locals.lx - s * locals.ly,
    image.center[1] + s * locals.lx + c * locals.ly,
  ];
}

function imageAnchorPartial(image, role, axis, angle, width) {
  const locals = imageAnchorLocals(image, role, width);
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  if (axis === 0) return [1, 0, -s * locals.lx - c * locals.ly, c * locals.dlx - s * locals.dly];
  return [0, 1, c * locals.lx - s * locals.ly, s * locals.dlx + c * locals.dly];
}

function placeImageAnchors(sketch, image) {
  if (!sketch || !image || !image.anchors) return;
  for (const role of IMAGE_ANCHOR_ROLES) {
    const point = sketchPointById(sketch, image.anchors[role]);
    if (!point || !point.at) continue;
    const at = imageAnchorAt(image, role);
    point.at[0] = at[0];
    point.at[1] = at[1];
  }
}

function imageHasRelation(sketch, image) {
  const anchors = image && image.anchors;
  if (!anchors) return false;
  for (const role of IMAGE_ANCHOR_ROLES) {
    if (anchors[role] && pointHasRelation(sketch, anchors[role])) return true;
  }
  return false;
}

function shiftImageAnchor(sketch, id, x, y) {
  const anchor = imageAnchorOf(sketch, id);
  if (!anchor) return false;
  const at = imageAnchorAt(anchor.image, anchor.role);
  anchor.image.center[0] += x - at[0];
  anchor.image.center[1] += y - at[1];
  placeImageAnchors(sketch, anchor.image);
  return true;
}

// Two corners of one picture share an axis when the picture's edges do.
function alignImageAxis(image, relation, roleA, roleB) {
  if (!image || (relation.axis !== "x" && relation.axis !== "y")) return false;
  const a = imageAnchorLocals(image, roleA, image.width);
  const b = imageAnchorLocals(image, roleB, image.width);
  const dlx = b.lx - a.lx;
  const dly = b.ly - a.ly;
  if (dlx * dlx + dly * dly < 1e-12) return false;
  const target = relation.axis === "x" ? Math.atan2(dlx, dly) : Math.atan2(-dly, dlx);
  const current = image.angle || 0;
  const alt = target + Math.PI;
  const turn = (angle) => Math.atan2(Math.sin(current - angle), Math.cos(current - angle));
  image.angle = Math.abs(turn(alt)) < Math.abs(turn(target)) ? alt : target;
  return true;
}

function snapQuarterTurn(angle) {
  const quarter = Math.PI / 2;
  const nearest = Math.round(angle / quarter) * quarter;
  const delta = Math.atan2(Math.sin(angle - nearest), Math.cos(angle - nearest));
  if (Math.abs(delta) <= 10 * Math.PI / 180) return nearest;
  return angle;
}

function collectSketchVars(sketch, relations) {
  const ids = [];
  const indexOf = new Map();
  const images = [];
  const imageSlot = new Map();
  const anchorById = new Map();
  const touch = (ref) => {
    if (!ref || ref === ORIGIN_KEY || indexOf.has(ref) || anchorById.has(ref)) return;
    const anchor = imageAnchorOf(sketch, ref);
    if (anchor) {
      anchorById.set(ref, anchor);
      if (!imageSlot.has(anchor.image.id)) {
        imageSlot.set(anchor.image.id, images.length);
        images.push(anchor.image);
      }
      return;
    }
    // A point on another sketch is a fixed reference. It is not a variable,
    // so an under-defined sketch stays where it is.
    if (!sketchPointById(sketch, ref)) return;
    indexOf.set(ref, ids.length);
    ids.push(ref);
  };
  for (const relation of relations || []) {
    for (const ref of relationPointRefs(relation)) touch(ref);
  }
  return { ids, indexOf, images, imageSlot, anchorById };
}

function externalSketchPoint(sketch, id) {
  if (!sketch || !id || id === ORIGIN_KEY) return null;
  for (const other of sketches) {
    if (!other || other === sketch) continue;
    const point = sketchPointById(other, id);
    if (point && point.at) return { sketch: other, point };
  }
  return null;
}

function sketchEndpoint(sketch, ref) {
  if (ref === ORIGIN_KEY) return [0, 0];
  const anchor = imageAnchorOf(sketch, ref);
  if (anchor) return imageAnchorAt(anchor.image, anchor.role);
  const point = sketchPointById(sketch, ref);
  if (point && point.at) return point.at;
  const solid = topologySketchPoint(sketch, ref);
  if (solid) return solid;
  const external = externalSketchPoint(sketch, ref);
  if (!external) return null;
  return projectOntoSketchPlane(external.sketch.plane, external.point.at, sketch.plane);
}

function relationPointRefs(relation) {
  if (!relation) return [];
  if (relation.type === "distance") return [relation.a, relation.b];
  if (relation.type === "angle") return [relation.a, relation.b, relation.c, relation.d];
  if (relation.type === "equal") return [relation.a, relation.b, relation.c, relation.d];
  if (relation.type === "midpoint") return [relation.point, relation.a, relation.b];
  if (relation.type === "concentric") return [relation.a, relation.b];
  if (relation.type === "tangent") return [relation.a, relation.b, relation.c, relation.d];
  if (relation.type === "normal") return [relation.a, relation.b, relation.center];
  if (relation.type === "collinear") return [relation.a, relation.b, relation.c, relation.d];
  if (relation.type === "fixed") return [relation.point];
  if (relation.type === "radius") return [relation.center, relation.start, relation.end];
  if (relation.type === "line") {
    const refs = [relation.point, relation.through];
    if (typeof relation.toward === "string") refs.push(relation.toward);
    return refs;
  }
  return [];
}

function pointHasRelation(sketch, id) {
  return (sketch.relations || []).some((relation) => relationPointRefs(relation).includes(id));
}

function findSketchDistance(sketch, a, b) {
  return (sketch.relations || []).find((relation) => (
    relation
    && relation.type === "distance"
    && ((relation.a === a && relation.b === b) || (relation.a === b && relation.b === a))
  )) || null;
}

function sketchRelationById(sketch, id) {
  return (sketch.relations || []).find((relation) => relation && relation.id === id) || null;
}

function formatSketchDistance(value) {
  return String(Math.round(Number(value) * 10000) / 10000);
}

function measureSketchDistance(sketch, a, b) {
  const pa = sketchEndpoint(sketch, a);
  const pb = sketchEndpoint(sketch, b);
  if (!pa || !pb) return 0;
  return Math.hypot(pb[0] - pa[0], pb[1] - pa[1]);
}

// Perpendicular and parallel store a flag. The menu reads the flag.
// Perpendicular is the same π/2 angle. Parallel is the acute-angle
// constraint, so its target is 0 and the angle residual is not used.
function angleTarget(relation) {
  if (relation && relation.parallel) return 0;
  return relation && relation.perpendicular ? Math.PI / 2 : Number(relation && relation.value);
}

function angleIsParallel(relation, theta) {
  if (!relation || relation.perpendicular) return false;
  if (relation.parallel) return true;
  return theta === 0;
}

function angleSegmentKey(p, q) {
  return [p, q].slice().sort().join(":");
}

function findSketchAngle(sketch, a, b, c, d) {
  const left = angleSegmentKey(a, b);
  const right = angleSegmentKey(c, d);
  return (sketch.relations || []).find((relation) => {
    if (!relation || relation.type !== "angle") return false;
    const first = angleSegmentKey(relation.a, relation.b);
    const second = angleSegmentKey(relation.c, relation.d);
    return (first === left && second === right) || (first === right && second === left);
  }) || null;
}

function sharedAnglePoint(relation) {
  if (!relation) return null;
  if (relation.a === relation.c || relation.a === relation.d) return relation.a;
  if (relation.b === relation.c || relation.b === relation.d) return relation.b;
  return null;
}

function formatSketchAngle(radians) {
  const deg = Math.abs(Number(radians)) * 180 / Math.PI;
  if (!Number.isFinite(deg)) return "0°";
  return `${Math.round(deg * 100) / 100}°`;
}

function angleFrame(u, v) {
  const lu = Math.hypot(u[0], u[1]);
  const lv = Math.hypot(v[0], v[1]);
  if (lu < 1e-8 || lv < 1e-8) return null;
  const cross = u[0] * v[1] - u[1] * v[0];
  const dot = u[0] * v[0] + u[1] * v[1];
  const inv = 1 / (lu * lu * lv * lv);
  return {
    phi: Math.atan2(cross, dot),
    lu,
    lv,
    ux: (dot * v[1] - cross * v[0]) * inv,
    uy: (-dot * v[0] - cross * v[1]) * inv,
    vx: (-dot * u[1] - cross * u[0]) * inv,
    vy: (dot * u[0] - cross * u[1]) * inv,
  };
}

// Residual is (|φ| − θ) times a length, so it shares units with a distance.
// The length is frozen in the derivatives: it drops out at the solution.
function contributeAngle(relation, u, v, theta, add, scaleLength) {
  if (angleIsParallel(relation, theta)) return contributeParallel(relation, u, v, add, scaleLength);
  const frame = angleFrame(u, v);
  if (!frame || !(theta > 0) || theta > Math.PI) return null;
  const side = frame.phi < 0 ? -1 : 1;
  const length = scaleLength ? Math.min(frame.lu, frame.lv) : 1;
  const scale = side * length;
  add(relation.a, 0, -frame.ux * scale);
  add(relation.a, 1, -frame.uy * scale);
  add(relation.b, 0, frame.ux * scale);
  add(relation.b, 1, frame.uy * scale);
  add(relation.c, 0, -frame.vx * scale);
  add(relation.c, 1, -frame.vy * scale);
  add(relation.d, 0, frame.vx * scale);
  add(relation.d, 1, frame.vy * scale);
  return (Math.abs(frame.phi) - theta) * length;
}

// The acute turn between the lines. Flip the second segment when it points
// the other way, so φ stays in (−π/2, π/2) and either heading is a solution.
// The flip is a swap of that segment's ends in the derivatives.
function contributeParallel(relation, u, v, add, scaleLength) {
  const lu = Math.hypot(u[0], u[1]);
  const lv = Math.hypot(v[0], v[1]);
  if (lu < 1e-8 || lv < 1e-8) return null;
  const dot = u[0] * v[0] + u[1] * v[1];
  const flip = dot < 0;
  const frame = angleFrame(u, flip ? [-v[0], -v[1]] : v);
  if (!frame) return null;
  const side = frame.phi < 0 ? -1 : 1;
  const length = scaleLength ? Math.min(lu, lv) : 1;
  const scale = side * length;
  add(relation.a, 0, -frame.ux * scale);
  add(relation.a, 1, -frame.uy * scale);
  add(relation.b, 0, frame.ux * scale);
  add(relation.b, 1, frame.uy * scale);
  if (flip) {
    add(relation.c, 0, frame.vx * scale);
    add(relation.c, 1, frame.vy * scale);
    add(relation.d, 0, -frame.vx * scale);
    add(relation.d, 1, -frame.vy * scale);
  } else {
    add(relation.c, 0, -frame.vx * scale);
    add(relation.c, 1, -frame.vy * scale);
    add(relation.d, 0, frame.vx * scale);
    add(relation.d, 1, frame.vy * scale);
  }
  return Math.abs(frame.phi) * length;
}

function angleDelta(u, v, theta) {
  const phi = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
  const side = Math.abs(phi) < 1e-8 ? 1 : Math.sign(phi);
  const target = side * theta;
  return Math.atan2(Math.sin(target - phi), Math.cos(target - phi));
}

// Shortest turn of the second segment onto either heading. Past a right
// angle the nearer solution is the opposite direction, which is still parallel.
function parallelDelta(u, v) {
  const phi = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
  const target = Math.abs(phi) <= Math.PI / 2 ? 0 : (phi < 0 ? -Math.PI : Math.PI);
  return Math.atan2(Math.sin(target - phi), Math.cos(target - phi));
}

function rotateAround(at, pivot, delta) {
  const dx = at[0] - pivot[0];
  const dy = at[1] - pivot[1];
  const c = Math.cos(delta);
  const s = Math.sin(delta);
  return [pivot[0] + c * dx - s * dy, pivot[1] + s * dx + c * dy];
}

// Park a segment on the requested turn before the damped steps. A shared
// end stays put and the other end swings about it. Two free ends swing
// about their midpoint, so the segment keeps its length.
function angleCorrection(relation, at, theta, free) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const D = at(relation.d);
  const parallel = angleIsParallel(relation, theta);
  if (!A || !B || !C || !D || (!parallel && (!(theta > 0) || theta > Math.PI))) return [];
  const u = [B[0] - A[0], B[1] - A[1]];
  const v = [D[0] - C[0], D[1] - C[1]];
  if (u[0] * u[0] + u[1] * u[1] < 1e-16 || v[0] * v[0] + v[1] * v[1] < 1e-16) return [];
  const delta = parallel ? parallelDelta(u, v) : angleDelta(u, v, theta);
  if (Math.abs(delta) < 1e-10) return [];
  const shared = sharedAnglePoint(relation);
  const turn = (p, q, rot) => {
    const P = at(p);
    const Q = at(q);
    if (!P || !Q) return null;
    if (shared && (shared === p || shared === q)) {
      const other = shared === p ? q : p;
      if (!free(other)) return null;
      const origin = shared === p ? P : Q;
      const end = shared === p ? Q : P;
      return [{ id: other, at: rotateAround(end, origin, rot) }];
    }
    if (free(p) && free(q)) {
      const mid = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
      return [
        { id: p, at: rotateAround(P, mid, rot) },
        { id: q, at: rotateAround(Q, mid, rot) },
      ];
    }
    if (free(q) && !free(p)) return [{ id: q, at: rotateAround(Q, P, rot) }];
    if (free(p) && !free(q)) return [{ id: p, at: rotateAround(P, Q, rot) }];
    return null;
  };
  return turn(relation.c, relation.d, delta) || turn(relation.a, relation.b, -delta) || [];
}

function orientAngleEnds(a, b, c, d, at) {
  const shared = (a === c || a === d) ? a : ((b === c || b === d) ? b : null);
  if (shared) {
    return [
      shared,
      a === shared ? b : a,
      shared,
      c === shared ? d : c,
    ];
  }
  const turn = (p, q, r, s) => {
    const A = at(p);
    const B = at(q);
    const C = at(r);
    const D = at(s);
    if (!A || !B || !C || !D) return Infinity;
    const u0 = B[0] - A[0];
    const u1 = B[1] - A[1];
    const v0 = D[0] - C[0];
    const v1 = D[1] - C[1];
    if (u0 * u0 + u1 * u1 < 1e-16 || v0 * v0 + v1 * v1 < 1e-16) return Infinity;
    return Math.abs(Math.atan2(u0 * v1 - u1 * v0, u0 * v0 + u1 * v1));
  };
  if (turn(a, b, d, c) < turn(a, b, c, d)) return [a, b, d, c];
  return [a, b, c, d];
}

function measureSketchAngle(sketch, a, b, c, d) {
  const A = sketchEndpoint(sketch, a);
  const B = sketchEndpoint(sketch, b);
  const C = sketchEndpoint(sketch, c);
  const D = sketchEndpoint(sketch, d);
  if (!A || !B || !C || !D) return Math.PI / 2;
  const u0 = B[0] - A[0];
  const u1 = B[1] - A[1];
  const v0 = D[0] - C[0];
  const v1 = D[1] - C[1];
  if (u0 * u0 + u1 * u1 < 1e-16 || v0 * v0 + v1 * v1 < 1e-16) return Math.PI / 2;
  return Math.abs(Math.atan2(u0 * v1 - u1 * v0, u0 * v0 + u1 * v1));
}

function angleRefsDistinct(a, b, c, d) {
  if (!a || !b || !c || !d || a === b || c === d) return false;
  return new Set([a, b, c, d]).size >= 3;
}

function equalRefsOk(a, b, c, d) {
  if (!a || !b || !c || !d || a === b || c === d) return false;
  return angleSegmentKey(a, b) !== angleSegmentKey(c, d);
}

function midpointRefsOk(point, a, b) {
  return !!(point && a && b && a !== b && point !== a && point !== b);
}

function fixedRefsOk(point) {
  return typeof point === "string" && point.length > 0 && point !== ORIGIN_KEY;
}

function fixedAt(relation) {
  if (!relation || !Array.isArray(relation.at) || relation.at.length < 2) return null;
  const x = Number(relation.at[0]);
  const y = Number(relation.at[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

function findSketchEqual(sketch, a, b, c, d) {
  const left = angleSegmentKey(a, b);
  const right = angleSegmentKey(c, d);
  return (sketch.relations || []).find((relation) => {
    if (!relation || relation.type !== "equal") return false;
    const first = angleSegmentKey(relation.a, relation.b);
    const second = angleSegmentKey(relation.c, relation.d);
    return (first === left && second === right) || (first === right && second === left);
  }) || null;
}

function findSketchMidpoint(sketch, point, a, b) {
  const ends = angleSegmentKey(a, b);
  return (sketch.relations || []).find((relation) => (
    relation
    && relation.type === "midpoint"
    && relation.point === point
    && angleSegmentKey(relation.a, relation.b) === ends
  )) || null;
}

function localSketchRef(sketch, id) {
  return id !== ORIGIN_KEY && !!(sketchPointById(sketch, id) || imageAnchorOf(sketch, id));
}

// Place `toward` so it lies at `distance` from `origin`, keeping its direction.
// A collapsed segment grows along +x, which gives the length residual a direction.
function pointAtDistance(origin, toward, distance) {
  const dx = toward[0] - origin[0];
  const dy = toward[1] - origin[1];
  const len = Math.hypot(dx, dy);
  if (!(distance > 0)) return [origin[0], origin[1]];
  if (len < 1e-8) return [origin[0] + distance, origin[1]];
  const scale = distance / len;
  return [origin[0] + dx * scale, origin[1] + dy * scale];
}

// Residual is (|AB|² − |CD|²) / scale. The scale is frozen, so the value is a
// length and the derivatives stay finite when a segment is short.
function writeEqualResidual(relation, at, add) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const D = at(relation.d);
  if (!A || !B || !C || !D) return null;
  const abx = B[0] - A[0];
  const aby = B[1] - A[1];
  const cdx = D[0] - C[0];
  const cdy = D[1] - C[1];
  const lab = Math.hypot(abx, aby);
  const lcd = Math.hypot(cdx, cdy);
  const scale = 2 * Math.max(lab, lcd, 1e-6);
  const gx = 2 * abx / scale;
  const gy = 2 * aby / scale;
  const hx = 2 * cdx / scale;
  const hy = 2 * cdy / scale;
  add(relation.a, 0, -gx);
  add(relation.a, 1, -gy);
  add(relation.b, 0, gx);
  add(relation.b, 1, gy);
  add(relation.c, 0, hx);
  add(relation.c, 1, hy);
  add(relation.d, 0, -hx);
  add(relation.d, 1, -hy);
  return (abx * abx + aby * aby - cdx * cdx - cdy * cdy) / scale;
}

function fitSegmentToLength(pRef, qRef, pAt, qAt, wp, wq, target, write) {
  if (!(wp + wq > 0) || !Number.isFinite(target)) return;
  if (wp === 0) {
    const next = pointAtDistance(pAt, qAt, target);
    write(qRef, next[0], next[1]);
    return;
  }
  if (wq === 0) {
    const next = pointAtDistance(qAt, pAt, target);
    write(pRef, next[0], next[1]);
    return;
  }
  let dx = qAt[0] - pAt[0];
  let dy = qAt[1] - pAt[1];
  let len = Math.hypot(dx, dy);
  if (len < 1e-8) {
    dx = 1;
    dy = 0;
    len = 1;
  }
  const mid = [(pAt[0] + qAt[0]) / 2, (pAt[1] + qAt[1]) / 2];
  const half = target / 2;
  const ux = dx / len;
  const uy = dy / len;
  write(pRef, mid[0] - ux * half, mid[1] - uy * half);
  write(qRef, mid[0] + ux * half, mid[1] + uy * half);
}

// A dragged segment keeps the length under the pointer. The other segment
// takes that length. With neither side dragged, both meet in the middle,
// unless one side cannot move.
function relaxEqualRelation(relation, read, write, weight, dragged) {
  const A = read(relation.a);
  const B = read(relation.b);
  const C = read(relation.c);
  const D = read(relation.d);
  if (!A || !B || !C || !D) return;
  const wa = weight(relation.a);
  const wb = weight(relation.b);
  const wc = weight(relation.c);
  const wd = weight(relation.d);
  const lab = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const lcd = Math.hypot(D[0] - C[0], D[1] - C[1]);
  const abDriven = dragged(relation.a) || dragged(relation.b);
  const cdDriven = dragged(relation.c) || dragged(relation.d);
  let target = (lab + lcd) / 2;
  let fitAB = wa + wb > 0;
  let fitCD = wc + wd > 0;
  if (abDriven && !cdDriven) {
    target = lab;
    fitAB = false;
  } else if (cdDriven && !abDriven) {
    target = lcd;
    fitCD = false;
  } else if (!fitAB) {
    target = lab;
  } else if (!fitCD) {
    target = lcd;
  }
  if (fitAB) fitSegmentToLength(relation.a, relation.b, A, B, wa, wb, target, write);
  if (fitCD) {
    const C2 = read(relation.c);
    const D2 = read(relation.d);
    fitSegmentToLength(relation.c, relation.d, C2, D2, weight(relation.c), weight(relation.d), target, write);
  }
}

// One weighted step of 2P − A − B = 0. The weights make a dragged point stay
// and the free points take the whole correction, and the step is exact.
function relaxMidpointRelation(relation, read, write, weight) {
  const P = read(relation.point);
  const A = read(relation.a);
  const B = read(relation.b);
  if (!P || !A || !B) return;
  const wp = weight(relation.point);
  const wa = weight(relation.a);
  const wb = weight(relation.b);
  const sum = 4 * wp + wa + wb;
  if (sum === 0) return;
  const nextP = [P[0], P[1]];
  const nextA = [A[0], A[1]];
  const nextB = [B[0], B[1]];
  for (let axis = 0; axis < 2; axis++) {
    const err = 2 * P[axis] - A[axis] - B[axis];
    nextP[axis] -= err * (2 * wp) / sum;
    nextA[axis] += err * wa / sum;
    nextB[axis] += err * wb / sum;
  }
  write(relation.point, nextP[0], nextP[1]);
  write(relation.a, nextA[0], nextA[1]);
  write(relation.b, nextB[0], nextB[1]);
}

function warmEqualRelation(relation, at, dragged, writable, write) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const D = at(relation.d);
  if (!A || !B || !C || !D) return;
  const ab = dragged(relation.a) || dragged(relation.b);
  const cd = dragged(relation.c) || dragged(relation.d);
  if (ab === cd) return;
  const target = ab ? Math.hypot(B[0] - A[0], B[1] - A[1]) : Math.hypot(D[0] - C[0], D[1] - C[1]);
  const resize = (pRef, qRef, pAt, qAt) => {
    const current = Math.hypot(qAt[0] - pAt[0], qAt[1] - pAt[1]);
    if (Math.abs(current - target) < 1e-8) return;
    const place = (anchorAt, moverRef, moverAt) => {
      if (!writable(moverRef) || dragged(moverRef)) return false;
      const next = pointAtDistance(anchorAt, moverAt, target);
      write(moverRef, next[0], next[1]);
      return true;
    };
    if (place(pAt, qRef, qAt)) return;
    place(qAt, pRef, pAt);
  };
  if (ab) resize(relation.c, relation.d, C, D);
  else resize(relation.a, relation.b, A, B);
}

function warmMidpointRelation(relation, at, dragged, writable, write) {
  const A = at(relation.a);
  const B = at(relation.b);
  const P = at(relation.point);
  if (!A || !B || !P) return;
  const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
  const pointDrag = dragged(relation.point);
  const endDrag = dragged(relation.a) || dragged(relation.b);
  if (!pointDrag && writable(relation.point)) {
    if (Math.hypot(P[0] - mid[0], P[1] - mid[1]) < 1e-8) return;
    write(relation.point, mid[0], mid[1]);
    return;
  }
  if (pointDrag && endDrag) return;
  const aFree = writable(relation.a) && !dragged(relation.a);
  const bFree = writable(relation.b) && !dragged(relation.b);
  if (aFree && bFree) {
    const sx = P[0] - mid[0];
    const sy = P[1] - mid[1];
    if (sx * sx + sy * sy < 1e-16) return;
    write(relation.a, A[0] + sx, A[1] + sy);
    write(relation.b, B[0] + sx, B[1] + sy);
    return;
  }
  if (bFree) write(relation.b, 2 * P[0] - A[0], 2 * P[1] - A[1]);
  else if (aFree) write(relation.a, 2 * P[0] - B[0], 2 * P[1] - B[1]);
}

function concentricRefsOk(a, b) {
  return !!(a && b && a !== b);
}

function lineTangentRefsOk(a, b, center, rim) {
  return !!(a && b && center && rim && a !== b && center !== rim);
}

function circleTangentRefsOk(a, b, c, d) {
  if (!a || !b || !c || !d || a === b || c === d || a === c) return false;
  return `${a}\0${b}` !== `${c}\0${d}`;
}

function normalRefsOk(a, b, center) {
  return !!(a && b && center && a !== b);
}

function collinearRefsOk(a, b, c, d) {
  if (!a || !b || !c || !d || a === b || c === d) return false;
  return angleSegmentKey(a, b) !== angleSegmentKey(c, d);
}

function findSketchCollinear(sketch, a, b, c, d) {
  const left = angleSegmentKey(a, b);
  const right = angleSegmentKey(c, d);
  return (sketch.relations || []).find((relation) => {
    if (!relation || relation.type !== "collinear") return false;
    const first = angleSegmentKey(relation.a, relation.b);
    const second = angleSegmentKey(relation.c, relation.d);
    return (first === left && second === right) || (first === right && second === left);
  }) || null;
}

// The longer segment is the host line. Each free end of the other segment
// then has a signed gap to that line. A shared end is already on the host.
function collinearHost(relation, at) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const D = at(relation.d);
  if (!A || !B || !C || !D) return null;
  const lab = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const lcd = Math.hypot(D[0] - C[0], D[1] - C[1]);
  if (lab < 1e-8 && lcd < 1e-8) return null;
  if (lcd > lab) return { through: relation.c, toward: relation.d, guests: [relation.a, relation.b] };
  return { through: relation.a, toward: relation.b, guests: [relation.c, relation.d] };
}

function eachCollinearGap(relation, at, visit) {
  const host = collinearHost(relation, at);
  if (!host) return false;
  const seen = new Set([host.through, host.toward]);
  let wrote = false;
  for (const guest of host.guests) {
    if (!guest || seen.has(guest)) continue;
    seen.add(guest);
    const point = at(guest);
    const through = at(host.through);
    const toward = at(host.toward);
    if (!point || !through || !toward) continue;
    const info = lineGap(point, through, toward);
    if (!info) continue;
    visit(guest, host.through, host.toward, info);
    wrote = true;
  }
  return wrote;
}

function circleTangentTarget(radiusA, radiusB, internal) {
  return internal ? Math.abs(radiusA - radiusB) : radiusA + radiusB;
}

function tangentWantsInternal(dist, radiusA, radiusB) {
  return Math.abs(dist - Math.abs(radiusA - radiusB)) < Math.abs(dist - (radiusA + radiusB));
}

// Signed distance from a point to the line through two others, and the
// derivatives of that distance. nx, ny move the point. The other two pairs
// move each end. The extra term is the change in the line's length; it is
// zero once the point already lies on the line.
function lineGap(point, through, toward) {
  const ux = toward[0] - through[0];
  const uy = toward[1] - through[1];
  const len = Math.hypot(ux, uy);
  if (len < 1e-8) return null;
  const vx = point[0] - through[0];
  const vy = point[1] - through[1];
  const gap = (vx * uy - vy * ux) / len;
  const inv = 1 / len;
  const along = gap / (len * len);
  return {
    gap,
    nx: uy * inv,
    ny: -ux * inv,
    through: [(point[1] - toward[1]) * inv + ux * along, (toward[0] - point[0]) * inv + uy * along],
    toward: [-(point[1] - through[1]) * inv - ux * along, (point[0] - through[0]) * inv - uy * along],
  };
}

function footOnLine(point, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return [a[0], a[1]];
  const t = ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / len2;
  return [a[0] + dx * t, a[1] + dy * t];
}

function circleSpokeIds(sketch, centerId) {
  const ids = [];
  const seen = new Set();
  for (const arc of (sketch && sketch.arcs) || []) {
    if (!arc || arc.center !== centerId) continue;
    for (const id of [arc.start, arc.end]) {
      if (!id || id === centerId || seen.has(id)) continue;
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

// A centre that moves for concentric, tangent, or normal takes its circle
// with it. The rim is often not one of the relation's variables, so it is
// written on the point itself. A rim the solver does own has its hold moved
// too, or the next pass would walk it back and change the radius.
function followCenter(sketch, centerId, from, to, read, write, skip, hold) {
  if (!from || !to) return;
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (dx * dx + dy * dy < 1e-18) return;
  for (const id of circleSpokeIds(sketch, centerId)) {
    if (skip && skip(id)) continue;
    const point = sketchPointById(sketch, id);
    if (!point || !point.at) continue;
    const at = read(id) || point.at;
    const x = at[0] + dx;
    const y = at[1] + dy;
    write(id, x, y);
    point.at[0] = x;
    point.at[1] = y;
    if (!hold) continue;
    const existing = hold.get(id);
    if (Array.isArray(existing)) {
      existing[0] = x;
      existing[1] = y;
    } else if (existing && existing.at) {
      existing.at = [x, y];
    } else if (!existing) {
      hold.set(id, [x, y]);
    }
  }
}

function translateCircle(sketch, centerId, to, skip) {
  const from = sketchEndpoint(sketch, centerId);
  if (!from || !to) return [];
  const moved = [];
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  if (moveSketchPointTo(sketch, centerId, [to[0], to[1]])) moved.push(centerId);
  if (dx * dx + dy * dy < 1e-18) return moved;
  for (const id of circleSpokeIds(sketch, centerId)) {
    if (skip && skip.has(id)) continue;
    const at = sketchEndpoint(sketch, id);
    if (!at) continue;
    if (moveSketchPointTo(sketch, id, [at[0] + dx, at[1] + dy])) moved.push(id);
  }
  return moved;
}

// (gap² − R²) / scale. The scale is frozen, so this is a length. Either side
// of the line is a solution; a warm start keeps the side the circle is on.
function writeLineTangentResidual(relation, at, add) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const S = at(relation.d);
  if (!A || !B || !C || !S) return null;
  const info = lineGap(C, A, B);
  if (!info) return null;
  const rx = S[0] - C[0];
  const ry = S[1] - C[1];
  const radius = Math.hypot(rx, ry);
  if (radius < 1e-8) return null;
  const scale = 2 * Math.max(Math.abs(info.gap), radius, 1e-6);
  const along = (2 * info.gap) / scale;
  const radial = (2 * radius) / scale;
  const ux = rx / radius;
  const uy = ry / radius;
  add(relation.c, 0, along * info.nx + radial * ux);
  add(relation.c, 1, along * info.ny + radial * uy);
  add(relation.a, 0, along * info.through[0]);
  add(relation.a, 1, along * info.through[1]);
  add(relation.b, 0, along * info.toward[0]);
  add(relation.b, 1, along * info.toward[1]);
  add(relation.d, 0, -radial * ux);
  add(relation.d, 1, -radial * uy);
  return (info.gap * info.gap - radius * radius) / scale;
}

// Distance between centres against the sum of the radii, or their difference
// when one circle sits inside the other. The side is chosen once and stored.
function writeCircleTangentResidual(relation, at, add) {
  const C1 = at(relation.a);
  const S1 = at(relation.b);
  const C2 = at(relation.c);
  const S2 = at(relation.d);
  if (!C1 || !S1 || !C2 || !S2) return null;
  const cdx = C2[0] - C1[0];
  const cdy = C2[1] - C1[1];
  const dist = Math.hypot(cdx, cdy);
  const r1x = S1[0] - C1[0];
  const r1y = S1[1] - C1[1];
  const r2x = S2[0] - C2[0];
  const r2y = S2[1] - C2[1];
  const rad1 = Math.hypot(r1x, r1y);
  const rad2 = Math.hypot(r2x, r2y);
  if (rad1 < 1e-8 || rad2 < 1e-8) return null;
  const target = circleTangentTarget(rad1, rad2, relation.internal);
  const scale = 2 * Math.max(dist, target, 1e-6);
  const gx = (2 * cdx) / scale;
  const gy = (2 * cdy) / scale;
  const dt1 = relation.internal ? 2 * (rad1 - rad2) : 2 * (rad1 + rad2);
  const dt2 = relation.internal ? 2 * (rad2 - rad1) : 2 * (rad1 + rad2);
  const k1 = dt1 / scale;
  const k2 = dt2 / scale;
  const u1x = r1x / rad1;
  const u1y = r1y / rad1;
  const u2x = r2x / rad2;
  const u2y = r2y / rad2;
  add(relation.a, 0, -gx + k1 * u1x);
  add(relation.a, 1, -gy + k1 * u1y);
  add(relation.b, 0, -k1 * u1x);
  add(relation.b, 1, -k1 * u1y);
  add(relation.c, 0, gx + k2 * u2x);
  add(relation.c, 1, gy + k2 * u2y);
  add(relation.d, 0, -k2 * u2x);
  add(relation.d, 1, -k2 * u2y);
  return (dist * dist - target * target) / scale;
}

function writeNormalResidual(relation, at, add) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.center);
  if (!A || !B || !C) return null;
  const info = lineGap(C, A, B);
  if (!info) return null;
  add(relation.center, 0, info.nx);
  add(relation.center, 1, info.ny);
  add(relation.a, 0, info.through[0]);
  add(relation.a, 1, info.through[1]);
  add(relation.b, 0, info.toward[0]);
  add(relation.b, 1, info.toward[1]);
  return info.gap;
}

function writeLineGapResidual(guest, through, toward, info, add) {
  add(guest, 0, info.nx);
  add(guest, 1, info.ny);
  add(through, 0, info.through[0]);
  add(through, 1, info.through[1]);
  add(toward, 0, info.toward[0]);
  add(toward, 1, info.toward[1]);
  return info.gap;
}

function warmConcentricRelation(relation, at, dragged, writable, write, follow) {
  const A = at(relation.a);
  const B = at(relation.b);
  if (!A || !B) return;
  const aDrag = dragged(relation.a);
  const bDrag = dragged(relation.b);
  if (aDrag && !bDrag && writable(relation.b)) {
    write(relation.b, A[0], A[1]);
    follow(relation.b, B, [A[0], A[1]], new Set([relation.a]));
    return;
  }
  if (bDrag && !aDrag && writable(relation.a)) {
    write(relation.a, B[0], B[1]);
    follow(relation.a, A, [B[0], B[1]], new Set([relation.b]));
    return;
  }
  if (!aDrag && !bDrag && writable(relation.b)) {
    write(relation.b, A[0], A[1]);
    follow(relation.b, B, [A[0], A[1]], new Set([relation.a]));
  }
}

function warmLineTangentRelation(relation, at, dragged, writable, write, follow) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.c);
  const S = at(relation.d);
  if (!A || !B || !C || !S) return;
  const info = lineGap(C, A, B);
  if (!info) return;
  const radius = Math.hypot(S[0] - C[0], S[1] - C[1]);
  if (radius < 1e-8) return;
  const sigma = Math.abs(info.gap) < 1e-8 ? 1 : Math.sign(info.gap);
  const error = info.gap - sigma * radius;
  if (Math.abs(error) < 1e-8) return;
  const centerDrag = dragged(relation.c);
  const lineDrag = dragged(relation.a) || dragged(relation.b);
  if (!centerDrag && writable(relation.c)) {
    const next = [C[0] - info.nx * error, C[1] - info.ny * error];
    write(relation.c, next[0], next[1]);
    follow(relation.c, C, next, new Set([relation.a, relation.b]));
    return;
  }
  if (centerDrag && !lineDrag && writable(relation.a) && writable(relation.b) && !dragged(relation.a) && !dragged(relation.b)) {
    write(relation.a, A[0] + info.nx * error, A[1] + info.ny * error);
    write(relation.b, B[0] + info.nx * error, B[1] + info.ny * error);
    return;
  }
  if (centerDrag && lineDrag && writable(relation.d) && !dragged(relation.d)) {
    const next = pointAtDistance(C, S, Math.abs(info.gap));
    write(relation.d, next[0], next[1]);
  }
}

function warmCircleTangentRelation(relation, at, dragged, writable, write, follow) {
  const C1 = at(relation.a);
  const S1 = at(relation.b);
  const C2 = at(relation.c);
  const S2 = at(relation.d);
  if (!C1 || !S1 || !C2 || !S2) return;
  const r1 = Math.hypot(S1[0] - C1[0], S1[1] - C1[1]);
  const r2 = Math.hypot(S2[0] - C2[0], S2[1] - C2[1]);
  if (r1 < 1e-8 || r2 < 1e-8) return;
  const target = circleTangentTarget(r1, r2, relation.internal);
  const aDrag = dragged(relation.a);
  const cDrag = dragged(relation.c);
  const place = (mover, from, anchor, toward, keep) => {
    if (!writable(mover) || dragged(mover)) return;
    const next = pointAtDistance(anchor, toward, target);
    write(mover, next[0], next[1]);
    follow(mover, from, next, keep);
  };
  if (aDrag && !cDrag) place(relation.c, C2, C1, C2, new Set([relation.a, relation.b]));
  else if (cDrag && !aDrag) place(relation.a, C1, C2, C1, new Set([relation.c, relation.d]));
  else if (!aDrag && !cDrag) place(relation.c, C2, C1, C2, new Set([relation.a, relation.b]));
}

function warmNormalRelation(relation, at, dragged, writable, write, follow) {
  const A = at(relation.a);
  const B = at(relation.b);
  const C = at(relation.center);
  if (!A || !B || !C) return;
  const info = lineGap(C, A, B);
  if (!info || Math.abs(info.gap) < 1e-8) return;
  const centerDrag = dragged(relation.center);
  const lineDrag = dragged(relation.a) || dragged(relation.b);
  if (!centerDrag && writable(relation.center)) {
    const next = [C[0] - info.nx * info.gap, C[1] - info.ny * info.gap];
    write(relation.center, next[0], next[1]);
    follow(relation.center, C, next, new Set([relation.a, relation.b]));
    return;
  }
  if (centerDrag && !lineDrag && writable(relation.a) && writable(relation.b) && !dragged(relation.a) && !dragged(relation.b)) {
    write(relation.a, A[0] + info.nx * info.gap, A[1] + info.ny * info.gap);
    write(relation.b, B[0] + info.nx * info.gap, B[1] + info.ny * info.gap);
  }
}

function warmCollinearRelation(relation, at, dragged, writable, write, follow) {
  const host = collinearHost(relation, at);
  if (!host) return;
  const hostDrag = dragged(host.through) || dragged(host.toward);
  const seen = new Set([host.through, host.toward]);
  for (const guest of host.guests) {
    if (!guest || seen.has(guest)) continue;
    seen.add(guest);
    if (dragged(guest) || !writable(guest) || hostDrag) continue;
    const point = at(guest);
    const through = at(host.through);
    const toward = at(host.toward);
    if (!point || !through || !toward) continue;
    const info = lineGap(point, through, toward);
    if (!info || Math.abs(info.gap) < 1e-8) continue;
    const next = [point[0] - info.nx * info.gap, point[1] - info.ny * info.gap];
    write(guest, next[0], next[1]);
    follow(guest, point, next, new Set([host.through, host.toward]));
  }
}

function relaxConcentricRelation(relation, read, write, weight, dragged, follow) {
  const A = read(relation.a);
  const B = read(relation.b);
  if (!A || !B) return;
  let wa = weight(relation.a);
  let wb = weight(relation.b);
  if (dragged(relation.a) && !dragged(relation.b)) wa = 0;
  if (dragged(relation.b) && !dragged(relation.a)) wb = 0;
  const sum = wa + wb;
  if (sum === 0) return;
  const x = A[0] * (wb / sum) + B[0] * (wa / sum);
  const y = A[1] * (wb / sum) + B[1] * (wa / sum);
  write(relation.a, x, y);
  write(relation.b, x, y);
  follow(relation.a, A, [x, y], new Set([relation.b]));
  follow(relation.b, B, [x, y], new Set([relation.a]));
}

function relaxLineTangentRelation(relation, read, write, weight, dragged, follow) {
  const A = read(relation.a);
  const B = read(relation.b);
  const C = read(relation.c);
  const S = read(relation.d);
  if (!A || !B || !C || !S) return;
  const info = lineGap(C, A, B);
  if (!info) return;
  const radius = Math.hypot(S[0] - C[0], S[1] - C[1]);
  if (radius < 1e-8) return;
  const sigma = Math.abs(info.gap) < 1e-8 ? 1 : Math.sign(info.gap);
  const error = info.gap - sigma * radius;
  if (Math.abs(error) < 1e-9) return;
  const centerDrag = dragged(relation.c);
  const aDrag = dragged(relation.a);
  const bDrag = dragged(relation.b);
  let wc = centerDrag ? 0 : weight(relation.c);
  let wa = aDrag ? 0 : weight(relation.a);
  let wb = bDrag ? 0 : weight(relation.b);
  const lineFree = wa > 0 && wb > 0;
  if (wc > 0 && !lineFree) {
    const next = [C[0] - info.nx * error, C[1] - info.ny * error];
    write(relation.c, next[0], next[1]);
    follow(relation.c, C, next, new Set([relation.a, relation.b]));
    return;
  }
  if (lineFree && wc === 0) {
    write(relation.a, A[0] + info.nx * error, A[1] + info.ny * error);
    write(relation.b, B[0] + info.nx * error, B[1] + info.ny * error);
    return;
  }
  if (wc === 0 && !lineFree && weight(relation.d) > 0 && !dragged(relation.d)) {
    const next = pointAtDistance(C, S, Math.abs(info.gap));
    write(relation.d, next[0], next[1]);
    return;
  }
  const sum = wc + (lineFree ? 1 : 0);
  if (sum === 0) return;
  if (wc > 0) {
    const share = wc / sum;
    const next = [C[0] - info.nx * error * share, C[1] - info.ny * error * share];
    write(relation.c, next[0], next[1]);
    follow(relation.c, C, next, new Set([relation.a, relation.b]));
  }
  if (lineFree) {
    const share = 1 / sum;
    write(relation.a, A[0] + info.nx * error * share, A[1] + info.ny * error * share);
    write(relation.b, B[0] + info.nx * error * share, B[1] + info.ny * error * share);
  }
}

function relaxCircleTangentRelation(relation, read, write, weight, dragged, follow) {
  const C1 = read(relation.a);
  const S1 = read(relation.b);
  const C2 = read(relation.c);
  const S2 = read(relation.d);
  if (!C1 || !S1 || !C2 || !S2) return;
  const r1 = Math.hypot(S1[0] - C1[0], S1[1] - C1[1]);
  const r2 = Math.hypot(S2[0] - C2[0], S2[1] - C2[1]);
  if (r1 < 1e-8 || r2 < 1e-8) return;
  const target = circleTangentTarget(r1, r2, relation.internal);
  let wa = weight(relation.a);
  let wc = weight(relation.c);
  if (dragged(relation.a) && !dragged(relation.c)) wa = 0;
  if (dragged(relation.c) && !dragged(relation.a)) wc = 0;
  const sum = wa + wc;
  if (sum === 0) return;
  const dx = C2[0] - C1[0];
  const dy = C2[1] - C1[1];
  const dist = Math.hypot(dx, dy);
  const ux = dist < 1e-8 ? 1 : dx / dist;
  const uy = dist < 1e-8 ? 0 : dy / dist;
  const err = dist - target;
  const next1 = [C1[0] + ux * err * (wa / sum), C1[1] + uy * err * (wa / sum)];
  const next2 = [C2[0] - ux * err * (wc / sum), C2[1] - uy * err * (wc / sum)];
  write(relation.a, next1[0], next1[1]);
  write(relation.c, next2[0], next2[1]);
  follow(relation.a, C1, next1, new Set([relation.c, relation.d]));
  follow(relation.c, C2, next2, new Set([relation.a, relation.b]));
}

function relaxNormalRelation(relation, read, write, weight, dragged, follow) {
  const A = read(relation.a);
  const B = read(relation.b);
  const C = read(relation.center);
  if (!A || !B || !C) return;
  const info = lineGap(C, A, B);
  if (!info || Math.abs(info.gap) < 1e-9) return;
  const centerDrag = dragged(relation.center);
  const aDrag = dragged(relation.a);
  const bDrag = dragged(relation.b);
  const wc = centerDrag ? 0 : weight(relation.center);
  const wa = aDrag ? 0 : weight(relation.a);
  const wb = bDrag ? 0 : weight(relation.b);
  if (wc > 0 && wa === 0 && wb === 0) {
    const next = [C[0] - info.nx * info.gap, C[1] - info.ny * info.gap];
    write(relation.center, next[0], next[1]);
    follow(relation.center, C, next, new Set([relation.a, relation.b]));
    return;
  }
  if (wc === 0 && wa > 0 && wb > 0) {
    write(relation.a, A[0] + info.nx * info.gap, A[1] + info.ny * info.gap);
    write(relation.b, B[0] + info.nx * info.gap, B[1] + info.ny * info.gap);
    return;
  }
  if (wc === 0 && wa > 0 && wb === 0) {
    const next = footOnLine(A, B, C);
    write(relation.a, next[0], next[1]);
    return;
  }
  if (wc === 0 && wb > 0 && wa === 0) {
    const next = footOnLine(B, A, C);
    write(relation.b, next[0], next[1]);
    return;
  }
  const lineFree = wa > 0 && wb > 0;
  const sum = wc + (lineFree ? 1 : 0);
  if (sum === 0) return;
  if (wc > 0) {
    const share = wc / sum;
    const next = [C[0] - info.nx * info.gap * share, C[1] - info.ny * info.gap * share];
    write(relation.center, next[0], next[1]);
    follow(relation.center, C, next, new Set([relation.a, relation.b]));
  }
  if (lineFree) {
    const share = 1 / sum;
    write(relation.a, A[0] + info.nx * info.gap * share, A[1] + info.ny * info.gap * share);
    write(relation.b, B[0] + info.nx * info.gap * share, B[1] + info.ny * info.gap * share);
  }
}

function relaxCollinearRelation(relation, read, write, weight, dragged, follow) {
  const host = collinearHost(relation, read);
  if (!host) return;
  const seen = new Set([host.through, host.toward]);
  for (const guest of host.guests) {
    if (!guest || seen.has(guest)) continue;
    seen.add(guest);
    const point = read(guest);
    const through = read(host.through);
    const toward = read(host.toward);
    if (!point || !through || !toward) continue;
    const info = lineGap(point, through, toward);
    if (!info || Math.abs(info.gap) < 1e-9) continue;
    const guestDrag = dragged(guest);
    const aDrag = dragged(host.through);
    const bDrag = dragged(host.toward);
    const wg = guestDrag ? 0 : weight(guest);
    const wa = aDrag ? 0 : weight(host.through);
    const wb = bDrag ? 0 : weight(host.toward);
    if (wg > 0 && wa === 0 && wb === 0) {
      const next = [point[0] - info.nx * info.gap, point[1] - info.ny * info.gap];
      write(guest, next[0], next[1]);
      follow(guest, point, next, new Set([host.through, host.toward]));
      continue;
    }
    if (wg === 0 && wa > 0 && wb > 0) {
      write(host.through, through[0] + info.nx * info.gap, through[1] + info.ny * info.gap);
      write(host.toward, toward[0] + info.nx * info.gap, toward[1] + info.ny * info.gap);
      continue;
    }
    const lineFree = wa > 0 && wb > 0;
    const sum = wg + (lineFree ? 1 : 0);
    if (sum === 0) continue;
    if (wg > 0) {
      const share = wg / sum;
      const next = [point[0] - info.nx * info.gap * share, point[1] - info.ny * info.gap * share];
      write(guest, next[0], next[1]);
      follow(guest, point, next, new Set([host.through, host.toward]));
    }
    if (lineFree) {
      const share = 1 / sum;
      write(host.through, through[0] + info.nx * info.gap * share, through[1] + info.ny * info.gap * share);
      write(host.toward, toward[0] + info.nx * info.gap * share, toward[1] + info.ny * info.gap * share);
    }
  }
}

function activeSketchRelations(sketch) {
  const list = [];
  for (const relation of sketch.relations || []) {
    if (!relation) continue;
    if (relation.type === "distance") {
      const value = Number(relation.value);
      if (!Number.isFinite(value) || value <= 0 || relation.a === relation.b) continue;
    } else if (relation.type === "line") {
      if (!relation.point || !relation.through || relation.point === relation.through) continue;
      const axis = relation.axis === "x" || relation.axis === "y";
      const toward = typeof relation.toward === "string" && relation.toward;
      if (axis === !!toward) continue;
      if (toward && (toward === relation.point || toward === relation.through)) continue;
    } else if (relation.type === "radius") {
      if (!relation.center || !relation.start || !relation.end) continue;
      if (relation.start === relation.end || relation.center === relation.start || relation.center === relation.end) continue;
    } else if (relation.type === "angle") {
      if (!angleRefsDistinct(relation.a, relation.b, relation.c, relation.d)) continue;
      if (relation.parallel && relation.perpendicular) continue;
      const value = angleTarget(relation);
      if (!Number.isFinite(value) || value < 0 || value > Math.PI) continue;
      if (!(value > 0) && !relation.parallel) continue;
    } else if (relation.type === "equal") {
      if (!equalRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
    } else if (relation.type === "midpoint") {
      if (!midpointRefsOk(relation.point, relation.a, relation.b)) continue;
    } else if (relation.type === "concentric") {
      if (!concentricRefsOk(relation.a, relation.b)) continue;
    } else if (relation.type === "tangent") {
      if (relation.line) {
        if (!lineTangentRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
      } else if (!circleTangentRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
    } else if (relation.type === "normal") {
      if (!normalRefsOk(relation.a, relation.b, relation.center)) continue;
    } else if (relation.type === "collinear") {
      if (!collinearRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
    } else if (relation.type === "fixed") {
      if (!fixedRefsOk(relation.point) || !fixedAt(relation)) continue;
    } else {
      continue;
    }
    if (!relationPointRefs(relation).every((ref) => sketchEndpoint(sketch, ref))) continue;
    list.push(relation);
  }
  return list;
}

// Blue while a point can still move. A fixed point is white. A repeated
// constraint, or a fixed point that misses its constraint, is red. A line
// uses the same colours from its two ends.
function sketchConstraintStatuses(sketch) {
  const lineStatuses = new Map();
  const pointStatuses = new Map();
  const arcStatuses = new Map();
  const lines = (sketch && sketch.lines) || [];
  if (!sketch) return { lines: lineStatuses, points: pointStatuses, arcs: arcStatuses };
  const over = new Set();
  const fixed = new Set();
  const relations = activeSketchRelations(sketch);
  const vars = collectSketchVars(sketch, relations);
  const ids = vars.ids;
  const indexOf = vars.indexOf;
  const images = vars.images;
  const imageSlot = vars.imageSlot;
  const anchorById = vars.anchorById;
  const n = ids.length * 2 + images.length * 4;
  const rows = [];
  const markOver = (refs) => {
    for (const ref of refs || []) {
      if (ref && ref !== ORIGIN_KEY) over.add(ref);
    }
  };
  if (n) {
    const atOf = (ref) => sketchEndpoint(sketch, ref);
    const add = (row, ref, axis, value) => {
      if (!ref || ref === ORIGIN_KEY) return;
      if (indexOf.has(ref)) {
        row[indexOf.get(ref) * 2 + axis] += value;
        return;
      }
      const anchor = anchorById.get(ref);
      if (!anchor) return;
      const base = ids.length * 2 + imageSlot.get(anchor.image.id) * 4;
      const partial = imageAnchorPartial(anchor.image, anchor.role, axis, anchor.image.angle || 0, anchor.image.width);
      for (let k = 0; k < 4; k++) row[base + k] += value * partial[k];
    };
    const consider = (row, residual, refs) => {
      const missed = Math.abs(residual) > 1e-3;
      let norm = 0;
      for (let i = 0; i < n; i++) norm += row[i] * row[i];
      if (norm < 1e-16) {
        if (missed) markOver(refs);
        return;
      }
      const scale = 1 / Math.sqrt(norm);
      for (let i = 0; i < n; i++) row[i] *= scale;
      rows.push({ row, refs, missed });
    };
    for (const relation of relations) {
      const refs = relationPointRefs(relation);
      const row = new Array(n).fill(0);
      if (relation.type === "distance") {
        const a = atOf(relation.a);
        const b = atOf(relation.b);
        if (!a || !b) continue;
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const dist = Math.hypot(dx, dy);
        if (dist < 1e-8) {
          consider(row, dist - relation.value, refs);
          continue;
        }
        const ux = dx / dist;
        const uy = dy / dist;
        add(row, relation.a, 0, -ux);
        add(row, relation.a, 1, -uy);
        add(row, relation.b, 0, ux);
        add(row, relation.b, 1, uy);
        consider(row, dist - relation.value, refs);
        continue;
      }
      if (relation.type === "radius") {
        const center = atOf(relation.center);
        const start = atOf(relation.start);
        const end = atOf(relation.end);
        if (!center || !start || !end) continue;
        const sx = start[0] - center[0];
        const sy = start[1] - center[1];
        const ex = end[0] - center[0];
        const ey = end[1] - center[1];
        const ds = Math.hypot(sx, sy);
        const de = Math.hypot(ex, ey);
        if (ds < 1e-8 || de < 1e-8) {
          consider(row, 1, refs);
          continue;
        }
        add(row, relation.start, 0, sx / ds);
        add(row, relation.start, 1, sy / ds);
        add(row, relation.end, 0, -ex / de);
        add(row, relation.end, 1, -ey / de);
        add(row, relation.center, 0, -sx / ds + ex / de);
        add(row, relation.center, 1, -sy / ds + ey / de);
        consider(row, ds - de, refs);
        continue;
      }
      if (relation.type === "angle") {
        const a = atOf(relation.a);
        const b = atOf(relation.b);
        const c = atOf(relation.c);
        const d = atOf(relation.d);
        if (!a || !b || !c || !d) continue;
        const residual = contributeAngle(
          relation,
          [b[0] - a[0], b[1] - a[1]],
          [d[0] - c[0], d[1] - c[1]],
          angleTarget(relation),
          (ref, axis, value) => add(row, ref, axis, value),
          false
        );
        if (residual == null) continue;
        consider(row, residual, refs);
        continue;
      }
      if (relation.type === "equal") {
        const residual = writeEqualResidual(relation, atOf, (ref, axis, value) => add(row, ref, axis, value));
        if (residual == null) continue;
        consider(row, residual, refs);
        continue;
      }
      if (relation.type === "midpoint") {
        const point = atOf(relation.point);
        const a = atOf(relation.a);
        const b = atOf(relation.b);
        if (!point || !a || !b) continue;
        const rowY = new Array(n).fill(0);
        add(row, relation.point, 0, 2);
        add(row, relation.a, 0, -1);
        add(row, relation.b, 0, -1);
        add(rowY, relation.point, 1, 2);
        add(rowY, relation.a, 1, -1);
        add(rowY, relation.b, 1, -1);
        consider(row, 2 * point[0] - a[0] - b[0], refs);
        consider(rowY, 2 * point[1] - a[1] - b[1], refs);
        continue;
      }
      if (relation.type === "concentric") {
        const a = atOf(relation.a);
        const b = atOf(relation.b);
        if (!a || !b) continue;
        const rowY = new Array(n).fill(0);
        add(row, relation.a, 0, 1);
        add(row, relation.b, 0, -1);
        add(rowY, relation.a, 1, 1);
        add(rowY, relation.b, 1, -1);
        consider(row, a[0] - b[0], refs);
        consider(rowY, a[1] - b[1], refs);
        continue;
      }
      if (relation.type === "tangent") {
        const residual = (relation.line ? writeLineTangentResidual : writeCircleTangentResidual)(
          relation,
          atOf,
          (ref, axis, value) => add(row, ref, axis, value)
        );
        if (residual == null) continue;
        consider(row, residual, refs);
        continue;
      }
      if (relation.type === "normal") {
        const residual = writeNormalResidual(relation, atOf, (ref, axis, value) => add(row, ref, axis, value));
        if (residual == null) continue;
        consider(row, residual, refs);
        continue;
      }
      if (relation.type === "collinear") {
        const wrote = eachCollinearGap(relation, atOf, (guest, through, toward, info) => {
          const gapRow = new Array(n).fill(0);
          writeLineGapResidual(guest, through, toward, info, (ref, axis, value) => add(gapRow, ref, axis, value));
          consider(gapRow, info.gap, refs);
        });
        if (!wrote) consider(row, 1, refs);
        continue;
      }
      if (relation.type === "fixed") {
        const point = atOf(relation.point);
        const at = fixedAt(relation);
        if (!point || !at) continue;
        const rowY = new Array(n).fill(0);
        add(row, relation.point, 0, 1);
        add(rowY, relation.point, 1, 1);
        consider(row, point[0] - at[0], refs);
        consider(rowY, point[1] - at[1], refs);
        continue;
      }
      if (relation.type !== "line") continue;
      const point = atOf(relation.point);
      const through = atOf(relation.through);
      if (!point || !through) continue;
      if (relation.axis === "x" || relation.axis === "y") {
        const axis = relation.axis === "x" ? 0 : 1;
        add(row, relation.point, axis, 1);
        add(row, relation.through, axis, -1);
        consider(row, point[axis] - through[axis], refs);
        continue;
      }
      const toward = atOf(relation.toward);
      if (!toward) continue;
      const dx = toward[0] - through[0];
      const dy = toward[1] - through[1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-8) {
        consider(row, 1, refs);
        continue;
      }
      const cross = (point[0] - through[0]) * dy - (point[1] - through[1]) * dx;
      const weight = 1 / len;
      add(row, relation.point, 0, dy * weight);
      add(row, relation.point, 1, -dx * weight);
      add(row, relation.through, 0, (point[1] - toward[1]) * weight);
      add(row, relation.through, 1, (toward[0] - point[0]) * weight);
      add(row, relation.toward, 0, -(point[1] - through[1]) * weight);
      add(row, relation.toward, 1, (point[0] - through[0]) * weight);
      consider(row, cross * weight, refs);
    }
    const reduceRows = (source) => {
      const work = source.map((row) => row.slice());
      const pivotOf = new Array(n).fill(-1);
      const used = new Array(work.length).fill(false);
      for (let col = 0; col < n; col++) {
        let pivot = -1;
        let best = 1e-8;
        for (let r = 0; r < work.length; r++) {
          if (used[r]) continue;
          const value = Math.abs(work[r][col]);
          if (value > best) {
            best = value;
            pivot = r;
          }
        }
        if (pivot < 0) continue;
        used[pivot] = true;
        pivotOf[col] = pivot;
        const div = work[pivot][col];
        for (let r = 0; r < work.length; r++) {
          if (r === pivot) continue;
          const factor = work[r][col] / div;
          if (factor === 0) continue;
          for (let k = col; k < n; k++) work[r][k] -= factor * work[pivot][k];
        }
      }
      let rank = 0;
      for (const pivot of pivotOf) if (pivot >= 0) rank += 1;
      return { work, pivotOf, rank };
    };
    const independent = [];
    for (const item of rows) {
      const next = reduceRows(independent.map((row) => row.row).concat([item.row]));
      if (next.rank > independent.length) independent.push(item);
      else markOver(item.refs);
    }
    const reduced = reduceRows(independent.map((item) => item.row));
    const coordFixed = (col) => {
      const row = reduced.pivotOf[col];
      if (row < 0) return false;
      for (let k = 0; k < n; k++) {
        if (reduced.pivotOf[k] >= 0) continue;
        if (Math.abs(reduced.work[row][k]) > 1e-6) return false;
      }
      return true;
    };
    const isFixed = (id) => {
      const index = indexOf.get(id);
      return index !== undefined && coordFixed(index * 2) && coordFixed(index * 2 + 1);
    };
    const anchorGradient = (anchor, axis) => {
      const grad = new Array(n).fill(0);
      const base = ids.length * 2 + imageSlot.get(anchor.image.id) * 4;
      const partial = imageAnchorPartial(anchor.image, anchor.role, axis, anchor.image.angle || 0, anchor.image.width);
      for (let k = 0; k < 4; k++) grad[base + k] = partial[k];
      return grad;
    };
    const inSpan = (grad) => reduceRows(independent.map((item) => item.row).concat([grad])).rank === independent.length;
    for (const [id, anchor] of anchorById) {
      if (inSpan(anchorGradient(anchor, 0)) && inSpan(anchorGradient(anchor, 1))) fixed.add(id);
    }
    const refFixed = (ref) => indexOf.has(ref) ? isFixed(ref) : fixed.has(ref);
    for (const item of rows) {
      if (!item.missed) continue;
      const points = item.refs.filter((ref) => ref && ref !== ORIGIN_KEY && (indexOf.has(ref) || anchorById.has(ref)));
      if (points.length && points.every(refFixed)) markOver(item.refs);
    }
    for (const id of ids) {
      if (isFixed(id)) fixed.add(id);
    }
  }
  const pointState = (id) => {
    if (over.has(id)) return "over";
    if (fixed.has(id)) return "full";
    return "under";
  };
  for (const point of sketch.points || []) {
    if (point && point.id) pointStatuses.set(point.id, pointState(point.id));
  }
  for (const line of lines) {
    if (!line || !line.id) continue;
    const a = pointStatuses.get(line.a) || pointState(line.a);
    const b = pointStatuses.get(line.b) || pointState(line.b);
    lineStatuses.set(line.id, a === "over" || b === "over" ? "over" : a === "full" && b === "full" ? "full" : "under");
  }
  for (const arc of (sketch && sketch.arcs) || []) {
    if (!arc || !arc.id) continue;
    const ids = arc.full ? [arc.center, arc.start] : [arc.center, arc.start, arc.end];
    const states = ids.map((id) => pointStatuses.get(id) || pointState(id));
    arcStatuses.set(
      arc.id,
      states.some((state) => state === "over") ? "over" : states.every((state) => state === "full") ? "full" : "under"
    );
  }
  return { lines: lineStatuses, points: pointStatuses, arcs: arcStatuses };
}

// Drop the dragged point onto the line. An axis line keeps one coordinate.
// A line through two other points uses the foot of the perpendicular.
function lineWarmPoint(relation, mover, want, at) {
  if (!want) return null;
  if (relation.axis === "x" || relation.axis === "y") {
    const axis = relation.axis === "x" ? 0 : 1;
    const other = mover === relation.point ? relation.through : relation.point;
    const anchor = at(other);
    if (!anchor) return null;
    const next = [want[0], want[1]];
    next[axis] = anchor[axis];
    return next;
  }
  const others = [relation.point, relation.through, relation.toward].filter((ref) => ref !== mover);
  const a = at(others[0]);
  const b = at(others[1]);
  if (!a || !b) return null;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return null;
  const t = ((want[0] - a[0]) * dx + (want[1] - a[1]) * dy) / len2;
  return [a[0] + t * dx, a[1] + t * dy];
}

function radiusWarmPoint(relation, mover, want, at) {
  if (!want || (mover !== relation.start && mover !== relation.end)) return null;
  const center = at(relation.center);
  const other = at(mover === relation.start ? relation.end : relation.start);
  if (!center || !other) return null;
  return pointOnCircle(center, other, want);
}

function solveLinearSystem(matrix, rhs) {
  const n = rhs.length;
  const rows = matrix.map((row, index) => [...row, rhs[index]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let best = Math.abs(rows[col][col]);
    for (let row = col + 1; row < n; row++) {
      const value = Math.abs(rows[row][col]);
      if (value > best) {
        best = value;
        pivot = row;
      }
    }
    if (best < 1e-14) return null;
    if (pivot !== col) {
      const swap = rows[col];
      rows[col] = rows[pivot];
      rows[pivot] = swap;
    }
    const div = rows[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = rows[row][col] / div;
      if (factor === 0) continue;
      for (let k = col; k <= n; k++) rows[row][k] -= factor * rows[col][k];
    }
  }
  const solved = new Array(n);
  for (let row = n - 1; row >= 0; row--) {
    let value = rows[row][n];
    for (let k = row + 1; k < n; k++) value -= rows[row][k] * solved[k];
    const div = rows[row][row];
    if (Math.abs(div) < 1e-14) return null;
    solved[row] = value / div;
  }
  return solved;
}

function sketchMaxHardResidual(sketch) {
  const relations = activeSketchRelations(sketch);
  const at = (ref) => sketchEndpoint(sketch, ref);
  let max = 0;
  const take = (value) => {
    const size = Math.abs(Number(value));
    if (Number.isFinite(size) && size > max) max = size;
  };
  for (const relation of relations) {
    if (relation.type === "distance") {
      const a = at(relation.a);
      const b = at(relation.b);
      if (a && b) take(Math.hypot(b[0] - a[0], b[1] - a[1]) - relation.value);
      continue;
    }
    if (relation.type === "radius") {
      const center = at(relation.center);
      const start = at(relation.start);
      const end = at(relation.end);
      if (center && start && end) {
        take(Math.hypot(start[0] - center[0], start[1] - center[1]) - Math.hypot(end[0] - center[0], end[1] - center[1]));
      }
      continue;
    }
    if (relation.type === "angle") {
      const a = at(relation.a);
      const b = at(relation.b);
      const c = at(relation.c);
      const d = at(relation.d);
      if (!a || !b || !c || !d) continue;
      const residual = contributeAngle(relation, [b[0] - a[0], b[1] - a[1]], [d[0] - c[0], d[1] - c[1]], angleTarget(relation), () => {}, false);
      if (residual != null) take(residual);
      continue;
    }
    if (relation.type === "equal") {
      const residual = writeEqualResidual(relation, at, () => {});
      if (residual != null) take(residual);
      continue;
    }
    if (relation.type === "midpoint") {
      const point = at(relation.point);
      const a = at(relation.a);
      const b = at(relation.b);
      if (point && a && b) {
        take(2 * point[0] - a[0] - b[0]);
        take(2 * point[1] - a[1] - b[1]);
      }
      continue;
    }
    if (relation.type === "concentric") {
      const a = at(relation.a);
      const b = at(relation.b);
      if (a && b) {
        take(a[0] - b[0]);
        take(a[1] - b[1]);
      }
      continue;
    }
    if (relation.type === "tangent") {
      const residual = (relation.line ? writeLineTangentResidual : writeCircleTangentResidual)(relation, at, () => {});
      if (residual != null) take(residual);
      continue;
    }
    if (relation.type === "normal") {
      const residual = writeNormalResidual(relation, at, () => {});
      if (residual != null) take(residual);
      continue;
    }
    if (relation.type === "collinear") {
      eachCollinearGap(relation, at, (guest, through, toward, info) => take(info.gap));
      continue;
    }
    if (relation.type === "fixed") {
      const point = at(relation.point);
      const locked = fixedAt(relation);
      if (point && locked) {
        take(point[0] - locked[0]);
        take(point[1] - locked[1]);
      }
      continue;
    }
    if (relation.type !== "line") continue;
    const point = at(relation.point);
    const through = at(relation.through);
    if (!point || !through) continue;
    if (relation.axis === "x" || relation.axis === "y") {
      take(point[relation.axis === "x" ? 0 : 1] - through[relation.axis === "x" ? 0 : 1]);
      continue;
    }
    const toward = at(relation.toward);
    if (!toward) continue;
    const dx = toward[0] - through[0];
    const dy = toward[1] - through[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;
    take(((point[0] - through[0]) * dy - (point[1] - through[1]) * dx) / len);
  }
  return max;
}

function solveSketchDistances(sketch, preferred, hold, softWeight, poseHold, polish) {
  const relations = activeSketchRelations(sketch);
  if (!relations.length) return;
  const fixedIds = new Set();
  for (const relation of relations) {
    if (relation.type === "fixed") fixedIds.add(relation.point);
  }
  const vars = collectSketchVars(sketch, relations);
  const ids = vars.ids;
  const indexOf = vars.indexOf;
  const images = vars.images;
  const imageSlot = vars.imageSlot;
  const anchorById = vars.anchorById;
  if (!ids.length && !images.length) return;

  const freeCount = ids.length;
  const n = freeCount * 2 + images.length * 4;
  const imageBase = (image) => freeCount * 2 + imageSlot.get(image.id) * 4;
  const coords = new Array(n);
  for (let i = 0; i < ids.length; i++) {
    const at = sketchPointById(sketch, ids[i]).at;
    coords[i * 2] = at[0];
    coords[i * 2 + 1] = at[1];
  }
  for (const image of images) {
    const base = imageBase(image);
    coords[base] = image.center[0];
    coords[base + 1] = image.center[1];
    coords[base + 2] = image.angle || 0;
    coords[base + 3] = image.width;
  }
  const anchorPose = (anchor, values) => {
    const base = imageBase(anchor.image);
    const locals = imageAnchorLocals(anchor.image, anchor.role, values[base + 3]);
    const c = Math.cos(values[base + 2]);
    const s = Math.sin(values[base + 2]);
    return [
      values[base] + c * locals.lx - s * locals.ly,
      values[base + 1] + s * locals.lx + c * locals.ly,
    ];
  };
  const moveAnchorTo = (anchor, x, y, values) => {
    const at = anchorPose(anchor, values);
    const base = imageBase(anchor.image);
    values[base] += x - at[0];
    values[base + 1] += y - at[1];
  };
  // A fixed point stays at the coordinates stored on the relation. Seating it
  // here undoes a drag that parked it on the pointer.
  const seatFixed = () => {
    for (const relation of relations) {
      if (relation.type !== "fixed" || !fixedIds.has(relation.point)) continue;
      const at = fixedAt(relation);
      if (!at) continue;
      const index = indexOf.get(relation.point);
      if (index !== undefined) {
        coords[index * 2] = at[0];
        coords[index * 2 + 1] = at[1];
        const point = sketchPointById(sketch, relation.point);
        if (point && point.at) {
          point.at[0] = at[0];
          point.at[1] = at[1];
        }
        continue;
      }
      const anchor = anchorById.get(relation.point);
      if (anchor) moveAnchorTo(anchor, at[0], at[1], coords);
    }
  };
  // Park every dragged point on the pointer. The circle and line warm starts
  // below pull one back onto its constraint. A stiff residual will not walk
  // a long drag in the damped steps.
  const seedPreferred = (ref) => {
    if (!preferred || !preferred.has(ref) || ref === ORIGIN_KEY) return;
    const want = preferred.get(ref);
    const index = indexOf.get(ref);
    if (!want) return;
    if (index === undefined) {
      const anchor = anchorById.get(ref);
      if (anchor) moveAnchorTo(anchor, want[0], want[1], coords);
      return;
    }
    coords[index * 2] = want[0];
    coords[index * 2 + 1] = want[1];
  };
  if (preferred) {
    for (const ref of preferred.keys()) seedPreferred(ref);
  }
  seatFixed();
  const carriedLines = relations.filter((relation) => (
    relation.type === "line"
    && !relation.axis
    && relation.toward
    && preferred
    && preferred.has(relation.point)
    && (preferred.has(relation.through) || preferred.has(relation.toward))
  ));
  // A distance to one fixed end is a circle. Start the dragged point on that
  // circle, in the direction of the pointer, so a long drag does not have to
  // walk there one damped step at a time. Coupled distances still settle below.
  for (const relation of relations) {
    if (relation.type !== "distance") continue;
    const aDragged = preferred && preferred.has(relation.a);
    const bDragged = preferred && preferred.has(relation.b);
    if (aDragged === bDragged) continue;
    const moverRef = aDragged ? relation.a : relation.b;
    const anchorRef = aDragged ? relation.b : relation.a;
    const stored = anchorRef === ORIGIN_KEY ? null : hold && hold.get(anchorRef);
    const anchor = anchorRef === ORIGIN_KEY
      ? [0, 0]
      : (Array.isArray(stored) ? stored : stored && stored.at) || sketchEndpoint(sketch, anchorRef);
    const want = preferred.get(moverRef);
    const index = indexOf.get(moverRef);
    if (!anchor || !want) continue;
    const dx = want[0] - anchor[0];
    const dy = want[1] - anchor[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-8) continue;
    const scale = relation.value / len;
    const parked = [anchor[0] + dx * scale, anchor[1] + dy * scale];
    if (index === undefined) {
      const found = anchorById.get(moverRef);
      if (found) moveAnchorTo(found, parked[0], parked[1], coords);
      continue;
    }
    coords[index * 2] = parked[0];
    coords[index * 2 + 1] = parked[1];
  }
  const anchorAt = (ref) => {
    if (ref === ORIGIN_KEY) return [0, 0];
    const found = anchorById.get(ref);
    const index = indexOf.get(ref);
    const current = found
      ? anchorPose(found, coords)
      : index === undefined
        ? sketchEndpoint(sketch, ref)
        : [coords[index * 2], coords[index * 2 + 1]];
    const held = hold && hold.get(ref);
    if (!held) return current;
    const at = Array.isArray(held) ? held : held.at;
    const axes = Array.isArray(held) ? [true, true] : held.axes;
    if (!at || !axes) return current;
    return [
      axes[0] ? at[0] : current[0],
      axes[1] ? at[1] : current[1],
    ];
  };
  for (const relation of relations) {
    if (relation.type !== "line") continue;
    const dragged = relationPointRefs(relation).filter((ref) => preferred && preferred.has(ref));
    if (dragged.length !== 1) continue;
    const mover = dragged[0];
    const want = preferred.get(mover);
    const index = indexOf.get(mover);
    if (!want) continue;
    if (index === undefined) {
      const found = anchorById.get(mover);
      const next = found && lineWarmPoint(relation, mover, want, anchorAt);
      if (next) moveAnchorTo(found, next[0], next[1], coords);
      continue;
    }
    const axis = relation.axis === "x" ? 0 : relation.axis === "y" ? 1 : -1;
    if (axis >= 0) {
      const other = mover === relation.point ? relation.through : relation.point;
      const held = other !== ORIGIN_KEY && hold && hold.get(other);
      const partnerFixed = !held || (Array.isArray(held) ? true : !!(held.axes && held.axes[axis]));
      // The partner is free on this axis, so the dragged point keeps the
      // pointer there and the partner follows. A fixed partner still pins it.
      if (!partnerFixed) {
        coords[index * 2 + axis] = want[axis];
        const otherIndex = indexOf.get(other);
        if (otherIndex !== undefined) coords[otherIndex * 2 + axis] = want[axis];
        continue;
      }
    }
    const next = lineWarmPoint(relation, mover, want, anchorAt);
    if (!next) continue;
    coords[index * 2] = next[0];
    coords[index * 2 + 1] = next[1];
  }
  // The carried point was parked on the pointer's line. A distance warm start
  // may have moved an end, so drop the point back onto the line those ends
  // actually have.
  for (const relation of carriedLines) {
    const index = indexOf.get(relation.point);
    const want = preferred.get(relation.point);
    if (index === undefined || !want) continue;
    const next = lineWarmPoint(relation, relation.point, want, anchorAt);
    if (!next) continue;
    coords[index * 2] = next[0];
    coords[index * 2 + 1] = next[1];
  }
  // A point that is not itself dragged drops onto the line its ends have now,
  // at the nearest spot. It is free to slide; it is not carried at a fixed
  // fraction. Leaving it off the line makes a stiff residual the damped steps
  // will not cross.
  for (const relation of relations) {
    if (relation.type !== "line" || relation.axis || !relation.toward) continue;
    if (preferred && preferred.has(relation.point)) continue;
    const index = indexOf.get(relation.point);
    const found = anchorById.get(relation.point);
    const want = index !== undefined
      ? [coords[index * 2], coords[index * 2 + 1]]
      : found
        ? anchorPose(found, coords)
        : null;
    if (!want) continue;
    const next = lineWarmPoint(relation, relation.point, want, anchorAt);
    if (!next) continue;
    if (index === undefined) moveAnchorTo(found, next[0], next[1], coords);
    else {
      coords[index * 2] = next[0];
      coords[index * 2 + 1] = next[1];
    }
  }
  // One rim of an equal radius is a circle around the centre. Park the dragged
  // rim on that circle so a long drag does not walk there one step at a time.
  // A point coincident with a circle or arc is the driven rim. It parks on the
  // circle of the other rim, and a moving circle carries that point with it.
  for (const relation of relations) {
    if (relation.type !== "radius") continue;
    const startDrag = !!(preferred && preferred.has(relation.start));
    const endDrag = !!(preferred && preferred.has(relation.end));
    const centerDrag = !!(preferred && preferred.has(relation.center));
    const park = (mover, want) => {
      const index = indexOf.get(mover);
      if (!want) return;
      const next = radiusWarmPoint(relation, mover, want, anchorAt);
      if (!next) return;
      if (index === undefined) {
        const found = anchorById.get(mover);
        if (found) moveAnchorTo(found, next[0], next[1], coords);
        return;
      }
      coords[index * 2] = next[0];
      coords[index * 2 + 1] = next[1];
    };
    if (relation.driven === "end") {
      if (!endDrag && !startDrag && !centerDrag) continue;
      park(relation.end, endDrag ? preferred.get(relation.end) : anchorAt(relation.end));
      continue;
    }
    if (startDrag === endDrag) continue;
    if (centerDrag) continue;
    const mover = startDrag ? relation.start : relation.end;
    park(mover, preferred.get(mover));
  }
  // Equal and midpoint are settled before the damped steps. A dragged segment
  // keeps its length and the other one copies it. A free midpoint point drops
  // onto the segment; a dragged one carries the segment with it.
  const draggedRef = (ref) => !!(preferred && preferred.has(ref));
  const writableRef = (ref) => !!(ref && ref !== ORIGIN_KEY && (indexOf.has(ref) || anchorById.has(ref)));
  const writeCoord = (ref, x, y) => {
    if (!writableRef(ref) || !Number.isFinite(x) || !Number.isFinite(y)) return;
    const index = indexOf.get(ref);
    if (index !== undefined) {
      coords[index * 2] = x;
      coords[index * 2 + 1] = y;
      return;
    }
    moveAnchorTo(anchorById.get(ref), x, y, coords);
  };
  for (const relation of relations) {
    if (relation.type === "equal") warmEqualRelation(relation, anchorAt, draggedRef, writableRef, writeCoord);
  }
  for (const relation of relations) {
    if (relation.type === "midpoint") warmMidpointRelation(relation, anchorAt, draggedRef, writableRef, writeCoord);
  }
  const follow = (centerId, from, to, alsoSkip) => {
    followCenter(sketch, centerId, from, to, anchorAt, writeCoord, (id) => (
      draggedRef(id) || (alsoSkip && alsoSkip.has(id))
    ), hold);
  };
  for (const relation of relations) {
    if (relation.type === "concentric") warmConcentricRelation(relation, anchorAt, draggedRef, writableRef, writeCoord, follow);
    else if (relation.type === "tangent" && relation.line) warmLineTangentRelation(relation, anchorAt, draggedRef, writableRef, writeCoord, follow);
    else if (relation.type === "tangent") warmCircleTangentRelation(relation, anchorAt, draggedRef, writableRef, writeCoord, follow);
    else if (relation.type === "normal") warmNormalRelation(relation, anchorAt, draggedRef, writableRef, writeCoord, follow);
    else if (relation.type === "collinear") warmCollinearRelation(relation, anchorAt, draggedRef, writableRef, writeCoord, follow);
  }
  seatFixed();
  // A drag's other points are only lightly held, so the numeric steps will
  // not travel a long linkage motion. Settle the mechanism here: pinned
  // points stay, dragged points return to the pointer, and each relation
  // takes the correction on the points that are free to move.
  if (Number.isFinite(softWeight) && softWeight < 1) {
    const fixX = new Set([ORIGIN_KEY]);
    const fixY = new Set([ORIGIN_KEY]);
    for (const id of fixedIds) {
      fixX.add(id);
      fixY.add(id);
    }
    for (const relation of relations) {
      for (const ref of relationPointRefs(relation)) {
        if (!ref || ref === ORIGIN_KEY || indexOf.has(ref) || anchorById.has(ref)) continue;
        if (!sketchEndpoint(sketch, ref)) continue;
        fixX.add(ref);
        fixY.add(ref);
      }
    }
    for (let pass = 0; pass < 4; pass++) {
      for (const relation of relations) {
        if (relation.type !== "line" || (relation.axis !== "x" && relation.axis !== "y")) continue;
        const locked = relation.axis === "x" ? fixX : fixY;
        if (locked.has(relation.point)) locked.add(relation.through);
        if (locked.has(relation.through)) locked.add(relation.point);
      }
    }
    const fixed = (ref) => ref === ORIGIN_KEY || (fixX.has(ref) && fixY.has(ref));
    const readAt = (ref) => {
      if (ref === ORIGIN_KEY) return [0, 0];
      const index = indexOf.get(ref);
      if (index !== undefined) return [coords[index * 2], coords[index * 2 + 1]];
      const found = anchorById.get(ref);
      if (found) return anchorPose(found, coords);
      return sketchEndpoint(sketch, ref);
    };
    const writeAt = (ref, x, y) => {
      if (fixed(ref) || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const index = indexOf.get(ref);
      if (index !== undefined) {
        coords[index * 2] = x;
        coords[index * 2 + 1] = y;
        return;
      }
      const found = anchorById.get(ref);
      if (found) moveAnchorTo(found, x, y, coords);
    };
    const weightOf = (ref, last) => {
      if (fixed(ref)) return 0;
      if (!last && preferred && preferred.has(ref)) return 0;
      return 1;
    };
    const relaxFollow = (centerId, from, to, alsoSkip) => {
      followCenter(sketch, centerId, from, to, readAt, writeAt, (id) => (
        fixed(id) || !!(preferred && preferred.has(id)) || (alsoSkip && alsoSkip.has(id))
      ), hold);
    };
    const relaxPasses = 32;
    for (let iter = 0; iter < relaxPasses; iter++) {
      const last = iter === relaxPasses - 1;
      if (!last && preferred) {
        for (const [ref, want] of preferred) {
          if (!want || fixed(ref)) continue;
          writeAt(ref, want[0], want[1]);
        }
      }
      for (const relation of relations) {
        if (relation.type === "angle") {
          const axisLocked = (p, q) => relations.some((item) => (
            item
            && item.type === "line"
            && (item.axis === "x" || item.axis === "y")
            && ((item.point === p && item.through === q) || (item.point === q && item.through === p))
          ));
          const lockA = axisLocked(relation.a, relation.b);
          const lockB = axisLocked(relation.c, relation.d);
          const free = (id) => {
            if (!(weightOf(id, last) > 0) || fixed(id)) return false;
            if ((id === relation.a || id === relation.b) && lockA) return false;
            if ((id === relation.c || id === relation.d) && lockB) return false;
            return true;
          };
          for (const step of angleCorrection(relation, readAt, angleTarget(relation), free)) {
            writeAt(step.id, step.at[0], step.at[1]);
          }
          continue;
        }
        if (relation.type === "distance") {
          const a = readAt(relation.a);
          const b = readAt(relation.b);
          if (!a || !b) continue;
          const wa = weightOf(relation.a, last);
          const wb = weightOf(relation.b, last);
          // A point locked to one axis can be placed exactly, instead of
          // walking toward the circle and being knocked off it again.
          const slide = (ref, anchor) => {
            const lockX = fixX.has(ref);
            const lockY = fixY.has(ref);
            if (lockX === lockY) return false;
            const free = lockX ? 1 : 0;
            const held = lockX ? 0 : 1;
            const cross = readAt(ref)[held] - anchor[held];
            const rest = relation.value * relation.value - cross * cross;
            if (rest < 0) return false;
            const delta = Math.sqrt(rest);
            const current = readAt(ref)[free];
            const cand = anchor[free] + delta;
            const other = anchor[free] - delta;
            const pick = Math.abs(cand - current) <= Math.abs(other - current) ? cand : other;
            const next = readAt(ref);
            next[free] = pick;
            writeAt(ref, next[0], next[1]);
            return true;
          };
          if (wa === 0 && wb > 0 && slide(relation.b, a)) continue;
          if (wb === 0 && wa > 0 && slide(relation.a, b)) continue;
          let dx = b[0] - a[0];
          let dy = b[1] - a[1];
          let len = Math.hypot(dx, dy);
          if (len < 1e-8) {
            dx = 1;
            dy = 0;
            len = 1;
          }
          const sum = wa + wb;
          if (sum === 0) continue;
          const corr = (len - relation.value) / len;
          writeAt(relation.a, a[0] + dx * corr * (wa / sum), a[1] + dy * corr * (wa / sum));
          writeAt(relation.b, b[0] - dx * corr * (wb / sum), b[1] - dy * corr * (wb / sum));
          continue;
        }
        if (relation.type === "radius") {
          const center = readAt(relation.center);
          const start = readAt(relation.start);
          const end = readAt(relation.end);
          if (!center || !start || !end) continue;
          const ws = weightOf(relation.start, last);
          const we = weightOf(relation.end, last);
          const ds = Math.hypot(start[0] - center[0], start[1] - center[1]);
          const de = Math.hypot(end[0] - center[0], end[1] - center[1]);
          const project = (ref, at, radius) => {
            if (!(radius > 1e-8)) return;
            const dx = at[0] - center[0];
            const dy = at[1] - center[1];
            const len = Math.hypot(dx, dy);
            if (len < 1e-8) return;
            const scale = radius / len;
            writeAt(ref, center[0] + dx * scale, center[1] + dy * scale);
          };
          // The driven point is the one on the circle. The centre and the
          // other rim keep the radius; this point slides around it.
          if (relation.driven === "end") {
            if (!fixed(relation.end)) project(relation.end, end, ds);
            continue;
          }
          if (ws === 0 && we > 0) project(relation.end, end, ds);
          else if (we === 0 && ws > 0) project(relation.start, start, de);
          else if (ws > 0 && we > 0) {
            const radius = (ds + de) / 2;
            project(relation.start, start, radius);
            project(relation.end, end, radius);
          }
          continue;
        }
        if (relation.type === "equal") {
          relaxEqualRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref))
          );
          continue;
        }
        if (relation.type === "midpoint") {
          relaxMidpointRelation(relation, readAt, writeAt, (ref) => weightOf(ref, last));
          continue;
        }
        if (relation.type === "concentric") {
          relaxConcentricRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref)),
            relaxFollow
          );
          continue;
        }
        if (relation.type === "tangent" && relation.line) {
          relaxLineTangentRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref)),
            relaxFollow
          );
          continue;
        }
        if (relation.type === "tangent") {
          relaxCircleTangentRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref)),
            relaxFollow
          );
          continue;
        }
        if (relation.type === "normal") {
          relaxNormalRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref)),
            relaxFollow
          );
          continue;
        }
        if (relation.type === "collinear") {
          relaxCollinearRelation(
            relation,
            readAt,
            writeAt,
            (ref) => weightOf(ref, last),
            (ref) => !!(preferred && preferred.has(ref)),
            relaxFollow
          );
          continue;
        }
        if (relation.type !== "line") continue;
        if (relation.axis === "x" || relation.axis === "y") {
          const axis = relation.axis === "x" ? 0 : 1;
          const locked = axis === 0 ? fixX : fixY;
          const a = readAt(relation.point);
          const b = readAt(relation.through);
          if (!a || !b) continue;
          const wa = locked.has(relation.point) ? 0 : weightOf(relation.point, last);
          const wb = locked.has(relation.through) ? 0 : weightOf(relation.through, last);
          const sum = wa + wb;
          if (sum === 0) continue;
          const diff = a[axis] - b[axis];
          const nextA = [a[0], a[1]];
          const nextB = [b[0], b[1]];
          nextA[axis] -= diff * (wa / sum);
          nextB[axis] += diff * (wb / sum);
          writeAt(relation.point, nextA[0], nextA[1]);
          writeAt(relation.through, nextB[0], nextB[1]);
          continue;
        }
        if (!relation.toward || fixed(relation.point)) continue;
        const next = lineWarmPoint(relation, relation.point, readAt(relation.point), readAt);
        if (next) writeAt(relation.point, next[0], next[1]);
      }
    }
  }

  const seatImagePins = () => {
    for (const image of images) {
      const anchors = image.anchors || {};
      for (const role of IMAGE_ANCHOR_ROLES) {
        const id = anchors[role];
        if (!id) continue;
        let xPartner = null;
        let yPartner = null;
        for (const relation of relations) {
          if (relation.type !== "line" || (relation.axis !== "x" && relation.axis !== "y")) continue;
          if (relation.point !== id && relation.through !== id) continue;
          const other = relation.point === id ? relation.through : relation.point;
          const otherAnchor = anchorById.get(other);
          if (otherAnchor && otherAnchor.image === image) continue;
          if (relation.axis === "x") xPartner = other;
          else yPartner = other;
        }
        if (xPartner == null || xPartner !== yPartner) continue;
        const target = xPartner === ORIGIN_KEY
          ? [0, 0]
          : anchorById.has(xPartner)
            ? anchorPose(anchorById.get(xPartner), coords)
            : indexOf.has(xPartner)
              ? [coords[indexOf.get(xPartner) * 2], coords[indexOf.get(xPartner) * 2 + 1]]
              : sketchEndpoint(sketch, xPartner);
        const found = anchorById.get(id);
        if (target && found) moveAnchorTo(found, target[0], target[1], coords);
        break;
      }
    }
  };
  seatImagePins();
  const poseTarget = images.map((image) => {
    const base = imageBase(image);
    return [coords[base], coords[base + 1], coords[base + 2], coords[base + 3]];
  });

  const dragWeight = 1;
  // Dimension edits pass no weight and pin the rest of the sketch. A drag
  // passes a light one, so the preference does not stop a mechanism.
  const holdWeight = Number.isFinite(softWeight) ? softWeight : 40;
  const hardWeight = 2000;
  const positionOf = (ref, values) => {
    if (ref === ORIGIN_KEY) return [0, 0];
    const index = indexOf.get(ref);
    if (index !== undefined) return [values[index * 2], values[index * 2 + 1]];
    const anchor = anchorById.get(ref);
    if (!anchor) return sketchEndpoint(sketch, ref);
    const base = imageBase(anchor.image);
    const locals = imageAnchorLocals(anchor.image, anchor.role, values[base + 3]);
    const c = Math.cos(values[base + 2]);
    const s = Math.sin(values[base + 2]);
    return [
      values[base] + c * locals.lx - s * locals.ly,
      values[base + 1] + s * locals.lx + c * locals.ly,
    ];
  };
  const evaluate = (values) => {
    const rows = [];
    const addDeriv = (row, ref, axis, value) => {
      if (!ref || ref === ORIGIN_KEY || !value) return;
      const index = indexOf.get(ref);
      if (index !== undefined) {
        row[index * 2 + axis] += value;
        return;
      }
      const anchor = anchorById.get(ref);
      if (!anchor) return;
      const base = imageBase(anchor.image);
      const partial = imageAnchorPartial(anchor.image, anchor.role, axis, values[base + 2], values[base + 3]);
      for (let k = 0; k < 4; k++) row[base + k] += value * partial[k];
    };
    for (const relation of relations) {
      if (relation.type !== "distance") continue;
      const a = positionOf(relation.a, values);
      const b = positionOf(relation.b, values);
      if (!a || !b) continue;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const scale = 2 * Math.max(relation.value, 1e-6);
      const residual = (dx * dx + dy * dy - relation.value * relation.value) / scale * hardWeight;
      const row = new Array(n).fill(0);
      const gx = (2 * dx / scale) * hardWeight;
      const gy = (2 * dy / scale) * hardWeight;
      addDeriv(row, relation.a, 0, -gx);
      addDeriv(row, relation.a, 1, -gy);
      addDeriv(row, relation.b, 0, gx);
      addDeriv(row, relation.b, 1, gy);
      rows.push({ row, residual });
    };
    for (const relation of relations) {
      if (relation.type !== "line") continue;
      const point = positionOf(relation.point, values);
      const through = positionOf(relation.through, values);
      if (!point || !through) continue;
      if (relation.axis === "x" || relation.axis === "y") {
        const axis = relation.axis === "x" ? 0 : 1;
        const row = new Array(n).fill(0);
        addDeriv(row, relation.point, axis, hardWeight);
        addDeriv(row, relation.through, axis, -hardWeight);
        rows.push({ row, residual: (point[axis] - through[axis]) * hardWeight });
        continue;
      }
      const toward = positionOf(relation.toward, values);
      if (!toward) continue;
      const dx = toward[0] - through[0];
      const dy = toward[1] - through[1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-8) continue;
      const weight = hardWeight / len;
      const cross = (point[0] - through[0]) * dy - (point[1] - through[1]) * dx;
      const row = new Array(n).fill(0);
      addDeriv(row, relation.point, 0, dy * weight);
      addDeriv(row, relation.point, 1, -dx * weight);
      addDeriv(row, relation.through, 0, (point[1] - toward[1]) * weight);
      addDeriv(row, relation.through, 1, (toward[0] - point[0]) * weight);
      addDeriv(row, relation.toward, 0, -(point[1] - through[1]) * weight);
      addDeriv(row, relation.toward, 1, (point[0] - through[0]) * weight);
      rows.push({ row, residual: cross * weight });
    }
    for (const relation of relations) {
      if (relation.type !== "radius") continue;
      const center = positionOf(relation.center, values);
      const start = positionOf(relation.start, values);
      const end = positionOf(relation.end, values);
      if (!center || !start || !end) continue;
      const sx = start[0] - center[0];
      const sy = start[1] - center[1];
      const ex = end[0] - center[0];
      const ey = end[1] - center[1];
      const ds = Math.hypot(sx, sy);
      const de = Math.hypot(ex, ey);
      if (ds < 1e-8 || de < 1e-8) continue;
      const residual = (ds - de) * hardWeight;
      const row = new Array(n).fill(0);
      addDeriv(row, relation.start, 0, (sx / ds) * hardWeight);
      addDeriv(row, relation.start, 1, (sy / ds) * hardWeight);
      addDeriv(row, relation.end, 0, (-ex / de) * hardWeight);
      addDeriv(row, relation.end, 1, (-ey / de) * hardWeight);
      addDeriv(row, relation.center, 0, (-sx / ds + ex / de) * hardWeight);
      addDeriv(row, relation.center, 1, (-sy / ds + ey / de) * hardWeight);
      rows.push({ row, residual });
    }
    for (const relation of relations) {
      if (relation.type !== "angle") continue;
      const a = positionOf(relation.a, values);
      const b = positionOf(relation.b, values);
      const c = positionOf(relation.c, values);
      const d = positionOf(relation.d, values);
      if (!a || !b || !c || !d) continue;
      const row = new Array(n).fill(0);
      const residual = contributeAngle(
        relation,
        [b[0] - a[0], b[1] - a[1]],
        [d[0] - c[0], d[1] - c[1]],
        angleTarget(relation),
        (ref, axis, value) => addDeriv(row, ref, axis, value * hardWeight),
        true
      );
      if (residual == null) continue;
      rows.push({ row, residual: residual * hardWeight });
    }
    for (const relation of relations) {
      if (relation.type !== "equal") continue;
      const row = new Array(n).fill(0);
      const residual = writeEqualResidual(
        relation,
        (ref) => positionOf(ref, values),
        (ref, axis, value) => addDeriv(row, ref, axis, value * hardWeight)
      );
      if (residual == null) continue;
      rows.push({ row, residual: residual * hardWeight });
    }
    for (const relation of relations) {
      if (relation.type !== "midpoint") continue;
      const point = positionOf(relation.point, values);
      const a = positionOf(relation.a, values);
      const b = positionOf(relation.b, values);
      if (!point || !a || !b) continue;
      for (let axis = 0; axis < 2; axis++) {
        const row = new Array(n).fill(0);
        addDeriv(row, relation.point, axis, 2 * hardWeight);
        addDeriv(row, relation.a, axis, -hardWeight);
        addDeriv(row, relation.b, axis, -hardWeight);
        rows.push({ row, residual: (2 * point[axis] - a[axis] - b[axis]) * hardWeight });
      }
    }
    for (const relation of relations) {
      if (relation.type !== "concentric") continue;
      const a = positionOf(relation.a, values);
      const b = positionOf(relation.b, values);
      if (!a || !b) continue;
      for (let axis = 0; axis < 2; axis++) {
        const row = new Array(n).fill(0);
        addDeriv(row, relation.a, axis, hardWeight);
        addDeriv(row, relation.b, axis, -hardWeight);
        rows.push({ row, residual: (a[axis] - b[axis]) * hardWeight });
      }
    }
    for (const relation of relations) {
      if (relation.type !== "tangent") continue;
      const row = new Array(n).fill(0);
      const residual = (relation.line ? writeLineTangentResidual : writeCircleTangentResidual)(
        relation,
        (ref) => positionOf(ref, values),
        (ref, axis, value) => addDeriv(row, ref, axis, value * hardWeight)
      );
      if (residual == null) continue;
      rows.push({ row, residual: residual * hardWeight });
    }
    for (const relation of relations) {
      if (relation.type !== "normal") continue;
      const row = new Array(n).fill(0);
      const residual = writeNormalResidual(
        relation,
        (ref) => positionOf(ref, values),
        (ref, axis, value) => addDeriv(row, ref, axis, value * hardWeight)
      );
      if (residual == null) continue;
      rows.push({ row, residual: residual * hardWeight });
    }
    for (const relation of relations) {
      if (relation.type !== "collinear") continue;
      eachCollinearGap(relation, (ref) => positionOf(ref, values), (guest, through, toward, info) => {
        const row = new Array(n).fill(0);
        writeLineGapResidual(guest, through, toward, info, (ref, axis, value) => addDeriv(row, ref, axis, value * hardWeight));
        rows.push({ row, residual: info.gap * hardWeight });
      });
    }
    for (const relation of relations) {
      if (relation.type !== "fixed") continue;
      const at = fixedAt(relation);
      const point = at && positionOf(relation.point, values);
      if (!at || !point) continue;
      for (let axis = 0; axis < 2; axis++) {
        const row = new Array(n).fill(0);
        addDeriv(row, relation.point, axis, hardWeight);
        rows.push({ row, residual: (point[axis] - at[axis]) * hardWeight });
      }
    }
    // The pointer pulls a dragged point. Every other point only prefers its
    // current place, and a drag asks for that lightly. Hard relations decide
    // where a mechanism moves.
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (fixedIds.has(id)) continue;
      const dragged = preferred && preferred.get(id);
      const held = hold && hold.get(id);
      const point = sketchPointById(sketch, id);
      const target = dragged || (Array.isArray(held) ? held : held && held.at) || (point && point.at);
      const axes = dragged || !held || Array.isArray(held) ? [true, true] : held.axes || [true, true];
      const weight = dragged ? dragWeight : holdWeight;
      if (!target) continue;
      for (let axis = 0; axis < 2; axis++) {
        if (!axes[axis]) continue;
        const row = new Array(n).fill(0);
        row[i * 2 + axis] = weight;
        rows.push({ row, residual: weight * (values[i * 2 + axis] - target[axis]) });
      }
    }
    for (let i = 0; i < images.length; i++) {
      const image = images[i];
      const base = imageBase(image);
      const custom = poseHold && poseHold.get && poseHold.get(image.id);
      let dragged = false;
      if (preferred && image.anchors) {
        for (const role of IMAGE_ANCHOR_ROLES) {
          if (preferred.has(image.anchors[role])) dragged = true;
        }
      }
      const weights = custom || {
        center: dragged ? 0 : holdWeight,
        angle: holdWeight,
        width: holdWeight,
      };
      const target = poseTarget[i];
      const spring = (offset, weight, goal) => {
        if (!weight) return;
        const row = new Array(n).fill(0);
        row[base + offset] = weight;
        rows.push({ row, residual: weight * (values[base + offset] - goal) });
      };
      spring(0, weights.center, target[0]);
      spring(1, weights.center, target[1]);
      spring(2, weights.angle, target[2]);
      spring(3, weights.width, target[3]);
      if (custom || !dragged || !preferred) continue;
      for (const role of IMAGE_ANCHOR_ROLES) {
        const id = image.anchors[role];
        if (fixedIds.has(id)) continue;
        const want = id && preferred.get(id);
        if (!want) continue;
        const at = positionOf(id, values);
        if (!at) continue;
        for (let axis = 0; axis < 2; axis++) {
          const row = new Array(n).fill(0);
          addDeriv(row, id, axis, dragWeight);
          rows.push({ row, residual: dragWeight * (at[axis] - want[axis]) });
        }
      }
    }
    return rows;
  };
  const score = (rows) => {
    let sum = 0;
    for (const item of rows) sum += item.residual * item.residual;
    return sum;
  };

  let lambda = 1e-3;
  let rows = evaluate(coords);
  let best = score(rows);
  for (let iter = 0; iter < 16; iter++) {
    if (best < 1e-16) break;
    const matrix = Array.from({ length: n }, () => new Array(n).fill(0));
    const rhs = new Array(n).fill(0);
    for (const item of rows) {
      for (let col = 0; col < n; col++) {
        const j = item.row[col];
        if (j === 0) continue;
        rhs[col] -= j * item.residual;
        for (let k = col; k < n; k++) {
          const jk = item.row[k];
          if (jk === 0) continue;
          matrix[col][k] += j * jk;
        }
      }
    }
    for (let col = 0; col < n; col++) {
      for (let k = 0; k < col; k++) matrix[col][k] = matrix[k][col];
      const diag = matrix[col][col];
      matrix[col][col] = diag + lambda * Math.max(diag, 1);
    }
    const delta = solveLinearSystem(matrix, rhs);
    if (!delta) {
      lambda = Math.min(lambda * 10, 1e8);
      if (lambda >= 1e8) break;
      continue;
    }
    for (const id of fixedIds) {
      const index = indexOf.get(id);
      if (index === undefined) continue;
      delta[index * 2] = 0;
      delta[index * 2 + 1] = 0;
    }
    let accepted = false;
    for (let cut = 0; cut < 8; cut++) {
      const scale = 0.5 ** cut;
      const next = coords.map((value, index) => value + delta[index] * scale);
      let widthOk = true;
      for (const image of images) {
        if (!(next[imageBase(image) + 3] > 0.05)) widthOk = false;
      }
      if (!widthOk) continue;
      const nextRows = evaluate(next);
      const nextScore = score(nextRows);
      if (nextScore >= best) continue;
      for (let i = 0; i < n; i++) coords[i] = next[i];
      rows = nextRows;
      best = nextScore;
      lambda = Math.max(lambda / 4, 1e-8);
      accepted = true;
      let step = 0;
      for (const value of delta) step += value * value * scale * scale;
      if (step < 1e-18) iter = 16;
      break;
    }
    if (!accepted) {
      lambda = Math.min(lambda * 8, 1e8);
      if (lambda >= 1e8) break;
    }
  }

  for (let i = 0; i < ids.length; i++) {
    const point = sketchPointById(sketch, ids[i]);
    const x = coords[i * 2];
    const y = coords[i * 2 + 1];
    if (!point || !point.at || !Number.isFinite(x) || !Number.isFinite(y)) continue;
    point.at[0] = x;
    point.at[1] = y;
  }
  for (const image of images) {
    const base = imageBase(image);
    const width = coords[base + 3];
    if (!Number.isFinite(coords[base]) || !Number.isFinite(coords[base + 1]) || !Number.isFinite(coords[base + 2])) continue;
    if (!(width > 0)) continue;
    image.center[0] = coords[base];
    image.center[1] = coords[base + 1];
    image.angle = coords[base + 2];
    image.width = width;
    image.height = width / imageAspectOf(image);
    placeImageAnchors(sketch, image);
  }
  if (images.length && typeof refreshSketchImages === "function") refreshSketchImages(sketch);
  // Holds keep a dimension edit from jumping, but they also leave a small
  // leftover error. A second pass with a light hold drives the relations
  // closed, which is the same settle a drag already gets.
  if (!polish && sketchMaxHardResidual(sketch) > 1e-6) {
    solveSketchDistances(sketch, preferred, null, 1e-3, poseHold, true);
  }
}

function movePointToDistance(sketch, relation, moverId) {
  let moverRef = moverId;
  if (moverRef === ORIGIN_KEY || !sketchPointById(sketch, moverRef)) {
    if (sketchPointById(sketch, relation.a)) moverRef = relation.a;
    else if (sketchPointById(sketch, relation.b)) moverRef = relation.b;
    else return;
  }
  const mover = sketchPointById(sketch, moverRef);
  if (!mover || !mover.at) return;
  const otherRef = relation.a === moverRef ? relation.b : relation.a;
  const other = sketchEndpoint(sketch, otherRef);
  const from = sketchEndpoint(sketch, mover.id);
  if (!other || !from) return;
  const dx = from[0] - other[0];
  const dy = from[1] - other[1];
  const len = Math.hypot(dx, dy);
  const next = len < 1e-8
    ? [other[0] + relation.value, other[1]]
    : [other[0] + dx * (relation.value / len), other[1] + dy * (relation.value / len)];
  if (!shiftImageAnchor(sketch, mover.id, next[0], next[1])) {
    mover.at[0] = next[0];
    mover.at[1] = next[1];
  }
  const at = sketchEndpoint(sketch, mover.id);
  const preferred = new Map([[mover.id, at ? [at[0], at[1]] : next]]);
  const held = new Map();
  for (const point of sketch.points || []) {
    if (!point || !point.at || point.id === mover.id) continue;
    if (!pointHasRelation(sketch, point.id)) continue;
    held.set(point.id, [point.at[0], point.at[1]]);
  }
  solveSketchDistances(sketch, preferred, held);
}

function sameLineRelation(relation, spec) {
  if (!relation || relation.type !== "line") return false;
  if (spec.axis) {
    if (relation.axis !== spec.axis || relation.toward) return false;
    const ends = [relation.point, relation.through].slice().sort();
    const want = [spec.point, spec.through].slice().sort();
    return ends[0] === want[0] && ends[1] === want[1];
  }
  if (relation.axis || !relation.toward || relation.point !== spec.point) return false;
  const ends = [relation.through, relation.toward].slice().sort();
  const want = [spec.through, spec.toward].slice().sort();
  return ends[0] === want[0] && ends[1] === want[1];
}

function findLineRelation(sketch, spec) {
  return (sketch.relations || []).find((relation) => sameLineRelation(relation, spec)) || null;
}

function snapOntoLine(sketch, relation) {
  const pointAnchor = imageAnchorOf(sketch, relation.point);
  const throughAnchor = imageAnchorOf(sketch, relation.through);
  if (pointAnchor && throughAnchor && pointAnchor.image === throughAnchor.image) {
    alignImageAxis(pointAnchor.image, relation, pointAnchor.role, throughAnchor.role);
    placeImageAnchors(sketch, pointAnchor.image);
    return;
  }
  const at = sketchEndpoint(sketch, relation.point);
  if (!at) return;
  const next = lineWarmPoint(relation, relation.point, at, (ref) => sketchEndpoint(sketch, ref));
  if (!next) return;
  if (shiftImageAnchor(sketch, relation.point, next[0], next[1])) return;
  const point = sketchPointById(sketch, relation.point);
  if (!point || !point.at) return;
  point.at[0] = next[0];
  point.at[1] = next[1];
}

function commitLineRelation(spec) {
  if (!selectedSketch || findLineRelation(selectedSketch, spec)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = {
    id: newId(),
    type: "line",
    point: spec.point,
    through: spec.through,
  };
  if (spec.axis) relation.axis = spec.axis;
  if (spec.toward) relation.toward = spec.toward;
  selectedSketch.relations.push(relation);
  snapOntoLine(selectedSketch, relation);
  const preferred = new Map();
  const point = sketchPointById(selectedSketch, relation.point);
  if (point && point.at) preferred.set(point.id, [point.at[0], point.at[1]]);
  const held = new Map();
  for (const item of selectedSketch.points || []) {
    if (!item || !item.at || item.id === relation.point) continue;
    if (!pointHasRelation(selectedSketch, item.id)) continue;
    held.set(item.id, [item.at[0], item.at[1]]);
  }
  solveSketchDistances(selectedSketch, preferred, held);
  refreshSketchAfterRelation();
}

// Coincident of two points, or of a point and the origin, is horizontal and
// vertical together. Coincident of a point and a line is that point on the line.
// Coincident of a point and a circle or arc is that point on the circle.
function coincidentSpecKey(spec) {
  if (spec.type === "radius") {
    const rims = [spec.rim, spec.point].slice().sort();
    return `radius:${spec.center}:${rims[0]}:${rims[1]}`;
  }
  if (spec.axis) {
    const ends = [spec.point, spec.through].slice().sort();
    return `axis:${spec.axis}:${ends[0]}:${ends[1]}`;
  }
  const ends = [spec.through, spec.toward].slice().sort();
  return `on:${spec.point}:${ends[0]}:${ends[1]}`;
}

function sameCoincidentSpecs(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  const keys = new Set(a.map(coincidentSpecKey));
  return b.every((spec) => keys.has(coincidentSpecKey(spec)));
}

function axisPartner(sketch, relation) {
  if (!relation || (relation.axis !== "x" && relation.axis !== "y")) return null;
  return findLineRelation(sketch, {
    point: relation.point,
    through: relation.through,
    axis: relation.axis === "x" ? "y" : "x",
  });
}

function lineCoincidentSpecs(line, pointId) {
  if (!line || !pointId || !selectedSketch || line.a === pointId || line.b === pointId) return null;
  if (!sketchEndpoint(selectedSketch, pointId)) return null;
  if (!sketchEndpoint(selectedSketch, line.a) || !sketchEndpoint(selectedSketch, line.b)) return null;
  const pointLocal = !!sketchPointById(selectedSketch, pointId);
  const lineLocal = !!sketchPointById(selectedSketch, line.a) || !!sketchPointById(selectedSketch, line.b);
  if (!pointLocal && !lineLocal) return null;
  return [{ point: pointId, through: line.a, toward: line.b }];
}

function coincidentRelation(sketch, spec) {
  if (!sketch || !spec) return null;
  if (spec.type === "radius") return findRadiusRelation(sketch, spec.center, spec.rim, spec.point);
  return findLineRelation(sketch, spec);
}

// The circle's radius point defines the circle. The selected point is not the
// centre or an end of this curve, so coincident puts it on that same radius.
function arcCoincidentSpecs(arc, pointId) {
  if (!arc || !pointId || !selectedSketch) return null;
  if (pointId === arc.center || pointId === arc.start) return null;
  if (!arc.full && pointId === arc.end) return null;
  if (!sketchEndpoint(selectedSketch, pointId)) return null;
  if (!sketchEndpoint(selectedSketch, arc.center) || !sketchEndpoint(selectedSketch, arc.start)) return null;
  const pointLocal = !!sketchPointById(selectedSketch, pointId);
  const arcLocal = !!sketchPointById(selectedSketch, arc.center)
    || !!sketchPointById(selectedSketch, arc.start)
    || (!arc.full && !!sketchPointById(selectedSketch, arc.end));
  if (!pointLocal && !arcLocal) return null;
  return [{ type: "radius", point: pointId, center: arc.center, rim: arc.start }];
}

function radiusCoincidentEnd(sketch, relation) {
  if (!relation || relation.type !== "radius" || relation.driven !== "end") return null;
  const owned = (sketch && sketch.arcs || []).some((arc) => (
    arc
    && !arc.full
    && arc.center === relation.center
    && (
      (arc.start === relation.start && arc.end === relation.end)
      || (arc.start === relation.end && arc.end === relation.start)
    )
  ));
  if (owned) return null;
  return relation.end;
}

function coincidentMover(pointId, line, arc) {
  if (sketchPointById(selectedSketch, pointId)) return pointId;
  if (line) {
    if (sketchPointById(selectedSketch, line.a)) return line.a;
    if (sketchPointById(selectedSketch, line.b)) return line.b;
  }
  if (arc) {
    if (sketchPointById(selectedSketch, arc.start)) return arc.start;
    if (sketchPointById(selectedSketch, arc.center)) return arc.center;
    if (sketchPointById(selectedSketch, arc.end)) return arc.end;
  }
  return pointId;
}

function coincidentSelection() {
  if (!selectedSketch) return null;
  const points = livePointSelection();
  const lines = liveLineSelection();
  if (lines.length === 1 && points.length === 1 && !sketchOriginSelected) {
    const found = sketchLineRecord(lines[0]);
    const specs = found && lineCoincidentSpecs(found.line, points[0]);
    return specs && { specs, moverId: coincidentMover(points[0], found.line, null) };
  }
  if (lines.length) return null;
  const arcs = liveArcSelection();
  if (arcs.length === 1 && points.length === 1 && !sketchOriginSelected) {
    const found = sketchArcRecord(arcs[0]);
    const specs = found && arcCoincidentSpecs(found.arc, points[0]);
    return specs && { specs, moverId: coincidentMover(points[0], null, found.arc) };
  }
  if (arcs.length) return null;
  if (points.length === 2 && !sketchOriginSelected) {
    const mover = sketchPointById(selectedSketch, points[0])
      ? points[0]
      : (sketchPointById(selectedSketch, points[1]) ? points[1] : null);
    if (!mover) return null;
    const other = mover === points[0] ? points[1] : points[0];
    if (!sketchEndpoint(selectedSketch, other)) return null;
    return {
      specs: [
        { point: mover, through: other, axis: "y" },
        { point: mover, through: other, axis: "x" },
      ],
      moverId: mover,
    };
  }
  if (points.length === 1 && sketchOriginSelected) {
    if (!sketchPointById(selectedSketch, points[0])) return null;
    return {
      specs: [
        { point: points[0], through: ORIGIN_KEY, axis: "y" },
        { point: points[0], through: ORIGIN_KEY, axis: "x" },
      ],
      moverId: points[0],
    };
  }
  return null;
}

function solveCoincident(moverId) {
  const preferred = new Map();
  const point = sketchPointById(selectedSketch, moverId);
  if (point && point.at) preferred.set(point.id, [point.at[0], point.at[1]]);
  const held = new Map();
  for (const item of selectedSketch.points || []) {
    if (!item || !item.at || item.id === moverId) continue;
    if (!pointHasRelation(selectedSketch, item.id)) continue;
    held.set(item.id, [item.at[0], item.at[1]]);
  }
  solveSketchDistances(selectedSketch, preferred, held);
  refreshSketchAfterRelation();
}

function snapOntoRadius(sketch, relation, moverId) {
  const center = sketchEndpoint(sketch, relation.center);
  const rimId = moverId === relation.start ? relation.end : relation.start;
  const rim = sketchEndpoint(sketch, rimId);
  const at = sketchEndpoint(sketch, moverId);
  if (!center || !rim || !at) return;
  let next = pointOnCircle(center, rim, at);
  if (!next) {
    const radius = Math.hypot(rim[0] - center[0], rim[1] - center[1]);
    if (!(radius > 1e-6)) return;
    next = [center[0] + radius, center[1]];
  }
  if (shiftImageAnchor(sketch, moverId, next[0], next[1])) return;
  const point = sketchPointById(sketch, moverId);
  if (!point || !point.at) return;
  point.at[0] = next[0];
  point.at[1] = next[1];
}

function addCoincident(specs, moverId) {
  if (!selectedSketch || !specs || !specs.length) return;
  const missing = specs.filter((spec) => !coincidentRelation(selectedSketch, spec));
  if (!missing.length) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  for (const spec of missing) {
    if (spec.type === "radius") {
      const relation = {
        id: newId(),
        type: "radius",
        center: spec.center,
        start: spec.rim,
        end: spec.point,
        driven: "end",
      };
      selectedSketch.relations.push(relation);
      snapOntoRadius(selectedSketch, relation, spec.point);
      continue;
    }
    const relation = {
      id: newId(),
      type: "line",
      point: spec.point,
      through: spec.through,
    };
    if (spec.axis) relation.axis = spec.axis;
    if (spec.toward) relation.toward = spec.toward;
    selectedSketch.relations.push(relation);
    snapOntoLine(selectedSketch, relation);
  }
  solveCoincident(moverId || missing[0].point);
}

function removeCoincident(relations) {
  if (!selectedSketch) return;
  const ids = new Set((relations || []).filter(Boolean).map((relation) => relation.id));
  if (!ids.size) return;
  const list = selectedSketch.relations || [];
  if (!list.some((relation) => relation && ids.has(relation.id))) return;
  historyNote();
  selectedSketch.relations = list.filter((relation) => relation && !ids.has(relation.id));
  refreshSketchAfterRelation();
}

function applyCoincident() {
  const chosen = coincidentSelection();
  if (!chosen) return;
  const existing = chosen.specs.map((spec) => coincidentRelation(selectedSketch, spec));
  if (existing.every(Boolean)) removeCoincident(existing);
  else addCoincident(chosen.specs, chosen.moverId);
}

function distanceSelection() {
  if (!selectedSketch) return null;
  const points = livePointSelection();
  const lines = liveLineSelection();
  const arcs = liveArcSelection();
  if (sketchOriginSelected && points.length === 1 && !lines.length && !arcs.length) {
    if (!sketchPointById(selectedSketch, points[0])) return null;
    return { a: points[0], b: ORIGIN_KEY, mover: points[0] };
  }
  if (sketchOriginSelected) return null;
  if (points.length === 2 && !lines.length && !arcs.length) {
    const pair = relationPair(points[0], points[1]);
    if (!pair) return null;
    return { a: pair.mover, b: pair.other, mover: pair.mover };
  }
  if (points.length === 1 && !lines.length && !arcs.length) {
    if (!sketchPointById(selectedSketch, points[0])) return null;
    return { a: points[0], b: ORIGIN_KEY, mover: points[0] };
  }
  if (!points.length && lines.length === 1 && !arcs.length) {
    const current = sketchLineById(selectedSketch, lines[0]);
    if (!current || !sketchPointById(selectedSketch, current.a) || !sketchPointById(selectedSketch, current.b)) return null;
    return { a: current.a, b: current.b, mover: current.b };
  }
  if (!points.length && !lines.length && arcs.length === 1) {
    const current = sketchArcById(selectedSketch, arcs[0]);
    if (!current || !sketchPointById(selectedSketch, current.center) || !sketchPointById(selectedSketch, current.start)) return null;
    return { a: current.center, b: current.start, mover: current.start };
  }
  return null;
}

function applyDistance() {
  const chosen = distanceSelection();
  if (!chosen) return;
  setSketchDistance(chosen.a, chosen.b, chosen.mover);
}

function equalSelection() {
  if (!selectedSketch) return null;
  const points = livePointSelection();
  const lines = liveLineSelection();
  const arcs = liveArcSelection();
  if (sketchOriginSelected || points.length) return null;
  if (lines.length === 2 && !arcs.length) {
    const first = sketchLineRecord(lines[0]);
    const second = sketchLineRecord(lines[1]);
    if (!first || !second) return null;
    return { a: first.line.a, b: first.line.b, c: second.line.a, d: second.line.b };
  }
  if (arcs.length === 2 && !lines.length) {
    const first = sketchArcRecord(arcs[0]);
    const second = sketchArcRecord(arcs[1]);
    if (!first || !second) return null;
    return { a: first.arc.center, b: first.arc.start, c: second.arc.center, d: second.arc.start };
  }
  if (lines.length === 1 && arcs.length === 1) {
    const line = sketchLineRecord(lines[0]);
    const arc = sketchArcRecord(arcs[0]);
    if (!line || !arc) return null;
    return { a: line.line.a, b: line.line.b, c: arc.arc.center, d: arc.arc.start };
  }
  return null;
}

function sameEqualRefs(chosen, a, b, c, d) {
  if (!chosen) return false;
  const left = angleSegmentKey(chosen.a, chosen.b);
  const right = angleSegmentKey(chosen.c, chosen.d);
  const first = angleSegmentKey(a, b);
  const second = angleSegmentKey(c, d);
  return (first === left && second === right) || (first === right && second === left);
}

function applyEqual() {
  const chosen = equalSelection();
  if (!chosen || !equalRefsOk(chosen.a, chosen.b, chosen.c, chosen.d)) return;
  if (![chosen.a, chosen.b, chosen.c, chosen.d].every((id) => sketchEndpoint(selectedSketch, id))) return;
  if (![chosen.a, chosen.b, chosen.c, chosen.d].some((id) => localSketchRef(selectedSketch, id))) return;
  const existing = findSketchEqual(selectedSketch, chosen.a, chosen.b, chosen.c, chosen.d);
  if (existing) removeSketchRelation(existing.id);
  else setSketchEqual(chosen.a, chosen.b, chosen.c, chosen.d);
}

function appendCoincidentChoice(specs, moverId) {
  if (!specs || !specs.length || !selectedSketch) return;
  const existing = specs.map((spec) => coincidentRelation(selectedSketch, spec));
  const chosen = coincidentSelection();
  const shortcut = chosen && sameCoincidentSpecs(chosen.specs, specs) ? "I" : "";
  if (existing.every(Boolean)) {
    menu.append(menuItem("Remove coincident", () => removeCoincident(existing), "danger", shortcut));
    return;
  }
  menu.append(menuItem("Coincident", () => addCoincident(specs, moverId), null, shortcut));
}

function appendSketchRelationChoice(label, spec) {
  const existing = findLineRelation(selectedSketch, spec);
  if (existing) {
    menu.append(menuItem(`Remove ${label}`, () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem(label, () => commitLineRelation(spec)));
}

function lineRelationLabel(relation) {
  if (!relation || relation.type !== "line") return "Line";
  if (relation.axis === "y") return "Horizontal";
  if (relation.axis === "x") return "Vertical";
  return "Coincident";
}

const VARIABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function variableList() {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) return [];
  return Array.isArray(projectParameters.variables) ? projectParameters.variables : [];
}

function variableById(id) {
  if (typeof id !== "string" || !id) return null;
  return variableList().find((variable) => variable.id === id) || null;
}

function variableByName(name) {
  const key = String(name || "").trim().toLowerCase();
  if (!key) return null;
  return variableList().find((variable) => variable.name.toLowerCase() === key) || null;
}

function ensureVariables() {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) {
    projectParameters = {};
  }
  if (!Array.isArray(projectParameters.variables)) projectParameters.variables = [];
  return projectParameters.variables;
}

function isVariableObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function cloneVariableValue(value) {
  if (Array.isArray(value)) return value.map(cloneVariableValue);
  if (!isVariableObject(value)) return value;
  const copy = {};
  for (const key of Object.keys(value)) copy[key] = cloneVariableValue(value[key]);
  return copy;
}

function freezeVariableValue(value) {
  if (Array.isArray(value)) {
    for (const item of value) freezeVariableValue(item);
    return Object.freeze(value);
  }
  if (!isVariableObject(value)) return value;
  for (const key of Object.keys(value)) freezeVariableValue(value[key]);
  return Object.freeze(value);
}

function formatVariableValue(value) {
  if (typeof value === "number") return Number.isFinite(value) ? formatSketchDistance(value) : String(value);
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean" || value == null) return String(value);
  if (typeof value === "undefined") return "undefined";
  if (typeof value === "function") return "function";
  if (Array.isArray(value)) return `[${value.map(formatVariableValue).join(", ")}]`;
  if (!isVariableObject(value)) return String(value);
  const parts = Object.keys(value).map((key) => `${key}: ${formatVariableValue(value[key])}`);
  return `{${parts.join(", ")}}`;
}

function variableValuesEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => variableValuesEqual(item, b[index]));
  }
  if (!isVariableObject(a) || !isVariableObject(b)) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && variableValuesEqual(a[key], b[key]));
}

function variableNumber(variable) {
  return variable && typeof variable.value === "number" ? variable.value : NaN;
}

function variableSource(variable) {
  if (!variable) return "";
  if (typeof variable.source === "string" && variable.source.trim()) return variable.source.trim();
  if (typeof variable.value === "number" && Number.isFinite(variable.value)) return String(variable.value);
  return formatVariableValue(variable.value);
}

function measureRefNames(text) {
  const names = [];
  const seen = new Set();
  const pattern = /\$\.\s*([A-Za-z_][A-Za-z0-9_]*)/g;
  let match = pattern.exec(String(text || ""));
  while (match) {
    const key = match[1].toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(match[1]);
    }
    match = pattern.exec(String(text || ""));
  }
  return names;
}

function escapeMeasureName(name) {
  return String(name || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function rewriteMeasureName(text, from, to) {
  if (!text || !from || !to || from === to) return text;
  return String(text).replace(new RegExp(`\\$\\.\\s*${escapeMeasureName(from)}\\b`, "gi"), `$.${to}`);
}

function keptMeasureExpression(text) {
  const source = String(text == null ? "" : text).trim().replace(/°$/, "");
  if (!source || loneGlobalName(source)) return "";
  if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(source)) return "";
  return source;
}

function normalizeVariables() {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) {
    projectParameters = {};
  }
  if (!Array.isArray(projectParameters.variables)) return;
  const seenIds = new Set();
  const seenNames = new Set();
  const variables = [];
  for (const record of projectParameters.variables) {
    if (!record || typeof record !== "object") continue;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!VARIABLE_NAME.test(name)) continue;
    const key = name.toLowerCase();
    if (seenNames.has(key)) continue;
    seenNames.add(key);
    let id = typeof record.id === "string" && record.id ? record.id : newId();
    if (seenIds.has(id)) id = newId();
    seenIds.add(id);
    const hasSource = typeof record.source === "string" && record.source.trim();
    if (!hasSource && record.value === undefined) continue;
    const value = record.value === undefined ? null : cloneVariableValue(record.value);
    const source = hasSource
      ? record.source.trim()
      : (typeof value === "number" ? String(value) : formatVariableValue(value));
    variables.push({ id, name, value, source });
  }
  projectParameters.variables = variables;
  rebuildVariableValues();
}

function insertVariable(name, value, source) {
  const stored = cloneVariableValue(value);
  const text = typeof source === "string" && source.trim()
    ? source.trim()
    : (typeof stored === "number" ? String(stored) : formatVariableValue(stored));
  const variable = { id: newId(), name, value: stored, source: text };
  ensureVariables().push(variable);
  return variable;
}

function snapshotVariables() {
  return {
    variables: variableList().map((variable) => ({
      id: variable.id,
      name: variable.name,
      value: cloneVariableValue(variable.value),
      source: variableSource(variable),
    })),
    relations: sketches.flatMap((sketch) => (sketch.relations || []).map((relation) => ({
      sketchId: sketch.id,
      id: relation && relation.id,
      expression: relation && relation.expression ? relation.expression : "",
    }))),
    features: features.map((feature) => ({
      id: feature.id,
      depthExpression: feature.depthExpression || "",
      startOffsetExpression: feature.startOffsetExpression || "",
      offsetExpression: feature.offsetExpression || "",
      angleExpression: feature.angleExpression || "",
    })),
  };
}

function restoreVariables(snapshot) {
  const records = snapshot && snapshot.variables ? snapshot.variables : snapshot;
  const byId = new Map((records || []).map((record) => [record.id, record]));
  for (const variable of variableList()) {
    const record = byId.get(variable.id);
    if (!record) continue;
    variable.name = record.name;
    variable.value = cloneVariableValue(record.value);
    variable.source = record.source;
  }
  if (!snapshot || !snapshot.relations) return;
  const relationByKey = new Map(snapshot.relations.map((record) => [`${record.sketchId}:${record.id}`, record]));
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      const record = relationByKey.get(`${sketch.id}:${relation.id}`);
      if (!record) continue;
      if (record.expression) relation.expression = record.expression;
      else delete relation.expression;
    }
  }
  const featureById = new Map((snapshot.features || []).map((record) => [record.id, record]));
  for (const feature of features) {
    const record = featureById.get(feature.id);
    if (!record) continue;
    feature.depthExpression = record.depthExpression;
    feature.startOffsetExpression = record.startOffsetExpression;
    feature.offsetExpression = record.offsetExpression;
    feature.angleExpression = record.angleExpression;
  }
}

function variableCycleProblem(name, source, ignoreId) {
  const nodes = variableList().map((variable) => ({
    id: variable.id,
    name: variable.id === ignoreId ? name : variable.name,
    source: variable.id === ignoreId ? source : variableSource(variable),
  }));
  if (!ignoreId) nodes.push({ id: "", name, source });
  const byName = new Map();
  for (const node of nodes) byName.set(node.name.toLowerCase(), node);
  const visiting = new Set();
  const done = new Set();
  const walk = (node) => {
    if (!node) return false;
    const key = node.name.toLowerCase();
    if (done.has(key)) return false;
    if (visiting.has(key)) return true;
    visiting.add(key);
    for (const ref of measureRefNames(node.source)) {
      if (walk(byName.get(ref.toLowerCase()))) return true;
    }
    visiting.delete(key);
    done.add(key);
    return false;
  };
  for (const node of nodes) {
    if (walk(node)) return "Those variables refer to each other.";
  }
  return "";
}

function rebuildVariableValues() {
  const list = variableList();
  const state = new Map();
  const evalOne = (variable) => {
    if (!variable) return;
    const mark = state.get(variable.id);
    if (mark === "done" || mark === "visiting") return;
    state.set(variable.id, "visiting");
    const source = variableSource(variable);
    variable.source = source;
    for (const name of measureRefNames(source)) {
      const dep = variableByName(name);
      if (dep && dep !== variable) evalOne(dep);
    }
    const ran = runMeasureScript(source, { anyValue: true });
    if (ran.ok) variable.value = ran.value;
    state.set(variable.id, "done");
  };
  for (const variable of list) evalOne(variable);
}

function rewriteDrivenNames(from, to) {
  if (!from || !to || from.toLowerCase() === to.toLowerCase()) return;
  for (const variable of variableList()) {
    variable.source = rewriteMeasureName(variableSource(variable), from, to);
  }
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      if (relation && relation.expression) relation.expression = rewriteMeasureName(relation.expression, from, to);
    }
  }
  for (const feature of features) {
    if (feature.depthExpression) feature.depthExpression = rewriteMeasureName(feature.depthExpression, from, to);
    if (feature.startOffsetExpression) feature.startOffsetExpression = rewriteMeasureName(feature.startOffsetExpression, from, to);
    if (feature.offsetExpression) feature.offsetExpression = rewriteMeasureName(feature.offsetExpression, from, to);
    if (feature.angleExpression) feature.angleExpression = rewriteMeasureName(feature.angleExpression, from, to);
  }
}

function evalMeasureExpression(text, spec) {
  const ran = runMeasureScript(text);
  if (!ran.ok) return ran;
  if (spec && !measureFits(ran.value, spec)) {
    return { ok: false, value: ran.value, error: spec.fitError || "That variable does not fit this field." };
  }
  return ran;
}

function expressionMeasureProblem() {
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      if (!relation || !relation.expression) continue;
      const spec = relation.type === "angle"
        ? { kind: "angle", fitError: "An angle needs a variable from 0 to 180." }
        : { kind: "distance", fitError: "A distance needs a variable greater than zero." };
      const ran = evalMeasureExpression(relation.expression, spec);
      if (!ran.ok) return ran.error;
    }
  }
  const checks = [
    ["depthExpression", { kind: "distance", fitError: "Enter a depth greater than zero." }],
    ["startOffsetExpression", { kind: "offset", fitError: "Enter an offset of zero or more." }],
    ["offsetExpression", { kind: "offset", fitError: "Enter an offset of zero or more." }],
    ["angleExpression", { kind: "number", fitError: "Enter a number or equation." }],
  ];
  for (const feature of features) {
    for (const [field, spec] of checks) {
      if (!feature[field]) continue;
      const ran = evalMeasureExpression(feature[field], spec);
      if (!ran.ok) return ran.error;
    }
  }
  return "";
}

function drivenFitProblem() {
  for (const variable of variableList()) {
    const problem = variableFitProblem(variable.id, variable.value);
    if (problem) return problem;
  }
  return expressionMeasureProblem();
}

function rebuildExpressions({ solve = true } = {}) {
  rebuildVariableValues();
  syncBoundDimensions(solve);
}

let lastVariableStatus = "";

function variableStatus(message) {
  lastVariableStatus = message || "";
  status.textContent = lastVariableStatus;
}

function clearVariableStatus() {
  if (lastVariableStatus && status.textContent === lastVariableStatus) status.textContent = "";
  lastVariableStatus = "";
}

function variableFitProblem(id, value) {
  const numeric = typeof value === "number" && Number.isFinite(value);
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      if (!relation || relation.variable !== id) continue;
      if (!numeric) return "A dimension needs a number.";
      if (relation.type === "distance" && !(value > 0)) {
        return "A distance that uses this variable needs a value greater than zero.";
      }
      if (relation.type === "angle" && !relation.perpendicular && (value < 0 || value > 180)) {
        return "An angle that uses this variable needs a value from 0 to 180.";
      }
    }
  }
  for (const feature of features) {
    if (feature.depthVariable === id && (!numeric || !(value > 0))) {
      return numeric ? "A distance that uses this variable needs a value greater than zero." : "A dimension needs a number.";
    }
    if ((feature.startOffsetVariable === id || feature.offsetVariable === id) && (!numeric || !(value >= 0))) {
      return numeric ? "An offset needs a variable of zero or more." : "A dimension needs a number.";
    }
    if (feature.angleVariable === id && !numeric) {
      return "A dimension needs a number.";
    }
  }
  return "";
}

function refreshSketchDisplay() {
  fitDatumPlanes();
  rebuildSketchLines();
  designSketchSignature = "*";
  syncDesignSketchModel();
  layoutDesignSketch();
}

function driveVariable(variable) {
  const touched = [];
  for (const sketch of sketches) {
    let used = false;
    for (const relation of sketch.relations || []) {
      if (!relation || relation.variable !== variable.id) continue;
      if (relation.type === "distance" && variableNumber(variable) > 0) {
        relation.value = variable.value;
        used = true;
      } else if (relation.type === "angle" && !relation.perpendicular && variableNumber(variable) >= 0 && variableNumber(variable) <= 180) {
        storeAngleValue(relation, variable.value * Math.PI / 180);
        used = true;
      }
    }
    if (!used) continue;
    for (const relation of sketch.relations || []) {
      if (!relation || relation.variable !== variable.id) continue;
      if (relation.type === "distance") {
        const mover = relation.b === ORIGIN_KEY ? relation.a : relation.b;
        movePointToDistance(sketch, relation, mover);
      } else if (relation.type === "angle" && !relation.perpendicular) {
        moveSketchAngle(sketch, relation);
      }
    }
    touched.push(sketch);
  }
  if (touched.length) refreshSketchDisplay();
  let featuresChanged = false;
  for (const feature of features) {
    if (feature.depthVariable === variable.id && variableNumber(variable) > 0) {
      feature.depth = variable.value;
      featuresChanged = true;
    }
    if (feature.startOffsetVariable === variable.id && variableNumber(variable) >= 0) {
      feature.startOffset = variable.value;
      featuresChanged = true;
    }
    if (feature.offsetVariable === variable.id && variableNumber(variable) >= 0) {
      feature.offset = variable.value;
      featuresChanged = true;
    }
    if (feature.angleVariable === variable.id && Number.isFinite(variableNumber(variable))) {
      feature.angle = variable.value;
      featuresChanged = true;
    }
  }
  if (featuresChanged) rebuildFeatures();
  rebuildTree();
}

function commitVariableEdit(variable, name, value, source) {
  const clean = cloneVariableValue(value);
  const text = typeof source === "string" && source.trim() ? source.trim() : variableSource({ value: clean, source });
  if (!VARIABLE_NAME.test(name)) {
    variableStatus("A variable name starts with a letter and uses letters, digits, and underscores.");
    return false;
  }
  const taken = variableByName(name);
  if (taken && taken !== variable) {
    variableStatus("A variable with that name already exists.");
    return false;
  }
  const cycle = variableCycleProblem(name, text, variable.id);
  if (cycle) {
    variableStatus(cycle);
    return false;
  }
  const snapshot = snapshotVariables();
  const oldName = variable.name;
  variable.name = name;
  variable.value = clean;
  variable.source = text;
  if (oldName !== name) rewriteDrivenNames(oldName, name);
  rebuildVariableValues();
  const problem = drivenFitProblem();
  if (problem) {
    restoreVariables(snapshot);
    variableStatus(problem);
    return false;
  }
  clearVariableStatus();
  const previous = snapshot.variables.find((record) => record.id === variable.id);
  const nameChanged = !previous || name !== previous.name;
  const valueChanged = snapshot.variables.some((record) => {
    const current = variableById(record.id);
    return !current || current.name !== record.name || current.source !== record.source || !variableValuesEqual(current.value, record.value);
  }) || snapshot.relations.some((record) => {
    const sketch = sketches.find((item) => item.id === record.sketchId);
    const relation = sketch && (sketch.relations || []).find((item) => item && item.id === record.id);
    return (relation && relation.expression || "") !== record.expression;
  });
  if (!nameChanged && !valueChanged) {
    restoreVariables(snapshot);
    return true;
  }
  restoreVariables(snapshot);
  historyNote();
  variable.name = name;
  variable.value = clean;
  variable.source = text;
  if (oldName !== name) rewriteDrivenNames(oldName, name);
  rebuildExpressions({ solve: true });
  rebuildTree();
  if (selectedSketch) layoutDesignSketch();
  return true;
}

function setVariableNote(text) {
  if (!variableNote) return;
  variableNote.hidden = !text;
  variableNote.textContent = text || "";
}

let variablePromptWait = null;

function finishVariablePrompt(result) {
  const wait = variablePromptWait;
  variablePromptWait = null;
  if (wait) wait(result || null);
}

function hideVariablePrompt() {
  if (variablePrompt) variablePrompt.hidden = true;
  setVariableNote("");
  clearVariableStatus();
}

function closeVariablePrompt() {
  hideVariablePrompt();
  finishVariablePrompt(null);
}

function openVariablePrompt(variable, seed) {
  if (!variablePrompt || !variableNameInput || !variableValueInput) return;
  closeMenu();
  variablePrompt.dataset.variableId = variable ? variable.id : "";
  if (variablePromptText) variablePromptText.textContent = variable ? "Edit variable" : "Variable";
  const seedName = !variable && seed && seed.name ? String(seed.name) : "";
  const seedValue = !variable && seed && seed.value != null && String(seed.value) !== "" ? String(seed.value) : "1";
  variableNameInput.value = variable ? variable.name : seedName;
  variableValueInput.value = variable ? variableSource(variable) : seedValue;
  setVariableNote("");
  variablePrompt.hidden = false;
  if (!variable && seedName) {
    variableValueInput.focus();
    variableValueInput.select();
  } else {
    variableNameInput.focus();
    variableNameInput.select();
  }
}

function askNewVariable(seed) {
  return new Promise((resolve) => {
    if (!variablePrompt || !variableNameInput || !variableValueInput) {
      resolve(null);
      return;
    }
    if (variablePromptWait) finishVariablePrompt(null);
    variablePromptWait = resolve;
    openVariablePrompt(null, seed || {});
  });
}

function editVariable(variable) {
  if (variablePromptWait) finishVariablePrompt(null);
  openVariablePrompt(variable);
}

function submitVariablePrompt() {
  if (!variablePrompt || variablePrompt.hidden) return;
  const name = String(variableNameInput && variableNameInput.value || "").trim();
  const entered = variableValueInput ? variableValueInput.value : "";
  const entry = readVariableEntry(entered);
  if (!entry) {
    setVariableNote(status.textContent || "Enter a value.");
    return;
  }
  const id = variablePrompt.dataset.variableId;
  const existing = id ? variableById(id) : variableByName(name);
  if (existing) {
    if (!commitVariableEdit(existing, name, entry.value, entry.source)) {
      setVariableNote(status.textContent);
      return;
    }
    hideVariablePrompt();
    finishVariablePrompt(existing);
    return;
  }
  if (!VARIABLE_NAME.test(name)) {
    variableStatus("A variable name starts with a letter and uses letters, digits, and underscores.");
    setVariableNote(status.textContent);
    return;
  }
  const taken = variableByName(name);
  if (taken) {
    variableStatus("A variable with that name already exists.");
    setVariableNote(status.textContent);
    return;
  }
  const cycle = variableCycleProblem(name, entry.source, "");
  if (cycle) {
    variableStatus(cycle);
    setVariableNote(cycle);
    return;
  }
  clearVariableStatus();
  historyNote();
  const created = insertVariable(name, entry.value, entry.source);
  rebuildExpressions({ solve: true });
  rebuildTree();
  hideVariablePrompt();
  finishVariablePrompt(created);
}

function deleteVariable(variable) {
  historyNote();
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      if (relation && relation.variable === variable.id) delete relation.variable;
    }
  }
  for (const feature of features) {
    if (feature.depthVariable === variable.id) delete feature.depthVariable;
    if (feature.startOffsetVariable === variable.id) delete feature.startOffsetVariable;
    if (feature.offsetVariable === variable.id) delete feature.offsetVariable;
    if (feature.angleVariable === variable.id) delete feature.angleVariable;
  }
  const list = ensureVariables();
  const index = list.findIndex((item) => item.id === variable.id);
  if (index >= 0) list.splice(index, 1);
  rebuildExpressions({ solve: true });
  rebuildTree();
  if (selectedSketch) layoutDesignSketch();
  clearVariableStatus();
}

function createVariable() {
  closeMenu();
  if (variablePromptWait) finishVariablePrompt(null);
  openVariablePrompt(null);
}

function shownDimension(kind, relation, number) {
  if (relation && relation.expression) return relation.expression;
  const variable = relation && variableById(relation.variable);
  if (variable) return shownGlobal(variable.name);
  if (kind === "angle") return formatSketchAngle(number).replace(/°$/, "");
  return formatSketchDistance(number);
}

function dimensionFromVariable(variable, kind) {
  const value = variableNumber(variable);
  if (!Number.isFinite(value)) {
    variableStatus("A dimension needs a number.");
    return null;
  }
  if (kind === "distance") {
    if (!(value > 0)) {
      variableStatus("A distance needs a variable greater than zero.");
      return null;
    }
    clearVariableStatus();
    return { value, variable: variable.id, expression: "", create: null };
  }
  if (value < 0 || value > 180) {
    variableStatus("An angle needs a variable from 0 to 180.");
    return null;
  }
  clearVariableStatus();
  return { value: value * Math.PI / 180, variable: variable.id, expression: "", create: null };
}

async function createVariableFromToken(token, seed, kind) {
  const number = kind === "angle" && Number.isFinite(seed) ? seed * 180 / Math.PI : seed;
  const value = Number.isFinite(number) ? formatSketchDistance(number) : "1";
  return askNewVariable({ name: token || "", value });
}

function measureFits(value, spec) {
  if (!Number.isFinite(value)) return false;
  if (spec.kind === "distance" && !(value > 0)) return false;
  if (spec.kind === "offset" && !(value >= 0)) return false;
  if (spec.kind === "angle" && (value < 0 || value > 180)) return false;
  if (spec.min != null && value < spec.min) return false;
  if (spec.max != null && value > spec.max) return false;
  return true;
}

function shownGlobal(name) {
  return `$.${name}`;
}

function loneGlobalName(text) {
  const match = String(text == null ? "" : text).trim().replace(/°$/, "").match(/^\$\.\s*([A-Za-z_][A-Za-z0-9_]*)$/);
  return match ? match[1] : "";
}

function measureGlobals() {
  const globals = {};
  for (const variable of variableList()) {
    const value = freezeVariableValue(cloneVariableValue(variable.value));
    globals[variable.name] = value;
    globals[variable.name.toLowerCase()] = value;
  }
  return Object.freeze(globals);
}

function missingMeasureGlobals(text) {
  const missing = [];
  const seen = new Set();
  const pattern = /\$\.\s*([A-Za-z_][A-Za-z0-9_]*)/g;
  let match = pattern.exec(text);
  while (match) {
    const name = match[1];
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      if (!variableByName(name)) missing.push(name);
    }
    match = pattern.exec(text);
  }
  return missing;
}

const measureFnCache = new Map();

function jsErrorText(error) {
  if (!error) return "JavaScript error";
  const name = typeof error.name === "string" ? error.name.trim() : "";
  const message = typeof error.message === "string" ? error.message.trim() : "";
  if (name && message) return `${name}: ${message}`;
  return message || name || String(error);
}

function compileMeasure(text, asExpression) {
  const key = `${asExpression ? "e" : "s"}:${text}`;
  const cached = measureFnCache.get(key);
  if (cached) return cached;
  const source = asExpression ? `return (${text});` : String(text);
  const fn = Function("$", source);
  measureFnCache.set(key, fn);
  return fn;
}

function runMeasureScript(text, { anyValue = false } = {}) {
  const missing = missingMeasureGlobals(text);
  if (missing.length) {
    return { ok: false, value: NaN, error: `No variable named "${missing[0]}".` };
  }
  const globals = measureGlobals();
  let fn = null;
  try {
    fn = compileMeasure(text, true);
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      return { ok: false, value: NaN, error: jsErrorText(error) };
    }
    try {
      fn = compileMeasure(text, false);
    } catch (bodyError) {
      return { ok: false, value: NaN, error: jsErrorText(bodyError) };
    }
  }
  let value;
  try {
    value = fn(globals);
  } catch (error) {
    return { ok: false, value: NaN, error: jsErrorText(error) };
  }
  if (anyValue) return { ok: true, value, error: "" };
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false, value, error: "This field needs a number." };
  }
  return { ok: true, value, error: "" };
}

function readVariableNumber(entered) {
  const entry = readVariableEntry(entered, { anyValue: false });
  return entry ? entry.value : null;
}

function readVariableValue(entered) {
  const entry = readVariableEntry(entered);
  return entry ? entry.value : null;
}

function readVariableEntry(entered, { anyValue = true } = {}) {
  const text = String(entered == null ? "" : entered).trim();
  if (!text) {
    variableStatus(anyValue ? "Enter a value." : "This field needs a number.");
    return null;
  }
  const ran = runMeasureScript(text, { anyValue });
  if (!ran.ok) {
    variableStatus(ran.error);
    return null;
  }
  clearVariableStatus();
  return { value: ran.value, source: text };
}

function readMeasureText(entered, spec) {
  const text = String(entered == null ? "" : entered).trim().replace(/°$/, "");
  if (!text) return { ok: false, value: NaN, variable: "", expression: "", missing: "", error: "Enter a number or equation." };
  const token = loneGlobalName(text);
  if (token) {
    const found = variableByName(token);
    if (!found) {
      return {
        ok: false,
        value: NaN,
        variable: "",
        expression: "",
        missing: token,
        error: `No variable named "${token}".`,
      };
    }
    const number = variableNumber(found);
    if (!Number.isFinite(number)) {
      return { ok: false, value: number, variable: found.id, expression: "", missing: "", error: "A dimension needs a number." };
    }
    if (!measureFits(number, spec)) {
      return { ok: false, value: number, variable: found.id, expression: "", missing: "", error: spec.fitError || "That variable does not fit this field." };
    }
    clearVariableStatus();
    return { ok: true, value: number, variable: found.id, expression: "", missing: "", error: "", name: found.name };
  }
  const ran = runMeasureScript(text);
  if (!ran.ok) {
    return { ok: false, value: ran.value, variable: "", expression: "", missing: "", error: ran.error };
  }
  if (!measureFits(ran.value, spec)) {
    return { ok: false, value: ran.value, variable: "", expression: "", missing: "", error: spec.fitError || "This field needs a number." };
  }
  clearVariableStatus();
  return { ok: true, value: ran.value, variable: "", expression: keptMeasureExpression(text), missing: "", error: "" };
}

function shownMeasure(value, variableId, expression) {
  if (expression) return expression;
  const variable = variableById(variableId);
  if (variable) return shownGlobal(variable.name);
  return formatSketchDistance(value);
}

async function settleMeasureInput(input, spec) {
  if (!input) return readMeasureText("", spec);
  let result = readMeasureText(input.value, spec);
  if (!result.ok && result.missing) {
    const created = await createVariableFromToken(result.missing, spec.seed, spec.kind === "offset" ? "offset" : spec.kind);
    if (created) {
      if (loneGlobalName(input.value) && created.name !== result.missing) input.value = shownGlobal(created.name);
      result = readMeasureText(input.value, spec);
    }
  }
  if (result.ok && result.expression) input.value = result.expression;
  else if (result.ok && result.variable) input.value = shownGlobal(result.name);
  else if (result.ok) input.value = formatSketchDistance(result.value);
  return result;
}

async function parseDimensionEntry(entered, kind, current) {
  const text = String(entered).trim().replace(/°$/, "");
  if (!text) return null;
  const token = loneGlobalName(text);
  if (token) {
    let found = variableByName(token);
    if (!found) found = await createVariableFromToken(token, current, kind);
    if (!found) {
      clearVariableStatus();
      return null;
    }
    return dimensionFromVariable(found, kind);
  }
  const ran = runMeasureScript(text);
  if (!ran.ok) {
    variableStatus(ran.error);
    return null;
  }
  const number = ran.value;
  clearVariableStatus();
  const expression = keptMeasureExpression(text);
  if (kind === "distance") {
    if (!(number > 0)) return null;
    return { value: number, variable: null, expression, create: null };
  }
  if (number < 0 || number > 180) return null;
  return { value: number * Math.PI / 180, variable: null, expression, create: null };
}

async function askDimension(message, shown, kind, current) {
  const entered = window.prompt(`${message}. Type $.name to use a variable. What you type runs in function($) { return (input); }. If that is not valid, it is the function body.`, shown);
  if (entered == null) {
    clearVariableStatus();
    return null;
  }
  return parseDimensionEntry(entered, kind, current);
}

function assignDimensionBinding(relation, result, kind) {
  let variable = result.variable ? variableById(result.variable) : null;
  if (result.create) variable = insertVariable(result.create.name, result.create.value, result.create.source);
  if (variable) relation.variable = variable.id;
  else delete relation.variable;
  if (!variable && result.expression) relation.expression = result.expression;
  else delete relation.expression;
  if (kind === "angle") {
    storeAngleValue(relation, variable ? variable.value * Math.PI / 180 : result.value);
    return;
  }
  relation.value = variable ? variable.value : result.value;
}

function askSketchDistance(message, current, relation) {
  return askDimension(message, shownDimension("distance", relation, current), "distance", current);
}

function refreshSketchAfterRelation() {
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

async function setSketchDistance(a, b, moverId) {
  if (!selectedSketch) return;
  const origin = a === ORIGIN_KEY || b === ORIGIN_KEY;
  const existing = findSketchDistance(selectedSketch, a, b);
  const current = existing ? existing.value : measureSketchDistance(selectedSketch, a, b);
  const result = await askSketchDistance(
    origin ? "Distance from the origin" : "Distance",
    current > 1e-8 ? current : 1,
    existing
  );
  if (result == null) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  let relation = existing;
  if (!relation) {
    relation = { id: newId(), type: "distance", a, b, value: result.value };
    selectedSketch.relations.push(relation);
  }
  assignDimensionBinding(relation, result, "distance");
  movePointToDistance(selectedSketch, relation, moverId);
  refreshSketchAfterRelation();
  if (result.create) rebuildTree();
}

async function editSketchDistance(id) {
  if (!selectedSketch) return;
  const relation = sketchRelationById(selectedSketch, id);
  if (!relation || relation.type !== "distance") return;
  const origin = relation.a === ORIGIN_KEY || relation.b === ORIGIN_KEY;
  const result = await askSketchDistance(origin ? "Distance from the origin" : "Distance", relation.value, relation);
  if (result == null) return;
  historyNote();
  assignDimensionBinding(relation, result, "distance");
  const mover = relation.b === ORIGIN_KEY ? relation.a : relation.b;
  movePointToDistance(selectedSketch, relation, mover);
  refreshSketchAfterRelation();
  if (result.create) rebuildTree();
}

function releaseSplineArmRelation(sketch, id) {
  for (const curve of (sketch && sketch.curves) || []) {
    if (!curve || !Array.isArray(curve.arms)) continue;
    for (const arm of curve.arms) {
      if (!arm || (arm.collinear !== id && arm.equal !== id)) continue;
      const other = arm.collinear === id ? arm.equal : arm.collinear;
      delete arm.collinear;
      delete arm.equal;
      arm.locked = false;
      if (!other) continue;
      sketch.relations = (sketch.relations || []).filter((relation) => relation && relation.id !== other);
    }
  }
}

function removeSketchRelation(id) {
  if (!selectedSketch) return;
  const list = selectedSketch.relations || [];
  if (!list.some((relation) => relation && relation.id === id)) return;
  historyNote();
  selectedSketch.relations = list.filter((relation) => relation && relation.id !== id);
  releaseSplineArmRelation(selectedSketch, id);
  refreshSketchAfterRelation();
}

function segmentIsAxisLocked(sketch, p, q) {
  return (sketch.relations || []).some((relation) => (
    relation
    && relation.type === "line"
    && (relation.axis === "x" || relation.axis === "y")
    && ((relation.point === p && relation.through === q) || (relation.point === q && relation.through === p))
  ));
}

function moveSketchAngle(sketch, relation) {
  const at = (id) => sketchEndpoint(sketch, id);
  const local = (id) => id !== ORIGIN_KEY && !!(sketchPointById(sketch, id) || imageAnchorOf(sketch, id));
  const shared = sharedAnglePoint(relation);
  const lockA = segmentIsAxisLocked(sketch, relation.a, relation.b);
  const lockB = segmentIsAxisLocked(sketch, relation.c, relation.d);
  const free = (id) => {
    if (!local(id) || id === shared) return false;
    if ((id === relation.a || id === relation.b) && lockA) return false;
    if ((id === relation.c || id === relation.d) && lockB) return false;
    return true;
  };
  let moves = angleCorrection(relation, at, angleTarget(relation), free);
  if (!moves.length) moves = angleCorrection(relation, at, angleTarget(relation), local);
  const moved = new Set();
  for (const step of moves) {
    moved.add(step.id);
    if (shiftImageAnchor(sketch, step.id, step.at[0], step.at[1])) continue;
    const point = sketchPointById(sketch, step.id);
    if (!point || !point.at) continue;
    point.at[0] = step.at[0];
    point.at[1] = step.at[1];
  }
  const preferred = new Map();
  const held = new Map();
  for (const point of sketch.points || []) {
    if (!point || !point.at || !point.id || !pointHasRelation(sketch, point.id)) continue;
    if (moved.has(point.id)) preferred.set(point.id, [point.at[0], point.at[1]]);
    else held.set(point.id, [point.at[0], point.at[1]]);
  }
  for (const id of moved) {
    if (preferred.has(id)) continue;
    const placed = sketchEndpoint(sketch, id);
    if (placed) preferred.set(id, [placed[0], placed[1]]);
  }
  solveSketchDistances(sketch, preferred, held);
}

function askSketchAngle(current, relation) {
  return askDimension("Angle", shownDimension("angle", relation, current), "angle", current);
}

// Zero is the parallel constraint. Any other angle drops that flag.
function storeAngleValue(relation, value) {
  relation.value = value;
  delete relation.perpendicular;
  if (value === 0) relation.parallel = true;
  else delete relation.parallel;
}

async function setSketchAngle(a, b, c, d) {
  if (!selectedSketch || !angleRefsDistinct(a, b, c, d)) return;
  const at = (id) => sketchEndpoint(selectedSketch, id);
  const ends = orientAngleEnds(a, b, c, d, at);
  const existing = findSketchAngle(selectedSketch, ends[0], ends[1], ends[2], ends[3]);
  if (existing) {
    editSketchAngle(existing.id);
    return;
  }
  const measured = measureSketchAngle(selectedSketch, ends[0], ends[1], ends[2], ends[3]);
  const result = await askSketchAngle(measured);
  if (result == null) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = {
    id: newId(),
    type: "angle",
    a: ends[0],
    b: ends[1],
    c: ends[2],
    d: ends[3],
    value: measured,
  };
  assignDimensionBinding(relation, result, "angle");
  selectedSketch.relations.push(relation);
  moveSketchAngle(selectedSketch, relation);
  refreshSketchAfterRelation();
  if (result.create) rebuildTree();
}

async function editSketchAngle(id) {
  if (!selectedSketch) return;
  const relation = sketchRelationById(selectedSketch, id);
  if (!relation || relation.type !== "angle") return;
  const result = await askSketchAngle(angleTarget(relation), relation);
  if (result == null) return;
  historyNote();
  assignDimensionBinding(relation, result, "angle");
  moveSketchAngle(selectedSketch, relation);
  refreshSketchAfterRelation();
  if (result.create) rebuildTree();
}

function setSketchParallel(a, b, c, d) {
  if (!selectedSketch || !angleRefsDistinct(a, b, c, d)) return;
  const at = (id) => sketchEndpoint(selectedSketch, id);
  const ends = orientAngleEnds(a, b, c, d, at);
  const existing = findSketchAngle(selectedSketch, ends[0], ends[1], ends[2], ends[3]);
  if (existing && existing.parallel) {
    removeSketchRelation(existing.id);
    return;
  }
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  let relation = existing;
  if (!relation) {
    relation = {
      id: newId(),
      type: "angle",
      a: ends[0],
      b: ends[1],
      c: ends[2],
      d: ends[3],
      value: 0,
      parallel: true,
    };
    selectedSketch.relations.push(relation);
  } else {
    relation.value = 0;
    relation.parallel = true;
    delete relation.perpendicular;
  }
  moveSketchAngle(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function setSketchPerpendicular(a, b, c, d) {
  if (!selectedSketch || !angleRefsDistinct(a, b, c, d)) return;
  const at = (id) => sketchEndpoint(selectedSketch, id);
  const ends = orientAngleEnds(a, b, c, d, at);
  const existing = findSketchAngle(selectedSketch, ends[0], ends[1], ends[2], ends[3]);
  if (existing && existing.perpendicular) {
    removeSketchRelation(existing.id);
    return;
  }
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  let relation = existing;
  if (!relation) {
    relation = {
      id: newId(),
      type: "angle",
      a: ends[0],
      b: ends[1],
      c: ends[2],
      d: ends[3],
      value: Math.PI / 2,
      perpendicular: true,
    };
    selectedSketch.relations.push(relation);
  } else {
    relation.value = Math.PI / 2;
    relation.perpendicular = true;
    delete relation.parallel;
  }
  moveSketchAngle(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function angleHasDriver(a, b, c, d) {
  return [a, b, c, d].some((id) => (
    id !== ORIGIN_KEY && (sketchPointById(selectedSketch, id) || imageAnchorOf(selectedSketch, id))
  ));
}

function appendAngleChoice(a, b, c, d) {
  if (!selectedSketch || !angleRefsDistinct(a, b, c, d)) return;
  if (![a, b, c, d].every((id) => sketchEndpoint(selectedSketch, id))) return;
  if (!angleHasDriver(a, b, c, d)) return;
  const at = (id) => sketchEndpoint(selectedSketch, id);
  const ends = orientAngleEnds(a, b, c, d, at);
  const existing = findSketchAngle(selectedSketch, ends[0], ends[1], ends[2], ends[3]);
  if (existing && existing.perpendicular) {
    menu.append(menuItem("Remove perpendicular", () => removeSketchRelation(existing.id), "danger"));
    menu.append(menuItem("Parallel", () => setSketchParallel(existing.a, existing.b, existing.c, existing.d)));
    return;
  }
  if (existing && existing.parallel) {
    menu.append(menuItem("Edit angle", () => editSketchAngle(existing.id)));
    menu.append(menuItem("Remove parallel", () => removeSketchRelation(existing.id), "danger"));
    menu.append(menuItem("Perpendicular", () => setSketchPerpendicular(existing.a, existing.b, existing.c, existing.d)));
    return;
  }
  if (existing) {
    menu.append(menuItem("Edit angle", () => editSketchAngle(existing.id)));
    menu.append(menuItem("Remove angle", () => removeSketchRelation(existing.id), "danger"));
    menu.append(menuItem("Perpendicular", () => setSketchPerpendicular(existing.a, existing.b, existing.c, existing.d)));
    menu.append(menuItem("Parallel", () => setSketchParallel(existing.a, existing.b, existing.c, existing.d)));
    return;
  }
  menu.append(menuItem("Angle", () => setSketchAngle(ends[0], ends[1], ends[2], ends[3])));
  menu.append(menuItem("Perpendicular", () => setSketchPerpendicular(ends[0], ends[1], ends[2], ends[3])));
  menu.append(menuItem("Parallel", () => setSketchParallel(ends[0], ends[1], ends[2], ends[3])));
}

function moveSketchPointTo(sketch, id, at) {
  if (!at || !Number.isFinite(at[0]) || !Number.isFinite(at[1])) return false;
  if (shiftImageAnchor(sketch, id, at[0], at[1])) return true;
  const point = sketchPointById(sketch, id);
  if (!point || !point.at) return false;
  point.at[0] = at[0];
  point.at[1] = at[1];
  return true;
}

// Moving one rim of an arc changes the radius. The other rim has to follow
// or the radius relation pulls the edit back.
function matchCoRadius(sketch, movedId) {
  const moved = [];
  for (const relation of sketch.relations || []) {
    if (!relation || relation.type !== "radius") continue;
    let rimId = null;
    let otherId = null;
    if (relation.start === movedId) {
      rimId = movedId;
      otherId = relation.end;
    } else if (relation.end === movedId) {
      rimId = movedId;
      otherId = relation.start;
    } else if (relation.center === movedId) {
      rimId = relation.start;
      otherId = relation.end;
    } else continue;
    const center = sketchEndpoint(sketch, relation.center);
    const rim = sketchEndpoint(sketch, rimId);
    const other = sketchEndpoint(sketch, otherId);
    if (!center || !rim || !other) continue;
    const next = pointOnCircle(center, rim, other);
    if (next && moveSketchPointTo(sketch, otherId, next)) moved.push(otherId);
  }
  return moved;
}

function solveMovedSketch(sketch, movedIds) {
  const moved = new Set(movedIds || []);
  const preferred = new Map();
  for (const id of moved) {
    const at = sketchEndpoint(sketch, id);
    if (at) preferred.set(id, [at[0], at[1]]);
  }
  const held = new Map();
  for (const point of sketch.points || []) {
    if (!point || !point.at || !point.id || moved.has(point.id)) continue;
    if (!pointHasRelation(sketch, point.id)) continue;
    held.set(point.id, [point.at[0], point.at[1]]);
  }
  solveSketchDistances(sketch, preferred, held);
}

function placeSegmentEnd(sketch, mover, anchor, length) {
  const origin = sketchEndpoint(sketch, anchor);
  const at = sketchEndpoint(sketch, mover);
  if (!origin || !at) return [];
  if (!moveSketchPointTo(sketch, mover, pointAtDistance(origin, at, length))) return [];
  return [mover, ...matchCoRadius(sketch, mover)];
}

function moveSketchEqual(sketch, relation) {
  const local = (id) => localSketchRef(sketch, id);
  const shared = new Set([relation.a, relation.b]);
  const lab = measureSketchDistance(sketch, relation.a, relation.b);
  const lcd = measureSketchDistance(sketch, relation.c, relation.d);
  let moved = [];
  if (Math.abs(lab - lcd) > 1e-8) {
    const driveSecond = (local(relation.d) && !shared.has(relation.d)) || (local(relation.c) && !shared.has(relation.c));
    if (driveSecond) {
      if (local(relation.d) && !shared.has(relation.d)) moved = placeSegmentEnd(sketch, relation.d, relation.c, lab);
      else moved = placeSegmentEnd(sketch, relation.c, relation.d, lab);
    } else {
      const other = new Set([relation.c, relation.d]);
      if (local(relation.b) && !other.has(relation.b)) moved = placeSegmentEnd(sketch, relation.b, relation.a, lcd);
      else if (local(relation.a) && !other.has(relation.a)) moved = placeSegmentEnd(sketch, relation.a, relation.b, lcd);
    }
  }
  solveMovedSketch(sketch, moved);
}

function moveSketchMidpoint(sketch, relation) {
  const local = (id) => localSketchRef(sketch, id);
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  const point = sketchEndpoint(sketch, relation.point);
  if (!a || !b || !point) return;
  let moved = [];
  if (local(relation.point)) {
    const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (moveSketchPointTo(sketch, relation.point, mid)) moved = [relation.point, ...matchCoRadius(sketch, relation.point)];
  } else if (local(relation.b)) {
    if (moveSketchPointTo(sketch, relation.b, [2 * point[0] - a[0], 2 * point[1] - a[1]])) {
      moved = [relation.b, ...matchCoRadius(sketch, relation.b)];
    }
  } else if (local(relation.a)) {
    if (moveSketchPointTo(sketch, relation.a, [2 * point[0] - b[0], 2 * point[1] - b[1]])) {
      moved = [relation.a, ...matchCoRadius(sketch, relation.a)];
    }
  }
  solveMovedSketch(sketch, moved);
}

function setSketchEqual(a, b, c, d) {
  if (!selectedSketch || !equalRefsOk(a, b, c, d)) return;
  if (findSketchEqual(selectedSketch, a, b, c, d)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "equal", a, b, c, d };
  selectedSketch.relations.push(relation);
  moveSketchEqual(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function setSketchMidpoint(point, a, b) {
  if (!selectedSketch || !midpointRefsOk(point, a, b)) return;
  if (findSketchMidpoint(selectedSketch, point, a, b)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "midpoint", point, a, b };
  selectedSketch.relations.push(relation);
  moveSketchMidpoint(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function appendEqualChoice(a, b, c, d) {
  if (!selectedSketch || !equalRefsOk(a, b, c, d)) return;
  if (![a, b, c, d].every((id) => sketchEndpoint(selectedSketch, id))) return;
  if (![a, b, c, d].some((id) => localSketchRef(selectedSketch, id))) return;
  const existing = findSketchEqual(selectedSketch, a, b, c, d);
  const shortcut = sameEqualRefs(equalSelection(), a, b, c, d) ? "E" : "";
  if (existing) {
    menu.append(menuItem("Remove equal", () => removeSketchRelation(existing.id), "danger", shortcut));
    return;
  }
  menu.append(menuItem("Equal", () => setSketchEqual(a, b, c, d), null, shortcut));
}

function appendMidpointChoice(point, a, b) {
  if (!selectedSketch || !midpointRefsOk(point, a, b)) return;
  if (![point, a, b].every((id) => sketchEndpoint(selectedSketch, id))) return;
  if (![point, a, b].some((id) => localSketchRef(selectedSketch, id))) return;
  const existing = findSketchMidpoint(selectedSketch, point, a, b);
  if (existing) {
    menu.append(menuItem("Remove midpoint", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Midpoint", () => setSketchMidpoint(point, a, b)));
}

function findSketchFixed(sketch, pointId) {
  return (sketch.relations || []).find((relation) => (
    relation && relation.type === "fixed" && relation.point === pointId
  )) || null;
}

function fixedTargets(ids) {
  const seen = new Set();
  const points = [];
  for (const id of ids || []) {
    if (!id || seen.has(id)) continue;
    const point = sketchPointById(selectedSketch, id);
    if (!point || !point.at || point.imageId) continue;
    seen.add(id);
    points.push(point);
  }
  return points;
}

function setSketchFixed(ids) {
  const points = fixedTargets(ids).filter((point) => !findSketchFixed(selectedSketch, point.id));
  if (!selectedSketch || !points.length) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  for (const point of points) {
    selectedSketch.relations.push({
      id: newId(),
      type: "fixed",
      point: point.id,
      at: [point.at[0], point.at[1]],
    });
  }
  solveSketchDistances(selectedSketch);
  refreshSketchAfterRelation();
}

function removeSketchFixed(ids) {
  if (!selectedSketch) return;
  const drop = new Set(fixedTargets(ids).map((point) => point.id));
  const list = selectedSketch.relations || [];
  if (!list.some((relation) => relation && relation.type === "fixed" && drop.has(relation.point))) return;
  historyNote();
  selectedSketch.relations = list.filter((relation) => (
    !relation || relation.type !== "fixed" || !drop.has(relation.point)
  ));
  refreshSketchAfterRelation();
}

function appendFixedChoice(ids) {
  const points = fixedTargets(ids);
  if (!points.length || !selectedSketch) return;
  const locked = points.filter((point) => findSketchFixed(selectedSketch, point.id));
  const pointIds = points.map((point) => point.id);
  if (locked.length === points.length) {
    menu.append(menuItem("Remove fix", () => removeSketchFixed(pointIds), "danger"));
    return;
  }
  menu.append(menuItem("Fix", () => setSketchFixed(pointIds)));
  if (locked.length) {
    menu.append(menuItem("Remove fix", () => removeSketchFixed(locked.map((point) => point.id)), "danger"));
  }
}

function findSketchConcentric(sketch, a, b) {
  const key = angleSegmentKey(a, b);
  return (sketch.relations || []).find((relation) => (
    relation && relation.type === "concentric" && angleSegmentKey(relation.a, relation.b) === key
  )) || null;
}

function findSketchLineTangent(sketch, a, b, center, rim) {
  const line = angleSegmentKey(a, b);
  return (sketch.relations || []).find((relation) => (
    relation
    && relation.type === "tangent"
    && relation.line
    && angleSegmentKey(relation.a, relation.b) === line
    && relation.c === center
    && relation.d === rim
  )) || null;
}

function findSketchCircleTangent(sketch, a, b, c, d) {
  const left = `${a}\0${b}`;
  const right = `${c}\0${d}`;
  return (sketch.relations || []).find((relation) => {
    if (!relation || relation.type !== "tangent" || relation.line) return false;
    const first = `${relation.a}\0${relation.b}`;
    const second = `${relation.c}\0${relation.d}`;
    return (first === left && second === right) || (first === right && second === left);
  }) || null;
}

function findSketchNormal(sketch, a, b, center) {
  const line = angleSegmentKey(a, b);
  return (sketch.relations || []).find((relation) => (
    relation
    && relation.type === "normal"
    && relation.center === center
    && angleSegmentKey(relation.a, relation.b) === line
  )) || null;
}

function moveSketchConcentric(sketch, relation) {
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  if (!a || !b) return;
  let moved = [];
  if (localSketchRef(sketch, relation.b)) moved = translateCircle(sketch, relation.b, a, new Set([relation.a]));
  else if (localSketchRef(sketch, relation.a)) moved = translateCircle(sketch, relation.a, b, new Set([relation.b]));
  solveMovedSketch(sketch, moved);
}

function moveSketchLineTangent(sketch, relation) {
  const A = sketchEndpoint(sketch, relation.a);
  const B = sketchEndpoint(sketch, relation.b);
  const C = sketchEndpoint(sketch, relation.c);
  const S = sketchEndpoint(sketch, relation.d);
  if (!A || !B || !C || !S) return;
  const info = lineGap(C, A, B);
  if (!info) return;
  const radius = Math.hypot(S[0] - C[0], S[1] - C[1]);
  let moved = [];
  if (!(radius > 1e-8)) {
    solveMovedSketch(sketch, moved);
    return;
  }
  const sigma = Math.abs(info.gap) < 1e-8 ? 1 : Math.sign(info.gap);
  const error = info.gap - sigma * radius;
  if (localSketchRef(sketch, relation.c)) {
    moved = translateCircle(sketch, relation.c, [C[0] - info.nx * error, C[1] - info.ny * error], new Set([relation.a, relation.b]));
  } else if (localSketchRef(sketch, relation.a) && localSketchRef(sketch, relation.b)) {
    if (moveSketchPointTo(sketch, relation.a, [A[0] + info.nx * error, A[1] + info.ny * error])) moved.push(relation.a);
    if (moveSketchPointTo(sketch, relation.b, [B[0] + info.nx * error, B[1] + info.ny * error])) moved.push(relation.b);
  } else if (localSketchRef(sketch, relation.d)) {
    const next = pointAtDistance(C, S, Math.abs(info.gap));
    if (moveSketchPointTo(sketch, relation.d, next)) moved = [relation.d, ...matchCoRadius(sketch, relation.d)];
  }
  solveMovedSketch(sketch, moved);
}

function moveSketchCircleTangent(sketch, relation) {
  const C1 = sketchEndpoint(sketch, relation.a);
  const S1 = sketchEndpoint(sketch, relation.b);
  const C2 = sketchEndpoint(sketch, relation.c);
  const S2 = sketchEndpoint(sketch, relation.d);
  if (!C1 || !S1 || !C2 || !S2) return;
  const r1 = Math.hypot(S1[0] - C1[0], S1[1] - C1[1]);
  const r2 = Math.hypot(S2[0] - C2[0], S2[1] - C2[1]);
  if (r1 < 1e-8 || r2 < 1e-8) return;
  const target = circleTangentTarget(r1, r2, relation.internal);
  let moved = [];
  if (localSketchRef(sketch, relation.c)) {
    moved = translateCircle(sketch, relation.c, pointAtDistance(C1, C2, target), new Set([relation.a, relation.b]));
  } else if (localSketchRef(sketch, relation.a)) {
    moved = translateCircle(sketch, relation.a, pointAtDistance(C2, C1, target), new Set([relation.c, relation.d]));
  }
  solveMovedSketch(sketch, moved);
}

function moveSketchNormal(sketch, relation) {
  const A = sketchEndpoint(sketch, relation.a);
  const B = sketchEndpoint(sketch, relation.b);
  const C = sketchEndpoint(sketch, relation.center);
  if (!A || !B || !C) return;
  const info = lineGap(C, A, B);
  if (!info) return;
  let moved = [];
  if (localSketchRef(sketch, relation.center)) {
    moved = translateCircle(sketch, relation.center, [C[0] - info.nx * info.gap, C[1] - info.ny * info.gap], new Set([relation.a, relation.b]));
  } else if (localSketchRef(sketch, relation.a) && localSketchRef(sketch, relation.b)) {
    if (moveSketchPointTo(sketch, relation.a, [A[0] + info.nx * info.gap, A[1] + info.ny * info.gap])) moved.push(relation.a);
    if (moveSketchPointTo(sketch, relation.b, [B[0] + info.nx * info.gap, B[1] + info.ny * info.gap])) moved.push(relation.b);
  }
  solveMovedSketch(sketch, moved);
}

function curveRefsReady(ids) {
  if (!selectedSketch || !ids.every((id) => sketchEndpoint(selectedSketch, id))) return false;
  return ids.some((id) => localSketchRef(selectedSketch, id));
}

function setSketchConcentric(a, b) {
  if (!selectedSketch || !concentricRefsOk(a, b)) return;
  if (findSketchConcentric(selectedSketch, a, b)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "concentric", a, b };
  selectedSketch.relations.push(relation);
  moveSketchConcentric(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function setSketchLineTangent(a, b, center, rim) {
  if (!selectedSketch || !lineTangentRefsOk(a, b, center, rim)) return;
  if (findSketchLineTangent(selectedSketch, a, b, center, rim)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "tangent", line: true, a, b, c: center, d: rim };
  selectedSketch.relations.push(relation);
  moveSketchLineTangent(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function setSketchCircleTangent(a, b, c, d) {
  if (!selectedSketch || !circleTangentRefsOk(a, b, c, d)) return;
  if (findSketchCircleTangent(selectedSketch, a, b, c, d)) return;
  const C1 = sketchEndpoint(selectedSketch, a);
  const S1 = sketchEndpoint(selectedSketch, b);
  const C2 = sketchEndpoint(selectedSketch, c);
  const S2 = sketchEndpoint(selectedSketch, d);
  if (!C1 || !S1 || !C2 || !S2) return;
  const r1 = Math.hypot(S1[0] - C1[0], S1[1] - C1[1]);
  const r2 = Math.hypot(S2[0] - C2[0], S2[1] - C2[1]);
  const dist = Math.hypot(C2[0] - C1[0], C2[1] - C1[1]);
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "tangent", a, b, c, d };
  if (tangentWantsInternal(dist, r1, r2)) relation.internal = true;
  selectedSketch.relations.push(relation);
  moveSketchCircleTangent(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function setSketchNormal(a, b, center) {
  if (!selectedSketch || !normalRefsOk(a, b, center)) return;
  if (findSketchNormal(selectedSketch, a, b, center)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "normal", a, b, center };
  selectedSketch.relations.push(relation);
  moveSketchNormal(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function moveSketchCollinear(sketch, relation) {
  const at = (id) => sketchEndpoint(sketch, id);
  const host = collinearHost(relation, at);
  if (!host) return;
  const A = at(host.through);
  const B = at(host.toward);
  if (!A || !B) return;
  const guests = host.guests.filter((id, index) => id && host.guests.indexOf(id) === index && id !== host.through && id !== host.toward);
  const moved = [];
  const local = (id) => localSketchRef(sketch, id);
  const shared = guests.length === 1 ? guests[0] : null;
  const guestPts = guests.map((id) => at(id));
  if (guestPts.some((point) => !point)) return;
  const u = [B[0] - A[0], B[1] - A[1]];
  if (shared && local(shared) && guestPts[0]) {
    const pivotId = host.guests.find((id) => id === host.through || id === host.toward);
    const pivot = pivotId && at(pivotId);
    const end = guestPts[0];
    if (pivot) {
      const v = [end[0] - pivot[0], end[1] - pivot[1]];
      const delta = parallelDelta(u, v);
      if (Math.abs(delta) > 1e-10) {
        const next = rotateAround(end, pivot, delta);
        if (moveSketchPointTo(sketch, shared, next)) moved.push(shared, ...matchCoRadius(sketch, shared));
      }
    }
  } else if (guests.length === 2 && guests.every(local) && guestPts[0] && guestPts[1]) {
    const P = guestPts[0];
    const Q = guestPts[1];
    const v = [Q[0] - P[0], Q[1] - P[1]];
    const delta = parallelDelta(u, v);
    let P2 = P;
    let Q2 = Q;
    if (Math.abs(delta) > 1e-10) {
      const mid = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2];
      P2 = rotateAround(P, mid, delta);
      Q2 = rotateAround(Q, mid, delta);
    }
    const info = lineGap(P2, A, B);
    if (info) {
      P2 = [P2[0] - info.nx * info.gap, P2[1] - info.ny * info.gap];
      Q2 = [Q2[0] - info.nx * info.gap, Q2[1] - info.ny * info.gap];
    }
    if (moveSketchPointTo(sketch, guests[0], P2)) moved.push(guests[0], ...matchCoRadius(sketch, guests[0]));
    if (moveSketchPointTo(sketch, guests[1], Q2)) moved.push(guests[1], ...matchCoRadius(sketch, guests[1]));
  } else if (local(host.through) && local(host.toward)) {
    const C = at(host.guests[0]);
    const D = at(host.guests[1]);
    if (C && D) {
      const v = [D[0] - C[0], D[1] - C[1]];
      const delta = parallelDelta(v, u);
      let A2 = A;
      let B2 = B;
      if (Math.abs(delta) > 1e-10) {
        const mid = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
        A2 = rotateAround(A, mid, delta);
        B2 = rotateAround(B, mid, delta);
      }
      const info = lineGap(A2, C, D);
      if (info) {
        A2 = [A2[0] - info.nx * info.gap, A2[1] - info.ny * info.gap];
        B2 = [B2[0] - info.nx * info.gap, B2[1] - info.ny * info.gap];
      }
      if (moveSketchPointTo(sketch, host.through, A2)) moved.push(host.through, ...matchCoRadius(sketch, host.through));
      if (moveSketchPointTo(sketch, host.toward, B2)) moved.push(host.toward, ...matchCoRadius(sketch, host.toward));
    }
  }
  solveMovedSketch(sketch, moved);
}

function setSketchCollinear(a, b, c, d) {
  if (!selectedSketch || !collinearRefsOk(a, b, c, d)) return;
  if (findSketchCollinear(selectedSketch, a, b, c, d)) return;
  historyNote();
  if (!selectedSketch.relations) selectedSketch.relations = [];
  const relation = { id: newId(), type: "collinear", a, b, c, d };
  selectedSketch.relations.push(relation);
  moveSketchCollinear(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function appendCollinearChoice(a, b, c, d) {
  if (!selectedSketch || !collinearRefsOk(a, b, c, d)) return;
  if (![a, b, c, d].every((id) => sketchEndpoint(selectedSketch, id))) return;
  if (![a, b, c, d].some((id) => localSketchRef(selectedSketch, id))) return;
  const existing = findSketchCollinear(selectedSketch, a, b, c, d);
  if (existing) {
    menu.append(menuItem("Remove collinear", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Collinear", () => setSketchCollinear(a, b, c, d)));
}

function setTangentSide(id, internal) {
  if (!selectedSketch) return;
  const relation = sketchRelationById(selectedSketch, id);
  if (!relation || relation.type !== "tangent" || relation.line) return;
  if (!!relation.internal === !!internal) return;
  historyNote();
  if (internal) relation.internal = true;
  else delete relation.internal;
  moveSketchCircleTangent(selectedSketch, relation);
  refreshSketchAfterRelation();
}

function appendConcentricChoice(a, b) {
  if (!concentricRefsOk(a, b) || !curveRefsReady([a, b])) return;
  const existing = findSketchConcentric(selectedSketch, a, b);
  if (existing) {
    menu.append(menuItem("Remove concentric", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Concentric", () => setSketchConcentric(a, b)));
}

function appendLineTangentChoice(a, b, center, rim) {
  if (!lineTangentRefsOk(a, b, center, rim) || !curveRefsReady([a, b, center, rim])) return;
  const existing = findSketchLineTangent(selectedSketch, a, b, center, rim);
  if (existing) {
    menu.append(menuItem("Remove tangent", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Tangent", () => setSketchLineTangent(a, b, center, rim)));
}

function appendCircleTangentChoice(a, b, c, d) {
  if (!circleTangentRefsOk(a, b, c, d) || !curveRefsReady([a, b, c, d])) return;
  const existing = findSketchCircleTangent(selectedSketch, a, b, c, d);
  if (existing) {
    menu.append(menuItem("Remove tangent", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Tangent", () => setSketchCircleTangent(a, b, c, d)));
}

function appendNormalChoice(a, b, center) {
  if (!normalRefsOk(a, b, center) || !curveRefsReady([a, b, center])) return;
  const existing = findSketchNormal(selectedSketch, a, b, center);
  if (existing) {
    menu.append(menuItem("Remove normal", () => removeSketchRelation(existing.id), "danger"));
    return;
  }
  menu.append(menuItem("Normal", () => setSketchNormal(a, b, center)));
}

function onRelationPointerDown(event) {
  if (event.button !== 0) return;
  event.preventDefault();
  event.stopPropagation();
}

function onRelationClick(event) {
  event.preventDefault();
  event.stopPropagation();
  const relation = selectedSketch && sketchRelationById(selectedSketch, event.currentTarget.dataset.relationId);
  if (!relation) return;
  if (relation.type === "distance") editSketchDistance(relation.id);
  else if (relation.type === "angle" && !relation.perpendicular) editSketchAngle(relation.id);
}

function syncSketchRelations() {
  const group = designSketch && designSketch.querySelector(".relations");
  if (!group) return;
  group.replaceChildren();
  if (!sketchEditActive()) return;
  for (const relation of selectedSketch.relations || []) {
    if (!relation) continue;
    if (relation.type === "radius") {
      if (!radiusCoincidentEnd(selectedSketch, relation)) continue;
    } else if (
      relation.type !== "distance"
      && relation.type !== "line"
      && relation.type !== "angle"
      && relation.type !== "equal"
      && relation.type !== "midpoint"
      && relation.type !== "concentric"
      && relation.type !== "tangent"
      && relation.type !== "normal"
      && relation.type !== "collinear"
      && relation.type !== "fixed"
    ) continue;
    const label = svgEl("text");
    label.setAttribute("class", "relation-label");
    label.dataset.relationId = relation.id;
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("dominant-baseline", "central");
    label.addEventListener("pointerdown", onRelationPointerDown);
    if (relation.type === "distance") label.addEventListener("click", onRelationClick);
    if (relation.type === "angle" && !relation.perpendicular) label.addEventListener("click", onRelationClick);
    group.append(label);
  }
}

function layoutSketchRelations() {
  const group = designSketch && designSketch.querySelector(".relations");
  if (!group || !selectedSketch) return;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const axis = selectedSketch.plane;
  for (const el of group.children) {
    const relation = sketchRelationById(selectedSketch, el.dataset.relationId);
    if (!relation) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    if (relation.type === "line") {
      const partner = axisPartner(selectedSketch, relation);
      if (partner && relation.axis === "x") {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      const ends = lineRelationEnds(selectedSketch, relation);
      if (!ends) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      const pa = projectPlanePoint(axis, ends[0][0], ends[0][1], width, height);
      const pb = projectPlanePoint(axis, ends[1][0], ends[1][1], width, height);
      if (!pa || !pb) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", ((pa.x + pb.x) / 2).toFixed(2));
      el.setAttribute("y", ((pa.y + pb.y) / 2 - 12).toFixed(2));
      el.textContent = relation.axis === "y" ? (partner ? "C" : "H") : relation.axis === "x" ? "V" : "C";
      continue;
    }
    if (relation.type === "radius") {
      const guestId = radiusCoincidentEnd(selectedSketch, relation);
      const guest = guestId && sketchEndpoint(selectedSketch, guestId);
      const center = guest && sketchEndpoint(selectedSketch, relation.center);
      const pg = guest && projectPlanePoint(axis, guest[0], guest[1], width, height);
      const pc = center && projectPlanePoint(axis, center[0], center[1], width, height);
      if (!pg || !pc) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      let nx = pg.x - pc.x;
      let ny = pg.y - pc.y;
      const span = Math.hypot(nx, ny);
      if (span < 1) {
        nx = 0;
        ny = -1;
      } else {
        nx /= span;
        ny /= span;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", (pg.x + nx * 14).toFixed(2));
      el.setAttribute("y", (pg.y + ny * 14).toFixed(2));
      el.textContent = "C";
      continue;
    }
    if (relation.type === "angle") {
      const place = angleLabelScreen(selectedSketch, relation, axis, width, height);
      if (!place) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", place.x.toFixed(2));
      el.setAttribute("y", place.y.toFixed(2));
      paintRelationText(el, relation);
      continue;
    }
    if (relation.type === "equal" || relation.type === "midpoint") {
      const place = relation.type === "equal"
        ? equalLabelScreen(selectedSketch, relation, axis, width, height)
        : midpointLabelScreen(selectedSketch, relation, axis, width, height);
      if (!place) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", place.x.toFixed(2));
      el.setAttribute("y", place.y.toFixed(2));
      el.textContent = relation.type === "equal" ? "=" : "M";
      continue;
    }
    if (relation.type === "concentric" || relation.type === "tangent" || relation.type === "normal" || relation.type === "collinear") {
      const place = relation.type === "concentric"
        ? concentricLabelScreen(selectedSketch, relation, axis, width, height)
        : relation.type === "tangent"
          ? tangentLabelScreen(selectedSketch, relation, axis, width, height)
          : relation.type === "normal"
            ? normalLabelScreen(selectedSketch, relation, axis, width, height)
            : collinearLabelScreen(selectedSketch, relation, axis, width, height);
      if (!place) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", place.x.toFixed(2));
      el.setAttribute("y", place.y.toFixed(2));
      el.textContent = relation.type === "concentric" ? "◎" : relation.type === "tangent" ? "T" : relation.type === "normal" ? "N" : "L";
      continue;
    }
    if (relation.type === "fixed") {
      const place = fixedLabelScreen(selectedSketch, relation, axis, width, height);
      if (!place) {
        el.setAttribute("visibility", "hidden");
        continue;
      }
      el.setAttribute("visibility", "visible");
      el.setAttribute("x", place.x.toFixed(2));
      el.setAttribute("y", place.y.toFixed(2));
      el.textContent = "F";
      continue;
    }
    const a = sketchEndpoint(selectedSketch, relation.a);
    const b = sketchEndpoint(selectedSketch, relation.b);
    const pa = a && projectPlanePoint(axis, a[0], a[1], width, height);
    const pb = b && projectPlanePoint(axis, b[0], b[1], width, height);
    if (!pa || !pb) {
      el.setAttribute("visibility", "hidden");
      continue;
    }
    el.setAttribute("visibility", "visible");
    const mx = (pa.x + pb.x) / 2;
    const my = (pa.y + pb.y) / 2;
    let nx = pa.y - pb.y;
    let ny = pb.x - pa.x;
    const span = Math.hypot(nx, ny);
    if (span < 1) {
      nx = 0;
      ny = -1;
    } else {
      nx /= span;
      ny /= span;
    }
    el.setAttribute("x", (mx + nx * 14).toFixed(2));
    el.setAttribute("y", (my + ny * 14).toFixed(2));
    paintRelationText(el, relation);
  }
}

function paintRelationText(el, relation) {
  const variable = relation && !relation.perpendicular && variableById(relation.variable);
  const named = !!(variable && (relation.type === "distance" || relation.type === "angle"));
  const expressed = !!(relation && relation.expression && (relation.type === "distance" || relation.type === "angle"));
  if (named) el.textContent = shownGlobal(variable.name);
  else if (expressed) el.textContent = relation.type === "angle" ? `${relation.expression}°` : relation.expression;
  else if (relation.type === "angle") {
    el.textContent = relation.perpendicular ? "⊥" : relation.parallel ? "0°" : formatSketchAngle(relation.value);
  } else el.textContent = formatSketchDistance(relation.value);
  if (!named && !expressed) return;
  const title = svgEl("title");
  title.textContent = relation.type === "angle"
    ? formatSketchAngle(angleTarget(relation))
    : formatSketchDistance(relation.value);
  el.append(title);
}

function angleLabelScreen(sketch, relation, axis, width, height) {
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  const c = sketchEndpoint(sketch, relation.c);
  const d = sketchEndpoint(sketch, relation.d);
  if (!a || !b || !c || !d) return null;
  const u = [b[0] - a[0], b[1] - a[1]];
  const v = [d[0] - c[0], d[1] - c[1]];
  const lu = Math.hypot(u[0], u[1]);
  const lv = Math.hypot(v[0], v[1]);
  if (lu < 1e-8 || lv < 1e-8) return null;
  const bisect = (left, right) => {
    const ll = Math.hypot(left[0], left[1]);
    const lr = Math.hypot(right[0], right[1]);
    if (ll < 1e-8 || lr < 1e-8) return [0, 1];
    const sx = left[0] / ll + right[0] / lr;
    const sy = left[1] / ll + right[1] / lr;
    const len = Math.hypot(sx, sy);
    if (len < 1e-6) return [-left[1] / ll, left[0] / ll];
    return [sx / len, sy / len];
  };
  const shared = sharedAnglePoint(relation);
  let origin = null;
  let dir = null;
  if (shared) {
    origin = sketchEndpoint(sketch, shared);
    const away = (p, q, atP, atQ) => (
      p === shared
        ? [atQ[0] - atP[0], atQ[1] - atP[1]]
        : [atP[0] - atQ[0], atP[1] - atQ[1]]
    );
    dir = bisect(away(relation.a, relation.b, a, b), away(relation.c, relation.d, c, d));
  } else {
    // Lines that do not meet. Their intersection runs off the sketch when
    // the angle is small, so the label sits at the average of the midpoints.
    origin = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
    const dot = u[0] * v[0] + u[1] * v[1];
    const right = dot < 0 ? [-v[0], -v[1]] : v;
    dir = bisect(u, right);
  }
  if (!origin || !dir) return null;
  const po = projectPlanePoint(axis, origin[0], origin[1], width, height);
  const tip = projectPlanePoint(axis, origin[0] + dir[0], origin[1] + dir[1], width, height);
  if (!po || !tip) return null;
  let nx = tip.x - po.x;
  let ny = tip.y - po.y;
  const span = Math.hypot(nx, ny);
  if (span < 1) {
    nx = 0;
    ny = -1;
  } else {
    nx /= span;
    ny /= span;
  }
  return { x: po.x + nx * 18, y: po.y + ny * 18 };
}

function offsetLabelScreen(axis, origin, dir, width, height, gap) {
  const po = projectPlanePoint(axis, origin[0], origin[1], width, height);
  const tip = projectPlanePoint(axis, origin[0] + dir[0], origin[1] + dir[1], width, height);
  if (!po || !tip) return null;
  let nx = tip.x - po.x;
  let ny = tip.y - po.y;
  const span = Math.hypot(nx, ny);
  if (span < 1) {
    nx = 0;
    ny = -1;
  } else {
    nx /= span;
    ny /= span;
  }
  return { x: po.x + nx * gap, y: po.y + ny * gap };
}

function collinearLabelScreen(sketch, relation, axis, width, height) {
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  const c = sketchEndpoint(sketch, relation.c);
  const d = sketchEndpoint(sketch, relation.d);
  if (!a || !b || !c || !d) return null;
  const origin = [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
  const host = collinearHost(relation, (id) => sketchEndpoint(sketch, id));
  const through = host && sketchEndpoint(sketch, host.through);
  const toward = host && sketchEndpoint(sketch, host.toward);
  let dx = through && toward ? toward[0] - through[0] : 1;
  let dy = through && toward ? toward[1] - through[1] : 0;
  const len = Math.hypot(dx, dy);
  const dir = len < 1e-6 ? [0, 1] : [-dy / len, dx / len];
  return offsetLabelScreen(axis, origin, dir, width, height, 14);
}

function equalLabelScreen(sketch, relation, axis, width, height) {
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  const c = sketchEndpoint(sketch, relation.c);
  const d = sketchEndpoint(sketch, relation.d);
  if (!a || !b || !c || !d) return null;
  const left = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const right = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2];
  const origin = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
  let dx = right[0] - left[0];
  let dy = right[1] - left[1];
  const len = Math.hypot(dx, dy);
  const dir = len < 1e-6 ? [0, 1] : [-dy / len, dx / len];
  return offsetLabelScreen(axis, origin, dir, width, height, 14);
}

function concentricLabelScreen(sketch, relation, axis, width, height) {
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  if (!a || !b) return null;
  return offsetLabelScreen(axis, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [0, 1], width, height, 16);
}

function tangentLabelScreen(sketch, relation, axis, width, height) {
  if (relation.line) {
    const A = sketchEndpoint(sketch, relation.a);
    const B = sketchEndpoint(sketch, relation.b);
    const C = sketchEndpoint(sketch, relation.c);
    if (!A || !B || !C) return null;
    const info = lineGap(C, A, B);
    if (!info) return null;
    const foot = [C[0] - info.nx * info.gap, C[1] - info.ny * info.gap];
    const away = [foot[0] - C[0], foot[1] - C[1]];
    const dir = away[0] * away[0] + away[1] * away[1] > 1e-8 ? away : [info.nx, info.ny];
    return offsetLabelScreen(axis, foot, dir, width, height, 14);
  }
  const C1 = sketchEndpoint(sketch, relation.a);
  const S1 = sketchEndpoint(sketch, relation.b);
  const C2 = sketchEndpoint(sketch, relation.c);
  const S2 = sketchEndpoint(sketch, relation.d);
  if (!C1 || !S1 || !C2 || !S2) return null;
  const r1 = Math.hypot(S1[0] - C1[0], S1[1] - C1[1]);
  const r2 = Math.hypot(S2[0] - C2[0], S2[1] - C2[1]);
  const sign = !relation.internal || r1 >= r2 ? 1 : -1;
  const dx = C2[0] - C1[0];
  const dy = C2[1] - C1[1];
  const dist = Math.hypot(dx, dy);
  const ux = dist < 1e-8 ? 1 : dx / dist;
  const uy = dist < 1e-8 ? 0 : dy / dist;
  const contact = [C1[0] + ux * sign * r1, C1[1] + uy * sign * r1];
  return offsetLabelScreen(axis, contact, [uy, -ux], width, height, 14);
}

function normalLabelScreen(sketch, relation, axis, width, height) {
  const A = sketchEndpoint(sketch, relation.a);
  const B = sketchEndpoint(sketch, relation.b);
  const C = sketchEndpoint(sketch, relation.center);
  if (!A || !B || !C) return null;
  const info = lineGap(C, A, B);
  if (!info) return null;
  const foot = [C[0] - info.nx * info.gap, C[1] - info.ny * info.gap];
  return offsetLabelScreen(axis, foot, [B[0] - A[0], B[1] - A[1]], width, height, 16);
}

function fixedLabelScreen(sketch, relation, axis, width, height) {
  const point = sketchEndpoint(sketch, relation.point);
  if (!point) return null;
  return offsetLabelScreen(axis, point, [0, 1], width, height, 14);
}

function midpointLabelScreen(sketch, relation, axis, width, height) {
  const point = sketchEndpoint(sketch, relation.point);
  const a = sketchEndpoint(sketch, relation.a);
  const b = sketchEndpoint(sketch, relation.b);
  if (!point || !a || !b) return null;
  let dx = b[0] - a[0];
  let dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  const dir = len < 1e-6 ? [0, 1] : [-dy / len, dx / len];
  return offsetLabelScreen(axis, point, dir, width, height, 14);
}

function lineRelationEnds(sketch, relation) {
  const point = sketchEndpoint(sketch, relation.point);
  const through = sketchEndpoint(sketch, relation.through);
  if (!point || !through) return null;
  if (relation.axis === "x" || relation.axis === "y") return [through, point];
  const toward = sketchEndpoint(sketch, relation.toward);
  if (!toward) return null;
  const dx = toward[0] - through[0];
  const dy = toward[1] - through[1];
  const len2 = dx * dx + dy * dy;
  if (len2 < 1e-12) return [through, point];
  const proj = (at) => ((at[0] - through[0]) * dx + (at[1] - through[1]) * dy) / len2;
  const t0 = Math.min(0, 1, proj(point));
  const t1 = Math.max(0, 1, proj(point));
  return [
    [through[0] + dx * t0, through[1] + dy * t0],
    [through[0] + dx * t1, through[1] + dy * t1],
  ];
}

function openSketchRelationMenu(event, id) {
  if (!selectedSketch) return;
  const relation = sketchRelationById(selectedSketch, id);
  if (!relation) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  if (relation.type === "distance") {
    menu.append(menuItem("Edit distance", () => editSketchDistance(id)));
    menu.append(menuItem("Remove distance", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "angle") {
    if (relation.perpendicular) {
      menu.append(menuItem("Angle", () => editSketchAngle(id)));
      menu.append(menuItem("Parallel", () => setSketchParallel(relation.a, relation.b, relation.c, relation.d)));
      menu.append(menuItem("Remove perpendicular", () => removeSketchRelation(id), "danger"));
    } else if (relation.parallel) {
      menu.append(menuItem("Edit angle", () => editSketchAngle(id)));
      menu.append(menuItem("Perpendicular", () => setSketchPerpendicular(relation.a, relation.b, relation.c, relation.d)));
      menu.append(menuItem("Remove parallel", () => removeSketchRelation(id), "danger"));
    } else {
      menu.append(menuItem("Edit angle", () => editSketchAngle(id)));
      menu.append(menuItem("Remove angle", () => removeSketchRelation(id), "danger"));
      menu.append(menuItem("Perpendicular", () => setSketchPerpendicular(relation.a, relation.b, relation.c, relation.d)));
      menu.append(menuItem("Parallel", () => setSketchParallel(relation.a, relation.b, relation.c, relation.d)));
    }
  } else if (relation.type === "line") {
    const partner = axisPartner(selectedSketch, relation);
    if (partner) {
      menu.append(menuItem("Remove coincident", () => removeCoincident([relation, partner]), "danger"));
    } else {
      menu.append(menuItem(`Remove ${lineRelationLabel(relation).toLowerCase()}`, () => removeSketchRelation(id), "danger"));
    }
  } else if (relation.type === "radius" && radiusCoincidentEnd(selectedSketch, relation)) {
    menu.append(menuItem("Remove coincident", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "equal") {
    menu.append(menuItem("Remove equal", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "midpoint") {
    menu.append(menuItem("Remove midpoint", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "concentric") {
    menu.append(menuItem("Remove concentric", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "tangent") {
    if (!relation.line) {
      menu.append(menuItem(relation.internal ? "Outside" : "Inside", () => setTangentSide(id, !relation.internal)));
    }
    menu.append(menuItem("Remove tangent", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "normal") {
    menu.append(menuItem("Remove normal", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "collinear") {
    menu.append(menuItem("Remove collinear", () => removeSketchRelation(id), "danger"));
  } else if (relation.type === "fixed") {
    menu.append(menuItem("Remove fix", () => removeSketchRelation(id), "danger"));
  }
  placeMenu(event.clientX, event.clientY);
}

// A corner of one horizontal and one vertical line is locked while both
// partners stay put. Release each partner on the shared axis so the corner
// follows the pointer and the lines stay horizontal and vertical. A point
// that can still slide on one axis keeps its partners fixed.
function pointDragHolds(sketch, moving) {
  const slide = new Map();
  const release = (id, axis) => {
    let axes = slide.get(id);
    if (!axes) {
      axes = [false, false];
      slide.set(id, axes);
    }
    axes[axis] = true;
  };
  for (const id of moving) {
    const partners = [[], []];
    const locked = [false, false];
    for (const relation of activeSketchRelations(sketch)) {
      if (relation.type !== "line" || (relation.axis !== "x" && relation.axis !== "y")) continue;
      if (relation.point !== id && relation.through !== id) continue;
      const other = relation.point === id ? relation.through : relation.point;
      if (moving.has(other)) continue;
      const axis = relation.axis === "x" ? 0 : 1;
      locked[axis] = true;
      if (other !== ORIGIN_KEY) partners[axis].push(other);
    }
    if (!locked[0] || !locked[1]) continue;
    for (let axis = 0; axis < 2; axis++) {
      for (const partner of partners[axis]) release(partner, axis);
    }
  }
  const hold = new Map();
  for (const point of sketch.points || []) {
    if (!point || !point.at || !point.id || moving.has(point.id)) continue;
    if (!pointHasRelation(sketch, point.id)) continue;
    const at = [point.at[0], point.at[1]];
    const free = slide.get(point.id);
    if (!free || (!free[0] && !free[1])) {
      hold.set(point.id, at);
      continue;
    }
    hold.set(point.id, { at, axes: [!free[0], !free[1]] });
  }
  return hold;
}

// Move the grabbed points with the pointer. Other points only prefer where
// they are now, and only lightly, so the relations can articulate a mechanism.
// A point that merely lies on a line is free to slide.
function moveSketchDrag(group, dx, dy) {
  const preferred = new Map();
  let constrained = false;
  const shifted = new Set();
  for (const item of group) {
    const target = [item.origin[0] + dx, item.origin[1] + dy];
    const anchor = imageAnchorOf(selectedSketch, item.point.id);
    if (anchor) {
      if (imageHasRelation(selectedSketch, anchor.image)) {
        preferred.set(item.point.id, target);
        constrained = true;
      } else if (!shifted.has(anchor.image)) {
        shifted.add(anchor.image);
        anchor.image.center = [anchor.image.center[0] + dx, anchor.image.center[1] + dy];
        placeImageAnchors(selectedSketch, anchor.image);
      }
      continue;
    }
    if (!pointHasRelation(selectedSketch, item.point.id)) {
      item.point.at[0] = target[0];
      item.point.at[1] = target[1];
      continue;
    }
    preferred.set(item.point.id, target);
    constrained = true;
  }
  if (!constrained) {
    if (shifted.size && typeof refreshSketchImages === "function") refreshSketchImages(selectedSketch);
    return;
  }
  const moving = new Set(preferred.keys());
  solveSketchDistances(selectedSketch, preferred, pointDragHolds(selectedSketch, moving), 0.1);
}

function startPointDrag(drag) {
  const id = drag.point.id;
  if (drag.shiftKey) {
    if (!pointSelectionHas(id)) pointSelection = pointSelection.concat([id]);
  } else if (!pointSelectionHas(id)) {
    pointSelection = [id];
  }
  drag.group = livePointSelection().flatMap((pointId) => {
    const point = (selectedSketch.points || []).find((item) => item.id === pointId);
    if (!point || !point.at) return [];
    return [{ point, origin: [point.at[0], point.at[1]] }];
  });
  if (!drag.group.length && drag.point.at) {
    drag.group = [{ point: drag.point, origin: [drag.point.at[0], drag.point.at[1]] }];
  }
  paintPointSelection();
  if (designSketch) {
    const keys = new Set(drag.group.map((item) => item.point.id));
    for (const el of designSketch.querySelectorAll(".sketch-point")) {
      if (el.classList.contains("dot")) continue;
      if (keys.has(el.dataset.pointId)) el.setAttribute("data-dragging", "true");
    }
  }
  document.body.style.cursor = "grabbing";
}

function commitPointClick(drag) {
  const id = drag.point.id;
  if (drag.shiftKey) {
    pointSelection = pointSelectionHas(id)
      ? pointSelection.filter((pointId) => pointId !== id)
      : pointSelection.concat([id]);
  } else {
    pointSelection = [id];
  }
  paintPointSelection();
}

function onPointPointerDown(event) {
  if (forwardRoundPlacement(event)) return;
  if (forwardLinePlacement(event)) return;
  if (event.button !== 0 || !selectedSketch || splineTool || splineDraft || edgeTool || rectangleTool || circleTool || arcTool) return;
  const el = event.currentTarget;
  const point = (selectedSketch.points || []).find((item) => item.id === el.dataset.pointId);
  if (!point || !point.at) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  pointDrag = {
    pointerId: event.pointerId,
    point,
    shiftKey: !!event.shiftKey,
    grab: at,
    downX: event.clientX,
    downY: event.clientY,
    el,
    group: null,
  };
  historyOpen();
  try {
    el.setPointerCapture(event.pointerId);
  } catch (error) {
    // A pointer that already ended has no capture target.
  }
}

function onPointPointerMove(event) {
  const drag = pointDrag;
  if (!drag || event.pointerId !== drag.pointerId || !selectedSketch) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  if (Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY) <= 4) return;
  if (!drag.group) startPointDrag(drag);
  const dx = at[0] - drag.grab[0];
  const dy = at[1] - drag.grab[1];
  moveSketchDrag(drag.group, dx, dy);
  rebuildSketchLines();
  layoutDesignSketch();
}

function onPointPointerUp(event) {
  const drag = pointDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const travel = Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY);
  const pointClick = travel <= 4;
  pointDrag = null;
  clearSplineDragStyle();
  if (drag.el.hasPointerCapture(event.pointerId)) drag.el.releasePointerCapture(event.pointerId);
  document.body.style.cursor = "";
  try {
    if (pointClick && event.type === "pointerup") {
      commitPointClick(drag);
      return;
    }
    if (pointClick) return;
    fitDatumPlanes();
    rebuildSketchLines();
    layoutDesignSketch();
  } finally {
    historyClose();
  }
}

function deleteSketchPoints(ids) {
  if (!selectedSketch || !ids || !ids.length) return;
  ids = ids.filter((id) => {
    const point = sketchPointById(selectedSketch, id);
    return point && !point.imageId;
  });
  if (!ids.length) return;
  historyNote();
  const drop = new Set(ids);
  const before = selectedSketch.points || [];
  const next = before.filter((point) => point && !drop.has(point.id));
  if (next.length === before.length) {
    paintPointSelection();
    return;
  }
  selectedSketch.points = next;
  selectedSketch.relations = (selectedSketch.relations || []).filter((relation) => (
    relationPointRefs(relation).every((ref) => ref === ORIGIN_KEY || !drop.has(ref))
  ));
  selectedSketch.lines = (selectedSketch.lines || []).filter((line) => (
    line && !drop.has(line.a) && !drop.has(line.b)
  ));
  detachSketchArcs(selectedSketch, drop);
  stripSplinePoints(selectedSketch, drop);
  const liveLines = new Set(selectedSketch.lines.map((line) => line.id));
  lineSelection = lineSelection.filter((id) => liveLines.has(id));
  pointSelection = pointSelection.filter((id) => !drop.has(id));
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function pointMenuTargets(id) {
  if (!pointSelectionHas(id)) pointSelection = [id];
  paintPointSelection();
  return livePointSelection().slice();
}

function relationPair(focusId, otherId) {
  if (sketchPointById(selectedSketch, focusId) && sketchEndpoint(selectedSketch, otherId)) {
    return { mover: focusId, other: otherId };
  }
  if (sketchPointById(selectedSketch, otherId) && sketchEndpoint(selectedSketch, focusId)) {
    return { mover: otherId, other: focusId };
  }
  return null;
}

function appendSketchPointRelations(ids, focusId) {
  if (!selectedSketch || !ids || !ids.length || ids.length > 3) return;
  const id = focusId || ids[0];
  if (ids.length === 1) {
    const lines = liveLineSelection();
    const arcs = liveArcSelection();
    const lineRec = lines.length === 1 ? sketchLineRecord(lines[0]) : null;
    const arcRec = arcs.length === 1 ? sketchArcRecord(arcs[0]) : null;
    const onLine = lineRec ? lineCoincidentSpecs(lineRec.line, ids[0]) : null;
    const onArc = arcRec ? arcCoincidentSpecs(arcRec.arc, ids[0]) : null;
    if (!sketchPointById(selectedSketch, ids[0])) {
      if (onLine) {
        appendCoincidentChoice(onLine, coincidentMover(ids[0], lineRec.line, null));
        appendMidpointChoice(ids[0], lineRec.line.a, lineRec.line.b);
      } else if (onArc) appendCoincidentChoice(onArc, coincidentMover(ids[0], null, arcRec.arc));
      return;
    }
    const existing = findSketchDistance(selectedSketch, ids[0], ORIGIN_KEY);
    const distanceKey = distanceSelection();
    const originShortcut = distanceKey && distanceKey.b === ORIGIN_KEY && distanceKey.a === ids[0] ? "D" : "";
    menu.append(menuItem(existing ? "Edit distance from origin" : "Distance from origin", () => {
      setSketchDistance(ids[0], ORIGIN_KEY, ids[0]);
    }, null, originShortcut));
    if (existing) {
      menu.append(menuItem("Remove distance from origin", () => removeSketchRelation(existing.id), "danger"));
    }
    appendSketchRelationChoice("Horizontal", { point: ids[0], through: ORIGIN_KEY, axis: "y" });
    appendSketchRelationChoice("Vertical", { point: ids[0], through: ORIGIN_KEY, axis: "x" });
    if (onLine) {
      appendCoincidentChoice(onLine, ids[0]);
      appendMidpointChoice(ids[0], lineRec.line.a, lineRec.line.b);
    } else if (onArc) appendCoincidentChoice(onArc, ids[0]);
    else {
      appendCoincidentChoice([
        { point: ids[0], through: ORIGIN_KEY, axis: "y" },
        { point: ids[0], through: ORIGIN_KEY, axis: "x" },
      ], ids[0]);
    }
  } else if (ids.length === 2) {
    const otherId = ids[0] === id ? ids[1] : ids[0];
    const pair = relationPair(id, otherId);
    if (!pair) return;
    const existing = findSketchDistance(selectedSketch, pair.mover, pair.other);
    const distanceKey = distanceSelection();
    const pairShortcut = distanceKey && (
      (distanceKey.a === pair.mover && distanceKey.b === pair.other)
      || (distanceKey.a === pair.other && distanceKey.b === pair.mover)
    ) ? "D" : "";
    menu.append(menuItem(existing ? "Edit distance" : "Distance", () => {
      setSketchDistance(pair.mover, pair.other, pair.mover);
    }, null, pairShortcut));
    if (existing) menu.append(menuItem("Remove distance", () => removeSketchRelation(existing.id), "danger"));
    appendSketchRelationChoice("Horizontal", { point: pair.mover, through: pair.other, axis: "y" });
    appendSketchRelationChoice("Vertical", { point: pair.mover, through: pair.other, axis: "x" });
    appendCoincidentChoice([
      { point: pair.mover, through: pair.other, axis: "y" },
      { point: pair.mover, through: pair.other, axis: "x" },
    ], pair.mover);
  } else if (ids.length === 3) {
    if (!sketchPointById(selectedSketch, id)) return;
    const others = ids.filter((pointId) => pointId !== id);
    if (!sketchEndpoint(selectedSketch, others[0]) || !sketchEndpoint(selectedSketch, others[1])) return;
    appendCoincidentChoice([{ point: id, through: others[0], toward: others[1] }], id);
    appendAngleChoice(id, others[0], id, others[1]);
    appendMidpointChoice(id, others[0], others[1]);
  }
  appendFixedChoice(ids);
}

function openReferenceMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  let kind = el.dataset.refKind;
  let id = el.dataset.refId;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  if (kind === "spline") {
    id = nearestReferencePointId(id, event);
    kind = "point";
  }
  if (kind === "point") {
    if (!id || !sketchEndpoint(selectedSketch, id)) return;
    const targets = pointMenuTargets(id);
    appendSketchPointRelations(targets, id);
    if (menu.childElementCount) placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "line") {
    const found = sketchLineRecord(id);
    if (!found) return;
    if (!lineSelectionHas(id)) lineSelection = [id];
    paintLineSelection();
    const localPoints = livePointSelection().filter((pointId) => sketchPointById(selectedSketch, pointId));
    if (localPoints.length === 1) {
      const specs = lineCoincidentSpecs(found.line, localPoints[0]);
      if (specs) appendCoincidentChoice(specs, localPoints[0]);
      appendMidpointChoice(localPoints[0], found.line.a, found.line.b);
    }
    const lines = liveLineSelection();
    if (lines.length === 2) {
      const first = sketchLineRecord(lines[0]);
      const second = sketchLineRecord(lines[1]);
      if (first && second) {
        appendCollinearChoice(first.line.a, first.line.b, second.line.a, second.line.b);
        appendEqualChoice(first.line.a, first.line.b, second.line.a, second.line.b);
      }
    } else if (lines.length === 1) appendCurveEqualChoice();
    if (menu.childElementCount) placeMenu(event.clientX, event.clientY);
    return;
  }
  if (kind === "arc") {
    const found = sketchArcRecord(id);
    if (!found) return;
    if (!arcSelectionHas(id)) arcSelection = [id];
    paintArcSelection();
    const localPoints = livePointSelection().filter((pointId) => sketchPointById(selectedSketch, pointId));
    if (localPoints.length === 1) {
      const specs = arcCoincidentSpecs(found.arc, localPoints[0]);
      if (specs) appendCoincidentChoice(specs, localPoints[0]);
    }
    appendCurveEqualChoice();
    if (menu.childElementCount) placeMenu(event.clientX, event.clientY);
  }
}

function appendCurveEqualChoice() {
  const arcs = liveArcSelection().map((id) => sketchArcRecord(id)).filter(Boolean);
  const lines = liveLineSelection().map((id) => sketchLineRecord(id)).filter(Boolean);
  if (arcs.length === 2) {
    appendEqualChoice(arcs[0].arc.center, arcs[0].arc.start, arcs[1].arc.center, arcs[1].arc.start);
    appendConcentricChoice(arcs[0].arc.center, arcs[1].arc.center);
    appendCircleTangentChoice(arcs[0].arc.center, arcs[0].arc.start, arcs[1].arc.center, arcs[1].arc.start);
    return;
  }
  if (arcs.length === 1 && lines.length === 1) {
    appendEqualChoice(lines[0].line.a, lines[0].line.b, arcs[0].arc.center, arcs[0].arc.start);
    appendLineTangentChoice(lines[0].line.a, lines[0].line.b, arcs[0].arc.center, arcs[0].arc.start);
    appendNormalChoice(lines[0].line.a, lines[0].line.b, arcs[0].arc.center);
  }
}

function openSketchPointMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  const id = el.dataset.pointId;
  if (!(selectedSketch.points || []).some((point) => point.id === id)) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  const targets = pointMenuTargets(id);
  appendSketchPointRelations(targets, id);
  const freeTargets = targets.filter((pointId) => {
    const point = sketchPointById(selectedSketch, pointId);
    return point && !point.imageId;
  });
  if (freeTargets.length) menu.append(menuItem("Delete", () => deleteSketchPoints(freeTargets), "danger"));
  placeMenu(event.clientX, event.clientY);
}

function liveLineSelection() {
  if (!selectedSketch) {
    lineSelection = [];
    return [];
  }
  const ids = new Set((selectedSketch.lines || []).map((line) => line && line.id));
  for (const id of referenceIds("line")) ids.add(id);
  lineSelection = lineSelection.filter((id) => ids.has(id));
  return lineSelection;
}

function lineSelectionHas(id) {
  return lineSelection.includes(id);
}

function paintLineSelection() {
  if (!designSketch) return;
  const live = new Set(liveLineSelection());
  const status = selectedSketch ? sketchConstraintStatuses(selectedSketch).lines : new Map();
  for (const el of designSketch.querySelectorAll(".sketch-line")) {
    const on = live.has(el.dataset.lineId);
    el.classList.toggle("selected", on);
    if (el.getAttribute("role") === "button") el.setAttribute("aria-pressed", on ? "true" : "false");
    const state = status.get(el.dataset.lineId) || "under";
    el.classList.toggle("defined", state === "full");
    el.classList.toggle("over", state === "over");
    const line = selectedSketch && sketchLineById(selectedSketch, el.dataset.lineId);
    el.classList.toggle("construction", !!(line && line.construction));
  }
  paintConstructionButton();
  paintReferenceSelection();
}

function lineDragPoints(lines) {
  const seen = new Set();
  const group = [];
  for (const line of lines) {
    for (const pointId of [line && line.a, line && line.b]) {
      if (!pointId || seen.has(pointId)) continue;
      const point = sketchPointById(selectedSketch, pointId);
      if (!point || !point.at) continue;
      seen.add(pointId);
      group.push({ point, origin: [point.at[0], point.at[1]] });
    }
  }
  return group;
}

function startLineDrag(drag) {
  const id = drag.line.id;
  if (drag.shiftKey) {
    if (!lineSelectionHas(id)) lineSelection = lineSelection.concat([id]);
  } else if (!lineSelectionHas(id)) {
    lineSelection = [id];
  }
  const lines = liveLineSelection().map((lineId) => sketchLineById(selectedSketch, lineId)).filter(Boolean);
  drag.group = lineDragPoints(lines);
  if (!drag.group.length) drag.group = lineDragPoints([drag.line]);
  paintLineSelection();
  if (designSketch) {
    const keys = new Set(lines.map((line) => line.id));
    for (const el of designSketch.querySelectorAll(".sketch-line")) {
      if (keys.has(el.dataset.lineId)) el.setAttribute("data-dragging", "true");
    }
  }
  document.body.style.cursor = "grabbing";
}

function commitLineClick(drag) {
  const id = drag.line.id;
  if (drag.shiftKey) {
    lineSelection = lineSelectionHas(id)
      ? lineSelection.filter((lineId) => lineId !== id)
      : lineSelection.concat([id]);
  } else {
    lineSelection = [id];
  }
  paintLineSelection();
}

function onLinePointerDown(event) {
  if (forwardRoundPlacement(event)) return;
  if (forwardLinePlacement(event)) return;
  if (forwardPointPlacement(event)) return;
  if (event.button !== 0 || !selectedSketch || splineTool || splineDraft || edgeTool || rectangleTool || pointTool || circleTool || arcTool) return;
  const line = sketchLineById(selectedSketch, event.currentTarget.dataset.lineId);
  if (!line || !sketchLineEnds(selectedSketch, line)) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  lineDrag = {
    pointerId: event.pointerId,
    line,
    shiftKey: !!event.shiftKey,
    grab: at,
    downX: event.clientX,
    downY: event.clientY,
    el: event.currentTarget,
    group: null,
  };
  historyOpen();
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (error) {
    // A pointer that already ended has no capture target.
  }
}

function onLinePointerMove(event) {
  const drag = lineDrag;
  if (!drag || event.pointerId !== drag.pointerId || !selectedSketch) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  if (Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY) <= 4) return;
  if (!drag.group) startLineDrag(drag);
  const dx = at[0] - drag.grab[0];
  const dy = at[1] - drag.grab[1];
  moveSketchDrag(drag.group, dx, dy);
  rebuildSketchLines();
  layoutDesignSketch();
}

function onLinePointerUp(event) {
  const drag = lineDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const travel = Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY);
  const lineClick = travel <= 4;
  lineDrag = null;
  clearSplineDragStyle();
  if (drag.el.hasPointerCapture(event.pointerId)) drag.el.releasePointerCapture(event.pointerId);
  document.body.style.cursor = "";
  try {
    if (lineClick && event.type === "pointerup") {
      commitLineClick(drag);
      return;
    }
    if (lineClick) return;
    fitDatumPlanes();
    rebuildSketchLines();
    layoutDesignSketch();
  } finally {
    historyClose();
  }
}

function stripSplinePoints(sketch, drop) {
  const curves = (sketch && sketch.curves) || [];
  for (let i = curves.length - 1; i >= 0; i--) {
    const curve = curves[i];
    if (!curve || curve.type !== "spline" || !Array.isArray(curve.pointIds)) continue;
    const knotDrop = curve.pointIds.some((id) => drop.has(id));
    const armDrop = (curve.arms || []).some((arm) => arm && (drop.has(arm.pos) || drop.has(arm.neg)));
    if (!knotDrop && !armDrop) continue;
    refreshSplineHandleCache(sketch, curve);
    const pointIds = [];
    const handles = [];
    const arms = [];
    curve.pointIds.forEach((id, index) => {
      const arm = curve.arms && curve.arms[index];
      if (drop.has(id)) {
        if (arm) dropSplineArm(sketch, arm);
        return;
      }
      pointIds.push(id);
      handles.push(copyHandle(curve.handles && curve.handles[index]));
      if (arm && (drop.has(arm.pos) || drop.has(arm.neg))) {
        dropSplineArm(sketch, arm);
        return;
      }
      if (arm) arms.push(arm);
    });
    if (pointIds.length < 2 || (curve.closed && pointIds.length < 3)) {
      dropSplineArms(sketch, curve);
      curves.splice(i, 1);
      continue;
    }
    curve.pointIds = pointIds;
    curve.handles = handles;
    curve.arms = arms.length === pointIds.length ? arms : [];
    curve.closed = !!curve.closed && pointIds.length >= 3;
    if (curve.arms.length !== pointIds.length) markSplineArmsFromHandles(curve);
  }
}

function pointsUnusedByLines(ids) {
  const used = new Set();
  for (const line of selectedSketch.lines || []) {
    if (!line) continue;
    used.add(line.a);
    used.add(line.b);
  }
  for (const curve of selectedSketch.curves || []) {
    if (!curve || curve.type !== "spline") continue;
    for (const id of curve.pointIds || []) used.add(id);
    for (const id of splineArmPointIds(curve)) used.add(id);
  }
  for (const arc of selectedSketch.arcs || []) {
    if (!arc) continue;
    used.add(arc.center);
    used.add(arc.start);
    used.add(arc.end);
  }
  const pending = [];
  const seen = new Set();
  for (const id of ids) {
    if (!id || used.has(id) || seen.has(id)) continue;
    seen.add(id);
    pending.push(id);
  }
  return pending;
}

function deleteSketchLines(ids, withPoints) {
  if (!selectedSketch || !ids || !ids.length) return;
  historyNote();
  const drop = new Set(ids);
  const before = selectedSketch.lines || [];
  const removed = before.filter((line) => line && drop.has(line.id));
  if (!removed.length) {
    paintLineSelection();
    return;
  }
  selectedSketch.lines = before.filter((line) => line && !drop.has(line.id));
  lineSelection = lineSelection.filter((id) => !drop.has(id));
  if (withPoints) {
    const endpoints = [];
    for (const line of removed) endpoints.push(line.a, line.b);
    const pointIds = pointsUnusedByLines(endpoints);
    if (pointIds.length) deleteSketchPoints(pointIds);
  }
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function lineMenuTargets(id) {
  if (!lineSelectionHas(id)) lineSelection = [id];
  paintLineSelection();
  return liveLineSelection().slice();
}

function openSketchLineMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  const line = sketchLineById(selectedSketch, el.dataset.lineId);
  if (!line) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  const targets = lineMenuTargets(line.id);
  if (targets.length === 1) {
    const current = sketchLineById(selectedSketch, targets[0]);
    if (current && sketchPointById(selectedSketch, current.a) && sketchPointById(selectedSketch, current.b)) {
      const existing = findSketchDistance(selectedSketch, current.a, current.b);
      const distanceKey = distanceSelection();
      const lineShortcut = distanceKey && (
        (distanceKey.a === current.a && distanceKey.b === current.b)
        || (distanceKey.a === current.b && distanceKey.b === current.a)
      ) ? "D" : "";
      menu.append(menuItem(existing ? "Edit distance" : "Distance", () => {
        setSketchDistance(current.a, current.b, current.b);
      }, null, lineShortcut));
      if (existing) menu.append(menuItem("Remove distance", () => removeSketchRelation(existing.id), "danger"));
      appendSketchRelationChoice("Horizontal", { point: current.a, through: current.b, axis: "y" });
      appendSketchRelationChoice("Vertical", { point: current.a, through: current.b, axis: "x" });
      const points = livePointSelection();
      if (points.length === 1) {
        const specs = lineCoincidentSpecs(current, points[0]);
        if (specs) appendCoincidentChoice(specs, points[0]);
        appendMidpointChoice(points[0], current.a, current.b);
      }
      if (liveArcSelection().length === 1) appendCurveEqualChoice();
      appendFixedChoice([current.a, current.b]);
      menu.append(document.createElement("hr"));
    }
  }
  if (targets.length === 2) {
    const first = sketchLineRecord(targets[0]);
    const second = sketchLineRecord(targets[1]);
    const before = menu.childElementCount;
    if (first && second) {
      appendAngleChoice(first.line.a, first.line.b, second.line.a, second.line.b);
      appendCollinearChoice(first.line.a, first.line.b, second.line.a, second.line.b);
      appendEqualChoice(first.line.a, first.line.b, second.line.a, second.line.b);
      appendFixedChoice([first.line.a, first.line.b, second.line.a, second.line.b]);
    }
    if (menu.childElementCount > before) menu.append(document.createElement("hr"));
  }
  if (targets.length > 2) {
    const ids = [];
    for (const id of targets) {
      const current = sketchLineById(selectedSketch, id);
      if (current) ids.push(current.a, current.b);
    }
    const before = menu.childElementCount;
    appendFixedChoice(ids);
    if (menu.childElementCount > before) menu.append(document.createElement("hr"));
  }
  const many = targets.length > 1;
  menu.append(menuItem(many ? "Delete lines" : "Delete line", () => deleteSketchLines(targets, false), "danger"));
  menu.append(menuItem(
    many ? "Delete lines and points" : "Delete line and points",
    () => deleteSketchLines(targets, true),
    "danger"
  ));
  placeMenu(event.clientX, event.clientY);
}

function liveArcSelection() {
  if (!selectedSketch) {
    arcSelection = [];
    return [];
  }
  const ids = new Set((selectedSketch.arcs || []).map((arc) => arc && arc.id));
  for (const id of referenceIds("arc")) ids.add(id);
  arcSelection = arcSelection.filter((id) => ids.has(id));
  return arcSelection;
}

function arcSelectionHas(id) {
  return arcSelection.includes(id);
}

function paintArcSelection() {
  if (!designSketch) return;
  const live = new Set(liveArcSelection());
  const status = selectedSketch ? sketchConstraintStatuses(selectedSketch).arcs : new Map();
  for (const el of designSketch.querySelectorAll(".sketch-arc")) {
    const on = live.has(el.dataset.arcId);
    el.classList.toggle("selected", on);
    if (el.getAttribute("role") === "button") el.setAttribute("aria-pressed", on ? "true" : "false");
    const state = status.get(el.dataset.arcId) || "under";
    el.classList.toggle("defined", state === "full");
    el.classList.toggle("over", state === "over");
  }
  paintReferenceSelection();
}

function arcDragPoints(arcs) {
  const seen = new Set();
  const group = [];
  for (const arc of arcs) {
    const ids = arc && arc.full ? [arc.center, arc.start] : [arc && arc.center, arc && arc.start, arc && arc.end];
    for (const pointId of ids) {
      if (!pointId || seen.has(pointId)) continue;
      const point = sketchPointById(selectedSketch, pointId);
      if (!point || !point.at) continue;
      seen.add(pointId);
      group.push({ point, origin: [point.at[0], point.at[1]] });
    }
  }
  return group;
}

function startArcDrag(drag) {
  const id = drag.arc.id;
  if (drag.shiftKey) {
    if (!arcSelectionHas(id)) arcSelection = arcSelection.concat([id]);
  } else if (!arcSelectionHas(id)) {
    arcSelection = [id];
  }
  const arcs = liveArcSelection().map((arcId) => sketchArcById(selectedSketch, arcId)).filter(Boolean);
  drag.group = arcDragPoints(arcs);
  paintArcSelection();
  if (designSketch) {
    const keys = new Set(liveArcSelection());
    for (const el of designSketch.querySelectorAll(".sketch-arc.hit")) {
      if (keys.has(el.dataset.arcId)) el.setAttribute("data-dragging", "true");
    }
  }
  document.body.style.cursor = "grabbing";
}

function commitArcClick(drag) {
  const id = drag.arc.id;
  if (drag.shiftKey) {
    arcSelection = arcSelectionHas(id)
      ? arcSelection.filter((arcId) => arcId !== id)
      : arcSelection.concat([id]);
  } else {
    arcSelection = [id];
  }
  paintArcSelection();
}

function onArcPointerDown(event) {
  if (forwardRoundPlacement(event)) return;
  if (forwardLinePlacement(event)) return;
  if (forwardPointPlacement(event)) return;
  if (event.button !== 0 || !selectedSketch || splineTool || splineDraft || edgeTool || rectangleTool || pointTool || lineTool) return;
  const arc = sketchArcById(selectedSketch, event.currentTarget.dataset.arcId);
  if (!arc || !sketchArcSamples(selectedSketch, arc)) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  arcDrag = {
    pointerId: event.pointerId,
    arc,
    shiftKey: !!event.shiftKey,
    grab: at,
    downX: event.clientX,
    downY: event.clientY,
    el: event.currentTarget,
    group: null,
  };
  historyOpen();
  try {
    event.currentTarget.setPointerCapture(event.pointerId);
  } catch (error) {
    // A pointer that already ended has no capture target.
  }
}

function onArcPointerMove(event) {
  const drag = arcDrag;
  if (!drag || event.pointerId !== drag.pointerId || !selectedSketch) return;
  const at = eventToPlanePoint(event, selectedSketch.plane);
  if (!at) return;
  if (Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY) <= 4) return;
  if (!drag.group) startArcDrag(drag);
  moveSketchDrag(drag.group, at[0] - drag.grab[0], at[1] - drag.grab[1]);
  rebuildSketchLines();
  layoutDesignSketch();
}

function onArcPointerUp(event) {
  const drag = arcDrag;
  if (!drag || event.pointerId !== drag.pointerId) return;
  const travel = Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY);
  const arcClick = travel <= 4;
  arcDrag = null;
  clearSplineDragStyle();
  if (drag.el.hasPointerCapture(event.pointerId)) drag.el.releasePointerCapture(event.pointerId);
  document.body.style.cursor = "";
  try {
    if (arcClick && event.type === "pointerup") {
      commitArcClick(drag);
      return;
    }
    if (arcClick) return;
    fitDatumPlanes();
    rebuildSketchLines();
    layoutDesignSketch();
  } finally {
    historyClose();
  }
}

function deleteSketchArcs(ids, withPoints) {
  if (!selectedSketch || !ids || !ids.length) return;
  historyNote();
  const drop = new Set(ids);
  const before = selectedSketch.arcs || [];
  const removed = before.filter((arc) => arc && drop.has(arc.id));
  if (!removed.length) {
    paintArcSelection();
    return;
  }
  selectedSketch.arcs = before.filter((arc) => arc && !drop.has(arc.id));
  selectedSketch.relations = (selectedSketch.relations || []).filter((relation) => {
    if (!relation || relation.type !== "radius") return true;
    const used = removed.some((arc) => (
      relation.center === arc.center
      && ((relation.start === arc.start && relation.end === arc.end) || (relation.start === arc.end && relation.end === arc.start))
    ));
    if (!used) return true;
    return (selectedSketch.arcs || []).some((arc) => (
      relation.center === arc.center
      && ((relation.start === arc.start && relation.end === arc.end) || (relation.start === arc.end && relation.end === arc.start))
    ));
  });
  arcSelection = arcSelection.filter((id) => !drop.has(id));
  if (withPoints) {
    const endpoints = [];
    for (const arc of removed) endpoints.push(arc.center, arc.start, arc.full ? null : arc.end);
    const pointIds = pointsUnusedByLines(endpoints);
    if (pointIds.length) deleteSketchPoints(pointIds);
  }
  fitDatumPlanes();
  rebuildSketchLines();
  syncDesignSketchModel();
  layoutDesignSketch();
}

function arcMenuTargets(id) {
  if (!arcSelectionHas(id)) arcSelection = [id];
  paintArcSelection();
  return liveArcSelection().slice();
}

function openSketchArcMenu(event, el) {
  if (!sketchEditActive() || splineDraft) return;
  const arc = sketchArcById(selectedSketch, el.dataset.arcId);
  if (!arc) return;
  event.preventDefault();
  event.stopPropagation();
  closeMenu();
  const targets = arcMenuTargets(arc.id);
  if (targets.length === 1) {
    const current = sketchArcById(selectedSketch, targets[0]);
    if (current && sketchPointById(selectedSketch, current.center) && sketchPointById(selectedSketch, current.start)) {
      const existing = findSketchDistance(selectedSketch, current.center, current.start);
      const distanceKey = distanceSelection();
      const radiusShortcut = distanceKey && (
        (distanceKey.a === current.center && distanceKey.b === current.start)
        || (distanceKey.a === current.start && distanceKey.b === current.center)
      ) ? "D" : "";
      menu.append(menuItem(existing ? "Edit radius" : "Radius", () => {
        setSketchDistance(current.center, current.start, current.start);
      }, null, radiusShortcut));
      if (existing) menu.append(menuItem("Remove radius", () => removeSketchRelation(existing.id), "danger"));
      const points = livePointSelection();
      if (points.length === 1) {
        const specs = arcCoincidentSpecs(current, points[0]);
        if (specs) appendCoincidentChoice(specs, points[0]);
      }
      appendCurveEqualChoice();
      appendFixedChoice([current.center, current.start, current.full ? null : current.end]);
      menu.append(document.createElement("hr"));
    }
  }
  if (targets.length >= 2) {
    const before = menu.childElementCount;
    if (targets.length === 2) appendCurveEqualChoice();
    const ids = [];
    for (const id of targets) {
      const current = sketchArcById(selectedSketch, id);
      if (!current) continue;
      ids.push(current.center, current.start);
      if (!current.full) ids.push(current.end);
    }
    appendFixedChoice(ids);
    if (menu.childElementCount > before) menu.append(document.createElement("hr"));
  }
  const many = targets.length > 1;
  const noun = many ? "curves" : (arc.full ? "circle" : "arc");
  menu.append(menuItem(`Delete ${noun}`, () => deleteSketchArcs(targets, false), "danger"));
  menu.append(menuItem(`Delete ${noun} and points`, () => deleteSketchArcs(targets, true), "danger"));
  placeMenu(event.clientX, event.clientY);
}

function readHandle(value) {
  if (Array.isArray(value)) return readOffset(value);
  if (!value || typeof value !== "object" || value.locked !== false) return null;
  return {
    locked: false,
    pos: readOffset(value.pos) || [0, 0],
    neg: readOffset(value.neg) || [0, 0],
  };
}

function readOffset(value) {
  if (!Array.isArray(value) || value.length < 2) return null;
  const x = Number(value[0]);
  const y = Number(value[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

function readSpline(record, points) {
  if (!record || record.type !== "spline" || !Array.isArray(record.pointIds)) return null;
  const known = new Set((points || []).map((point) => point && point.id));
  const closed = !!record.closed;
  const rawHandles = Array.isArray(record.handles) ? record.handles : null;
  const pointIds = [];
  const handles = [];
  record.pointIds.forEach((id, index) => {
    if (typeof id !== "string" || !known.has(id) || pointIds[pointIds.length - 1] === id) return;
    pointIds.push(id);
    handles.push(rawHandles ? readHandle(rawHandles[index]) : null);
  });
  if (closed && pointIds.length > 1 && pointIds[0] === pointIds[pointIds.length - 1]) {
    pointIds.pop();
    handles.pop();
  }
  if (pointIds.length < 2 || (closed && pointIds.length < 3)) return null;
  if (!rawHandles && !closed) {
    handles[0] = readOffset(record.startOffset);
    handles[handles.length - 1] = readOffset(record.endOffset);
  }
  const arms = [];
  if (Array.isArray(record.arms) && record.arms.length === pointIds.length) {
    for (let i = 0; i < pointIds.length; i++) {
      const raw = record.arms[i];
      const pos = raw && typeof raw.pos === "string" ? raw.pos : "";
      const neg = raw && typeof raw.neg === "string" ? raw.neg : "";
      if (!pos || !neg || !known.has(pos) || !known.has(neg)) {
        arms.length = 0;
        break;
      }
      arms.push({
        knot: pointIds[i],
        pos,
        neg,
        posLine: typeof raw.posLine === "string" ? raw.posLine : "",
        negLine: typeof raw.negLine === "string" ? raw.negLine : "",
        collinear: typeof raw.collinear === "string" ? raw.collinear : "",
        equal: typeof raw.equal === "string" ? raw.equal : "",
        locked: raw.locked !== false,
      });
    }
  }
  const curve = {
    id: typeof record.id === "string" && record.id ? record.id : newId(),
    type: "spline",
    pointIds,
    closed: closed && pointIds.length >= 3,
    handles,
  };
  if (arms.length === pointIds.length) curve.arms = arms;
  else markSplineArmsFromHandles(curve);
  return curve;
}

function readSketchPoints(list) {
  if (!Array.isArray(list)) return [];
  const points = [];
  const seen = new Set();
  for (const record of list) {
    if (!record || typeof record !== "object") continue;
    const at = readOffset(record.at);
    if (!at) continue;
    let id = typeof record.id === "string" && record.id ? record.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    points.push({ id, at });
  }
  return points;
}

function readSketchRelations(list, points) {
  if (!Array.isArray(list)) return [];
  const ids = new Set((points || []).map((point) => point.id));
  const seen = new Set();
  const relations = [];
  const local = (ref) => ids.has(ref);
  const anyRef = (ref) => ref === ORIGIN_KEY || (typeof ref === "string" && ref.length > 0);
  for (const record of list) {
    if (!record) continue;
    let relation = null;
    if (record.type === "distance") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const value = Number(record.value);
      if (!a || !b || a === b || !Number.isFinite(value) || value <= 0) continue;
      if (!anyRef(a) || !anyRef(b) || (!local(a) && !local(b))) continue;
      relation = { type: "distance", a, b, value };
      if (typeof record.variable === "string" && record.variable) relation.variable = record.variable;
      if (typeof record.expression === "string" && record.expression.trim()) relation.expression = record.expression.trim();
    } else if (record.type === "angle") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const c = typeof record.c === "string" ? record.c : "";
      const d = typeof record.d === "string" ? record.d : "";
      if (!angleRefsDistinct(a, b, c, d)) continue;
      if (![a, b, c, d].every(anyRef)) continue;
      if (![a, b, c, d].some(local)) continue;
      const perpendicular = record.perpendicular === true;
      const parallel = !perpendicular && (record.parallel === true || Number(record.value) === 0);
      let value = perpendicular ? Math.PI / 2 : parallel ? 0 : Number(record.value);
      if (!Number.isFinite(value) || value < 0 || value > Math.PI) continue;
      if (!perpendicular && !parallel && !(value > 0)) continue;
      relation = { type: "angle", a, b, c, d, value };
      if (perpendicular) relation.perpendicular = true;
      if (parallel) relation.parallel = true;
      if (!perpendicular && typeof record.variable === "string" && record.variable) relation.variable = record.variable;
      if (!perpendicular && typeof record.expression === "string" && record.expression.trim()) relation.expression = record.expression.trim();
    } else if (record.type === "line") {
      const point = typeof record.point === "string" ? record.point : "";
      const through = typeof record.through === "string" ? record.through : "";
      const axis = record.axis === "x" || record.axis === "y" ? record.axis : "";
      const toward = typeof record.toward === "string" ? record.toward : "";
      if (!point || !through || point === through || point === ORIGIN_KEY) continue;
      if (!anyRef(through)) continue;
      if (axis && toward) continue;
      if (!axis && !toward) continue;
      if (toward && (toward === point || toward === through || !anyRef(toward))) continue;
      if (!local(point) && !local(through) && !(toward && local(toward))) continue;
      relation = { type: "line", point, through };
      if (axis) relation.axis = axis;
      if (toward) relation.toward = toward;
    } else if (record.type === "radius") {
      const center = typeof record.center === "string" ? record.center : "";
      const start = typeof record.start === "string" ? record.start : "";
      const end = typeof record.end === "string" ? record.end : "";
      if (!center || !start || !end || center === ORIGIN_KEY || start === ORIGIN_KEY || end === ORIGIN_KEY) continue;
      if (center === start || center === end || start === end) continue;
      if (!local(center) && !local(start) && !local(end)) continue;
      relation = { type: "radius", center, start, end };
      if (record.driven === "end") relation.driven = "end";
    } else if (record.type === "equal") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const c = typeof record.c === "string" ? record.c : "";
      const d = typeof record.d === "string" ? record.d : "";
      if (!equalRefsOk(a, b, c, d)) continue;
      if (![a, b, c, d].every(anyRef)) continue;
      if (![a, b, c, d].some(local)) continue;
      relation = { type: "equal", a, b, c, d };
    } else if (record.type === "midpoint") {
      const point = typeof record.point === "string" ? record.point : "";
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      if (!midpointRefsOk(point, a, b)) continue;
      if (![point, a, b].every(anyRef)) continue;
      if (![point, a, b].some(local)) continue;
      relation = { type: "midpoint", point, a, b };
    } else if (record.type === "concentric") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      if (!concentricRefsOk(a, b) || !anyRef(a) || !anyRef(b) || (!local(a) && !local(b))) continue;
      relation = { type: "concentric", a, b };
    } else if (record.type === "tangent") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const c = typeof record.c === "string" ? record.c : "";
      const d = typeof record.d === "string" ? record.d : "";
      const line = record.line === true;
      if (line) {
        if (!lineTangentRefsOk(a, b, c, d)) continue;
      } else if (!circleTangentRefsOk(a, b, c, d)) continue;
      if (![a, b, c, d].every(anyRef) || ![a, b, c, d].some(local)) continue;
      relation = { type: "tangent", a, b, c, d };
      if (line) relation.line = true;
      if (!line && record.internal === true) relation.internal = true;
    } else if (record.type === "normal") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const center = typeof record.center === "string" ? record.center : "";
      if (!normalRefsOk(a, b, center)) continue;
      if (![a, b, center].every(anyRef) || ![a, b, center].some(local)) continue;
      relation = { type: "normal", a, b, center };
    } else if (record.type === "collinear") {
      const a = typeof record.a === "string" ? record.a : "";
      const b = typeof record.b === "string" ? record.b : "";
      const c = typeof record.c === "string" ? record.c : "";
      const d = typeof record.d === "string" ? record.d : "";
      if (!collinearRefsOk(a, b, c, d)) continue;
      if (![a, b, c, d].every(anyRef) || ![a, b, c, d].some(local)) continue;
      relation = { type: "collinear", a, b, c, d };
    } else if (record.type === "fixed") {
      const point = typeof record.point === "string" ? record.point : "";
      const at = readOffset(record.at);
      if (!fixedRefsOk(point) || !at || !local(point)) continue;
      if (relations.some((item) => item.type === "fixed" && item.point === point)) continue;
      relation = { type: "fixed", point, at };
    } else {
      continue;
    }
    let id = typeof record.id === "string" && record.id ? record.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    relation.id = id;
    relations.push(relation);
  }
  return relations;
}

function pruneUnresolvedSketchRelations() {
  for (const sketch of sketches) {
    if (!sketch || !sketch.relations) continue;
    sketch.relations = sketch.relations.filter((relation) => (
      relation && relationPointRefs(relation).every((ref) => topologyRefLive(sketch, ref))
    ));
  }
}

function pruneVariableBindings() {
  for (const sketch of sketches) {
    for (const relation of sketch.relations || []) {
      if (!relation || !relation.variable) continue;
      if (relation.perpendicular || !variableById(relation.variable)) delete relation.variable;
    }
  }
  for (const feature of features) {
    if (feature.depthVariable && !variableById(feature.depthVariable)) delete feature.depthVariable;
    if (feature.startOffsetVariable && !variableById(feature.startOffsetVariable)) delete feature.startOffsetVariable;
    if (feature.offsetVariable && !variableById(feature.offsetVariable)) delete feature.offsetVariable;
    if (feature.angleVariable && !variableById(feature.angleVariable)) delete feature.angleVariable;
  }
}

// A saved dimension keeps its number. When that number and its variable
// disagree, the variable wins and the sketch moves.
function syncBoundDimensions(solve) {
  let refresh = false;
  let moved = false;
  for (const sketch of sketches) {
    const pending = [];
    for (const relation of sketch.relations || []) {
      if (!relation) continue;
      if (relation.expression && (relation.type === "distance" || (relation.type === "angle" && !relation.perpendicular))) {
        const spec = relation.type === "angle"
          ? { kind: "angle", fitError: "An angle needs a variable from 0 to 180." }
          : { kind: "distance", fitError: "A distance needs a variable greater than zero." };
        const ran = evalMeasureExpression(relation.expression, spec);
        if (!ran.ok) continue;
        if (relation.type === "distance") {
          const changed = Math.abs(relation.value - ran.value) > 1e-4;
          relation.value = ran.value;
          if (changed) pending.push(relation);
        } else {
          const next = ran.value * Math.PI / 180;
          const changed = Math.abs(angleTarget(relation) - next) > 1e-6;
          storeAngleValue(relation, next);
          if (changed) pending.push(relation);
        }
        continue;
      }
      if (!relation.variable) continue;
      const variable = variableById(relation.variable);
      if (!variable) continue;
      if (relation.type === "distance") {
        if (!(variableNumber(variable) > 0)) continue;
        const changed = Math.abs(relation.value - variable.value) > 1e-4;
        relation.value = variable.value;
        if (changed) pending.push(relation);
      } else if (relation.type === "angle" && !relation.perpendicular) {
        if (!(variableNumber(variable) >= 0 && variableNumber(variable) <= 180)) continue;
        const next = variable.value * Math.PI / 180;
        const changed = Math.abs(angleTarget(relation) - next) > 1e-6;
        storeAngleValue(relation, next);
        if (changed) pending.push(relation);
      }
    }
    if (!solve) continue;
    for (const relation of pending) {
      if (relation.type === "distance") {
        const mover = relation.b === ORIGIN_KEY ? relation.a : relation.b;
        movePointToDistance(sketch, relation, mover);
      } else moveSketchAngle(sketch, relation);
      if (sketch === selectedSketch) refresh = true;
      else moved = true;
    }
  }
  if (refresh) refreshSketchAfterRelation();
  else if (moved) refreshSketchDisplay();
  let featuresChanged = false;
  for (const feature of features) {
    const depthVar = variableById(feature.depthVariable);
    if (depthVar && variableNumber(depthVar) > 0 && Math.abs((feature.depth || 0) - depthVar.value) > 1e-4) {
      feature.depth = depthVar.value;
      featuresChanged = true;
    } else if (!depthVar && feature.depthExpression) {
      const ran = evalMeasureExpression(feature.depthExpression, { kind: "distance", fitError: "Enter a depth greater than zero." });
      if (ran.ok && Math.abs((feature.depth || 0) - ran.value) > 1e-4) {
        feature.depth = ran.value;
        featuresChanged = true;
      }
    }
    const startVar = variableById(feature.startOffsetVariable);
    if (startVar && variableNumber(startVar) >= 0 && Math.abs((feature.startOffset || 0) - startVar.value) > 1e-4) {
      feature.startOffset = startVar.value;
      featuresChanged = true;
    } else if (!startVar && feature.startOffsetExpression) {
      const ran = evalMeasureExpression(feature.startOffsetExpression, { kind: "offset", fitError: "Enter an offset of zero or more." });
      if (ran.ok && Math.abs((feature.startOffset || 0) - ran.value) > 1e-4) {
        feature.startOffset = ran.value;
        featuresChanged = true;
      }
    }
    const offsetVar = variableById(feature.offsetVariable);
    if (offsetVar && variableNumber(offsetVar) >= 0 && Math.abs((feature.offset || 0) - offsetVar.value) > 1e-4) {
      feature.offset = offsetVar.value;
      featuresChanged = true;
    } else if (!offsetVar && feature.offsetExpression) {
      const ran = evalMeasureExpression(feature.offsetExpression, { kind: "offset", fitError: "Enter an offset of zero or more." });
      if (ran.ok && Math.abs((feature.offset || 0) - ran.value) > 1e-4) {
        feature.offset = ran.value;
        featuresChanged = true;
      }
    }
    const angleVar = variableById(feature.angleVariable);
    if (angleVar && Number.isFinite(variableNumber(angleVar)) && Math.abs((feature.angle || 0) - angleVar.value) > 1e-4) {
      feature.angle = angleVar.value;
      featuresChanged = true;
    } else if (!angleVar && feature.angleExpression) {
      const ran = evalMeasureExpression(feature.angleExpression, { kind: "number", fitError: "Enter a number or equation." });
      if (ran.ok && Math.abs((feature.angle || 0) - ran.value) > 1e-4) {
        feature.angle = ran.value;
        featuresChanged = true;
      }
    }
  }
  if (featuresChanged && solve) rebuildFeatures();
}

function packSketchRelations(relations) {
  const packed = [];
  for (const relation of relations || []) {
    if (!relation) continue;
    if (relation.type === "distance") {
      if (typeof relation.a !== "string" || typeof relation.b !== "string") continue;
      const value = Number(relation.value);
      if (!Number.isFinite(value) || value <= 0) continue;
      const packedDistance = {
        id: relation.id,
        type: "distance",
        a: relation.a,
        b: relation.b,
        value: Math.round(value * 10000) / 10000,
      };
      if (typeof relation.variable === "string" && variableById(relation.variable)) {
        packedDistance.variable = relation.variable;
      } else if (typeof relation.expression === "string" && relation.expression.trim()) {
        packedDistance.expression = relation.expression.trim();
      }
      packed.push(packedDistance);
      continue;
    }
    if (relation.type === "angle") {
      if (!angleRefsDistinct(relation.a, relation.b, relation.c, relation.d)) continue;
      if (relation.parallel && relation.perpendicular) continue;
      const value = angleTarget(relation);
      if (!Number.isFinite(value) || value < 0 || value > Math.PI) continue;
      if (!(value > 0) && !relation.parallel) continue;
      const packedAngle = {
        id: relation.id,
        type: "angle",
        a: relation.a,
        b: relation.b,
        c: relation.c,
        d: relation.d,
        value: relation.parallel ? 0 : Math.round(value * 1e8) / 1e8,
      };
      if (relation.perpendicular) packedAngle.perpendicular = true;
      if (relation.parallel) packedAngle.parallel = true;
      if (!relation.perpendicular && typeof relation.variable === "string" && variableById(relation.variable)) {
        packedAngle.variable = relation.variable;
      } else if (!relation.perpendicular && typeof relation.expression === "string" && relation.expression.trim()) {
        packedAngle.expression = relation.expression.trim();
      }
      packed.push(packedAngle);
      continue;
    }
    if (relation.type === "radius") {
      if (typeof relation.center !== "string" || typeof relation.start !== "string" || typeof relation.end !== "string") continue;
      if (relation.center === relation.start || relation.center === relation.end || relation.start === relation.end) continue;
      const packedRadius = {
        id: relation.id,
        type: "radius",
        center: relation.center,
        start: relation.start,
        end: relation.end,
      };
      if (relation.driven === "end") packedRadius.driven = "end";
      packed.push(packedRadius);
      continue;
    }
    if (relation.type === "equal") {
      if (!equalRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
      packed.push({
        id: relation.id,
        type: "equal",
        a: relation.a,
        b: relation.b,
        c: relation.c,
        d: relation.d,
      });
      continue;
    }
    if (relation.type === "midpoint") {
      if (!midpointRefsOk(relation.point, relation.a, relation.b)) continue;
      packed.push({
        id: relation.id,
        type: "midpoint",
        point: relation.point,
        a: relation.a,
        b: relation.b,
      });
      continue;
    }
    if (relation.type === "concentric") {
      if (!concentricRefsOk(relation.a, relation.b)) continue;
      packed.push({ id: relation.id, type: "concentric", a: relation.a, b: relation.b });
      continue;
    }
    if (relation.type === "tangent") {
      const line = relation.line === true;
      if (line) {
        if (!lineTangentRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
      } else if (!circleTangentRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
      const packedTangent = {
        id: relation.id,
        type: "tangent",
        a: relation.a,
        b: relation.b,
        c: relation.c,
        d: relation.d,
      };
      if (line) packedTangent.line = true;
      if (!line && relation.internal) packedTangent.internal = true;
      packed.push(packedTangent);
      continue;
    }
    if (relation.type === "normal") {
      if (!normalRefsOk(relation.a, relation.b, relation.center)) continue;
      packed.push({
        id: relation.id,
        type: "normal",
        a: relation.a,
        b: relation.b,
        center: relation.center,
      });
      continue;
    }
    if (relation.type === "collinear") {
      if (!collinearRefsOk(relation.a, relation.b, relation.c, relation.d)) continue;
      packed.push({
        id: relation.id,
        type: "collinear",
        a: relation.a,
        b: relation.b,
        c: relation.c,
        d: relation.d,
      });
      continue;
    }
    if (relation.type === "fixed") {
      const at = fixedAt(relation);
      if (!fixedRefsOk(relation.point) || !at) continue;
      packed.push({
        id: relation.id,
        type: "fixed",
        point: relation.point,
        at: [
          Math.round(at[0] * 10000) / 10000,
          Math.round(at[1] * 10000) / 10000,
        ],
      });
      continue;
    }
    if (relation.type !== "line") continue;
    if (typeof relation.point !== "string" || typeof relation.through !== "string") continue;
    const record = {
      id: relation.id,
      type: "line",
      point: relation.point,
      through: relation.through,
    };
    if (relation.axis === "x" || relation.axis === "y") record.axis = relation.axis;
    else if (typeof relation.toward === "string") record.toward = relation.toward;
    else continue;
    packed.push(record);
  }
  return packed;
}

function packSketchLines(lines, points) {
  const ids = new Set((points || []).map((point) => point && point.id));
  const packed = [];
  const seen = new Set();
  for (const line of lines || []) {
    if (!line || !ids.has(line.a) || !ids.has(line.b) || line.a === line.b) continue;
    const key = [line.a, line.b].slice().sort().join(":");
    if (seen.has(key)) continue;
    seen.add(key);
    const packedLine = { id: line.id, a: line.a, b: line.b };
    if (line.construction) packedLine.construction = true;
    packed.push(packedLine);
  }
  return packed;
}

function readSketchLines(list, points) {
  if (!Array.isArray(list)) return [];
  const ids = new Set((points || []).map((point) => point.id));
  const seen = new Set();
  const lines = [];
  for (const record of list) {
    if (!record) continue;
    const a = typeof record.a === "string" ? record.a : "";
    const b = typeof record.b === "string" ? record.b : "";
    if (!a || !b || a === b || !ids.has(a) || !ids.has(b)) continue;
    if (lines.some((line) => (line.a === a && line.b === b) || (line.a === b && line.b === a))) continue;
    let id = typeof record.id === "string" && record.id ? record.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    const line = { id, a, b };
    if (record.construction === true) line.construction = true;
    lines.push(line);
  }
  return lines;
}

function packSketchArcs(arcs, points) {
  const ids = new Set((points || []).map((point) => point && point.id));
  const packed = [];
  const seen = new Set();
  for (const arc of arcs || []) {
    if (!arc || !ids.has(arc.center) || !ids.has(arc.start)) continue;
    const full = !!arc.full;
    const end = full ? arc.start : arc.end;
    if (!ids.has(end) || arc.center === arc.start || arc.center === end) continue;
    if (!full && arc.start === end) continue;
    let id = typeof arc.id === "string" && arc.id ? arc.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    packed.push({
      id,
      center: arc.center,
      start: arc.start,
      end,
      full,
      clockwise: full ? true : !!arc.clockwise,
    });
  }
  return packed;
}

function readSketchArcs(list, points) {
  if (!Array.isArray(list)) return [];
  const ids = new Set((points || []).map((point) => point.id));
  const seen = new Set();
  const arcs = [];
  for (const record of list) {
    if (!record) continue;
    const center = typeof record.center === "string" ? record.center : "";
    const start = typeof record.start === "string" ? record.start : "";
    const full = record.full === true || record.end === start;
    const end = full ? start : (typeof record.end === "string" ? record.end : "");
    if (!center || !start || !end || !ids.has(center) || !ids.has(start) || !ids.has(end)) continue;
    if (center === start || center === end) continue;
    if (!full && start === end) continue;
    let id = typeof record.id === "string" && record.id ? record.id : newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    arcs.push({
      id,
      center,
      start,
      end,
      full,
      clockwise: full ? true : record.clockwise === true,
    });
  }
  return arcs;
}

function packSketchPoints(points) {
  const packed = [];
  for (const point of points || []) {
    if (!point || !point.at || point.imageId) continue;
    packed.push({
      id: point.id,
      at: [
        Math.round(point.at[0] * 10000) / 10000,
        Math.round(point.at[1] * 10000) / 10000,
      ],
    });
  }
  return packed;
}

function packSketch(sketch) {
  ensureSketchSplineArms(sketch);
  const packed = {
    ...(sketch.extras || {}),
    id: sketch.id,
    name: sketch.name,
    plane: sketch.plane,
    curves: (sketch.curves || []).map(packCurve).filter(Boolean),
  };
  if (storesPlaneFrame(sketch.plane)) {
    const frame = packPlaneAxes(livePlaneAxes(sketch.plane) || storedPlaneAxes(sketch.plane) || readPlaneAxes(sketch.planeFrame));
    if (frame) packed.planeFrame = frame;
  }
  const points = packSketchPoints(sketch.points);
  if (points.length) packed.points = points;
  const lines = packSketchLines(sketch.lines, sketch.points);
  if (lines.length) packed.lines = lines;
  const arcs = packSketchArcs(sketch.arcs, sketch.points);
  if (arcs.length) packed.arcs = arcs;
  const relations = packSketchRelations(sketch.relations);
  if (relations.length) packed.relations = relations;
  const topologyRefs = packTopologyRefs(sketch);
  if (topologyRefs) packed.topologyRefs = topologyRefs;
  const images = (sketch.images || []).map(packSketchImage).filter(Boolean);
  if (images.length) packed.images = images;
  packed.hidden = !!sketch.hidden;
  return packed;
}

function packSketchImage(image) {
  if (!image) return null;
  if (image.retained) return image.retained;
  if (!image.center) return null;
  const packed = {
    ...(image.extras || {}),
    id: image.id,
    name: image.name || "image",
    mime: image.mime || "",
    data: image.dataUrl || "",
    hidden: !!image.hidden,
    seeThrough: !!image.seeThrough,
    center: [
      Math.round(image.center[0] * 10000) / 10000,
      Math.round(image.center[1] * 10000) / 10000,
    ],
    width: image.width,
    height: image.height,
    aspect: image.aspect,
  };
  if (image.flipX) packed.flipX = true;
  if (image.flipY) packed.flipY = true;
  if (Math.abs(image.angle || 0) > 1e-8) packed.angle = Math.round(image.angle * 1e6) / 1e6;
  if (image.anchors) {
    const anchors = {};
    for (const role of IMAGE_ANCHOR_ROLES) {
      if (typeof image.anchors[role] === "string" && image.anchors[role]) anchors[role] = image.anchors[role];
    }
    if (Object.keys(anchors).length) packed.anchors = anchors;
  }
  return packed;
}

function readSketchImage(record, seen) {
  if (!record || typeof record !== "object") return null;
  const center = readOffset(record.center);
  const width = Number(record.width);
  const height = Number(record.height);
  const dataUrl = typeof record.data === "string" ? record.data : "";
  if (!center || !(width > 0) || !(height > 0) || !dataUrl) return { retained: record };
  let id = typeof record.id === "string" && record.id ? record.id : newId();
  if (seen.has(id)) id = newId();
  seen.add(id);
  const aspect = Number(record.aspect);
  return {
    id,
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "image",
    mime: typeof record.mime === "string" ? record.mime : "",
    dataUrl,
    hidden: !!record.hidden,
    seeThrough: !!record.seeThrough,
    center,
    width,
    height,
    aspect: aspect > 0 ? aspect : width / height,
    flipX: !!record.flipX,
    flipY: !!record.flipY,
    angle: Number.isFinite(Number(record.angle)) ? Number(record.angle) : 0,
    anchors: readImageAnchors(record.anchors),
    extras: splitRecord(record, IMAGE_KEYS),
  };
}

function readImageAnchors(record) {
  if (!record || typeof record !== "object") return null;
  const anchors = {};
  for (const role of IMAGE_ANCHOR_ROLES) {
    if (typeof record[role] === "string" && record[role]) anchors[role] = record[role];
  }
  return Object.keys(anchors).length ? anchors : null;
}

function readSketchImages(list, seen) {
  if (!Array.isArray(list)) return [];
  const images = [];
  for (const record of list) {
    const image = readSketchImage(record, seen);
    if (image) images.push(image);
  }
  return images;
}

function readSketchCurves(list, points) {
  if (!Array.isArray(list)) return [];
  const curves = [];
  const seen = new Set();
  for (const record of list) {
    const curve = readSpline(record, points);
    if (!curve) continue;
    if (seen.has(curve.id)) curve.id = newId();
    seen.add(curve.id);
    curves.push(curve);
  }
  return curves;
}

function packOffset(offset) {
  if (!Array.isArray(offset)) return null;
  return [Math.round(offset[0] * 10000) / 10000, Math.round(offset[1] * 10000) / 10000];
}

function packHandle(record) {
  if (Array.isArray(record)) return packOffset(record);
  if (!isSplitHandle(record)) return null;
  return {
    locked: false,
    pos: packOffset(record.pos) || [0, 0],
    neg: packOffset(record.neg) || [0, 0],
  };
}

function adoptLegacyRectangles(records, points, lines, relations) {
  if (!Array.isArray(records)) return;
  const sketch = { points, lines, relations };
  for (const record of records) {
    if (!record || record.type !== "rectangle") continue;
    const first = readOffset(record.points && record.points[0]);
    const second = readOffset(record.points && record.points[1]);
    const corners = rectangleCorners(first, second, record.mode === "center" ? "center" : "corner");
    if (!corners) continue;
    commitRectangleCorners(sketch, corners, [], false);
  }
}

function packCurve(curve) {
  if (!curve || curve.type !== "spline") return null;
  return packSpline(curve);
}

function packSpline(curve) {
  if (!curve || !Array.isArray(curve.pointIds) || curve.pointIds.length < 2) return null;
  const packed = {
    type: "spline",
    id: curve.id,
    closed: !!curve.closed,
    pointIds: curve.pointIds.slice(),
  };
  const handles = (curve.handles || []).map((record) => packHandle(record));
  if (handles.some((record) => record)) packed.handles = handles;
  if (Array.isArray(curve.arms) && curve.arms.length === curve.pointIds.length) {
    packed.arms = curve.arms.map((arm) => {
      const packedArm = {
        pos: arm.pos,
        neg: arm.neg,
        posLine: arm.posLine,
        negLine: arm.negLine,
        locked: arm.locked !== false,
      };
      if (arm.collinear) packedArm.collinear = arm.collinear;
      if (arm.equal) packedArm.equal = arm.equal;
      return packedArm;
    });
  }
  return packed;
}

function setPartTransparent(mesh, transparent) {
  mesh.userData.seeThrough = transparent;
  if (mesh.userData.kind === "image") {
    const image = imageRecordOf(mesh);
    if (image) image.seeThrough = transparent;
  }
  const material = mesh.material;
  material.transparent = transparent;
  material.opacity = transparent ? 0.35 : 1;
  material.depthWrite = !transparent;
  material.needsUpdate = true;
}

function syncImages() {
  for (const mesh of imageMeshes) {
    const sketch = sketchOfImage(mesh);
    mesh.visible = mode === "3d" && !mesh.userData.hiddenByUser && (!sketch || sketchIsVisible(sketch));
  }
  if (selectedImage && !selectedImage.visible) selectImage(null);
}

function setImageVisible(mesh, visible) {
  mesh.userData.hiddenByUser = !visible;
  const image = imageRecordOf(mesh);
  if (image) image.hidden = !visible;
  syncImages();
}

function showAllParts() {
  historyNote();
  for (const mesh of meshes) setPartVisible(mesh, true);
  for (const feature of features) feature.hidden = false;
  for (const sketch of sketches) sketch.hidden = false;
  originHidden = false;
  originGroup.visible = mode === "3d";
  for (const plane of datumPlanes) setDatumVisible(plane, true);
  paintPlanes();
  for (const mesh of imageMeshes) {
    mesh.userData.hiddenByUser = false;
    const image = imageRecordOf(mesh);
    if (image) image.hidden = false;
  }
  rebuildTree();
  rebuildSketchLines();
  syncImages();
}

function makeAllOpaque() {
  historyNote();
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
const PROJECT_KEYS = new Set(["format", "version", "parts", "images", "sketches", "features", "order", "objects", "parameters", "view"]);
const IMAGE_KEYS = new Set(["id", "name", "mime", "data", "hidden", "seeThrough", "center", "width", "height", "aspect", "flipX", "flipY", "angle", "anchors"]);
const LEGACY_IMAGE_KEYS = new Set(["id", "name", "mime", "data", "placedMode", "hidden", "seeThrough", "frame"]);
const SKETCH_KEYS = new Set(["id", "name", "plane", "planeFrame", "curves", "points", "lines", "arcs", "relations", "images", "topologyRefs", "hidden"]);
const FRAME_KEYS = new Set(["center", "xAxis", "yAxis", "normal", "width", "height", "aspect"]);
const IMAGE_LIFT = 0.45;
const IMAGE_LIFT_STEP = 0.06;
const PROJECT_TYPES = [{
  description: "Talking head project",
  accept: { "application/json": [".json"] },
}];

let placeState = "idle";
let loadToken = 0;
let partsDocument = { parts: [] };
let projectObjects = [];
let projectParameters = {};
let projectExtras = {};
let projectVersion = PROJECT_VERSION;
let viewExtras = {};
let projectName = "talking-head.json";
let projectPath = "";
// Set when the project came from GitHub: { owner, repo, branch, path, sha }.
let githubSource = null;
let projectBusy = false;
let projectToken = 0;

function showPlacePrompt(text) {
  placePromptText.textContent = text;
  placePrompt.hidden = false;
  addSketchButton.setAttribute("aria-pressed", "true");
  viewport.classList.add("placing");
}

function hidePlacePrompt() {
  placePrompt.hidden = true;
  addSketchButton.setAttribute("aria-pressed", "false");
  viewport.classList.remove("placing");
}

function cancelSketchArm() {
  if (!sketchArm) return;
  sketchArm = false;
  if (placeState === "idle") hidePlacePrompt();
  else addSketchButton.setAttribute("aria-pressed", "false");
  paintPlanes();
}

function beginSketchArm() {
  cancelPlace();
  cancelPlane();
  cancelBoolean();
  cancelMirror();
  sketchArm = true;
  if (mode !== "3d") setMode("3d");
  showPlacePrompt("Select a plane or a face.");
  paintPlanes();
}

function cancelPlace() {
  if (placeState === "idle") return;
  placeState = "idle";
  loadToken += 1;
  if (imageButton) imageButton.setAttribute("aria-pressed", "false");
  if (imageHint) imageHint.hidden = true;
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

if (sketchConfirm) {
  sketchConfirm.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
  });
}
if (sketchSaveButton) {
  sketchSaveButton.addEventListener("click", () => {
    closeMenu();
    exitDesignSketchEdit();
  });
}
if (sketchCancelButton) {
  sketchCancelButton.addEventListener("click", () => {
    closeMenu();
    cancelDesignSketchEdit();
  });
}

perspectiveButton.addEventListener("click", () => {
  perspectiveOn = !perspectiveOn;
  perspectiveButton.setAttribute("aria-pressed", String(perspectiveOn));
  perspectiveButton.title = perspectiveOn
    ? "Perspective is on"
    : "Perspective is off, so a straight-on face hides walls that face sideways";
});

imageButton.addEventListener("click", () => {
  closeMenu();
  if (!sketchEditActive() || placeState !== "idle") return;
  imageFileInput.click();
});

if (variableButton) variableButton.addEventListener("click", () => createVariable());

addSketchButton.addEventListener("click", () => {
  closeMenu();
  cancelPlane();
  cancelBoolean();
  cancelMirror();
  if (sketchArm) {
    cancelSketchArm();
    return;
  }
  if (selectedPlane) {
    if (mode !== "3d") setMode("3d");
    createSketch(selectedPlane.userData.axis);
    return;
  }
  beginSketchArm();
  paintPlanes();
});

document.getElementById("place-cancel").addEventListener("click", () => {
  if (sketchArm) cancelSketchArm();
  else cancelPlace();
});

imageFileInput.addEventListener("change", async () => {
  const file = imageFileInput.files && imageFileInput.files[0];
  imageFileInput.value = "";
  if (!file) return;
  const sketch = selectedSketch;
  if (!sketch || mode !== "3d") return;
  const sketchId = sketch.id;
  const token = ++loadToken;
  placeState = "loading";
  paintSplineTool();
  if (status.textContent === IMAGE_ERROR) status.textContent = "";
  try {
    const dataUrl = await readFileAsDataUrl(file);
    if (token !== loadToken) return;
    const element = await loadImageElement(dataUrl);
    if (token !== loadToken) return;
    if (!element.naturalWidth || !element.naturalHeight) throw new Error(IMAGE_ERROR);
    const host = sketches.find((item) => item.id === sketchId);
    if (!host) throw new Error(IMAGE_ERROR);
    const aspect = element.naturalWidth / element.naturalHeight;
    const placement = sketchImagePlacement(host, aspect);
    const image = {
      id: newId(),
      name: file.name || "image",
      mime: file.type || "",
      dataUrl,
      hidden: false,
      seeThrough: false,
      center: placement.center,
      width: placement.width,
      height: placement.height,
      aspect,
      flipX: false,
      flipY: false,
      angle: 0,
      anchors: {},
      extras: {},
    };
    historyNote();
    if (!host.images) host.images = [];
    host.images.push(image);
    bindImageAnchors(host, image);
    const mesh = addImageMesh(host, image, textureFromImage(element));
    imagesGroup.updateMatrixWorld(true);
    placeState = "idle";
    paintSplineTool();
    fitDatumPlanes();
    selectImage(mesh);
  } catch (error) {
    if (token !== loadToken) return;
    placeState = "idle";
    paintSplineTool();
    status.textContent = IMAGE_ERROR;
    console.error(error);
  }
});

// Keep the picture's aspect and grow it until the sketch bounds sit inside it.
function coverSize(width, height, aspect) {
  const boundsW = Math.max(width, 0.001);
  const boundsH = Math.max(height, 0.001);
  const imageAspect = Math.max(aspect, 0.001);
  const planeH = Math.max(boundsH, boundsW / imageAspect);
  return { width: planeH * imageAspect, height: planeH };
}

function sketchOfImage(mesh) {
  if (!mesh) return null;
  return sketches.find((sketch) => sketch.id === mesh.userData.sketchId) || null;
}

function imageRecordOf(mesh) {
  const sketch = sketchOfImage(mesh);
  if (!sketch || !Array.isArray(sketch.images)) return null;
  return sketch.images.find((image) => image && image.id === mesh.userData.id) || null;
}

function imageLift(sketch, image) {
  const list = sketch && sketch.images || [];
  const index = Math.max(0, list.findIndex((item) => item && item.id === image.id));
  return IMAGE_LIFT + index * IMAGE_LIFT_STEP;
}

// The picture lies on the sketch plane. flipX and flipY keep a picture that was
// placed on the back of that plane facing the same way. angle turns it in the plane.
function frameForSketchImage(sketch, image) {
  const basis = planeFrame(sketch.plane);
  const angle = image.angle || 0;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const xSign = image.flipX ? -1 : 1;
  const ySign = image.flipY ? -1 : 1;
  const center = basis.origin.clone()
    .addScaledVector(basis.xAxis, image.center[0])
    .addScaledVector(basis.yAxis, image.center[1])
    .addScaledVector(basis.normal, imageLift(sketch, image));
  return {
    center,
    xAxis: basis.xAxis.clone().multiplyScalar(c * xSign).addScaledVector(basis.yAxis, s * xSign),
    yAxis: basis.xAxis.clone().multiplyScalar(-s * ySign).addScaledVector(basis.yAxis, c * ySign),
    normal: basis.normal.clone(),
    width: image.width,
    height: image.height,
    aspect: image.aspect > 0 ? image.aspect : image.width / Math.max(image.height, 0.001),
    angle,
  };
}

function commitImageFrame(mesh) {
  const image = imageRecordOf(mesh);
  const sketch = sketchOfImage(mesh);
  const frame = mesh && mesh.userData.frame;
  if (!image || !sketch || !frame) return;
  const basis = planeFrame(sketch.plane);
  const local = frame.center.clone().sub(basis.origin);
  image.center = [
    Math.round(local.dot(basis.xAxis) * 10000) / 10000,
    Math.round(local.dot(basis.yAxis) * 10000) / 10000,
  ];
  image.width = frame.width;
  image.height = frame.height;
  image.aspect = frame.aspect;
  image.angle = Number.isFinite(frame.angle) ? frame.angle : (image.angle || 0);
  placeImageAnchors(sketch, image);
}

function bindImageAnchors(sketch, image) {
  if (!sketch || !image || image.retained || !image.center) return;
  if (!image.anchors) image.anchors = {};
  if (!Number.isFinite(image.angle)) image.angle = 0;
  if (!sketch.points) sketch.points = [];
  const used = new Set(sketch.points.map((point) => point && point.id));
  for (const role of IMAGE_ANCHOR_ROLES) {
    let id = image.anchors[role];
    const taken = id && sketch.points.find((point) => point && point.id === id);
    if (!id || (taken && taken.imageId && taken.imageId !== image.id)) {
      do { id = newId(); } while (used.has(id));
    }
    image.anchors[role] = id;
    let point = sketch.points.find((item) => item && item.id === id);
    if (!point) {
      point = { id, at: [0, 0], imageId: image.id, role };
      sketch.points.push(point);
      used.add(id);
    } else {
      point.imageId = image.id;
      point.role = role;
    }
  }
  placeImageAnchors(sketch, image);
}

function bindSketchImages(sketch) {
  for (const image of sketch.images || []) bindImageAnchors(sketch, image);
}

function refreshSketchImages(sketch) {
  if (!sketch) return;
  for (const image of sketch.images || []) {
    if (!image || image.retained || !image.center) continue;
    placeImageAnchors(sketch, image);
    const mesh = imageMeshes.find((item) => item.userData.id === image.id);
    if (!mesh) continue;
    mesh.userData.frame = frameForSketchImage(sketch, image);
    writeImageMatrix(mesh);
  }
  if (selectedImage && sketchOfImage(selectedImage) && sketchOfImage(selectedImage).id === sketch.id) layoutHandles();
  layoutDesignSketch();
  rebuildSketchLines();
}

function poseWeightsFor(image) {
  return new Map([[image.id, { center: 1, angle: 2000, width: 2000 }]]);
}

function settleImagePose(mesh) {
  const image = imageRecordOf(mesh);
  const sketch = sketchOfImage(mesh);
  if (!image || !sketch) return;
  commitImageFrame(mesh);
  if (!imageHasRelation(sketch, image)) {
    layoutDesignSketch();
    rebuildSketchLines();
    return;
  }
  solveSketchDistances(sketch, null, null, undefined, poseWeightsFor(image));
  mesh.userData.frame = frameForSketchImage(sketch, image);
  writeImageMatrix(mesh);
  layoutHandles();
}

function sketchImagePlacement(sketch, aspect) {
  const basis = planeFrame(sketch.plane);
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  const include = (u, v) => {
    if (!Number.isFinite(u) || !Number.isFinite(v)) return;
    if (u < minU) minU = u;
    if (v < minV) minV = v;
    if (u > maxU) maxU = u;
    if (v > maxV) maxV = v;
  };
  partsGroup.updateMatrixWorld(true);
  const vertex = new THREE.Vector3();
  for (const mesh of meshes) {
    const position = mesh.geometry.attributes.position;
    if (!position) continue;
    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      const uv = planeUv(basis, vertex);
      include(uv[0], uv[1]);
    }
  }
  for (const point of sketch.points || []) if (point && point.at) include(point.at[0], point.at[1]);
  if (!Number.isFinite(minU) || maxU - minU < 1e-3 || maxV - minV < 1e-3) {
    const height = 160;
    return { center: [0, 0], width: height * aspect, height };
  }
  const size = coverSize(maxU - minU, maxV - minV, aspect);
  return {
    center: [(minU + maxU) / 2, (minV + maxV) / 2],
    width: size.width,
    height: size.height,
  };
}

function addImageMesh(sketch, image, texture) {
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(imageUnitGeometry, material);
  mesh.matrixAutoUpdate = false;
  mesh.userData.kind = "image";
  mesh.userData.id = image.id;
  mesh.userData.sketchId = sketch.id;
  mesh.userData.name = image.name || "image";
  mesh.userData.mime = image.mime || "";
  mesh.userData.dataUrl = image.dataUrl || "";
  mesh.userData.recordExtras = image.extras || {};
  mesh.userData.hiddenByUser = !!image.hidden;
  mesh.userData.seeThrough = false;
  mesh.userData.frame = frameForSketchImage(sketch, image);
  if (image.seeThrough) setPartTransparent(mesh, true);
  writeImageMatrix(mesh);
  imagesGroup.add(mesh);
  imageMeshes.push(mesh);
  mesh.renderOrder = 2 + imageMeshes.length;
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

function removeImageMesh(mesh) {
  if (!mesh) return;
  if (handleDrag && handleDrag.mesh === mesh) dropHandleDrag();
  if (selectedImage === mesh) {
    selectedImage = null;
    layoutHandles();
  }
  objectSelection = objectSelection.filter((item) => item.kind !== "image" || item.key !== mesh.userData.id);
  const index = imageMeshes.indexOf(mesh);
  if (index >= 0) imageMeshes.splice(index, 1);
  edgeMaps.delete(mesh.userData.id);
  imagesGroup.remove(mesh);
  const material = mesh.material;
  if (material) {
    if (material.map) material.map.dispose();
    material.dispose();
  }
}

function deleteImage(mesh) {
  if (!mesh) return;
  if (handleDrag && handleDrag.mesh === mesh) dropHandleDrag();
  historyNote();
  const sketch = sketchOfImage(mesh);
  const image = imageRecordOf(mesh);
  if (sketch && image) {
    const drop = new Set(IMAGE_ANCHOR_ROLES.map((role) => image.anchors && image.anchors[role]).filter(Boolean));
    if (drop.size) {
      sketch.points = (sketch.points || []).filter((point) => point && !drop.has(point.id));
      sketch.relations = (sketch.relations || []).filter((relation) => (
        relationPointRefs(relation).every((ref) => ref === ORIGIN_KEY || !drop.has(ref))
      ));
      sketch.lines = (sketch.lines || []).filter((line) => line && !drop.has(line.a) && !drop.has(line.b));
      detachSketchArcs(sketch, drop);
      pointSelection = pointSelection.filter((id) => !drop.has(id));
    }
  }
  if (sketch && Array.isArray(sketch.images)) {
    sketch.images = sketch.images.filter((item) => item.id !== mesh.userData.id);
  }
  const dropped = objectSelection.some((item) => item.kind === "image" && item.key === mesh.userData.id) || selectedImage === mesh;
  removeImageMesh(mesh);
  if (dropped) {
    paintObjectSelection();
    syncNameplate();
    syncTreeSelection(selectionKey());
    syncSketchChrome();
  } else if (sketch && selectedSketch === sketch) {
    syncDesignSketchModel();
    layoutDesignSketch();
    rebuildSketchLines();
  }
}

// Look straight at the nearer side, framed on that object. A plane rolls so
// one of its axes lies vertical, using the 90° turn closer to the current view.
function lookNormalTo(mesh, localNormal, point) {
  mesh.updateWorldMatrix(true, false);
  const normal = new THREE.Vector3();
  const up = new THREE.Vector3();
  const onPlane = mesh.userData.kind === "plane"
    || mesh.userData.kind === "image"
    || !localNormal
    || Math.abs(localNormal.z) > 0.5;
  let aligned = false;
  if (onPlane) {
    const xAxis = new THREE.Vector3(1, 0, 0).transformDirection(mesh.matrixWorld);
    const yAxis = new THREE.Vector3(0, 1, 0).transformDirection(mesh.matrixWorld);
    if (xAxis.lengthSq() > 1e-8 && yAxis.lengthSq() > 1e-8) {
      xAxis.normalize();
      yAxis.normalize();
      normal.crossVectors(xAxis, yAxis).normalize();
      viewAxes();
      const turns = [yAxis, yAxis.clone().negate(), xAxis, xAxis.clone().negate()];
      up.copy(turns[0]);
      let best = up.dot(viewUp);
      for (let i = 1; i < turns.length; i++) {
        const dot = turns[i].dot(viewUp);
        if (dot > best) {
          best = dot;
          up.copy(turns[i]);
        }
      }
      aligned = true;
    }
  }
  if (!aligned) {
    if (localNormal) normal.copy(localNormal).transformDirection(mesh.matrixWorld);
    else if (mode === "sheet") normal.set(0, 0, 1);
    else if (mesh.userData.part) {
      const n = mesh.userData.part.plane.normal;
      normal.set(n[0], n[1], n[2]);
    } else normal.set(0, 0, 1);
    if (normal.lengthSq() < 1e-8) normal.set(0, 0, 1);
    normal.normalize();
    up.copy(camera.up);
    if (Math.abs(normal.dot(up)) > 0.92) {
      up.set(0, 0, 1);
      if (Math.abs(normal.dot(up)) > 0.92) up.set(0, 1, 0);
    }
  }
  if (normal.dot(faceQuery.copy(camera.position).sub(point)) < 0) normal.negate();
  up.addScaledVector(normal, -normal.dot(up));
  if (up.lengthSq() < 1e-8) up.set(0, 0, 1);
  up.normalize();

  const frameRoot = mesh.userData.kind === "plane" && meshes.length ? partsGroup : mesh;
  const sphere = new THREE.Box3().setFromObject(frameRoot).getBoundingSphere(new THREE.Sphere());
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

function lookNormalToSketch(mesh) {
  const bounds = sketchBounds(mesh.userData.part);
  const local = new THREE.Vector3();
  if (bounds) local.set(bounds.minX + bounds.w / 2, bounds.minY + bounds.h / 2, 0);
  mesh.updateWorldMatrix(true, false);
  const point = local.applyMatrix4(mesh.matrixWorld);
  lookNormalTo(mesh, new THREE.Vector3(0, 0, 1), point);
}

function closeMenu() {
  menu.hidden = true;
  menu.replaceChildren();
  if (fileMenuButton) fileMenuButton.setAttribute("aria-expanded", "false");
  closeRectMenu();
  closeConstructionMenu();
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
      historyNote();
      if (image) setImageVisible(mesh, mesh.userData.hiddenByUser);
      else setPartVisible(mesh, !mesh.visible);
    }),
    menuItem(mesh.userData.seeThrough ? "Make opaque" : "Make transparent", () => {
      historyNote();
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
  for (const loop of part.loops || []) {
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
    historyNote();
    if (!alignFrameToPupils(frame, eyes, imgW, imgH, targets)) {
      status.textContent = PUPIL_FIT;
      return;
    }
    writeImageMatrix(mesh);
    commitImageFrame(mesh);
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

function openPlaneMenu(event, plane, { reveal = true, point = null } = {}) {
  selectPlane(plane, { reveal });
  const focus = point ? point.clone() : plane.getWorldPosition(new THREE.Vector3());
  menu.replaceChildren(
    menuItem("Normal", () => lookNormalTo(plane, new THREE.Vector3(0, 0, 1), focus))
  );
  placeMenu(event.clientX, event.clientY);
}

function openOriginMenu(event, { reveal = true } = {}) {
  selectOrigin({ reveal });
  menu.replaceChildren(menuItem("Look at", lookAtOrigin));
  placeMenu(event.clientX, event.clientY);
}

function sketchAcceptsOrigin() {
  return !!(
    sketchEditActive()
    && placeState === "idle"
    && !sketchArm
    && !splineTool
    && !splineDraft
    && !pointTool
    && !lineTool
    && !edgeTool
    && !rectangleTool
    && !circleTool
    && !arcTool
    && !trimTool
  );
}

function selectSketchOrigin(shiftKey) {
  sketchOriginSelected = shiftKey ? !sketchOriginSelected : true;
  paintOrigin();
}

function openSketchOriginMenu(event) {
  if (!sketchOriginSelected) {
    sketchOriginSelected = true;
    paintOrigin();
  }
  menu.replaceChildren();
  const chosen = coincidentSelection();
  if (chosen && chosen.specs[0] && chosen.specs[0].through === ORIGIN_KEY) {
    appendCoincidentChoice(chosen.specs, chosen.moverId);
  }
  menu.append(menuItem("Look at", lookAtOrigin));
  placeMenu(event.clientX, event.clientY);
}

function openPartMenu(event, hit) {
  menu.replaceChildren();
  if (hit) selectMesh(hit.mesh);
  const mesh = hit ? hit.mesh : null;
  const sketching = editingMesh();
  if (sketching && (!mesh || mesh === sketching)) {
    menu.append(menuItem("Normal", () => lookNormalToSketch(sketching)));
    appendVisibilityItems(mesh || sketching, "Hide part", "Show part");
  } else if (mesh) {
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
  return imageMeshes.some((mesh) => mesh.userData.hiddenByUser || mesh.userData.seeThrough);
}

function originClientPoint() {
  const cam = viewCamera();
  originView.set(0, 0, 0).applyMatrix4(cam.matrixWorldInverse);
  if (originView.z > -0.05) return null;
  originView.set(0, 0, 0).project(cam);
  if (!Number.isFinite(originView.x) || !Number.isFinite(originView.y)) return null;
  if (Math.abs(originView.x) > 1.05 || Math.abs(originView.y) > 1.05) return null;
  const rect = renderer.domElement.getBoundingClientRect();
  return {
    x: rect.left + (originView.x * 0.5 + 0.5) * rect.width,
    y: rect.top + (-originView.y * 0.5 + 0.5) * rect.height,
  };
}

function originNearPointer(event) {
  const at = originClientPoint();
  if (!at) return false;
  return Math.hypot(event.clientX - at.x, event.clientY - at.y) <= ORIGIN_PICK_PX;
}

function originHitsMarquee(rect) {
  const at = originClientPoint();
  if (!at) return false;
  return pointInRect(at.x, at.y, rect);
}

function pickHit(event, { images = true, planes = true } = {}) {
  eventToPointer(event);
  raycaster.setFromCamera(pointer, viewCamera());
  if (planes && mode === "3d" && originGroup.visible && originNearPointer(event)) {
    return { kind: "origin", point: new THREE.Vector3(0, 0, 0), faceNormal: null };
  }
  const targets = [];
  for (const mesh of meshes) if (mesh.visible) targets.push(mesh);
  if (labels.visible) {
    for (const sprite of labels.children) if (sprite.visible) targets.push(sprite);
  }
  if (images) {
    for (const mesh of imageMeshes) if (mesh.visible) targets.push(mesh);
  }
  const hit = raycaster.intersectObjects(targets, false)[0];
  if (hit) {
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
  if (!planes || mode !== "3d" || !planesGroup.visible) return null;
  const planeHit = raycaster.intersectObjects(allPlanes().filter((plane) => plane.visible), false)[0];
  if (!planeHit) return null;
  return { kind: "plane", mesh: planeHit.object, point: planeHit.point.clone(), faceNormal: null };
}

function sketchClientDistance(sketch, event) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const host = viewport.getBoundingClientRect();
  let best = Infinity;
  const consider = (samples) => {
    if (!samples || samples.length < 2) return;
    for (let i = 0; i < samples.length - 1; i++) {
      const a = projectPlanePoint(sketch.plane, samples[i][0], samples[i][1], width, height);
      const b = projectPlanePoint(sketch.plane, samples[i + 1][0], samples[i + 1][1], width, height);
      if (!a || !b) continue;
      const ax = host.left + a.x;
      const ay = host.top + a.y;
      const bx = host.left + b.x;
      const by = host.top + b.y;
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((event.clientX - ax) * dx + (event.clientY - ay) * dy) / len2));
      best = Math.min(best, Math.hypot(event.clientX - (ax + dx * t), event.clientY - (ay + dy * t)));
    }
  };
  for (const curve of sketch.curves || []) {
    if (curve.type === "spline") consider(sampleSplineCurve(splineCoords(sketch, curve), curve.closed, sampleSplineHandles(sketch, curve)));
  }
  for (const line of sketch.lines || []) consider(sketchLineEnds(sketch, line));
  for (const arc of sketch.arcs || []) consider(sketchArcSamples(sketch, arc));
  for (const point of sketch.points || []) {
    if (!point || !point.at) continue;
    const at = projectPlanePoint(sketch.plane, point.at[0], point.at[1], width, height);
    if (!at) continue;
    best = Math.min(best, Math.hypot(event.clientX - (host.left + at.x), event.clientY - (host.top + at.y)));
  }
  return best;
}

function pickSketch(event) {
  if (!event || mode !== "3d" || sketchEditActive()) return null;
  let best = null;
  let bestDist = 8;
  for (const sketch of sketches) {
    if (!sketchIsVisible(sketch)) continue;
    const dist = sketchClientDistance(sketch, event);
    if (dist <= bestDist) {
      bestDist = dist;
      best = sketch;
    }
  }
  return best;
}

function pickDatumPlane(event) {
  if (mode !== "3d" || !planesGroup.visible) return null;
  eventToPointer(event);
  raycaster.setFromCamera(pointer, viewCamera());
  const visible = allPlanes().filter((plane) => plane.visible);
  const hit = raycaster.intersectObjects(visible, false)[0];
  return hit ? hit.object : null;
}

view.addEventListener("contextmenu", (event) => event.preventDefault());
menu.addEventListener("contextmenu", (event) => event.preventDefault());
sketchOverlay.addEventListener("contextmenu", (event) => event.preventDefault());

const marqueeEl = document.getElementById("marquee");
const marqueePoint = new THREE.Vector3();
const marqueeView = new THREE.Vector3();
const marqueeCenter = new THREE.Vector3();
const marqueeBox = new THREE.Box3();
let boxSelect = null;

function marqueeAllowed() {
  if (mode === "svg" || placeState !== "idle" || sketchArm || extrudeSession || planeSession) return false;
  if (booleanSession || mirrorSession) return true;
  if (splineDraft || edgeStroke || splineDrag || pointDrag || lineDrag || arcDrag || sketchDrag) return false;
  if (edgeTool && sketchEditActive()) return false;
  if (trimTool && sketchEditActive()) return false;
  if (rectangleTool && sketchEditActive()) return false;
  if (lineTool && sketchEditActive()) return false;
  if ((circleTool || arcTool) && sketchEditActive()) return false;
  return true;
}

function pointInRect(x, y, rect) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function rectsOverlap(a, b) {
  return a.right >= b.left && a.left <= b.right && a.bottom >= b.top && a.top <= b.bottom;
}

function projectClient(x, y, z, host) {
  marqueePoint.set(x, y, z);
  marqueeView.copy(marqueePoint).applyMatrix4(viewCamera().matrixWorldInverse);
  if (marqueeView.z > -0.05) return null;
  marqueePoint.project(viewCamera());
  if (!Number.isFinite(marqueePoint.x) || !Number.isFinite(marqueePoint.y)) return null;
  if (Math.abs(marqueePoint.x) > 8 || Math.abs(marqueePoint.y) > 8) return null;
  return {
    x: host.left + (marqueePoint.x * 0.5 + 0.5) * host.width,
    y: host.top + (-marqueePoint.y * 0.5 + 0.5) * host.height,
  };
}

function meshHitsMarquee(mesh, rect, host) {
  mesh.updateWorldMatrix(true, false);
  marqueeBox.setFromObject(mesh);
  if (marqueeBox.isEmpty()) return false;
  marqueeBox.getCenter(marqueeCenter);
  const center = projectClient(marqueeCenter.x, marqueeCenter.y, marqueeCenter.z, host);
  if (center && pointInRect(center.x, center.y, rect)) return true;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let count = 0;
  for (const x of [marqueeBox.min.x, marqueeBox.max.x]) {
    for (const y of [marqueeBox.min.y, marqueeBox.max.y]) {
      for (const z of [marqueeBox.min.z, marqueeBox.max.z]) {
        const at = projectClient(x, y, z, host);
        if (!at) continue;
        count += 1;
        minX = Math.min(minX, at.x);
        minY = Math.min(minY, at.y);
        maxX = Math.max(maxX, at.x);
        maxY = Math.max(maxY, at.y);
      }
    }
  }
  if (!count) return false;
  return rectsOverlap({ left: minX, top: minY, right: maxX, bottom: maxY }, rect);
}

function sketchHitsMarquee(sketch, rect, host) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  for (const curve of sketch.curves || []) {
    const samples = curve.type === "spline"
      ? sampleSplineCurve(splineCoords(sketch, curve), curve.closed, sampleSplineHandles(sketch, curve))
      : null;
    if (!samples) continue;
    for (const sample of samples) {
      const at = projectPlanePoint(sketch.plane, sample[0], sample[1], width, height);
      if (!at) continue;
      if (pointInRect(host.left + at.x, host.top + at.y, rect)) return true;
    }
  }
  for (const point of sketch.points || []) {
    if (!point || !point.at) continue;
    const at = projectPlanePoint(sketch.plane, point.at[0], point.at[1], width, height);
    if (!at) continue;
    if (pointInRect(host.left + at.x, host.top + at.y, rect)) return true;
  }
  for (const line of sketch.lines || []) {
    const segment = sketchLineClientSegment(sketch, line, width, height, host);
    if (segment && clientSegmentHitsRect(segment[0], segment[1], segment[2], segment[3], rect)) return true;
  }
  for (const arc of sketch.arcs || []) {
    const samples = sketchArcSamples(sketch, arc);
    if (!samples) continue;
    for (let i = 0; i < samples.length - 1; i++) {
      const a = projectPlanePoint(sketch.plane, samples[i][0], samples[i][1], width, height);
      const b = projectPlanePoint(sketch.plane, samples[i + 1][0], samples[i + 1][1], width, height);
      if (!a || !b) continue;
      if (clientSegmentHitsRect(host.left + a.x, host.top + a.y, host.left + b.x, host.top + b.y, rect)) return true;
    }
  }
  return false;
}

function segmentsCross(ax, ay, bx, by, cx, cy, dx, dy) {
  const abx = bx - ax;
  const aby = by - ay;
  const cdx = dx - cx;
  const cdy = dy - cy;
  const denom = abx * cdy - aby * cdx;
  if (Math.abs(denom) < 1e-9) return false;
  const t = ((cx - ax) * cdy - (cy - ay) * cdx) / denom;
  const u = ((cx - ax) * aby - (cy - ay) * abx) / denom;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

function clientSegmentHitsRect(ax, ay, bx, by, rect) {
  if (pointInRect(ax, ay, rect) || pointInRect(bx, by, rect)) return true;
  return segmentsCross(ax, ay, bx, by, rect.left, rect.top, rect.right, rect.top)
    || segmentsCross(ax, ay, bx, by, rect.right, rect.top, rect.right, rect.bottom)
    || segmentsCross(ax, ay, bx, by, rect.right, rect.bottom, rect.left, rect.bottom)
    || segmentsCross(ax, ay, bx, by, rect.left, rect.bottom, rect.left, rect.top);
}

function sketchLineClientSegment(sketch, line, width, height, host) {
  const ends = sketchLineEnds(sketch, line);
  if (!ends) return null;
  const a = projectPlanePoint(sketch.plane, ends[0][0], ends[0][1], width, height);
  const b = projectPlanePoint(sketch.plane, ends[1][0], ends[1][1], width, height);
  if (!a || !b) return null;
  return [host.left + a.x, host.top + a.y, host.left + b.x, host.top + b.y];
}

function viewObjectsInRect(rect, host) {
  const hits = [];
  for (const mesh of meshes) {
    if (!mesh.visible) continue;
    if (meshHitsMarquee(mesh, rect, host)) hits.push({ kind: "part", key: mesh.userData.treeKey });
  }
  for (const mesh of imageMeshes) {
    if (!mesh.visible) continue;
    if (meshHitsMarquee(mesh, rect, host)) hits.push({ kind: "image", key: mesh.userData.id });
  }
  if (mode === "3d") {
    for (const sketch of sketches) {
      if (!sketchIsVisible(sketch)) continue;
      if (sketchHitsMarquee(sketch, rect, host)) hits.push({ kind: "sketch", key: sketch.id });
    }
    if (originHitsMarquee(rect)) hits.push({ kind: "origin", key: ORIGIN_KEY });
  }
  return hits;
}

function splineNodesInRect(rect, host) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const hits = [];
  for (const curve of selectedSketch.curves || []) {
    if (curve.type !== "spline") continue;
    (curve.pointIds || []).forEach((id, index) => {
      const point = splineKnotAt(selectedSketch, curve, index);
      if (!point) return;
      const at = projectPlanePoint(selectedSketch.plane, point[0], point[1], width, height);
      if (!at) return;
      if (pointInRect(host.left + at.x, host.top + at.y, rect)) hits.push({ curveId: curve.id, index });
    });
  }
  return hits;
}

function hostClientAt(at, width, height, host) {
  if (!selectedSketch || !at) return null;
  const projected = projectPlanePoint(selectedSketch.plane, at[0], at[1], width, height);
  if (!projected) return null;
  return [host.left + projected.x, host.top + projected.y];
}

function sketchPointsInRect(rect, host) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const knots = splineKnotIdSet(selectedSketch);
  const hits = [];
  for (const point of selectedSketch.points || []) {
    if (!point || !point.at || knots.has(point.id)) continue;
    const at = projectPlanePoint(selectedSketch.plane, point.at[0], point.at[1], width, height);
    if (!at) continue;
    if (pointInRect(host.left + at.x, host.top + at.y, rect)) hits.push(point.id);
  }
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    for (const point of other.points || []) {
      if (!point || !point.id) continue;
      const at = hostClientAt(sketchEndpoint(selectedSketch, point.id), width, height, host);
      if (at && pointInRect(at[0], at[1], rect)) hits.push(point.id);
    }
  }
  return hits;
}

function sketchLinesInRect(rect, host) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const hits = [];
  const consider = (line, segment) => {
    if (!line || !line.id || !segment) return;
    if (clientSegmentHitsRect(segment[0], segment[1], segment[2], segment[3], rect)) hits.push(line.id);
  };
  for (const line of selectedSketch.lines || []) {
    consider(line, sketchLineClientSegment(selectedSketch, line, width, height, host));
  }
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    for (const line of other.lines || []) {
      if (!line || !line.id) continue;
      const a = hostClientAt(sketchEndpoint(selectedSketch, line.a), width, height, host);
      const b = hostClientAt(sketchEndpoint(selectedSketch, line.b), width, height, host);
      consider(line, a && b ? [a[0], a[1], b[0], b[1]] : null);
    }
  }
  return hits;
}

function samplesHitRect(samples, rect, width, height, host) {
  if (!samples) return false;
  for (let i = 0; i < samples.length - 1; i++) {
    const a = projectPlanePoint(selectedSketch.plane, samples[i][0], samples[i][1], width, height);
    const b = projectPlanePoint(selectedSketch.plane, samples[i + 1][0], samples[i + 1][1], width, height);
    if (!a || !b) continue;
    if (clientSegmentHitsRect(host.left + a.x, host.top + a.y, host.left + b.x, host.top + b.y, rect)) return true;
  }
  return false;
}

function sketchArcsInRect(rect, host) {
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const hits = [];
  for (const arc of selectedSketch.arcs || []) {
    if (!arc || !arc.id) continue;
    if (samplesHitRect(sketchArcSamples(selectedSketch, arc), rect, width, height, host)) hits.push(arc.id);
  }
  for (const other of sketches) {
    if (!other || other === selectedSketch) continue;
    for (const arc of other.arcs || []) {
      if (!arc || !arc.id) continue;
      if (samplesHitRect(referenceCurveSamples("arc", arc.id), rect, width, height, host)) hits.push(arc.id);
    }
  }
  return hits;
}

function applyArcMarquee(hits, gesture) {
  const current = liveArcSelection().slice();
  if (gesture === "replace") arcSelection = hits.slice();
  else if (gesture === "add") {
    const seen = new Set(current);
    arcSelection = current;
    for (const id of hits) {
      if (seen.has(id)) continue;
      seen.add(id);
      arcSelection.push(id);
    }
  } else {
    const drop = new Set(hits);
    arcSelection = current.filter((id) => !drop.has(id));
  }
  paintArcSelection();
}

function applyLineMarquee(hits, gesture) {
  const current = liveLineSelection().slice();
  if (gesture === "replace") lineSelection = hits.slice();
  else if (gesture === "add") {
    const seen = new Set(current);
    lineSelection = current;
    for (const id of hits) {
      if (seen.has(id)) continue;
      seen.add(id);
      lineSelection.push(id);
    }
  } else {
    const drop = new Set(hits);
    lineSelection = current.filter((id) => !drop.has(id));
  }
  paintLineSelection();
}

function applyPointMarquee(hits, gesture) {
  const current = livePointSelection().slice();
  if (gesture === "replace") pointSelection = hits.slice();
  else if (gesture === "add") {
    const seen = new Set(current);
    pointSelection = current;
    for (const id of hits) {
      if (seen.has(id)) continue;
      seen.add(id);
      pointSelection.push(id);
    }
  } else {
    const drop = new Set(hits);
    pointSelection = current.filter((id) => !drop.has(id));
  }
  paintPointSelection();
}

function applyOriginMarquee(hit, gesture) {
  if (gesture === "replace") sketchOriginSelected = hit;
  else if (gesture === "add") {
    if (hit) sketchOriginSelected = true;
  } else if (hit) sketchOriginSelected = false;
  paintOrigin();
}

function profileNodesInRect(rect, host) {
  const mesh = editingMesh();
  const model = sketchOverlay.__sketchModel;
  if (!mesh || !model) return [];
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const z = sketchFaceZ(mesh);
  const hits = [];
  model.nodes.forEach((node, index) => {
    const at = projectSketchPoint(mesh, node.x, node.y, z, width, height);
    if (!at) return;
    if (pointInRect(host.left + at.x, host.top + at.y, rect)) hits.push(index);
  });
  return hits;
}

function paintSketchNodeSelection() {
  const model = sketchOverlay.__sketchModel;
  if (!model) return;
  sketchNodeSelection = sketchNodeSelection.filter((index) => model.nodes[index]);
  const chosen = new Set(sketchNodeSelection);
  model.nodes.forEach((node, index) => {
    if (node.el) node.el.classList.toggle("selected", chosen.has(index));
  });
}

function applySplineMarquee(hits, gesture) {
  const current = liveSplineSelection().map((node) => ({ curveId: node.curveId, index: node.index }));
  if (gesture === "replace") splineSelection = hits;
  else if (gesture === "add") {
    const seen = new Set(current.map((node) => splineSelectionKey(node.curveId, node.index)));
    splineSelection = current;
    for (const hit of hits) {
      const key = splineSelectionKey(hit.curveId, hit.index);
      if (seen.has(key)) continue;
      seen.add(key);
      splineSelection.push(hit);
    }
  } else {
    const drop = new Set(hits.map((hit) => splineSelectionKey(hit.curveId, hit.index)));
    splineSelection = current.filter((node) => !drop.has(splineSelectionKey(node.curveId, node.index)));
  }
  paintSplineSelection();
}

function applyProfileMarquee(hits, gesture) {
  if (gesture === "replace") sketchNodeSelection = hits.slice();
  else if (gesture === "add") {
    const seen = new Set(sketchNodeSelection);
    sketchNodeSelection = sketchNodeSelection.slice();
    for (const index of hits) {
      if (seen.has(index)) continue;
      seen.add(index);
      sketchNodeSelection.push(index);
    }
  } else {
    const drop = new Set(hits);
    sketchNodeSelection = sketchNodeSelection.filter((index) => !drop.has(index));
  }
  paintSketchNodeSelection();
}

function releaseExclusiveSelection() {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  selectedFeature = null;
  if (editingKey) exitSketchEdit();
  const hadDatum = !!(selectedPlane || selectedSketch || selectedOrigin);
  selectedPlane = null;
  selectedSketch = null;
  sketchEditing = false;
  selectedOrigin = false;
  if (hadDatum) syncSketchChrome();
  paintSvgSelection(null);
}

function setObjectSelection(items) {
  if (items.length <= 1) {
    const item = items[0];
    if (!item) {
      selectMesh(null);
      return;
    }
    if (item.kind === "part") {
      selectMesh(meshes.find((mesh) => mesh.userData.treeKey === item.key) || null);
      return;
    }
    if (item.kind === "image") {
      selectImage(imageMeshes.find((mesh) => mesh.userData.id === item.key) || null);
      return;
    }
    if (item.kind === "sketch") {
      const sketch = sketches.find((entry) => entry.id === item.key);
      if (sketch) selectSketch(sketch);
      else selectMesh(null);
      return;
    }
    if (item.kind === "feature") {
      const feature = featureById(item.key);
      if (feature) selectFeature(feature);
      else selectMesh(null);
      return;
    }
    if (item.kind === "plane") {
      const plane = allPlanes().find((entry) => planeKey(entry.userData.axis) === item.key);
      if (plane) selectPlane(plane);
      else selectMesh(null);
      return;
    }
    if (item.kind === "origin") {
      selectOrigin();
      return;
    }
    selectMesh(null);
    return;
  }
  releaseExclusiveSelection();
  objectSelection = items.slice();
  paintObjectSelection();
  syncTreeSelection(null);
  syncNameplate();
}

function applyViewMarquee(hits, gesture) {
  const current = objectSelection.slice();
  let next;
  if (gesture === "replace") next = hits;
  else if (gesture === "add") {
    const seen = new Set(current.map((item) => `${item.kind}:${item.key}`));
    next = current.slice();
    for (const hit of hits) {
      const key = `${hit.kind}:${hit.key}`;
      if (seen.has(key)) continue;
      seen.add(key);
      next.push(hit);
    }
  } else {
    const drop = new Set(hits.map((item) => `${item.kind}:${item.key}`));
    next = current.filter((item) => !drop.has(`${item.kind}:${item.key}`));
  }
  setObjectSelection(next);
}

function hideMarquee() {
  if (!marqueeEl) return;
  marqueeEl.hidden = true;
  marqueeEl.classList.remove("add", "remove");
}

function layoutMarquee(state, event) {
  if (!marqueeEl) return;
  const host = viewport.getBoundingClientRect();
  const left = Math.min(state.x0, event.clientX);
  const top = Math.min(state.y0, event.clientY);
  marqueeEl.hidden = false;
  marqueeEl.style.left = `${left - host.left}px`;
  marqueeEl.style.top = `${top - host.top}px`;
  marqueeEl.style.width = `${Math.abs(event.clientX - state.x0)}px`;
  marqueeEl.style.height = `${Math.abs(event.clientY - state.y0)}px`;
  marqueeEl.classList.toggle("add", !!event.shiftKey && !event.altKey);
  marqueeEl.classList.toggle("remove", !!event.altKey);
}

function holdPointer(el, pointerId) {
  try {
    if (el) el.setPointerCapture(pointerId);
  } catch (error) {
    // A pointer that already ended has no capture target.
  }
}

function dropPointer(el, pointerId) {
  try {
    if (el && el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
  } catch (error) {
    // Already released.
  }
}

function cancelBoxSelect() {
  const state = boxSelect;
  boxSelect = null;
  hideMarquee();
  if (state) dropPointer(state.capture, state.pointerId);
}

function updateBoxSelect(event) {
  const state = boxSelect;
  if (!state || event.pointerId !== state.pointerId || drag) return;
  state.x = event.clientX;
  state.y = event.clientY;
  if (!state.active) {
    if (Math.hypot(event.clientX - state.x0, event.clientY - state.y0) <= 4) return;
    state.active = true;
    holdPointer(state.capture, event.pointerId);
  }
  layoutMarquee(state, event);
}

function finishBoxSelect(event) {
  const state = boxSelect;
  if (!state || event.pointerId !== state.pointerId) return false;
  boxSelect = null;
  hideMarquee();
  dropPointer(state.capture, event.pointerId);
  if (!state.active || event.type === "pointercancel") return false;
  const rect = {
    left: Math.min(state.x0, event.clientX),
    right: Math.max(state.x0, event.clientX),
    top: Math.min(state.y0, event.clientY),
    bottom: Math.max(state.y0, event.clientY),
  };
  const gesture = event.altKey ? "remove" : event.shiftKey ? "add" : "replace";
  const host = viewport.getBoundingClientRect();
  if (booleanSession) {
    applyBooleanMarquee(viewObjectsInRect(rect, host), gesture);
    return true;
  }
  if (mirrorSession) {
    applyMirrorMarquee(viewObjectsInRect(rect, host), gesture);
    return true;
  }
  if (sketchEditActive()) {
    applySplineMarquee(splineNodesInRect(rect, host), gesture);
    applyPointMarquee(sketchPointsInRect(rect, host), gesture);
    applyLineMarquee(sketchLinesInRect(rect, host), gesture);
    applyArcMarquee(sketchArcsInRect(rect, host), gesture);
    applyOriginMarquee(originHitsMarquee(rect), gesture);
  } else if (editingKey) applyProfileMarquee(profileNodesInRect(rect, host), gesture);
  else applyViewMarquee(viewObjectsInRect(rect, host), gesture);
  return true;
}

function syncMarqueeModifiers(event) {
  if (!boxSelect || !boxSelect.active) return;
  if (event.key !== "Shift" && event.key !== "Alt") return;
  layoutMarquee(boxSelect, {
    clientX: boxSelect.x,
    clientY: boxSelect.y,
    shiftKey: event.shiftKey,
    altKey: event.altKey,
  });
}

function onViewPointerDown(event) {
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
      capture: event.currentTarget,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    return;
  }
  if (event.button !== 0) return;
  if (event.altKey) event.preventDefault();
  if (edgeTool && sketchEditActive() && edgeCorner && beginEdgeStroke(event)) return;
  if (beginTrimStroke(event)) return;
  press = { x: event.clientX, y: event.clientY };
  if (!marqueeAllowed()) return;
  boxSelect = {
    x0: event.clientX,
    y0: event.clientY,
    x: event.clientX,
    y: event.clientY,
    pointerId: event.pointerId,
    active: false,
    capture: event.currentTarget,
  };
}

function onViewPointerMove(event) {
  if (edgeStroke && event.pointerId === edgeStroke.pointerId) {
    refitEdgeStroke(event);
    return;
  }
  if (moveTrimStroke(event)) return;
  if (trimTool && sketchEditActive()) updateTrimCursor(event);
  if (splineTool && sketchEditActive() && !splineDrag) updateSplineCursor(event);
  if (pointTool && sketchEditActive() && !pointDrag) updatePointCursor(event);
  if (lineTool && sketchEditActive() && !lineDrag) updateLineCursor(event);
  if ((circleTool || arcTool) && sketchEditActive() && !arcDrag) updateRoundCursor(event);
  if (edgeTool && sketchEditActive()) updateEdgeCursor(event);
  if (rectangleTool && sketchEditActive()) updateRectangleCursor(event);
  if (!drag && mode === "3d") {
    const next = pickTopology(event);
    const key = next ? `${next.kind}:${next.id}` : "";
    const prev = hoverTopology ? `${hoverTopology.kind}:${hoverTopology.id}` : "";
    if (key !== prev) {
      hoverTopology = next ? { kind: next.kind, id: next.id } : null;
      paintTopology();
    }
  }
  updateBoxSelect(event);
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
}

function endDrag(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const finished = drag;
  drag = null;
  if (finished.capture && finished.capture.hasPointerCapture(event.pointerId)) {
    finished.capture.releasePointerCapture(event.pointerId);
  }
  if (event.type !== "pointerup" || finished.button !== 2 || finished.moved) return;
  if (editingKey) {
    openPartMenu(event, null);
    return;
  }
  const hit = pickHit(event);
  if (hit && hit.kind === "origin") {
    if (sketchAcceptsOrigin()) openSketchOriginMenu(event);
    else openOriginMenu(event);
    return;
  }
  if (hit && hit.kind === "part") {
    const face = featurePlaneFromHit(hit);
    if (face) {
      openPlaneMenu(event, face, { point: hit.point });
      return;
    }
  }
  if (hit && hit.kind === "plane") {
    openPlaneMenu(event, hit.mesh, { point: hit.point });
    return;
  }
  if (!hit && !hasViewOverrides()) return;
  if (hit && hit.kind === "image") openImageMenu(event, hit);
  else openPartMenu(event, hit && hit.kind === "part" ? hit : null);
}

function onViewWheel(event) {
  closeMenu();
  event.preventDefault();
  let delta = event.deltaY;
  if (event.deltaMode === 1) delta *= 16;
  else if (event.deltaMode === 2) delta *= window.innerHeight;
  zoomBy(delta);
  if (edgeStroke) layoutDesignSketch();
  else if (edgeTool && edgeHover) updateEdgeCursor(edgeHover);
  else if (rectangleTool && rectangleHover) updateRectangleCursor(rectangleHover);
  else if (trimTool && trimHover) updateTrimCursor(trimHover);
  else if (lineTool && lineHover) updateLineCursor(lineHover);
  else if ((circleTool || arcTool) && roundHover) updateRoundCursor(roundHover);
  else if (pointTool && pointHover) updatePointCursor(pointHover);
  else if (splineTool && splineHover) updateSplineCursor(splineHover);
}

function onViewClick(event) {
  if (event.button !== 0 || !press) return;
  const moved = Math.hypot(event.clientX - press.x, event.clientY - press.y);
  press = null;
  if (moved > 4) return;
  if (sketchArm) {
    const face = pickFeaturePlane(event);
    if (face) {
      choosePlane(face.userData.axis);
      return;
    }
    const plane = pickDatumPlane(event);
    if (plane) choosePlane(plane.userData.axis);
    return;
  }
  if (placeState !== "idle") return;
  if (planeSession) {
    pickPlaneSession(event);
    return;
  }
  if (booleanSession) {
    pickBooleanSession(event);
    return;
  }
  if (mirrorSession) {
    pickMirrorSession(event);
    return;
  }
  if (extrudeSession) {
    if (extrudeEndSelect && extrudeEndSelect.value === "upTo") {
      const target = pickExtrudeTarget(event);
      if (target) {
        extrudeSession.target = target;
        syncExtrudePrompt();
      }
    }
    return;
  }
  if (splineTool && sketchEditActive()) {
    placeSplinePoint(event);
    return;
  }
  if (pointTool && sketchEditActive()) {
    placeSketchPoint(event);
    return;
  }
  if (lineTool && sketchEditActive()) {
    placeLinePoint(event);
    return;
  }
  if ((circleTool || arcTool) && sketchEditActive()) {
    placeRoundPoint(event, circleTool ? "circle" : "arc");
    return;
  }
  if (rectangleTool && sketchEditActive()) {
    placeRectanglePoint(event);
    return;
  }
  if (edgeTool && sketchEditActive()) return;
  const topo = pickTopology(event);
  if (topo && !sketchEditActive()) {
    selectTopology(topo);
    return;
  }
  const sketchHitItem = pickSketch(event);
  if (sketchHitItem) {
    selectSketch(sketchHitItem, { reveal: true });
    return;
  }
  const hit = pickHit(event);
  if (sketchEditActive()) {
    if (hit && hit.kind === "image") selectImage(hit.mesh);
    else if (hit && hit.kind === "origin" && sketchAcceptsOrigin()) selectSketchOrigin(!!event.shiftKey);
    else clearSketchEditSelection();
    return;
  }
  if (hit && hit.kind === "image") selectImage(hit.mesh);
  else if (hit && hit.kind === "origin") selectOrigin();
  else if (hit && hit.kind === "part") {
    const face = featurePlaneFromHit(hit);
    if (face) selectPlane(face);
    else selectMesh(hit.mesh);
  } else if (hit && hit.kind === "plane") selectPlane(hit.mesh);
  else {
    if (!hit) selectTopology(null);
    selectMesh(hit && hit.kind === "part" ? hit.mesh : null);
  }
}

function onSketchOverlayPointerDown(event) {
  const handle = event.target.closest(".sketch-node, .sketch-control");
  if (handle && sketchOverlay.contains(handle) && event.button === 0) {
    event.preventDefault();
    beginSketchHandleDrag(handle, event);
    return;
  }
  onViewPointerDown(event);
}

view.addEventListener("pointerdown", onViewPointerDown);
view.addEventListener("pointermove", onViewPointerMove);
view.addEventListener("pointerleave", () => {
  if (edgeStroke || !edgeTool) return;
  if (!edgeCorner) return;
  edgeCorner = null;
  edgeHoverKey = "";
  viewport.classList.remove("edge-corner");
  layoutDesignSketch();
});
view.addEventListener("pointerup", (event) => {
  if (finishBoxSelect(event)) {
    press = null;
    return;
  }
  if (finishEdgeStroke(event)) return;
  if (finishTrimStroke(event)) return;
  endDrag(event);
});
view.addEventListener("pointerup", onViewClick);
view.addEventListener("pointercancel", (event) => {
  if (boxSelect && event.pointerId === boxSelect.pointerId) cancelBoxSelect();
  if (finishEdgeStroke(event)) return;
  if (finishTrimStroke(event)) return;
  endDrag(event);
});
view.addEventListener("wheel", onViewWheel, { passive: false });
view.addEventListener("dblclick", (event) => {
  if (event.button !== 0 || mode === "svg" || placeState !== "idle") return;
  if (splineTool || rectangleTool || edgeTool || pointTool || lineTool || circleTool || arcTool || trimTool) return;
  if (extrudeSession) {
    const feature = selectedFeature;
    if (feature) beginExtrudeEdit(feature);
    return;
  }
  if (planeSession || booleanSession || mirrorSession) return;
  const sketchHitItem = pickSketch(event);
  if (sketchHitItem) {
    editSketch(sketchHitItem);
    return;
  }
  const hit = pickHit(event);
  if (hit && hit.kind === "plane" && hit.mesh && hit.mesh.userData.planeFeatureId) {
    const feature = featureById(hit.mesh.userData.planeFeatureId);
    if (feature) beginPlaneEdit(feature);
    return;
  }
  if (hit && hit.kind === "part" && hit.mesh && hit.mesh.userData.featureId) {
    const feature = featureById(hit.mesh.userData.featureId);
    if (feature) beginExtrudeEdit(feature);
    return;
  }
  if (hit && hit.kind === "part") beginSketchEdit(hit.mesh);
});
sketchOverlay.addEventListener("pointerdown", onSketchOverlayPointerDown);
sketchOverlay.addEventListener("pointermove", (event) => {
  onSketchPointerMove(event);
  onViewPointerMove(event);
});
sketchOverlay.addEventListener("pointerup", (event) => {
  onSketchPointerMove(event);
  endSketchPointer(event);
  if (finishBoxSelect(event)) {
    press = null;
    return;
  }
  if (finishEdgeStroke(event)) return;
  if (finishTrimStroke(event)) return;
  endDrag(event);
  onViewClick(event);
});
sketchOverlay.addEventListener("pointercancel", (event) => {
  endSketchPointer(event);
  if (boxSelect && event.pointerId === boxSelect.pointerId) cancelBoxSelect();
  if (finishEdgeStroke(event)) return;
  if (finishTrimStroke(event)) return;
  endDrag(event);
});
sketchOverlay.addEventListener("wheel", onViewWheel, { passive: false });
function onSplineShift(event) {
  if (event.key !== "Shift") return;
  if (splineHover && splineTool) {
    updateSplineCursor({
      clientX: splineHover.clientX,
      clientY: splineHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
  if (edgeHover && edgeTool) {
    updateEdgeCursor({
      clientX: edgeHover.clientX,
      clientY: edgeHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
  if (rectangleHover && rectangleTool) {
    updateRectangleCursor({
      clientX: rectangleHover.clientX,
      clientY: rectangleHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
  if (pointHover && pointTool) {
    updatePointCursor({
      clientX: pointHover.clientX,
      clientY: pointHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
  if (lineHover && lineTool) {
    updateLineCursor({
      clientX: lineHover.clientX,
      clientY: lineHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
  if (roundHover && (circleTool || arcTool)) {
    updateRoundCursor({
      clientX: roundHover.clientX,
      clientY: roundHover.clientY,
      shiftKey: event.type === "keydown",
    });
  }
}

window.addEventListener("keyup", (event) => {
  onSplineShift(event);
  syncMarqueeModifiers(event);
});
function replayRotateSnap(event) {
  if (!handleDrag || handleDrag.kind !== "rotate" || !handleDrag.lastEvent || event.key !== "Shift") return;
  moveHandleDrag(handleDrag.lastEvent, event.type === "keydown");
}

window.addEventListener("keyup", replayRotateSnap);
window.addEventListener("keydown", (event) => {
  replayRotateSnap(event);
  onSplineShift(event);
  syncMarqueeModifiers(event);
  if (event.key === "Escape") {
    if (rectMenu && !rectMenu.hidden) {
      closeRectMenu();
      return;
    }
    if (constructionMenu && !constructionMenu.hidden) {
      closeConstructionMenu();
      return;
    }
    if (!menu.hidden) {
      closeMenu();
      return;
    }
    if (pdfPrompt && !pdfPrompt.hidden) {
      hidePdfPrompt();
      return;
    }
    if (variablePrompt && !variablePrompt.hidden) {
      closeVariablePrompt();
      return;
    }
    if (extrudeSession) {
      cancelExtrude();
      return;
    }
    if (planeSession) {
      cancelPlane();
      return;
    }
    if (booleanSession) {
      cancelBoolean();
      return;
    }
    if (mirrorSession) {
      cancelMirror();
      return;
    }
    if (boxSelect) {
      cancelBoxSelect();
      press = null;
      return;
    }
    if (splineDraft) {
      cancelSplineDraft();
      return;
    }
    if (edgeStroke) {
      finishEdgeStroke({ pointerId: edgeStroke.pointerId, type: "pointercancel" });
      return;
    }
    if (edgeAnchor) {
      edgeAnchor = null;
      layoutDesignSketch();
      return;
    }
    if (edgeTool) {
      setEdgeTool(false);
      return;
    }
    if (rectangleAnchor) {
      rectangleAnchor = null;
      layoutDesignSketch();
      return;
    }
    if (rectangleTool) {
      setRectangleTool(false);
      return;
    }
    if (trimTool) {
      setTrimTool(false);
      return;
    }
    if (splineTool) {
      setSplineTool(false);
      return;
    }
    if (pointTool) {
      setPointTool(false);
      return;
    }
    if (lineAnchor) {
      releaseLineAnchor(false);
      return;
    }
    if (lineTool) {
      setLineTool(false);
      return;
    }
    if (roundAnchor) {
      if (roundAnchor.start) {
        roundAnchor = { tool: roundAnchor.tool, center: roundAnchor.center, start: null };
        layoutDesignSketch();
        return;
      }
      roundAnchor = null;
      layoutDesignSketch();
      return;
    }
    if (circleTool) {
      setCircleTool(false);
      return;
    }
    if (arcTool) {
      setArcTool(false);
      return;
    }
    if (splineSelection.length) {
      splineSelection = [];
      paintSplineSelection();
      return;
    }
    if (pointSelection.length) {
      pointSelection = [];
      paintPointSelection();
      return;
    }
    if (lineSelection.length) {
      lineSelection = [];
      paintLineSelection();
      return;
    }
    if (arcSelection.length) {
      arcSelection = [];
      paintArcSelection();
      return;
    }
    if (sketchOriginSelected) {
      sketchOriginSelected = false;
      paintOrigin();
      return;
    }
    if (sketchNodeSelection.length) {
      sketchNodeSelection = [];
      paintSketchNodeSelection();
      return;
    }
    if (objectSelection.length > 1) {
      selectMesh(null);
      return;
    }
    if (editingKey) {
      exitSketchEdit();
      return;
    }
    if (sketchEditing) {
      exitDesignSketchEdit();
      return;
    }
    if (sketchArm) {
      cancelSketchArm();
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
  if (event.key === "Backspace" && !event.altKey && !event.ctrlKey && !event.metaKey && !isTypingTarget(event)) {
    if (lineAnchor) {
      event.preventDefault();
      releaseLineAnchor(false);
      return;
    }
    if (roundAnchor) {
      event.preventDefault();
      if (roundAnchor.start) roundAnchor = { tool: roundAnchor.tool, center: roundAnchor.center, start: null };
      else roundAnchor = null;
      layoutDesignSketch();
      return;
    }
    if (rectangleAnchor) {
      event.preventDefault();
      rectangleAnchor = null;
      layoutDesignSketch();
      return;
    }
    if (undoSplinePlacement()) {
      event.preventDefault();
      return;
    }
  }
  if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = event.target && event.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (lineTool && lineAnchor) {
      event.preventDefault();
      releaseLineAnchor(false);
    }
    if (splineTool && splineDraft && splineDraft.points.length >= 2) {
      event.preventDefault();
      finishSplineDraft();
    }
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.key === "o" || event.key === "O")) {
    event.preventDefault();
    closeMenu();
    openProject();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !isTypingTarget(event) && (event.key === "n" || event.key === "N")) {
    event.preventDefault();
    closeMenu();
    newProject();
    return;
  }
  if (!event.ctrlKey && !event.metaKey && !event.altKey && !event.repeat && !isTypingTarget(event)) {
    const key = event.key.toLowerCase();
    if ((key === "r" || key === "g") && useRectangleShortcut(key === "r" ? "center" : "corner")) {
      event.preventDefault();
      closeMenu();
      return;
    }
    if (key === "s" && event.shiftKey && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      setPointTool(!pointTool);
      return;
    }
    if (key === "d" && sketchAcceptsOrigin()) {
      event.preventDefault();
      closeMenu();
      applyDistance();
      return;
    }
    if (key === "n" && !event.shiftKey && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      if (selectedPlane) {
        lookNormalToPlane(selectedPlane);
        return;
      }
      if (sketchEditActive()) lookNormalToActiveSketch();
      return;
    }
    if (key === "e" && sketchAcceptsOrigin()) {
      event.preventDefault();
      closeMenu();
      applyEqual();
      return;
    }
    if (key === "l" && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      setLineTool(!lineTool);
      return;
    }
    if (key === "q" && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      chooseConstructionMode("line");
      return;
    }
    if (key === "t" && !event.shiftKey && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      if (trimTool) setTrimTool(false);
      else chooseConstructionMode("trim");
      return;
    }
    if (key === "c" && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      setCircleTool(!circleTool);
      return;
    }
    if (key === "a" && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      setArcTool(!arcTool);
      return;
    }
    if (key === "i" && sketchEditActive() && placeState === "idle" && !sketchArm) {
      event.preventDefault();
      closeMenu();
      if (sketchAcceptsOrigin()) applyCoincident();
      return;
    }
  }
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !isTypingTarget(event)) {
    const key = event.key.toLowerCase();
    if (key === "z" && !event.shiftKey) {
      event.preventDefault();
      undoHistory();
      return;
    }
    if (key === "y" || (key === "z" && event.shiftKey)) {
      event.preventDefault();
      redoHistory();
      return;
    }
  }
  if (event.key !== "Delete" || mode === "svg" || event.repeat) return;
  if (placeState !== "idle" || sketchArm) return;
  const tag = event.target && event.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA") return;
  if (objectSelection.length > 1 && !selectedSketch) {
    const sketchesToDrop = objectSelection
      .filter((item) => item.kind === "sketch")
      .map((item) => sketches.find((entry) => entry.id === item.key))
      .filter(Boolean);
    const imagesToDrop = objectSelection
      .filter((item) => item.kind === "image")
      .map((item) => imageMeshes.find((mesh) => mesh.userData.id === item.key))
      .filter(Boolean);
    if (sketchesToDrop.length || imagesToDrop.length) {
      event.preventDefault();
      closeMenu();
      for (const sketch of sketchesToDrop) deleteSketch(sketch);
      for (const mesh of imagesToDrop) deleteImage(mesh);
      if (objectSelection.length <= 1) setObjectSelection(objectSelection.slice());
      return;
    }
  }
  if (selectedImage && objectSelection.length <= 1) {
    event.preventDefault();
    closeMenu();
    deleteImage(selectedImage);
    return;
  }
  if (selectedFeature && !selectedSketch) {
    event.preventDefault();
    closeMenu();
    deleteFeature(selectedFeature);
    return;
  }
  if (selectedSketch) {
    event.preventDefault();
    closeMenu();
    if (!splineDraft && liveSplineSelection().length) {
      deleteSplineNodes(splineSelection.slice());
      if (!livePointSelection().length && !liveLineSelection().length) return;
    }
    if (liveLineSelection().length) {
      const pointsLeft = livePointSelection().length;
      deleteSketchLines(lineSelection.slice(), false);
      if (!pointsLeft && !liveArcSelection().length) return;
    }
    if (liveArcSelection().length) {
      const pointsLeft = livePointSelection().length;
      deleteSketchArcs(arcSelection.slice(), false);
      if (!pointsLeft) return;
    }
    if (livePointSelection().length) {
      deleteSketchPoints(pointSelection.slice());
      return;
    }
    deleteSketch(selectedSketch);
    return;
  }
  if (!selectedImage) return;
  event.preventDefault();
  closeMenu();
  deleteImage(selectedImage);
});
window.addEventListener("pointerdown", (event) => {
  if (rectMenu && !rectMenu.hidden && !rectMenu.contains(event.target) && !(rectMoreButton && rectMoreButton.contains(event.target))) {
    closeRectMenu();
  }
  if (constructionMenu && !constructionMenu.hidden && !constructionMenu.contains(event.target) && !(constructionMoreButton && constructionMoreButton.contains(event.target))) {
    closeConstructionMenu();
  }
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
  { id: "rotate", u: 0, v: 1.45, label: "Rotate image" },
];

function rotateIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", "M12.8 6.2A5 5 0 1 0 13 9.2");
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "1.5");
  path.setAttribute("stroke-linecap", "round");
  const head = document.createElementNS("http://www.w3.org/2000/svg", "path");
  head.setAttribute("d", "M11.2 3.6 13.4 6.1 10.6 7.2");
  head.setAttribute("fill", "none");
  head.setAttribute("stroke", "currentColor");
  head.setAttribute("stroke-width", "1.5");
  head.setAttribute("stroke-linecap", "round");
  head.setAttribute("stroke-linejoin", "round");
  svg.append(path, head);
  return svg;
}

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
  handleView.copy(handleWorld).applyMatrix4(viewCamera().matrixWorldInverse);
  if (handleView.z > -0.05) return null;
  handleView.copy(handleWorld).project(viewCamera());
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
  let rotatePt = null;
  let boxOk = true;
  const image = imageRecordOf(mesh);
  for (const button of handleButtons) {
    const u = Number(button.dataset.u);
    const v = Number(button.dataset.v);
    const role = button.dataset.handle === "origin" ? "center" : button.dataset.handle;
    button.dataset.pointId = role !== "rotate" && image && image.anchors ? (image.anchors[role] || "") : "";
    const pos = projectHandle(mesh, u, v, rect);
    if (!pos) {
      button.style.display = "none";
      if (button.dataset.handle !== "rotate" && (u !== 0 || v !== 0)) boxOk = false;
      continue;
    }
    button.style.display = "";
    const x = pos.x - shiftX;
    const y = pos.y - shiftY;
    if (button.dataset.handle === "rotate") rotatePt = { button, x, y };
    else if (u === 0 && v === 0) originPos = { x, y };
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
  if (rotatePt) {
    const placed = originRaw
      ? clampHandle(originRaw, rotatePt, host.width, host.height)
      : clampHandle({ x: host.width / 2, y: host.height / 2 }, rotatePt, host.width, host.height);
    rotatePt.button.style.left = `${placed.x}px`;
    rotatePt.button.style.top = `${placed.y}px`;
    if (!rotatePt.button.hasAttribute("data-dragging")) rotatePt.button.style.cursor = "grab";
  }
  paintImageHandleSelection();
  if (imageBox && imageBoxShape && boxOk && cornerPts.length === 4) {
    imageBox.hidden = false;
    imageBoxShape.setAttribute("points", cornerPts.map((point) => `${point.x},${point.y}`).join(" "));
  } else if (imageBox) {
    imageBox.hidden = true;
  }
}

function pointerOnPlane(event, plane, target) {
  eventToPointer(event);
  raycaster.setFromCamera(pointer, viewCamera());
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
  const sketch = sketchOfImage(mesh);
  const image = imageRecordOf(mesh);
  const drag = {
    pointerId: event.pointerId,
    mesh,
    plane,
    button,
    u,
    v,
    downX: event.clientX,
    downY: event.clientY,
    shiftKey: !!event.shiftKey,
    pointId: button.dataset.pointId || "",
  };
  if (button.dataset.handle === "rotate" && sketch && image) {
    const basis = planeFrame(sketch.plane);
    drag.kind = "rotate";
    drag.startAngle = image.angle || 0;
    drag.startPointer = Math.atan2(
      hit.dot(basis.yAxis) - frame.center.dot(basis.yAxis),
      hit.dot(basis.xAxis) - frame.center.dot(basis.xAxis)
    );
  } else if (u === 0 && v === 0) {
    drag.kind = "move";
    drag.offset = hit.clone().sub(frame.center);
  } else {
    drag.kind = "scale";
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
  historyOpen();
  return true;
}

function moveHandleDrag(event, shiftOverride) {
  const drag = handleDrag;
  if (!drag || (event.pointerId != null && event.pointerId !== drag.pointerId)) return;
  drag.lastEvent = event;
  const frame = drag.mesh.userData.frame;
  const hit = pointerOnPlane(event, drag.plane, handleHit);
  if (!hit) return;
  const shiftKey = shiftOverride == null ? !!event.shiftKey : !!shiftOverride;
  if (drag.kind === "rotate") {
    const sketch = sketchOfImage(drag.mesh);
    const image = imageRecordOf(drag.mesh);
    if (!sketch || !image) return;
    const basis = planeFrame(sketch.plane);
    const pointer = Math.atan2(
      hit.dot(basis.yAxis) - frame.center.dot(basis.yAxis),
      hit.dot(basis.xAxis) - frame.center.dot(basis.xAxis)
    );
    const turn = Math.atan2(Math.sin(pointer - drag.startPointer), Math.cos(pointer - drag.startPointer));
    image.angle = shiftKey ? snapQuarterTurn(drag.startAngle + turn) : drag.startAngle + turn;
    drag.mesh.userData.frame = frameForSketchImage(sketch, image);
    writeImageMatrix(drag.mesh);
    settleImagePose(drag.mesh);
    return;
  }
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
  settleImagePose(drag.mesh);
}

function finishHandleDrag(event) {
  if (!handleDrag || event.pointerId !== handleDrag.pointerId) return;
  const drag = handleDrag;
  const button = drag.button;
  const travel = Math.hypot(event.clientX - drag.downX, event.clientY - drag.downY);
  dropHandleDrag();
  if (button.hasPointerCapture(event.pointerId)) button.releasePointerCapture(event.pointerId);
  if (travel > 4 || event.type !== "pointerup" || !drag.pointId || !selectedSketch) return;
  if (drag.shiftKey) {
    pointSelection = pointSelectionHas(drag.pointId)
      ? pointSelection.filter((id) => id !== drag.pointId)
      : pointSelection.concat([drag.pointId]);
  } else {
    pointSelection = [drag.pointId];
  }
  paintPointSelection();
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
    button.title = spec.id === "origin"
      ? "Move"
      : spec.id === "rotate"
        ? "Rotate. Shift snaps to a right angle"
        : "Scale";
    if (spec.id === "origin") button.append(moveIcon());
    else if (spec.id === "rotate") button.append(rotateIcon());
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
    const button = event.target.closest && event.target.closest("button");
    if (button && button.dataset.pointId && selectedSketch) {
      openSketchPointMenu(event, button);
      return;
    }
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
  rect.setAttribute("fill", themeColors().sheet);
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
  partGroup.setAttribute("data-part-id", mesh.userData.treeKey);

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
    text.setAttribute("fill", themeColors().ink);
    text.setAttribute("font-family", "Segoe UI, system-ui, sans-serif");
    text.setAttribute("font-weight", "600");
    text.setAttribute("font-size", fontSize.toFixed(4));
    text.textContent = part.name;
    partGroup.append(text);
  }

  svgSheet.append(partGroup);
}

function rebuildSvg({ fit, quiet } = {}) {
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
  if (keep && quiet) paintSvgSelection(keep);
  else if (keep) selectSvgPart(keep, { reveal: false });
  else syncNameplate();
  return true;
}

function paintSvgSelection(id) {
  const current = svgSheet.querySelector('.part[data-selected="true"]');
  if (current) current.removeAttribute("data-selected");
  const next = id ? svgSheet.querySelector(`.part[data-part-id="${CSS.escape(id)}"]`) : null;
  selectedSvgId = id || null;
  if (!next) return;
  next.setAttribute("data-selected", "true");
  updateAnchorSize();
}

function selectSvgPart(id, { reveal = true } = {}) {
  paintSvgSelection(id);
  const mesh = id ? meshes.find((item) => item.userData.treeKey === id) || null : null;
  if (!mesh) {
    if (selected) selectMesh(null, { skipSvg: true, reveal: false });
    else syncNameplate();
    return;
  }
  if (selected !== mesh) selectMesh(mesh, { reveal, skipSvg: true });
  else {
    syncTreeSelection(mesh.userData.treeKey, { reveal });
    syncNameplate();
  }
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
  layoutOrigin();
  if (selectedImage) layoutHandles();
  if (editingKey) layoutSketchOverlay();
  if (sketchEditActive()) layoutDesignSketch();
  renderer.render(scene, viewCamera());
  renderOrientationCube();
}

// A project file is one JSON document. parts and sketches are the scene.
// An image is stored on the sketch of its plane.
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
  const source = (partsDocument.parts || []).filter((part) => part && !part.featureId);
  const listed = new Set(source);
  const parts = source.map((part) => {
    const mesh = meshes.find((item) => item.userData.part === part);
    if (!mesh) return part;
    return {
      ...part,
      visible: mesh.visible,
      seeThrough: !!mesh.userData.seeThrough,
    };
  });
  for (const mesh of meshes) {
    if (mesh.userData.part && mesh.userData.part.featureId) continue;
    if (listed.has(mesh.userData.part)) continue;
    parts.push({
      ...mesh.userData.part,
      visible: mesh.visible,
      seeThrough: !!mesh.userData.seeThrough,
    });
  }
  return { ...partsDocument, parts };
}


// Undo keeps document snapshots (parts and sketches, including their images) and leaves the camera
// where it is. A drag is one step. Ctrl+Z steps back. Ctrl+Shift+Z and Ctrl+Y step forward.
const HISTORY_LIMIT = 100;
const historyState = {
  past: [],
  future: [],
  before: null,
  open: 0,
  depth: 0,
  queued: false,
  generation: 0,
};

function isTypingTarget(event) {
  const el = event.target;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === "SELECT" || el.tagName === "TEXTAREA") return true;
  if (el.tagName !== "INPUT") return false;
  const type = String(el.type || "text").toLowerCase();
  return type === "text" || type === "search" || type === "number" || type === "password" || type === "email" || type === "url" || type === "tel";
}

function syncHistoryControls() {
  if (undoButton) undoButton.disabled = historyState.past.length === 0;
  if (redoButton) redoButton.disabled = historyState.future.length === 0;
}

function historySuspend() {
  historyState.depth += 1;
}

function historyResume() {
  historyState.depth = Math.max(0, historyState.depth - 1);
}

function historyReset() {
  historyState.past = [];
  historyState.future = [];
  historyState.before = null;
  historyState.open = 0;
  historyState.queued = false;
  historyState.generation += 1;
  syncHistoryControls();
}

function dataMark(data) {
  if (!data) return "";
  let hash = 2166136261;
  const step = Math.max(1, Math.floor(data.length / 64));
  for (let i = 0; i < data.length; i += step) {
    hash ^= data.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${data.length}:${hash >>> 0}`;
}

function captureSelection() {
  return {
    part: selected ? selected.userData.treeKey : null,
    feature: selectedFeature ? selectedFeature.id : null,
    image: selectedImage ? selectedImage.userData.id : null,
    sketch: selectedSketch ? selectedSketch.id : null,
    sketchEditing: !!sketchEditing,
    plane: selectedPlane ? selectedPlane.userData.axis : null,
    origin: selectedOrigin,
    editing: editingKey,
    spline: splineSelection.map((node) => ({ curveId: node.curveId, index: node.index })),
    points: pointSelection.slice(),
    objects: objectSelection.map((item) => ({ kind: item.kind, key: item.key })),
    sketchNodes: sketchNodeSelection.slice(),
  };
}

function captureHistory() {
  try {
    return {
      version: projectVersion,
      parts: structuredClone(capturePartsDocument()),
    sketches: structuredClone(sketches.map(packSketch)),
    features: structuredClone(features.map(packFeature)),
    order: structuredClone(designOrder),
    objects: structuredClone(projectObjects),
      parameters: structuredClone(projectParameters),
      extras: structuredClone(projectExtras),
      selection: captureSelection(),
    };
  } catch (error) {
    console.error(error);
    return null;
  }
}

function fingerprintSketch(sketch) {
  if (!sketch || !Array.isArray(sketch.images)) return sketch;
  return {
    ...sketch,
    images: sketch.images.map((image) => (
      image && typeof image === "object"
        ? { ...image, data: dataMark(typeof image.data === "string" ? image.data : "") }
        : image
    )),
  };
}

function historyFingerprint(state) {
  return JSON.stringify({
    version: state.version,
    parts: state.parts,
    sketches: (state.sketches || []).map(fingerprintSketch),
    features: state.features,
    order: state.order,
    objects: state.objects,
    parameters: state.parameters,
    extras: state.extras,
  });
}

function historyRemember(before) {
  historyState.past.push(before);
  if (historyState.past.length > HISTORY_LIMIT) historyState.past.shift();
  historyState.future.length = 0;
  historyState.generation += 1;
  syncHistoryControls();
}

function historyCommit() {
  const before = historyState.before;
  historyState.before = null;
  if (!before) return;
  const after = captureHistory();
  if (!after || historyFingerprint(before) === historyFingerprint(after)) return;
  historyRemember(before);
}

function flushHistoryNote() {
  if (!historyState.queued || historyState.open || historyState.depth) return;
  historyState.queued = false;
  historyCommit();
}

function historyNote() {
  if (historyState.depth || historyState.open) return;
  if (!historyState.before) {
    const snap = captureHistory();
    if (!snap) return;
    historyState.before = snap;
  }
  if (historyState.queued) return;
  historyState.queued = true;
  queueMicrotask(() => {
    historyState.queued = false;
    if (historyState.open) return;
    if (historyState.depth) {
      historyState.before = null;
      return;
    }
    historyCommit();
  });
}

function historyOpen() {
  if (historyState.depth) return;
  if (!historyState.before) {
    const snap = captureHistory();
    if (!snap) return;
    historyState.before = snap;
  }
  historyState.open += 1;
}

function historyClose() {
  if (historyState.open === 0) return;
  historyState.open -= 1;
  if (historyState.open > 0) return;
  if (historyState.depth) {
    historyState.before = null;
    return;
  }
  historyCommit();
}

function releaseLiveEdits() {
  if (sketchDrag && sketchDrag.handle) {
    sketchDrag.handle.removeAttribute("data-dragging");
    if (sketchDrag.handle.hasPointerCapture(sketchDrag.pointerId)) {
      sketchDrag.handle.releasePointerCapture(sketchDrag.pointerId);
    }
  }
  if (sketchMeshFrame) {
    cancelAnimationFrame(sketchMeshFrame);
    sketchMeshFrame = 0;
  }
  sketchDrag = null;
  if (splineDrag) {
    if (splineDrag.el && splineDrag.el.hasPointerCapture(splineDrag.pointerId)) {
      splineDrag.el.releasePointerCapture(splineDrag.pointerId);
    }
    splineDrag = null;
    clearSplineDragStyle();
    document.body.style.cursor = "";
  }
  if (pointDrag) {
    if (pointDrag.el && pointDrag.el.hasPointerCapture(pointDrag.pointerId)) {
      pointDrag.el.releasePointerCapture(pointDrag.pointerId);
    }
    pointDrag = null;
    clearSplineDragStyle();
    document.body.style.cursor = "";
  }
  if (lineDrag) {
    if (lineDrag.el && lineDrag.el.hasPointerCapture(lineDrag.pointerId)) {
      lineDrag.el.releasePointerCapture(lineDrag.pointerId);
    }
    lineDrag = null;
    clearSplineDragStyle();
    document.body.style.cursor = "";
  }
  if (handleDrag) dropHandleDrag();
  if (edgeStroke) {
    const stroke = edgeStroke;
    if (stroke.capture && stroke.capture.hasPointerCapture(stroke.pointerId)) {
      stroke.capture.releasePointerCapture(stroke.pointerId);
    }
    edgeStroke = null;
    edgePreview = null;
    viewport.classList.remove("edge-drag");
  }
}

function settleHistoryGesture() {
  if (!historyState.open && !sketchDrag && !splineDrag && !pointDrag && !lineDrag && !handleDrag) return;
  releaseLiveEdits();
  if (historyState.open) {
    historyState.open = 1;
    historyClose();
  }
}

function disposePartMesh(mesh) {
  if (selected === mesh) selected = null;
  if (editingKey === mesh.userData.treeKey) {
    editingKey = null;
    clearSketchOverlay();
    markSketching(null);
  }
  partsGroup.remove(mesh);
  const index = meshes.indexOf(mesh);
  if (index >= 0) meshes.splice(index, 1);
  mesh.geometry.dispose();
  mesh.material.dispose();
  if (mesh.userData.edges && mesh.userData.edges.geometry) mesh.userData.edges.geometry.dispose();
}

function applyPartsHistory(payload) {
  const source = structuredClone(payload && typeof payload === "object" ? payload : { parts: [] });
  const list = Array.isArray(source.parts) ? source.parts : [];
  partsDocument = source;
  const entries = [];
  list.forEach((part, index) => {
    if (!part || typeof part !== "object" || !part.plane || part.featureId) return;
    entries.push({ key: String(part.id || `part-${index}`), part, index });
  });
  const wanted = new Set(entries.map((entry) => entry.key));
  for (const mesh of [...meshes]) {
    if (!wanted.has(mesh.userData.treeKey)) disposePartMesh(mesh);
  }
  const ordered = [];
  for (const entry of entries) {
    let mesh = meshes.find((item) => item.userData.treeKey === entry.key);
    if (!mesh) {
      try {
        mesh = meshFromPart(entry.part, entry.index);
      } catch (error) {
        console.error(error);
      }
      if (!mesh) continue;
      partsGroup.add(mesh);
      meshes.push(mesh);
    } else {
      mesh.userData.part = entry.part;
      if (entry.part.featureId) mesh.userData.featureId = entry.part.featureId;
      else delete mesh.userData.featureId;
      rebuildPartGeometry(mesh);
    }
    setPartVisible(mesh, entry.part.visible !== false);
    setPartTransparent(mesh, !!entry.part.seeThrough);
    ordered.push(mesh);
  }
  meshes.length = 0;
  meshes.push(...ordered);
  partsGroup.updateMatrixWorld(true);
  layoutSheet();
  fitDatumPlanes();
  for (const mesh of meshes) {
    if (mesh.userData.label) mesh.userData.label.visible = mesh.visible;
  }
}

function applySketchesHistory(list) {
  const records = Array.isArray(list) ? list : [];
  const existing = new Map(sketches.map((sketch) => [sketch.id, sketch]));
  const next = [];
  const seen = new Set();
  const imageIds = new Set();
  for (const record of records) {
    if (!record || typeof record !== "object") continue;
    const plane = record.plane;
    if (!isSketchPlaneId(plane)) continue;
    let id = typeof record.id === "string" ? record.id : "";
    const reused = !!(id && !seen.has(id));
    if (!reused) id = newId();
    seen.add(id);
    const name = typeof record.name === "string" && record.name.trim() ? record.name.trim() : "";
    const points = readSketchPoints(record.points);
    const curves = readSketchCurves(record.curves, points);
    const images = readSketchImages(record.images, imageIds);
    bindSketchImages({ points, images });
    const lines = readSketchLines(record.lines, points);
    const arcs = readSketchArcs(record.arcs, points);
    const relations = readSketchRelations(record.relations, points);
    adoptLegacyRectangles(record.curves, points, lines, relations);
    const extras = splitRecord(record, SKETCH_KEYS);
    const prior = reused ? existing.get(id) : null;
    if (prior) {
      prior.name = name || prior.name;
      prior.plane = plane;
      prior.planeFrame = storesPlaneFrame(plane) ? (record.planeFrame || prior.planeFrame || null) : null;
      prior.curves = curves;
      prior.points = points;
      prior.lines = lines;
      prior.arcs = arcs;
      prior.relations = relations;
      prior.images = images;
      prior.topologyRefs = readTopologyRefs(record.topologyRefs);
      prior.extras = extras;
      prior.hidden = record.hidden === true;
      prior.hiddenUnset = record.hidden !== true && record.hidden !== false;
      next.push(prior);
    } else {
      next.push({
        id, name, plane, planeFrame: storesPlaneFrame(plane) ? (record.planeFrame || null) : null,
        curves, points, lines, arcs, relations, images,
        topologyRefs: readTopologyRefs(record.topologyRefs), extras,
        hidden: record.hidden === true,
        hiddenUnset: record.hidden !== true && record.hidden !== false,
      });
    }
  }
  sketches.length = 0;
  for (const sketch of next) {
    if (!sketch.name) sketch.name = nextSketchName();
    sketches.push(sketch);
  }
  pruneUnresolvedSketchRelations();
  pruneVariableBindings();
  for (const sketch of sketches) ensureSketchSplineArms(sketch);
}

function assignSketchImage(mesh, sketch, image) {
  mesh.userData.sketchId = sketch.id;
  mesh.userData.name = image.name || "image";
  mesh.userData.mime = image.mime || "";
  mesh.userData.recordExtras = image.extras || {};
  mesh.userData.hiddenByUser = !!image.hidden;
  mesh.userData.frame = frameForSketchImage(sketch, image);
  setPartTransparent(mesh, !!image.seeThrough);
  writeImageMatrix(mesh);
}

function sketchImageEntries() {
  const entries = [];
  for (const sketch of sketches) {
    for (const image of sketch.images || []) {
      if (!image || image.retained) continue;
      entries.push({ sketch, image });
    }
  }
  return entries;
}

function orderImageMeshes(ids) {
  const byId = new Map(imageMeshes.map((mesh) => [mesh.userData.id, mesh]));
  const ordered = [];
  for (const id of ids) {
    const mesh = byId.get(id);
    if (mesh && !ordered.includes(mesh)) ordered.push(mesh);
  }
  for (const mesh of imageMeshes) {
    if (!ordered.includes(mesh)) ordered.push(mesh);
  }
  imageMeshes.length = 0;
  imageMeshes.push(...ordered);
  ordered.forEach((mesh, index) => {
    mesh.renderOrder = 2 + index;
    imagesGroup.add(mesh);
  });
}

function applySketchImages(generation) {
  if (generation !== historyState.generation) return { pending: [], ids: [] };
  const entries = sketchImageEntries();
  const keep = new Set(entries.map((entry) => entry.image.id));
  for (const mesh of [...imageMeshes]) {
    if (!keep.has(mesh.userData.id)) removeImageMesh(mesh);
  }
  const pending = [];
  const ids = [];
  for (const entry of entries) {
    const image = entry.image;
    ids.push(image.id);
    const mesh = imageMeshes.find((item) => item.userData.id === image.id);
    if (mesh && mesh.userData.dataUrl === image.dataUrl) {
      assignSketchImage(mesh, entry.sketch, image);
      continue;
    }
    if (mesh) removeImageMesh(mesh);
    pending.push(entry);
  }
  orderImageMeshes(ids);
  imagesGroup.updateMatrixWorld(true);
  syncImages();
  return { pending, ids };
}

async function finishImageLoads(pending, generation, selection, ids) {
  for (const entry of pending) {
    if (generation !== historyState.generation) return;
    const image = entry.image;
    const sketch = sketches.find((item) => item.id === entry.sketch.id) || entry.sketch;
    try {
      const element = await loadImageElement(image.dataUrl);
      if (generation !== historyState.generation) return;
      if (!element.naturalWidth || !element.naturalHeight) throw new Error(IMAGE_ERROR);
      addImageMesh(sketch, image, textureFromImage(element));
    } catch (error) {
      if (generation !== historyState.generation) return;
      image.retained = packSketchImage(image);
      console.error(error);
    }
  }
  if (generation !== historyState.generation) return;
  historySuspend();
  try {
    if (generation !== historyState.generation) return;
    orderImageMeshes(ids);
    imagesGroup.updateMatrixWorld(true);
    syncImages();
    const imageId = selection && selection.image;
    const mesh = imageId && imageMeshes.find((item) => item.userData.id === imageId);
    if (mesh) {
      selectedImage = mesh;
      if (!objectSelection.some((item) => item.kind === "image" && item.key === imageId)) {
        objectSelection = objectSelection.concat([{ kind: "image", key: imageId }]);
      }
    }
    paintObjectSelection();
    syncNameplate();
    layoutHandles();
  } finally {
    historyResume();
  }
}

function applySelection(selection) {
  const sel = selection || {};
  selected = sel.part ? meshes.find((mesh) => mesh.userData.treeKey === sel.part) || null : null;
  selectedFeature = sel.feature ? featureById(sel.feature) : null;
  selectedImage = sel.image ? imageMeshes.find((mesh) => mesh.userData.id === sel.image) || null : null;
  selectedSketch = sel.sketch ? sketches.find((sketch) => sketch.id === sel.sketch) || null : null;
  sketchEditing = !!(sel.sketchEditing && selectedSketch);
  selectedPlane = sel.plane ? planeMeshByAxis(sel.plane) : null;
  selectedOrigin = !!sel.origin;
  splineSelection = Array.isArray(sel.spline)
    ? sel.spline.filter((node) => node && node.curveId).map((node) => ({ curveId: node.curveId, index: node.index }))
    : [];
  pointSelection = Array.isArray(sel.points) ? sel.points.filter((id) => typeof id === "string") : [];
  objectSelection = (Array.isArray(sel.objects) ? sel.objects : []).filter((item) => {
    if (!item || typeof item.key !== "string") return false;
    if (item.kind === "part") return meshes.some((mesh) => mesh.userData.treeKey === item.key);
    if (item.kind === "feature") return features.some((feature) => feature.id === item.key);
    if (item.kind === "image") return imageMeshes.some((mesh) => mesh.userData.id === item.key);
    if (item.kind === "sketch") return sketches.some((sketch) => sketch.id === item.key);
    if (item.kind === "plane") return allPlanes().some((plane) => planeKey(plane.userData.axis) === item.key);
    if (item.kind === "origin") return item.key === ORIGIN_KEY;
    return false;
  });
  sketchNodeSelection = Array.isArray(sel.sketchNodes)
    ? sel.sketchNodes.filter((index) => Number.isInteger(index))
    : [];
  edgeAnchor = null;
  edgePreview = null;
  designSketchSignature = "*";
  objectSketchPick = "";
  const wantEdit = sel.editing;
  editingKey = wantEdit && meshes.some((mesh) => mesh.userData.treeKey === wantEdit) ? wantEdit : null;
  if (!editingKey) {
    sketchNodeSelection = [];
    clearSketchOverlay();
    markSketching(null);
  }
  rebuildTree();
  markDesignSketching();
  if (editingKey) {
    const mesh = editingMesh();
    if (mesh && mountSketchHandles(sketchOverlay, mesh.userData.part)) {
      markSketching(editingKey);
      layoutSketchOverlay();
      refreshTreeSketch(mesh);
    } else {
      editingKey = null;
      sketchNodeSelection = [];
      clearSketchOverlay();
      markSketching(null);
    }
  }
  paintObjectSelection();
  syncNameplate();
  syncSketchChrome();
  layoutHandles();
  paintSplineSelection();
  paintPointSelection();
  if (mode === "sheet") applyLayout();
  if (mode === "svg" || svgSheet.querySelector(".part")) rebuildSvg({ fit: false, quiet: true });
}

function applyHistory(snapshot) {
  const generation = ++historyState.generation;
  historySuspend();
  let pending = [];
  try {
    releaseLiveEdits();
    const version = Number(snapshot.version);
    if (Number.isFinite(version) && version >= 1) projectVersion = version;
    projectObjects = snapshot.objects == null ? [] : structuredClone(snapshot.objects);
    projectParameters = snapshot.parameters == null ? {} : structuredClone(snapshot.parameters);
    normalizeVariables();
    projectExtras = snapshot.extras == null ? {} : structuredClone(snapshot.extras);
    applyPartsHistory(snapshot.parts);
    applySketchesHistory(snapshot.sketches);
    installFeatures(snapshot.features, snapshot.order);
    rebuildFeatures();
    rebuildTree();
    applyConsumedSketchVisibility();
    fitDatumPlanes();
    const restored = applySketchImages(generation);
    pending = restored.pending;
    applySelection(snapshot.selection);
    if (pending.length) {
      const imageIds = restored.ids;
      const imageSelection = snapshot.selection;
      void finishImageLoads(pending, generation, imageSelection, imageIds);
    }
  } finally {
    historyResume();
  }
}

function undoHistory() {
  if (historyState.depth) return;
  closeMenu();
  if (undoSplinePlacement()) return;
  if (edgeStroke) {
    finishEdgeStroke({ pointerId: edgeStroke.pointerId, type: "pointercancel" });
    return;
  }
  settleHistoryGesture();
  flushHistoryNote();
  if (!historyState.past.length) return;
  const current = captureHistory();
  if (!current) return;
  const previous = historyState.past.pop();
  historyState.future.push(current);
  if (historyState.future.length > HISTORY_LIMIT) historyState.future.shift();
  syncHistoryControls();
  applyHistory(previous);
}

function redoHistory() {
  if (historyState.depth) return;
  closeMenu();
  if (redoSplinePlacement()) return;
  if (splineDraft && splineDraft.points.length) return;
  if (edgeStroke) finishEdgeStroke({ pointerId: edgeStroke.pointerId, type: "pointercancel" });
  settleHistoryGesture();
  flushHistoryNote();
  if (!historyState.future.length) return;
  const current = captureHistory();
  if (!current) return;
  const next = historyState.future.pop();
  historyState.past.push(current);
  if (historyState.past.length > HISTORY_LIMIT) historyState.past.shift();
  syncHistoryControls();
  applyHistory(next);
}

function projectDocument() {
  if (mode !== "svg") viewState[mode] = captureView();
  return {
    format: PROJECT_FORMAT,
    version: projectVersion,
    parts: capturePartsDocument(),
    sketches: sketches.map(packSketch),
    features: features.map(packFeature),
    order: designOrder.map((item) => ({ kind: item.kind, id: item.id })),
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
  normalizeVariables();
  rememberView(doc.view);
}

function applyConsumedSketchVisibility() {
  for (const sketch of sketches) {
    if (!sketch.hiddenUnset) continue;
    sketch.hidden = sketchUsedByFeature(sketch.id);
    delete sketch.hiddenUnset;
  }
  rebuildSketchLines();
  syncImages();
}

function installSketches(list) {
  designInstall += 1;
  sketches.length = 0;
  selectedSketch = null;
  sketchEditing = false;
  if (!Array.isArray(list)) {
    syncSketchChrome();
    designInstall -= 1;
    return;
  }
  const seen = new Set();
  const imageIds = new Set();
  for (const record of list) {
    if (!record || typeof record !== "object") continue;
    const plane = record.plane;
    if (!isSketchPlaneId(plane)) continue;
    let id = typeof record.id === "string" ? record.id : "";
    if (!id || seen.has(id)) id = newId();
    seen.add(id);
    const name = typeof record.name === "string" && record.name.trim() ? record.name.trim() : "";
    const points = readSketchPoints(record.points);
    const images = readSketchImages(record.images, imageIds);
    bindSketchImages({ points, images });
    const lines = readSketchLines(record.lines, points);
    const arcs = readSketchArcs(record.arcs, points);
    const relations = readSketchRelations(record.relations, points);
    adoptLegacyRectangles(record.curves, points, lines, relations);
    sketches.push({
      id,
      name: name || nextSketchName(),
      plane,
      planeFrame: storesPlaneFrame(plane) ? (record.planeFrame || null) : null,
      curves: readSketchCurves(record.curves, points),
      points,
      lines,
      arcs,
      relations,
      images,
      topologyRefs: readTopologyRefs(record.topologyRefs),
      extras: splitRecord(record, SKETCH_KEYS),
      hidden: record.hidden === true,
      hiddenUnset: record.hidden !== true && record.hidden !== false,
    });
    rememberDesignItem("sketch", id);
  }
  pruneUnresolvedSketchRelations();
  pruneVariableBindings();
  for (const sketch of sketches) ensureSketchSplineArms(sketch);
  syncBoundDimensions(true);
  syncSketchChrome();
  designInstall -= 1;
}

function clearSceneContent() {
  cancelSketchArm();
  cancelPlace();
  cancelExtrude();
  cancelPlane();
  cancelBoolean();
  cancelMirror();
  clearConstructionPlanes();
  clearPlanePreview();
  sketches.length = 0;
  features.length = 0;
  clearFeaturePlanes();
  designOrder.length = 0;
  topology.ready = false;
  topology.vertices.clear();
  topology.edges.clear();
  selectedTopology = null;
  hoverTopology = null;
  selectedSketch = null;
  sketchEditing = false;
  selectedFeature = null;
  selectedPlane = null;
  selectedOrigin = false;
  paintPlanes();
  paintOrigin();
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
    if (mesh.userData.edges && mesh.userData.edges.geometry) mesh.userData.edges.geometry.dispose();
  }
  meshes.length = 0;
  for (const mesh of [...imageMeshes]) removeImageMesh(mesh);
  svgSheet.replaceChildren();
  svgFitted = false;
  expandedParts.clear();
  rebuildTree();
  svgPan = { x: 0, y: 0, k: 1 };
  viewState["3d"] = null;
  viewState.sheet = null;
}

function installParts(payload) {
  partsDocument = payload && typeof payload === "object" ? payload : { parts: [] };
  const list = Array.isArray(partsDocument.parts) ? partsDocument.parts : [];
  list.forEach((part, index) => {
    if (!part || typeof part !== "object" || !part.plane || part.featureId) return;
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
  fitDatumPlanes();
  for (const mesh of meshes) {
    if (mesh.userData.label) mesh.userData.label.visible = mesh.visible;
  }
  rebuildTree();
}

function legacySketchImage(record) {
  if (!record || typeof record !== "object") return null;
  const frame = frameFromRecord(record.frame);
  const dataUrl = typeof record.data === "string" ? record.data : "";
  if (!frame || !dataUrl) return { plane: "z", image: { retained: record } };
  let axis = "z";
  let best = -1;
  for (const candidate of ["x", "y", "z"]) {
    const dot = Math.abs(frame.normal.dot(planeFrame(candidate).normal));
    if (dot > best) {
      best = dot;
      axis = candidate;
    }
  }
  const basis = planeFrame(axis);
  return {
    plane: axis,
    image: {
      id: typeof record.id === "string" && record.id ? record.id : newId(),
      name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "image",
      mime: typeof record.mime === "string" ? record.mime : "",
      dataUrl,
      hidden: !!record.hidden,
      seeThrough: !!record.seeThrough,
      center: [frame.center.dot(basis.xAxis), frame.center.dot(basis.yAxis)],
      width: frame.width,
      height: frame.height,
      aspect: frame.aspect,
      flipX: frame.xAxis.dot(basis.xAxis) < 0,
      flipY: frame.yAxis.dot(basis.yAxis) < 0,
      extras: splitRecord(record, LEGACY_IMAGE_KEYS),
    },
  };
}

function sketchForPlane(axis) {
  const found = sketches.find((item) => item.plane === axis);
  if (found) return found;
  const sketch = {
    id: newId(),
    name: nextSketchName(),
    plane: axis,
    planeFrame: storesPlaneFrame(axis) ? packPlaneAxes(livePlaneAxes(axis) || storedPlaneAxes(axis)) : null,
    points: [],
    lines: [],
    arcs: [],
    curves: [],
    relations: [],
    images: [],
    topologyRefs: {},
    extras: {},
  };
  sketches.push(sketch);
  rememberDesignItem("sketch", sketch.id);
  return sketch;
}

function adoptLegacyImages(records) {
  if (!Array.isArray(records)) return;
  for (const record of records) {
    if (!record || typeof record !== "object") continue;
    const id = typeof record.id === "string" ? record.id : "";
    if (id && sketches.some((sketch) => (sketch.images || []).some((image) => image.id === id || (image.retained && image.retained.id === id)))) continue;
    const placed = legacySketchImage(record);
    if (!placed) continue;
    const sketch = sketchForPlane(placed.plane);
    if (!sketch.images) sketch.images = [];
    sketch.images.push(placed.image);
  }
}

async function installSketchImages(token) {
  let failed = 0;
  for (const sketch of [...sketches]) {
    for (const image of sketch.images || []) {
      if (token !== projectToken) return failed;
      if (!image || image.retained) {
        if (image && image.retained) failed += 1;
        continue;
      }
      try {
        const element = await loadImageElement(image.dataUrl);
        if (token !== projectToken) return failed;
        if (!element.naturalWidth || !element.naturalHeight) throw new Error(IMAGE_ERROR);
        addImageMesh(sketch, image, textureFromImage(element));
      } catch (error) {
        if (token !== projectToken) return failed;
        image.retained = packSketchImage(image);
        failed += 1;
        console.error(error);
      }
    }
  }
  if (token === projectToken) {
    imagesGroup.updateMatrixWorld(true);
    syncImages();
  }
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
  mode = !meshes.length
    ? "3d"
    : requested === "sheet" || requested === "svg" ? requested : "3d";
  planesGroup.visible = mode === "3d";
  originGroup.visible = mode === "3d" && !originHidden;
  layoutOrigin();
  closeMenu();
  const showSvg = mode === "svg";
  svgView.hidden = !showSvg;
  viewport.classList.toggle("svg-mode", showSvg);
  for (const button of tabButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.tab === mode));
  }
  setHint(mode);
  if (!meshes.length) {
    dropHandleDrag();
    handles.hidden = true;
    setSketchOverlayHidden(true);
    applyLayout();
    if (viewState["3d"]) restoreView(viewState["3d"]);
    else frameCamera();
    if (!viewState["3d"]) viewState["3d"] = captureView();
    renderer.render(scene, viewCamera());
    syncNameplate();
    return;
  }
  if (showSvg) {
    dropHandleDrag();
    handles.hidden = true;
    setSketchOverlayHidden(true);
    rebuildSvg({ fit: !svgFitted });
    return;
  }
  applyLayout();
  if (viewState[mode]) restoreView(viewState[mode]);
  else if (mode === "sheet") frameSheet();
  else frameCamera();
  if (mode === "3d" && !viewState["3d"]) viewState["3d"] = captureView();
  if (selectedImage) layoutHandles();
  renderer.render(scene, viewCamera());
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
      sketches: [],
      objects: [],
      parameters: {},
    };
  }
  throw new Error(NOT_PROJECT);
}

async function installProject(doc) {
  historySuspend();
  historyReset();
  try {
    const token = ++projectToken;
    clearSceneContent();
    rememberProject(doc);
    installSketches(doc.sketches);
    adoptLegacyImages(Array.isArray(doc.images) ? doc.images : []);
    installFeatures(doc.features, doc.order);
    installParts(doc.parts);
    rebuildFeatures();
    rebuildTree();
    applyConsumedSketchVisibility();
    const failed = await installSketchImages(token);
    if (token !== projectToken) return failed;
    applyProjectView(doc.view);
    return failed;
  } finally {
    historyReset();
    historyResume();
  }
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

// A project opened from this folder keeps its path. Save writes that file
// back through serve.py, so a workspace path does not go through a file dialog.
function markProject(state, error) {
  const root = document.documentElement;
  root.dataset.projectState = state;
  if (projectPath) root.dataset.project = projectPath;
  else delete root.dataset.project;
  const github = githubSource ? `github:${githubSource.owner}/${githubSource.repo}/${githubSource.path}` : "";
  if (github) root.dataset.github = github;
  else delete root.dataset.github;
  if (error) root.dataset.projectError = error;
  else delete root.dataset.projectError;
  const where = projectPath || github;
  document.title = where ? `Talking head — ${projectName}` : "Talking head";
  if (projectPathLabel) {
    projectPathLabel.hidden = !where;
    projectPathLabel.textContent = where;
    projectPathLabel.title = githubSource ? `${where} (${githubSource.branch})` : where;
  }
}

function useWorkspacePath(path) {
  githubSource = null;
  projectPath = path;
  const name = path.split("/").pop() || projectName;
  projectName = name.toLowerCase().endsWith(".json") ? name : `${name}.json`;
  const url = new URL(location.href);
  url.searchParams.set("project", projectPath);
  history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
}

function clearWorkspacePath() {
  projectPath = "";
  githubSource = null;
  const url = new URL(location.href);
  if (url.searchParams.has("project")) {
    url.searchParams.delete("project");
    history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
  }
}

async function responseDetail(response, fallback) {
  try {
    const text = (await response.text()).trim();
    if (!text || text.startsWith("<")) return fallback;
    return text.slice(0, 240);
  } catch (error) {
    return fallback;
  }
}

function workspaceUrl(path) {
  return `/__project?path=${encodeURIComponent(path)}`;
}

// serve.py reads and writes /__project. Live Server and the Cursor preview
// only serve files, so a folder path has to be fetched as that file.
function relativeProjectPath(raw) {
  let text = String(raw || "").trim().replace(/^"|"$/g, "").replace(/\\/g, "/");
  if (!text || /[\r\n]/.test(text)) return "";
  if (/^[A-Za-z]:/.test(text) || text.startsWith("//")) {
    const at = text.toLowerCase().lastIndexOf("/projects/");
    if (at < 0) return "";
    text = text.slice(at + 1);
  }
  while (text.startsWith("./")) text = text.slice(2);
  text = text.replace(/^\/+/, "");
  if (!text || text.split("/").includes("..")) return "";
  if (!text.toLowerCase().endsWith(".json")) return "";
  return text;
}

function staticProjectUrl(path) {
  return path.split("/").map((part) => encodeURIComponent(part)).join("/");
}

async function fetchWorkspaceProject(requested) {
  let response = null;
  try {
    response = await fetch(workspaceUrl(requested), { cache: "no-store" });
  } catch (error) {
    console.error(error);
  }
  if (response && response.ok) {
    const headerPath = response.headers.get("X-Workspace-Path") || "";
    try {
      const data = await response.json();
      return { data, savedPath: headerPath || relativeProjectPath(requested) };
    } catch (error) {
      if (headerPath) throw error;
      console.error(error);
    }
  }
  const relative = relativeProjectPath(requested);
  const statusCode = response ? response.status : 0;
  const endpointMissing = !response || statusCode === 404 || statusCode === 405 || statusCode === 501;
  if (relative && (endpointMissing || (response && response.ok))) {
    const fallback = await fetch(staticProjectUrl(relative), { cache: "no-store" });
    if (fallback.ok) {
      return { data: await fallback.json(), savedPath: relative };
    }
  }
  const detail = response && !response.ok
    ? await responseDetail(response, OPEN_ERROR)
    : OPEN_ERROR;
  return { error: detail };
}

async function openWorkspaceProject(rawPath) {
  if (projectBusy) return { ok: false, error: "Busy" };
  const requested = String(rawPath || "").trim();
  if (!requested) return { ok: false, error: "That path is empty." };
  projectBusy = true;
  document.documentElement.dataset.projectState = "loading";
  delete document.documentElement.dataset.projectError;
  try {
    const loaded = await fetchWorkspaceProject(requested);
    if (loaded.error) {
      status.textContent = loaded.error;
      markProject("error", loaded.error);
      return { ok: false, error: loaded.error };
    }
    const { data, savedPath } = loaded;
    let project;
    try {
      project = asProject(data);
    } catch (error) {
      const detail = error.message || OPEN_ERROR;
      status.textContent = detail;
      markProject("error", detail);
      return { ok: false, error: detail };
    }
    const token = projectToken + 1;
    const failed = await installProject(project);
    if (projectToken !== token) return { ok: false, error: "Superseded" };
    if (!savedPath) {
      status.textContent = OPEN_ERROR;
      markProject("error", OPEN_ERROR);
      return { ok: false, error: OPEN_ERROR };
    }
    useWorkspacePath(savedPath);
    status.textContent = failed ? IMAGE_KEEP : "";
    markProject("ready");
    return {
      ok: true,
      path: projectPath,
      name: projectName,
      warning: failed ? IMAGE_KEEP : "",
    };
  } catch (error) {
    console.error(error);
    status.textContent = OPEN_ERROR;
    markProject("error", OPEN_ERROR);
    return { ok: false, error: OPEN_ERROR };
  } finally {
    projectBusy = false;
  }
}

async function saveWorkspaceProject(rawPath) {
  const target = String(rawPath || projectPath || "").trim();
  if (!target) return { ok: false, error: "No project path" };
  if (projectBusy) return { ok: false, error: "Busy" };
  projectBusy = true;
  document.documentElement.dataset.projectState = "saving";
  delete document.documentElement.dataset.projectError;
  try {
    const body = JSON.stringify(projectDocument(), null, 2);
    const response = await fetch(workspaceUrl(target), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (!response.ok) {
      if (response.status === 404 || response.status === 405) {
        downloadProject(body, projectName);
        const detail = "This server cannot write that file. A copy was downloaded.";
        status.textContent = detail;
        markProject("error", detail);
        return { ok: false, error: detail };
      }
      const detail = await responseDetail(response, SAVE_ERROR);
      status.textContent = SAVE_ERROR;
      markProject("error", detail);
      return { ok: false, error: detail };
    }
    const saved = await response.json();
    const savedPath = saved && saved.path ? String(saved.path) : "";
    if (!savedPath) {
      status.textContent = SAVE_ERROR;
      markProject("error", SAVE_ERROR);
      return { ok: false, error: SAVE_ERROR };
    }
    useWorkspacePath(savedPath);
    if (status.textContent === SAVE_ERROR) status.textContent = "";
    markProject("saved");
    return { ok: true, path: projectPath, name: projectName };
  } catch (error) {
    console.error(error);
    status.textContent = SAVE_ERROR;
    markProject("error", SAVE_ERROR);
    return { ok: false, error: SAVE_ERROR };
  } finally {
    projectBusy = false;
  }
}

async function saveProjectDownload() {
  if (projectBusy) return { ok: false, error: "Busy" };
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
        markProject(projectPath ? "saved" : "ready");
        return { ok: true, path: "", name: projectName };
      } catch (error) {
        if (error && error.name === "AbortError") return { ok: false, cancelled: true };
        console.error(error);
      }
    }
    downloadProject(json, projectName);
    if (status.textContent === SAVE_ERROR) status.textContent = "";
    markProject(projectPath ? "saved" : "ready");
    return { ok: true, path: "", name: projectName };
  } catch (error) {
    status.textContent = SAVE_ERROR;
    markProject("error", SAVE_ERROR);
    console.error(error);
    return { ok: false, error: SAVE_ERROR };
  } finally {
    projectBusy = false;
  }
}

function saveProject() {
  if (githubSource) return saveGithubProject();
  if (projectPath) return saveWorkspaceProject(projectPath);
  return saveProjectDownload();
}

// GitHub. A pasted personal access token lives in localStorage and the page
// calls api.github.com directly, so this works from GitHub Pages or any static server.
function githubProjectName(path) {
  const name = path.split("/").pop() || projectName;
  return name.toLowerCase().endsWith(".json") ? name : `${name}.json`;
}

function githubStart() {
  if (!githubSource) return null;
  const slash = githubSource.path.lastIndexOf("/");
  return {
    owner: githubSource.owner,
    repo: githubSource.repo,
    branch: githubSource.branch,
    dir: slash < 0 ? "" : githubSource.path.slice(0, slash),
  };
}

function githubFailure(error) {
  if (error && error.status === 401) clearGithubToken();
  const text = error && error.message ? error.message : SAVE_ERROR;
  return error && error.status === 401 ? `${text} Sign in again from the File menu.` : text;
}

async function openGithubProject() {
  if (projectBusy) return { ok: false, error: "Busy" };
  const picked = await pickGithubLocation({ mode: "open", start: githubStart() });
  if (!picked) return { ok: false, cancelled: true };
  return openGithubFile(picked);
}

async function openGithubFile(target) {
  if (projectBusy) return { ok: false, error: "Busy" };
  projectBusy = true;
  document.documentElement.dataset.projectState = "loading";
  delete document.documentElement.dataset.projectError;
  const fail = (detail) => {
    status.textContent = detail;
    markProject("error", detail);
    return { ok: false, error: detail };
  };
  try {
    const file = await readGithubFile(target.owner, target.repo, target.path, target.branch);
    let project;
    try {
      project = asProject(JSON.parse(file.text));
    } catch (error) {
      return fail(error instanceof SyntaxError ? OPEN_ERROR : error.message || OPEN_ERROR);
    }
    const token = projectToken + 1;
    const failed = await installProject(project);
    if (projectToken !== token) return { ok: false, error: "Superseded" };
    clearWorkspacePath();
    githubSource = { owner: target.owner, repo: target.repo, branch: target.branch, path: target.path, sha: file.sha };
    projectName = githubProjectName(target.path);
    status.textContent = failed ? IMAGE_KEEP : "";
    markProject("ready");
    return { ok: true, path: `${target.owner}/${target.repo}/${target.path}`, name: projectName, warning: failed ? IMAGE_KEEP : "" };
  } catch (error) {
    console.error(error);
    return fail(githubFailure(error));
  } finally {
    projectBusy = false;
  }
}

async function saveGithubProject() {
  if (!githubSource) return { ok: false, error: "No GitHub file" };
  if (projectBusy) return { ok: false, error: "Busy" };
  projectBusy = true;
  document.documentElement.dataset.projectState = "saving";
  delete document.documentElement.dataset.projectError;
  try {
    const text = JSON.stringify(projectDocument(), null, 2);
    const source = githubSource;
    const write = (sha) => writeGithubFile({
      owner: source.owner,
      repo: source.repo,
      path: source.path,
      branch: source.branch,
      text,
      sha,
      message: `Update ${githubProjectName(source.path)}`,
    });
    let result;
    try {
      result = await write(source.sha);
    } catch (error) {
      if (!error.conflict) throw error;
      const replace = window.confirm(
        `${source.path} changed on GitHub since you opened it. Replace that version with yours?`
      );
      if (!replace) {
        const detail = "The file changed on GitHub. Use Save as to GitHub to keep both.";
        status.textContent = detail;
        markProject("error", detail);
        return { ok: false, error: detail };
      }
      result = await write(await githubFileSha(source.owner, source.repo, source.path, source.branch));
    }
    githubSource = { ...source, sha: result.sha };
    if (status.textContent === SAVE_ERROR) status.textContent = "";
    markProject("saved");
    return { ok: true, path: `${source.owner}/${source.repo}/${source.path}`, name: projectName };
  } catch (error) {
    console.error(error);
    const detail = githubFailure(error);
    status.textContent = detail;
    markProject("error", detail);
    return { ok: false, error: detail };
  } finally {
    projectBusy = false;
  }
}

async function saveGithubProjectAs(target) {
  if (projectBusy) return { ok: false, error: "Busy" };
  const picked = target || await pickGithubLocation({ mode: "save", name: projectName, start: githubStart() });
  if (!picked) return { ok: false, cancelled: true };
  projectBusy = true;
  document.documentElement.dataset.projectState = "saving";
  delete document.documentElement.dataset.projectError;
  try {
    const path = cleanGithubPath(picked.path);
    if (!path) throw new Error("That is not a usable file name.");
    const branch = picked.branch || (await getGithubRepo(picked.owner, picked.repo)).branch;
    const existing = await githubFileSha(picked.owner, picked.repo, path, branch);
    if (existing && !window.confirm(`${path} already exists in ${picked.owner}/${picked.repo}. Replace it?`)) {
      markProject("ready");
      return { ok: false, cancelled: true };
    }
    const name = githubProjectName(path);
    const result = await writeGithubFile({
      owner: picked.owner,
      repo: picked.repo,
      path,
      branch,
      text: JSON.stringify(projectDocument(), null, 2),
      sha: existing,
      message: `${existing ? "Update" : "Add"} ${name}`,
    });
    clearWorkspacePath();
    githubSource = { owner: picked.owner, repo: picked.repo, branch, path, sha: result.sha };
    projectName = name;
    if (status.textContent === SAVE_ERROR) status.textContent = "";
    markProject("saved");
    return { ok: true, path: `${picked.owner}/${picked.repo}/${path}`, name: projectName };
  } catch (error) {
    console.error(error);
    const detail = githubFailure(error);
    status.textContent = detail;
    markProject("error", detail);
    return { ok: false, error: detail };
  } finally {
    projectBusy = false;
  }
}

// Save to GitHub updates the file the project came from. A project that did
// not come from GitHub has no such file yet, so it asks where to put it.
function saveToGithub() {
  return githubSource ? saveGithubProject() : saveGithubProjectAs();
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
    clearWorkspacePath();
    status.textContent = failed ? IMAGE_KEEP : "";
    markProject("ready");
  } catch (error) {
    status.textContent = OPEN_ERROR;
    markProject("error", OPEN_ERROR);
    console.error(error);
  }
}

function blankProject() {
  return {
    format: PROJECT_FORMAT,
    version: PROJECT_VERSION,
    parts: { units: "mm", parts: [] },
    sketches: [],
    objects: [],
    parameters: {},
  };
}

async function newProject() {
  if (projectBusy) return { ok: false, error: "Busy" };
  projectBusy = true;
  try {
    const token = projectToken + 1;
    await installProject(blankProject());
    if (projectToken !== token) return { ok: false, error: "Superseded" };
    projectName = "untitled.json";
    clearWorkspacePath();
    status.textContent = "";
    markProject("ready");
    return { ok: true, path: "", name: projectName };
  } catch (error) {
    console.error(error);
    status.textContent = OPEN_ERROR;
    markProject("error", OPEN_ERROR);
    return { ok: false, error: OPEN_ERROR };
  } finally {
    projectBusy = false;
  }
}

function openProject() {
  if (projectBusy) return;
  // The file input has to open in this click. The system file picker rejects
  // inside the Cursor browser, and the click is ignored once that rejection is awaited.
  projectFileInput.click();
}

function openProjectPathPrompt() {
  const entered = window.prompt("Project path in this folder", projectPath || "projects/cube.json");
  if (entered == null) return;
  const path = entered.trim();
  if (!path) return;
  openWorkspaceProject(path);
}

function refreshThemeLabels() {
  for (const mesh of meshes) {
    const current = mesh.userData.label;
    if (!current || !mesh.userData.part) continue;
    labels.remove(current);
    if (current.material) {
      if (current.material.map) current.material.map.dispose();
      current.material.dispose();
    }
    const sprite = makeLabel(mesh.userData.part.name);
    sprite.userData.mesh = mesh;
    sprite.position.copy(current.position);
    sprite.scale.copy(current.scale);
    mesh.userData.label = sprite;
    labels.add(sprite);
  }
}

function applyThemeDrawing() {
  const colors = themeColors();
  scene.background.set(colors.bg);
  orientationCore.material.color.set(colors.panel);
  sheetPad.material.color.set(colors.sheet);
  sketchLineDefinedMaterial.color.set(colors.ink);
  sketchLineDashedDefinedMaterial.color.set(colors.ink);
  sketchLineIdleMaterial.color.set(colors.idle);
  sketchLineDashedIdleMaterial.color.set(colors.idle);
  sketchStatusColors.full.set(colors.ink);
  sketchIdleColor.set(colors.idle);
  topologyEdgeMaterial.color.set(colors.idle);
  topologyHoverMaterial.color.set(colors.ink);
  refreshThemeLabels();
  rebuildSketchLines();
  paintOrigin();
  paintTopology();
  if (svgSheet.querySelector(".part")) rebuildSvg({ fit: false, quiet: true });
}

function setTheme(name) {
  const theme = name === "dark" ? "dark" : "light";
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  applyThemeDrawing();
}

function toggleTheme() {
  setTheme(themeName() === "dark" ? "light" : "dark");
}

function openFileMenu() {
  menu.replaceChildren();
  const undoItem = menuItem("Undo", () => { undoHistory(); }, null, "Ctrl+Z");
  const redoItem = menuItem("Redo", () => { redoHistory(); }, null, "Ctrl+Shift+Z");
  undoItem.disabled = historyState.past.length === 0;
  redoItem.disabled = historyState.future.length === 0;
  menu.append(
    undoItem,
    redoItem,
    document.createElement("hr"),
    menuItem("New", () => { newProject(); }, null, "Ctrl+N"),
    menuItem("Save", () => { saveProject(); }, null, "Ctrl+S"),
    menuItem("Save as", () => { saveProjectDownload(); }),
    menuItem("Open", () => { openProject(); }, null, "Ctrl+O"),
    menuItem("Open path", () => { openProjectPathPrompt(); }),
    document.createElement("hr"),
    menuItem("Open from GitHub", () => { openGithubProject(); }),
    menuItem("Save to GitHub", () => { saveToGithub(); }),
    menuItem("Save as to GitHub", () => { saveGithubProjectAs(); }),
    ...(getGithubToken() ? [menuItem("Sign out of GitHub", () => { clearGithubToken(); })] : []),
    document.createElement("hr"),
    menuItem(themeName() === "dark" ? "Light mode" : "Dark mode", () => { toggleTheme(); })
  );
  const rect = fileMenuButton.getBoundingClientRect();
  placeMenu(rect.left, rect.bottom + 4);
  fileMenuButton.setAttribute("aria-expanded", "true");
}

fileMenuButton.addEventListener("click", () => {
  if (fileMenuButton.getAttribute("aria-expanded") === "true") closeMenu();
  else openFileMenu();
});

if (undoButton) undoButton.addEventListener("click", () => undoHistory());
if (redoButton) redoButton.addEventListener("click", () => redoHistory());

projectFileInput.addEventListener("change", () => {
  const file = projectFileInput.files && projectFileInput.files[0];
  projectFileInput.value = "";
  if (file) openProjectFile(file);
});

async function main() {
  resize();
  animate();
  rebuildTree();
  const requested = new URLSearchParams(location.search).get("project");
  if (requested) {
    const opened = await openWorkspaceProject(requested);
    if (!opened.ok) console.error(opened.error);
    return;
  }
  const started = await newProject();
  if (!started.ok) console.error(started.error);
}

let pdfBusy = false;

function sketchTileSegments(sketch) {
  const segments = [];
  const add = (a, b) => {
    if (!a || !b) return;
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1e-6) return;
    segments.push({ a: [a[0], a[1]], b: [b[0], b[1]] });
  };
  for (const line of sketch.lines || []) {
    if (line && line.construction) continue;
    const ends = sketchLineEnds(sketch, line);
    if (ends) add(ends[0], ends[1]);
  }
  for (const arc of sketch.arcs || []) {
    const samples = sketchArcSamples(sketch, arc);
    if (!samples) continue;
    for (let i = 0; i < samples.length - 1; i++) add(samples[i], samples[i + 1]);
  }
  for (const curve of sketch.curves || []) {
    if (!curve) continue;
    if (curve.type === "spline") {
      const samples = sampleSplineCurve(splineCoords(sketch, curve), curve.closed, sampleSplineHandles(sketch, curve));
      for (let i = 0; i < samples.length - 1; i++) add(samples[i], samples[i + 1]);
    }
  }
  return segments;
}

function sketchClosedLoops(sketch) {
  return closedLoopsFromSegments(sketchTileSegments(sketch));
}

const TOPOLOGY_MATCH_MM = 0.08;
const TOPOLOGY_PLANE_MM = 0.25;
const TOPOLOGY_CORNER_DOT = Math.cos(12 * Math.PI / 180);
const topologyVertexMaterial = new THREE.PointsMaterial({
  color: "#d7b56d",
  size: 8,
  sizeAttenuation: false,
  depthTest: false,
});
const topologyEdgeMaterial = new THREE.LineBasicMaterial({
  color: themeColors().idle,
  depthTest: false,
});
const topologyHoverMaterial = new THREE.LineBasicMaterial({
  color: themeColors().ink,
  depthTest: false,
});
const topologySelectedMaterial = new THREE.LineBasicMaterial({
  color: "#ffb020",
  depthTest: false,
});

function isTopologyRef(id) {
  return typeof id === "string" && (id.startsWith("tv:") || id.startsWith("te:"));
}

function topologyVertexId(partId, corner, cap) {
  return `tv:${partId}:${corner}:${cap}`;
}

function topologyEdgeId(partId, key) {
  return `te:${partId}:${key}`;
}

function topologyVertex(id) {
  return (id && topology.vertices.get(id)) || null;
}

function topologyEdge(id) {
  return (id && topology.edges.get(id)) || null;
}

function worldOnSketchPlane(world, axis) {
  if (!world || !axis) return null;
  const frame = planeFrame(axis);
  const point = world.isVector3 ? world : new THREE.Vector3(world[0], world[1], world[2]);
  return planeUv(frame, point);
}

function partCapWorld(part, uv, cap) {
  const origin = part.plane.origin;
  const x = part.plane.x;
  const y = part.plane.y;
  const normal = part.plane.normal;
  const z = cap === "end" ? Number(part.thickness) || 0 : 0;
  return new THREE.Vector3(
    origin[0] + x[0] * uv[0] + y[0] * uv[1] + normal[0] * z,
    origin[1] + x[1] * uv[0] + y[1] * uv[1] + normal[1] * z,
    origin[2] + x[2] * uv[0] + y[2] * uv[1] + normal[2] * z
  );
}

function uniqueLoopPoints(points) {
  const loop = [];
  for (const point of points || []) {
    if (!point || point.length < 2) continue;
    const prev = loop[loop.length - 1];
    if (prev && Math.hypot(point[0] - prev[0], point[1] - prev[1]) <= 1e-6) continue;
    loop.push([point[0], point[1]]);
  }
  if (loop.length > 2) {
    const first = loop[0];
    const last = loop[loop.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-6) loop.pop();
  }
  return loop;
}

function matchSketchPoint(sketch, uv) {
  if (!sketch || !uv) return null;
  let best = null;
  let bestDist = TOPOLOGY_MATCH_MM;
  for (const point of sketch.points || []) {
    if (!point || !point.at) continue;
    const dist = Math.hypot(point.at[0] - uv[0], point.at[1] - uv[1]);
    if (dist < bestDist) {
      bestDist = dist;
      best = point;
    }
  }
  return best;
}

function loopTurnDot(prev, curr, next) {
  const ax = curr[0] - prev[0];
  const ay = curr[1] - prev[1];
  const bx = next[0] - curr[0];
  const by = next[1] - curr[1];
  const al = Math.hypot(ax, ay);
  const bl = Math.hypot(bx, by);
  if (al < 1e-9 || bl < 1e-9) return 1;
  return (ax * bx + ay * by) / (al * bl);
}

function sharpLoopCorners(loop, sketch) {
  const corners = [];
  for (let i = 0; i < loop.length; i++) {
    const uv = loop[i];
    const prev = loop[(i - 1 + loop.length) % loop.length];
    const next = loop[(i + 1) % loop.length];
    const sharp = loop.length <= 24 || loopTurnDot(prev, uv, next) < TOPOLOGY_CORNER_DOT;
    if (!sharp) continue;
    const point = matchSketchPoint(sketch, uv);
    corners.push({
      index: i,
      uv,
      key: point ? `p-${point.id}` : `c-${i}`,
      pointId: point ? point.id : "",
      sketchId: point && sketch ? sketch.id : "",
    });
  }
  if (!corners.length && loop.length) {
    const point = matchSketchPoint(sketch, loop[0]);
    corners.push({
      index: 0,
      uv: loop[0],
      key: point ? `p-${point.id}` : "c-0",
      pointId: point ? point.id : "",
      sketchId: point && sketch ? sketch.id : "",
    });
  }
  return corners;
}

function namedLoopCorners(loop, sketch) {
  if (sketch) {
    const corners = [];
    for (let i = 0; i < loop.length; i++) {
      const point = matchSketchPoint(sketch, loop[i]);
      if (!point) continue;
      corners.push({ index: i, uv: loop[i], key: `p-${point.id}`, pointId: point.id, sketchId: sketch.id });
    }
    if (corners.length) return corners;
  }
  return sharpLoopCorners(loop, sketch);
}

function loopRun(loop, from, to) {
  const samples = [loop[from]];
  let i = from;
  while (i !== to) {
    i = (i + 1) % loop.length;
    samples.push(loop[i]);
    if (samples.length > loop.length + 1) break;
  }
  return samples;
}

function runIsCurve(samples) {
  if (!samples || samples.length < 3) return false;
  const a = samples[0];
  const b = samples[samples.length - 1];
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 1e-8) return true;
  for (let i = 1; i < samples.length - 1; i++) {
    const cross = Math.abs((samples[i][0] - a[0]) * dy - (samples[i][1] - a[1]) * dx) / len;
    if (cross > TOPOLOGY_MATCH_MM) return true;
  }
  return false;
}

function addTopologyVertex(part, corner, cap, world) {
  const id = topologyVertexId(part.id, corner.key, cap);
  const feature = part.featureId ? featureById(part.featureId) : null;
  topology.vertices.set(id, {
    id,
    kind: "vertex",
    partId: part.id,
    featureId: part.featureId || "",
    sketchId: corner.sketchId || (feature && feature.sketchId) || "",
    pointId: corner.pointId || "",
    corner: corner.key,
    cap,
    world,
    label: `${part.name || "Part"} vertex`,
    recipe: corner.pointId
      ? { kind: "extrudeVertex", featureId: part.featureId || "", partId: part.id, sketchId: corner.sketchId, pointId: corner.pointId, cap }
      : { kind: "partVertex", partId: part.id, corner: corner.key, cap },
  });
  return id;
}

function addTopologyEdge(part, key, spec) {
  const id = topologyEdgeId(part.id, key);
  topology.edges.set(id, {
    id,
    kind: "edge",
    partId: part.id,
    featureId: part.featureId || "",
    a: spec.a,
    b: spec.b,
    cap: spec.cap || "",
    curve: !!spec.curve,
    samples: spec.samples || null,
    worldA: spec.worldA,
    worldB: spec.worldB,
    worldSamples: spec.worldSamples || null,
    line: !spec.curve,
    label: `${part.name || "Part"} edge`,
    recipe: spec.recipe,
  });
  return id;
}

function emitPartTopology(part, sketch, mesh) {
  if (!part || !part.plane || !Array.isArray(part.loops)) return;
  part.loops.forEach((loopRecord, loopIndex) => {
    const loop = uniqueLoopPoints(loopRecord && loopRecord.points);
    if (loop.length < 2) return;
    const corners = namedLoopCorners(loop, sketch);
    if (!corners.length) return;
    const caps = ["start", "end"];
    const vertexAt = {};
    for (const cap of caps) {
      for (const corner of corners) {
        const world = partCapWorld(part, corner.uv, cap);
        if (mesh && !meshHasWorldPoint(mesh, world)) continue;
        vertexAt[`${corner.key}:${cap}`] = addTopologyVertex(part, corner, cap, world);
      }
    }
    for (const corner of corners) {
      const a = vertexAt[`${corner.key}:start`];
      const b = vertexAt[`${corner.key}:end`];
      if (!a || !b) continue;
      const worldA = topology.vertices.get(a).world;
      const worldB = topology.vertices.get(b).world;
      if (mesh && !meshHasWorldSegment(mesh, worldA, worldB)) continue;
      addTopologyEdge(part, `v-${loopIndex}-${corner.key}`, {
        a,
        b,
        cap: "vert",
        curve: false,
        worldA,
        worldB,
        recipe: corner.pointId
          ? { kind: "extrudeVertical", featureId: part.featureId || "", partId: part.id, pointId: corner.pointId }
          : { kind: "partVertical", partId: part.id, corner: corner.key },
      });
    }
    for (const cap of caps) {
      for (let i = 0; i < corners.length; i++) {
        const from = corners[i];
        const to = corners[(i + 1) % corners.length];
        const a = vertexAt[`${from.key}:${cap}`];
        const b = vertexAt[`${to.key}:${cap}`];
        if (!a || !b) continue;
        if (from.key === to.key && corners.length === 1) {
          const samples = loop.concat([loop[0]]);
          const worldSamples = samples.map((uv) => partCapWorld(part, uv, cap));
          if (mesh && !meshHasWorldSegment(mesh, worldSamples[0], worldSamples[0], worldSamples)) continue;
          addTopologyEdge(part, `c-${loopIndex}-${from.key}-${cap}`, {
            a,
            b,
            cap,
            curve: true,
            samples,
            worldA: worldSamples[0],
            worldB: worldSamples[0],
            worldSamples,
            recipe: { kind: "loopCurve", partId: part.id, loop: loopIndex, cap },
          });
          continue;
        }
        const samples = loopRun(loop, from.index, to.index);
        const curve = runIsCurve(samples);
        const worldSamples = samples.map((uv) => partCapWorld(part, uv, cap));
        if (mesh && !meshHasWorldSegment(mesh, worldSamples[0], worldSamples[worldSamples.length - 1], worldSamples)) continue;
        addTopologyEdge(part, `${curve ? "c" : "e"}-${loopIndex}-${from.key}-${to.key}-${cap}`, {
          a,
          b,
          cap,
          curve,
          samples,
          worldA: worldSamples[0],
          worldB: worldSamples[worldSamples.length - 1],
          worldSamples,
          recipe: from.pointId && to.pointId
            ? { kind: "extrudeEdge", featureId: part.featureId || "", partId: part.id, a: from.pointId, b: to.pointId, cap }
            : { kind: "partEdge", partId: part.id, loop: loopIndex, from: from.key, to: to.key, cap },
        });
      }
    }
  });
}

function loopUvBounds(part) {
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  for (const loop of (part && part.loops) || []) {
    for (const point of (loop && loop.points) || []) {
      if (!point || point.length < 2) continue;
      minU = Math.min(minU, point[0]);
      minV = Math.min(minV, point[1]);
      maxU = Math.max(maxU, point[0]);
      maxV = Math.max(maxV, point[1]);
    }
  }
  if (!Number.isFinite(minU)) return { minU: -20, minV: -20, maxU: 20, maxV: 20 };
  return { minU, minV, maxU, maxV };
}

function featurePlanePartId(axis) {
  if (!isFeaturePlaneId(axis)) return "";
  return axis.split(":")[1] || "";
}

function makeFeaturePlaneMesh(spec) {
  const color = new THREE.Color(spec.color || "#c4b48a");
  const mesh = new THREE.Mesh(datumGeometry, new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  }));
  mesh.renderOrder = -1;
  const x = spec.x.clone().normalize();
  const y = spec.y.clone().normalize();
  const normal = spec.normal.clone().normalize();
  const basis = new THREE.Matrix4().makeBasis(x, y, normal);
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.position.copy(spec.center || spec.origin);
  const width = Math.max(spec.width || 40, 8);
  const height = Math.max(spec.height || 40, 8);
  mesh.scale.set(width * 1.12, height * 1.12, 1);
  mesh.userData.kind = "plane";
  mesh.userData.axis = spec.id;
  mesh.userData.name = spec.name;
  mesh.userData.baseColor = color;
  mesh.userData.partId = spec.partId;
  mesh.userData.featureId = spec.featureId || "";
  mesh.userData.origin = spec.origin.clone();
  mesh.userData.xAxis = x;
  mesh.userData.yAxis = y;
  mesh.userData.normal = normal;
  mesh.userData.featurePlane = true;
  mesh.visible = false;
  const edge = new THREE.LineLoop(datumEdgeGeometry, new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
  }));
  edge.position.z = 0.35;
  edge.renderOrder = 3;
  edge.raycast = () => {};
  mesh.add(edge);
  mesh.userData.edge = edge;
  planesGroup.add(mesh);
  return mesh;
}

function clearFeaturePlanes() {
  for (const mesh of featurePlanes) {
    planesGroup.remove(mesh);
    if (mesh.material) mesh.material.dispose();
    if (mesh.userData.edge && mesh.userData.edge.material) mesh.userData.edge.material.dispose();
  }
  featurePlanes.length = 0;
}

function disposePlaneMesh(mesh) {
  if (!mesh) return;
  planesGroup.remove(mesh);
  if (mesh.material) mesh.material.dispose();
  if (mesh.userData.edge && mesh.userData.edge.material) mesh.userData.edge.material.dispose();
}

function clearConstructionPlanes() {
  for (const mesh of constructionPlanes) disposePlaneMesh(mesh);
  constructionPlanes.length = 0;
}

function clearPlanePreview() {
  if (!planePreview) return;
  disposePlaneMesh(planePreview);
  planePreview = null;
}

function makeConstructionPlaneMesh(spec) {
  const color = new THREE.Color(spec.color || "#c4a46a");
  const mesh = new THREE.Mesh(datumGeometry, new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  }));
  mesh.renderOrder = -1;
  const x = spec.x.clone().normalize();
  const y = spec.y.clone().normalize();
  const normal = spec.normal.clone().normalize();
  const basis = new THREE.Matrix4().makeBasis(x, y, normal);
  mesh.quaternion.setFromRotationMatrix(basis);
  mesh.position.copy(spec.origin);
  mesh.userData.kind = "plane";
  mesh.userData.axis = spec.id;
  mesh.userData.name = spec.name;
  mesh.userData.baseColor = color;
  mesh.userData.origin = spec.origin.clone();
  mesh.userData.xAxis = x;
  mesh.userData.yAxis = y;
  mesh.userData.normal = normal;
  mesh.userData.constructionPlane = true;
  mesh.userData.planeFeatureId = spec.featureId || "";
  mesh.userData.preview = !!spec.preview;
  const edge = new THREE.LineLoop(datumEdgeGeometry, new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
  }));
  edge.position.z = 0.35;
  edge.renderOrder = 3;
  edge.raycast = () => {};
  mesh.add(edge);
  mesh.userData.edge = edge;
  planesGroup.add(mesh);
  return mesh;
}

function planeBasisFromNormal(normal) {
  const n = normal.clone().normalize();
  const helper = Math.abs(n.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const x = new THREE.Vector3().crossVectors(helper, n);
  if (x.lengthSq() < 1e-12) x.set(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(n, x).normalize();
  return { origin: new THREE.Vector3(), x, y, normal: n };
}

function matchFeaturePlane(ref) {
  if (!ref) return null;
  const stored = readPlaneAxes(ref.frame);
  let best = null;
  let bestScore = Infinity;
  for (const plane of featurePlanes) {
    if (ref.partId && plane.userData.partId !== ref.partId) continue;
    if (ref.axis && plane.userData.axis === ref.axis) return livePlaneAxes(plane.userData.axis);
    if (!stored) continue;
    const align = Math.abs(plane.userData.normal.dot(stored.normal));
    if (align < 0.98) continue;
    const dist = Math.abs(planeFrame(plane.userData.axis).plane.distanceToPoint(stored.origin));
    if (dist < bestScore) {
      bestScore = dist;
      best = plane;
    }
  }
  if (best && bestScore <= 1.5) return livePlaneAxes(best.userData.axis);
  return stored;
}

function resolvePlaneRef(ref, visiting = new Set()) {
  if (!ref || typeof ref !== "object") return null;
  if (ref.kind === "plane" || ref.axis) {
    const axis = ref.axis;
    const featureId = constructionPlaneFeatureId(axis);
    if (featureId) {
      if (visiting.has(featureId)) return null;
      const feature = featureById(featureId);
      if (feature && !(planeSession && planeSession.featureId === featureId)) {
        visiting.add(featureId);
        const resolved = resolvePlaneFeature(feature, visiting);
        visiting.delete(featureId);
        if (resolved) return resolved;
      }
    }
    const live = axis ? livePlaneAxes(axis) : null;
    if (live) return live;
    if (isFeaturePlaneId(axis) || ref.kind === "face") return matchFeaturePlane(ref);
    return readPlaneAxes(ref.frame);
  }
  if (ref.kind === "face") return matchFeaturePlane(ref) || readPlaneAxes(ref.frame);
  return null;
}

function sketchLineWorldEnds(sketch, line) {
  const ends = sketchLineEnds(sketch, line);
  if (!ends) return null;
  const frame = planeFrame(sketch.plane);
  const a = frame.origin.clone().addScaledVector(frame.xAxis, ends[0][0]).addScaledVector(frame.yAxis, ends[0][1]);
  const b = frame.origin.clone().addScaledVector(frame.xAxis, ends[1][0]).addScaledVector(frame.yAxis, ends[1][1]);
  return { a, b };
}

function resolveLineRef(ref) {
  if (!ref || typeof ref !== "object") return null;
  if (ref.kind === "axis" && isDatumAxis(ref.axis)) {
    const dir = ref.axis === "x" ? new THREE.Vector3(1, 0, 0)
      : ref.axis === "y" ? new THREE.Vector3(0, 1, 0)
      : new THREE.Vector3(0, 0, 1);
    return { a: dir.clone().multiplyScalar(-40), b: dir.clone().multiplyScalar(40) };
  }
  if (ref.kind === "sketchLine") {
    const sketch = sketches.find((item) => item.id === ref.sketchId);
    const line = sketch && sketchLineById(sketch, ref.lineId);
    return sketch && line ? sketchLineWorldEnds(sketch, line) : null;
  }
  if (ref.kind === "edge") {
    const edge = topologyEdge(ref.id) || topologyFromRecipe(ref.recipe || ref);
    if (!edge || edge.curve) return null;
    if (edge.worldA && edge.worldB) return { a: edge.worldA.clone(), b: edge.worldB.clone() };
  }
  if (ref.a && ref.b) {
    const a = readVec3(ref.a);
    const b = readVec3(ref.b);
    if (a && b) return { a, b };
  }
  return null;
}

function resolvePointRef(ref) {
  if (!ref || typeof ref !== "object") return null;
  if (ref.kind === "origin") return new THREE.Vector3(0, 0, 0);
  if (ref.kind === "point") {
    const sketch = sketches.find((item) => item.id === ref.sketchId);
    const point = sketch && (sketch.points || []).find((item) => item && item.id === ref.pointId);
    if (!sketch || !point || !point.at) return readVec3(ref.point);
    const world = new THREE.Vector3();
    splineWorldAt(sketch.plane, point.at[0], point.at[1], world);
    const frame = planeFrame(sketch.plane);
    return world.addScaledVector(frame.normal, -0.9);
  }
  if (ref.kind === "solidVertex" || ref.kind === "vertex") {
    const vertex = ref.id ? topologyVertex(ref.id) : null;
    if (vertex && vertex.world) return vertex.world.clone();
  }
  return readVec3(ref.point);
}

function midPlaneFrame(a, b) {
  if (!a || !b) return null;
  const n1 = a.normal.clone().normalize();
  const n2 = b.normal.clone().normalize();
  if (n1.lengthSq() < 1e-12 || n2.lengthSq() < 1e-12) return null;
  const aligned = n2.clone();
  if (n1.dot(aligned) < 0) aligned.negate();
  if (n1.dot(aligned) > 0.999) {
    const dist = n1.dot(b.origin.clone().sub(a.origin));
    return {
      origin: a.origin.clone().addScaledVector(n1, dist / 2),
      x: a.x.clone().normalize(),
      y: a.y.clone().normalize(),
      normal: n1,
    };
  }
  const normal = n1.clone().add(aligned);
  if (normal.lengthSq() < 1e-12) return null;
  normal.normalize();
  const dir = n1.clone().cross(aligned);
  if (dir.lengthSq() < 1e-12) return null;
  dir.normalize();
  const d1 = n1.dot(a.origin);
  const d2 = aligned.dot(b.origin);
  const n1n2 = n1.dot(aligned);
  const denom = 1 - n1n2 * n1n2;
  if (Math.abs(denom) < 1e-12) return null;
  const origin = n1.clone().multiplyScalar(d1 - d2 * n1n2).addScaledVector(aligned, d2 - d1 * n1n2).multiplyScalar(1 / denom);
  let x = dir;
  let y = new THREE.Vector3().crossVectors(normal, x);
  if (y.lengthSq() < 1e-12) return null;
  y.normalize();
  x = new THREE.Vector3().crossVectors(y, normal).normalize();
  return { origin, x, y, normal };
}

function resolvePlaneFeature(feature, visiting = new Set()) {
  if (!feature) return null;
  feature.error = "";
  const method = PLANE_METHODS.has(feature.method) ? feature.method : "offset";
  if (method === "offset") {
    const frame = resolvePlaneRef(feature.planeRef, visiting);
    if (!frame) {
      feature.error = "Select a plane or a face.";
      return null;
    }
    const origin = frame.origin.clone();
    const normal = frame.normal.clone().normalize();
    const dist = Number(featureMeasure(feature, "offset", "offsetVariable")) || 0;
    origin.addScaledVector(normal, feature.offsetReverse ? -dist : dist);
    return {
      origin,
      x: frame.x.clone().normalize(),
      y: frame.y.clone().normalize(),
      normal,
    };
  }
  if (method === "planePoint") {
    const frame = resolvePlaneRef(feature.planeRef, visiting);
    const point = resolvePointRef(feature.pointRef);
    if (!frame) {
      feature.error = "Select a plane or a face.";
      return null;
    }
    if (!point) {
      feature.error = "Select a point.";
      return null;
    }
    return {
      origin: point,
      x: frame.x.clone().normalize(),
      y: frame.y.clone().normalize(),
      normal: frame.normal.clone().normalize(),
    };
  }
  if (method === "pointNormal") {
    const line = resolveLineRef(feature.lineRef);
    let point = resolvePointRef(feature.pointRef);
    if (!point && !feature.pointRef && line) point = line.a.clone().add(line.b).multiplyScalar(0.5);
    if (!point) {
      feature.error = "Select a point.";
      return null;
    }
    if (!line) {
      feature.error = "Select a line for the normal.";
      return null;
    }
    const normal = line.b.clone().sub(line.a);
    if (normal.lengthSq() < 1e-12) {
      feature.error = "That line has no length.";
      return null;
    }
    normal.normalize();
    const basis = planeBasisFromNormal(normal);
    return { origin: point, x: basis.x, y: basis.y, normal: basis.normal };
  }
  if (method === "mid") {
    const a = resolvePlaneRef(feature.planeRef, visiting);
    const b = resolvePlaneRef(feature.planeRefB, visiting);
    if (!a || !b) {
      feature.error = "Select two planes or faces.";
      return null;
    }
    const mid = midPlaneFrame(a, b);
    if (!mid) {
      feature.error = "Could not make a midpoint plane from those two.";
      return null;
    }
    return mid;
  }
  if (method === "angle") {
    const frame = resolvePlaneRef(feature.planeRef, visiting);
    const line = resolveLineRef(feature.lineRef);
    if (!frame) {
      feature.error = "Select a plane or a face.";
      return null;
    }
    if (!line) {
      feature.error = "Select a line.";
      return null;
    }
    const axis = line.b.clone().sub(line.a);
    if (axis.lengthSq() < 1e-12) {
      feature.error = "That line has no length.";
      return null;
    }
    axis.normalize();
    if (Math.abs(axis.dot(frame.normal)) > 0.08) {
      feature.error = "The line needs to lie along the plane.";
      return null;
    }
    const radians = (Number(featureMeasure(feature, "angle", "angleVariable")) || 0) * Math.PI / 180 * (feature.reverse ? -1 : 1);
    const normal = frame.normal.clone().applyAxisAngle(axis, radians).normalize();
    let x = axis.clone();
    if (x.dot(frame.x) < 0) x.negate();
    const y = new THREE.Vector3().crossVectors(normal, x);
    if (y.lengthSq() < 1e-12) {
      feature.error = "Could not build that angled plane.";
      return null;
    }
    y.normalize();
    x.crossVectors(y, normal).normalize();
    const origin = line.a.clone().add(line.b).multiplyScalar(0.5);
    origin.addScaledVector(frame.normal, -frame.normal.dot(origin.clone().sub(frame.origin)));
    return { origin, x, y, normal };
  }
  feature.error = "Unknown plane method.";
  return null;
}

function rebuildConstructionPlanes() {
  const keepAxis = selectedPlane && selectedPlane.userData.constructionPlane ? selectedPlane.userData.axis : "";
  clearConstructionPlanes();
  splineFrames.clear();
  for (const feature of orderedFeatures()) {
    if (!isPlaneFeature(feature)) continue;
    if (itemIsRolled("feature", feature.id)) continue;
    if (planeSession && planeSession.featureId === feature.id) continue;
    const frame = resolvePlaneFeature(feature);
    if (!frame) continue;
    constructionPlanes.push(makeConstructionPlaneMesh({
      id: constructionPlaneAxis(feature.id),
      name: feature.name,
      featureId: feature.id,
      origin: frame.origin,
      x: frame.x,
      y: frame.y,
      normal: frame.normal,
    }));
  }
  fitDatumPlanes();
  if (keepAxis) selectedPlane = planeMeshByAxis(keepAxis) || selectedPlane;
  if (selectedFeature && isPlaneFeature(selectedFeature)) {
    selectedPlane = planeMeshByAxis(constructionPlaneAxis(selectedFeature.id)) || selectedPlane;
  }
  paintPlanes();
}

function extrudePlaneSpecs(part) {
  if (!part || !part.plane || !part.id) return [];
  const origin = new THREE.Vector3().fromArray(part.plane.origin);
  const x = new THREE.Vector3().fromArray(part.plane.x).normalize();
  const y = new THREE.Vector3().fromArray(part.plane.y).normalize();
  const normal = new THREE.Vector3().fromArray(part.plane.normal).normalize();
  const thickness = Number(part.thickness) || 0;
  const bounds = loopUvBounds(part);
  const width = Math.max(bounds.maxU - bounds.minU, 8);
  const height = Math.max(bounds.maxV - bounds.minV, 8);
  const midU = (bounds.minU + bounds.maxU) / 2;
  const midV = (bounds.minV + bounds.maxV) / 2;
  const capCenter = (capOrigin) => capOrigin.clone().addScaledVector(x, midU).addScaledVector(y, midV);
  const name = part.name || "Part";
  const specs = [
    {
      id: `face:${part.id}:start`,
      name: `${name} · start`,
      partId: part.id,
      featureId: part.featureId || "",
      origin: origin.clone(),
      x, y, normal,
      center: capCenter(origin),
      width,
      height,
    },
    {
      id: `face:${part.id}:end`,
      name: `${name} · end`,
      partId: part.id,
      featureId: part.featureId || "",
      origin: origin.clone().addScaledVector(normal, thickness),
      x, y, normal,
      center: capCenter(origin.clone().addScaledVector(normal, thickness)),
      width,
      height,
    },
  ];
  const feature = part.featureId ? featureById(part.featureId) : null;
  const sketch = feature ? sketches.find((item) => item.id === feature.sketchId) : null;
  (part.loops || []).forEach((loopRecord, loopIndex) => {
    const loop = uniqueLoopPoints(loopRecord && loopRecord.points);
    if (loop.length < 2) return;
    const corners = namedLoopCorners(loop, sketch);
    if (corners.length < 2) return;
    for (let i = 0; i < corners.length; i++) {
      const from = corners[i];
      const to = corners[(i + 1) % corners.length];
      const samples = loopRun(loop, from.index, to.index);
      if (runIsCurve(samples)) continue;
      const a = partCapWorld(part, from.uv, "start");
      const b = partCapWorld(part, to.uv, "start");
      const along = b.clone().sub(a);
      const length = along.length();
      if (length < 1e-6) continue;
      along.normalize();
      const sideNormal = new THREE.Vector3().crossVectors(along, normal).normalize();
      if (sideNormal.lengthSq() < 1e-8) continue;
      specs.push({
        id: `face:${part.id}:side:${loopIndex}:${from.key}:${to.key}`,
        name: `${name} · side`,
        partId: part.id,
        featureId: part.featureId || "",
        origin: a,
        x: along,
        y: normal.clone(),
        normal: sideNormal,
        center: a.clone().addScaledVector(along, length / 2).addScaledVector(normal, thickness / 2),
        width: length,
        height: Math.max(thickness, 8),
      });
    }
  });
  return specs;
}

function weldCoord(value) {
  const next = Number(value) + 0;
  return Math.round(next * 10000);
}

function weldKey(point) {
  return `${weldCoord(point.x)}:${weldCoord(point.y)}:${weldCoord(point.z)}`;
}

function pointInTriangle(point, a, b, c) {
  const v0 = c.clone().sub(a);
  const v1 = b.clone().sub(a);
  const v2 = point.clone().sub(a);
  const dot00 = v0.dot(v0);
  const dot01 = v0.dot(v1);
  const dot02 = v0.dot(v2);
  const dot11 = v1.dot(v1);
  const dot12 = v1.dot(v2);
  const denom = dot00 * dot11 - dot01 * dot01;
  if (Math.abs(denom) < 1e-18) return false;
  const u = (dot11 * dot02 - dot01 * dot12) / denom;
  const v = (dot00 * dot12 - dot01 * dot02) / denom;
  return u >= -1e-4 && v >= -1e-4 && u + v <= 1 + 1e-4;
}

function clusterContainsPoint(cluster, point) {
  for (const triangle of cluster.triangles) {
    if (pointInTriangle(point, triangle.a, triangle.b, triangle.c)) return true;
  }
  return false;
}

function edgeInternalToCluster(cluster, a, b) {
  const along = b.clone().sub(a);
  if (along.lengthSq() < 1e-12) return true;
  along.normalize();
  const side = new THREE.Vector3().crossVectors(cluster.normal, along);
  if (side.lengthSq() < 1e-12) return false;
  side.normalize();
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const left = mid.clone().addScaledVector(side, 0.05);
  const right = mid.clone().addScaledVector(side, -0.05);
  return clusterContainsPoint(cluster, left) && clusterContainsPoint(cluster, right);
}

function meshFeatureAnalysis(mesh) {
  const empty = { world: [], weld: [], faces: [], clusters: [], featureEdges: [], triangles: [] };
  const geometry = mesh && mesh.geometry;
  const position = geometry && geometry.getAttribute("position");
  if (!mesh || !position) return empty;
  mesh.updateMatrixWorld(true);
  const cacheKey = `${geometry.uuid}:${mesh.matrixWorld.elements.join(",")}`;
  if (mesh.userData.featureAnalysisKey === cacheKey && mesh.userData.featureAnalysis) {
    return mesh.userData.featureAnalysis;
  }
  const index = geometry.index;
  const triCount = Math.floor((index ? index.count : position.count) / 3);
  const world = [];
  const weld = [];
  const keyToIndex = new Map();
  const worldOf = (vertexIndex) => new THREE.Vector3(
    position.getX(vertexIndex),
    position.getY(vertexIndex),
    position.getZ(vertexIndex)
  ).applyMatrix4(mesh.matrixWorld);
  const weldedIndex = (vertexIndex) => {
    const point = worldOf(vertexIndex);
    const key = weldKey(point);
    if (keyToIndex.has(key)) return keyToIndex.get(key);
    const next = world.length;
    keyToIndex.set(key, next);
    world.push(point);
    weld.push(key);
    return next;
  };
  const faces = [];
  const triangles = [];
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index.getX(t * 3) : t * 3;
    const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    const a = weldedIndex(ia);
    const b = weldedIndex(ib);
    const c = weldedIndex(ic);
    if (a === b || b === c || c === a) continue;
    const pa = world[a];
    const pb = world[b];
    const pc = world[c];
    const normal = new THREE.Vector3().subVectors(pb, pa).cross(new THREE.Vector3().subVectors(pc, pa));
    if (normal.lengthSq() < 1e-16) continue;
    normal.normalize();
    const face = { a, b, c, normal, offset: normal.dot(pa), pa, pb, pc };
    faces.push(face);
    triangles.push({ a: pa, b: pb, c: pc, normal });
  }
  const clusters = [];
  for (const face of faces) {
    let cluster = clusters.find((item) => (
      item.normal.dot(face.normal) > 0.98
      && Math.abs(item.offset - face.offset) <= TOPOLOGY_PLANE_MM
    ));
    if (!cluster) {
      cluster = {
        normal: face.normal.clone(),
        offset: face.offset,
        points: [],
        triangles: [],
        faces: [],
      };
      clusters.push(cluster);
    }
    cluster.faces.push(face);
    cluster.triangles.push({ a: face.pa, b: face.pb, c: face.pc });
    cluster.points.push(face.pa, face.pb, face.pc);
    face.cluster = cluster;
  }
  const edgeFaces = new Map();
  const addEdgeFace = (i, j, face) => {
    const key = i < j ? `${i}:${j}` : `${j}:${i}`;
    const list = edgeFaces.get(key) || [];
    list.push(face);
    edgeFaces.set(key, list);
  };
  for (const face of faces) {
    addEdgeFace(face.a, face.b, face);
    addEdgeFace(face.b, face.c, face);
    addEdgeFace(face.c, face.a, face);
  }
  const featureEdges = [];
  for (const [key, list] of edgeFaces) {
    const [a, b] = key.split(":").map(Number);
    const clustersOnEdge = new Set(list.map((face) => face.cluster));
    let keep = clustersOnEdge.size > 1;
    if (!keep && list.length === 2 && Math.abs(list[0].normal.dot(list[1].normal)) < MESH_EDGE_DOT) {
      keep = true;
    }
    if (!keep) {
      const cluster = list[0] && list[0].cluster;
      keep = !(cluster && edgeInternalToCluster(cluster, world[a], world[b]));
    }
    if (!keep) continue;
    featureEdges.push({ a, b });
  }
  const analysis = { world, weld, faces, clusters, featureEdges, triangles };
  mesh.userData.featureAnalysisKey = cacheKey;
  mesh.userData.featureAnalysis = analysis;
  return analysis;
}

function meshFeatureEdgeGeometry(mesh) {
  const analysis = meshFeatureAnalysis(mesh);
  if (!analysis.featureEdges.length) return new THREE.EdgesGeometry(mesh.geometry, 18);
  const inverse = new THREE.Matrix4().copy(mesh.matrixWorld).invert();
  const positions = [];
  for (const edge of analysis.featureEdges) {
    const a = analysis.world[edge.a].clone().applyMatrix4(inverse);
    const b = analysis.world[edge.b].clone().applyMatrix4(inverse);
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  return geometry;
}

function meshHasWorldPoint(mesh, point, tol = TOPOLOGY_MATCH_MM) {
  const analysis = meshFeatureAnalysis(mesh);
  for (const vertex of analysis.world) {
    if (vertex.distanceTo(point) <= tol) return true;
  }
  return meshSurfaceDistance(mesh, point) <= tol;
}

function meshSurfaceDistance(mesh, point) {
  const analysis = meshFeatureAnalysis(mesh);
  let best = Infinity;
  const closest = new THREE.Vector3();
  const triangle = new THREE.Triangle();
  for (const face of analysis.triangles) {
    triangle.set(face.a, face.b, face.c);
    triangle.closestPointToPoint(point, closest);
    best = Math.min(best, closest.distanceTo(point));
    if (best <= TOPOLOGY_MATCH_MM) return best;
  }
  return best;
}

function meshHasWorldSegment(mesh, worldA, worldB, samples) {
  if (!meshHasWorldPoint(mesh, worldA) || !meshHasWorldPoint(mesh, worldB)) return false;
  const points = samples && samples.length ? samples : [worldA, worldA.clone().add(worldB).multiplyScalar(0.5), worldB];
  return points.every((point) => meshSurfaceDistance(mesh, point) <= TOPOLOGY_PLANE_MM);
}

function planeClusterBounds(points, origin, x, y) {
  let minU = Infinity;
  let minV = Infinity;
  let maxU = -Infinity;
  let maxV = -Infinity;
  for (const point of points) {
    const local = point.clone().sub(origin);
    const u = local.dot(x);
    const v = local.dot(y);
    minU = Math.min(minU, u);
    minV = Math.min(minV, v);
    maxU = Math.max(maxU, u);
    maxV = Math.max(maxV, v);
  }
  return { minU, minV, maxU, maxV };
}

function stableClusterOrigin(points) {
  let best = points[0];
  for (const point of points) {
    if (
      point.x < best.x - 1e-9
      || (Math.abs(point.x - best.x) <= 1e-9 && point.y < best.y - 1e-9)
      || (Math.abs(point.x - best.x) <= 1e-9 && Math.abs(point.y - best.y) <= 1e-9 && point.z < best.z)
    ) best = point;
  }
  return best.clone();
}

function matchExtrudePlaneSpec(normal, point, extrudeSpecs) {
  let best = null;
  let bestDist = TOPOLOGY_PLANE_MM;
  for (const spec of extrudeSpecs) {
    if (Math.abs(spec.normal.dot(normal)) < 0.98) continue;
    const dist = Math.abs(spec.normal.dot(point) - spec.normal.dot(spec.origin));
    if (dist < bestDist) {
      bestDist = dist;
      best = spec;
    }
  }
  return best;
}

function meshSolidPlaneSpecs(mesh) {
  const part = mesh && mesh.userData.part;
  if (!part) return [];
  const analysis = meshFeatureAnalysis(mesh);
  if (!analysis.clusters.length) return [];
  const extrudeSpecs = part.plane ? extrudePlaneSpecs(part) : [];
  const specs = [];
  const name = part.name || "Part";
  const usedIds = new Set();
  analysis.clusters.forEach((cluster, clusterIndex) => {
    if (cluster.points.length < 3) return;
    const sample = cluster.points[0];
    const matched = matchExtrudePlaneSpec(cluster.normal, sample, extrudeSpecs);
    const normal = (matched ? matched.normal : cluster.normal).clone().normalize();
    let x;
    let y;
    let origin;
    let id;
    let faceName;
    if (matched) {
      x = matched.x.clone().normalize();
      y = matched.y.clone().normalize();
      origin = matched.origin.clone();
      id = matched.id;
      faceName = matched.name;
    } else {
      x = new THREE.Vector3(1, 0, 0);
      if (Math.abs(x.dot(normal)) > 0.9) x.set(0, 1, 0);
      x.addScaledVector(normal, -x.dot(normal)).normalize();
      y = new THREE.Vector3().crossVectors(normal, x).normalize();
      origin = stableClusterOrigin(cluster.points);
      const nx = normal.x.toFixed(3);
      const ny = normal.y.toFixed(3);
      const nz = normal.z.toFixed(3);
      const dist = origin.dot(normal).toFixed(2);
      id = `face:${part.id}:mesh:${nx}:${ny}:${nz}:${dist}`;
      faceName = `${name} · face`;
    }
    if (usedIds.has(id)) id = `${id}:${clusterIndex}`;
    usedIds.add(id);
    const bounds = planeClusterBounds(cluster.points, origin, x, y);
    const width = Math.max(bounds.maxU - bounds.minU, 8);
    const height = Math.max(bounds.maxV - bounds.minV, 8);
    if (width * height < 4) return;
    specs.push({
      id,
      name: faceName,
      partId: part.id,
      featureId: part.featureId || mesh.userData.featureId || "",
      origin,
      x, y, normal,
      center: origin.clone()
        .addScaledVector(x, (bounds.minU + bounds.maxU) / 2)
        .addScaledVector(y, (bounds.minV + bounds.maxV) / 2),
      width,
      height,
    });
  });
  return specs;
}

function refreshSketchPlaneFrames() {
  for (const sketch of sketches) {
    if (!sketch || !storesPlaneFrame(sketch.plane)) continue;
    let live = planeMeshByAxis(sketch.plane);
    if (!live && isFeaturePlaneId(sketch.plane)) {
      const partId = featurePlanePartId(sketch.plane);
      const stored = sketch.planeFrame ? readPlaneAxes(sketch.planeFrame) : null;
      let best = null;
      let bestScore = Infinity;
      for (const plane of featurePlanes) {
        if (partId && plane.userData.partId !== partId) continue;
        if (!stored) {
          best = plane;
          break;
        }
        const align = Math.abs(plane.userData.normal.dot(stored.normal));
        if (align < 0.98) continue;
        const dist = Math.abs(planeFrame(plane.userData.axis).plane.distanceToPoint(stored.origin));
        if (dist < bestScore) {
          bestScore = dist;
          best = plane;
        }
      }
      if (best && bestScore <= 1.5) {
        sketch.plane = best.userData.axis;
        live = best;
      }
    }
    if (live) sketch.planeFrame = packPlaneAxes(livePlaneAxes(live.userData.axis));
  }
  splineFrames.clear();
}

function rebuildFeaturePlanes() {
  const keepAxis = selectedPlane && (selectedPlane.userData.featurePlane || selectedPlane.userData.constructionPlane)
    ? selectedPlane.userData.axis
    : "";
  clearFeaturePlanes();
  splineFrames.clear();
  for (const mesh of meshes) {
    if (!mesh.userData.featureId) continue;
    const part = mesh.userData.part;
    if (!part) continue;
    const specs = mesh.userData.meshSolid ? meshSolidPlaneSpecs(mesh) : extrudePlaneSpecs(part);
    for (const spec of specs) featurePlanes.push(makeFeaturePlaneMesh(spec));
  }
  rebuildConstructionPlanes();
  refreshSketchPlaneFrames();
  if (keepAxis) selectedPlane = planeMeshByAxis(keepAxis) || null;
  else if (selectedPlane && (selectedPlane.userData.featurePlane || selectedPlane.userData.constructionPlane)) {
    selectedPlane = planeMeshByAxis(selectedPlane.userData.axis) || null;
  }
  paintPlanes();
}

function featurePlaneFromHit(hit) {
  if (!hit || hit.kind !== "part" || !hit.mesh || !hit.mesh.userData.featureId || !hit.point) return null;
  const partId = hit.mesh.userData.part && hit.mesh.userData.part.id;
  const normal = hit.faceNormal
    ? hit.faceNormal.clone().transformDirection(hit.mesh.matrixWorld).normalize()
    : null;
  let best = null;
  let bestDist = 0.6;
  for (const plane of featurePlanes) {
    if (partId && plane.userData.partId !== partId) continue;
    const frame = planeFrame(plane.userData.axis);
    const dist = Math.abs(frame.plane.distanceToPoint(hit.point));
    if (dist > bestDist) continue;
    if (normal && Math.abs(normal.dot(frame.normal)) < 0.9) continue;
    bestDist = dist;
    best = plane;
  }
  return best;
}

function pickFeaturePlane(event) {
  if (!event || mode !== "3d") return null;
  const hit = pickHit(event, { images: false, planes: false });
  return featurePlaneFromHit(hit);
}

function rebuildTopology() {
  rebuildFeaturePlanes();
  topology.vertices.clear();
  topology.edges.clear();
  for (const mesh of meshes) {
    if (!mesh.visible && !mesh.userData.featureId) continue;
    const part = mesh.userData.part;
    if (!part) continue;
    const feature = part.featureId ? featureById(part.featureId) : null;
    const sketch = feature ? sketches.find((item) => item.id === feature.sketchId) : null;
    if (mesh.userData.meshSolid) {
      if (part.plane && Array.isArray(part.loops)) emitPartTopology(part, sketch, mesh);
      emitMeshTopology(mesh);
      continue;
    }
    emitPartTopology(part, sketch);
  }
  topology.ready = true;
  remapTopologyReferences();
  if (selectedTopology && !topologyItem(selectedTopology)) selectedTopology = null;
  if (hoverTopology && !topologyItem(hoverTopology)) hoverTopology = null;
  designSketchSignature = "";
  pruneUnresolvedSketchRelations();
  paintTopology();
}

function topologyItem(item) {
  if (!item || !item.id) return null;
  return item.kind === "edge" ? topologyEdge(item.id) : topologyVertex(item.id);
}

function parseTopologyId(id) {
  if (!isTopologyRef(id)) return null;
  const parts = id.split(":");
  if (parts[0] === "tv" && parts.length === 4) {
    const corner = parts[2];
    return {
      kind: "vertex",
      partId: parts[1],
      corner,
      cap: parts[3],
      pointId: corner.startsWith("p-") ? corner.slice(2) : "",
    };
  }
  if (parts[0] === "te" && parts.length >= 3) {
    return { kind: "edge", partId: parts[1], key: parts.slice(2).join(":") };
  }
  return null;
}

function recipeFromTopologyId(id) {
  const parsed = parseTopologyId(id);
  if (!parsed) return null;
  if (parsed.kind === "vertex") {
    return parsed.pointId
      ? { kind: "extrudeVertex", partId: parsed.partId, pointId: parsed.pointId, cap: parsed.cap }
      : { kind: "partVertex", partId: parsed.partId, corner: parsed.corner, cap: parsed.cap };
  }
  return { kind: "partEdge", partId: parsed.partId, key: parsed.key };
}

function topologyFromRecipe(recipe) {
  if (!recipe || typeof recipe !== "object") return null;
  if (recipe.kind === "extrudeVertex" || (recipe.pointId && recipe.cap && recipe.kind !== "partVertex")) {
    for (const vertex of topology.vertices.values()) {
      if (recipe.featureId && vertex.featureId && vertex.featureId !== recipe.featureId) continue;
      if (vertex.pointId === recipe.pointId && vertex.cap === recipe.cap) return vertex;
    }
  }
  if (recipe.kind === "partVertex" || (recipe.partId && recipe.corner && recipe.cap)) {
    const exact = topologyVertex(topologyVertexId(recipe.partId, recipe.corner, recipe.cap));
    if (exact) return exact;
  }
  if (recipe.kind === "extrudeEdge" || (recipe.a && recipe.b && recipe.cap && recipe.kind !== "partEdge")) {
    for (const edge of topology.edges.values()) {
      if (recipe.featureId && edge.featureId && edge.featureId !== recipe.featureId) continue;
      if (edge.cap !== recipe.cap) continue;
      const ends = [topologyVertex(edge.a), topologyVertex(edge.b)];
      const ids = ends.map((vertex) => vertex && vertex.pointId).filter(Boolean);
      if (ids.includes(recipe.a) && ids.includes(recipe.b)) return edge;
    }
  }
  if (recipe.kind === "extrudeVertical" && recipe.pointId) {
    for (const edge of topology.edges.values()) {
      if (recipe.featureId && edge.featureId && edge.featureId !== recipe.featureId) continue;
      if (edge.cap !== "vert") continue;
      const a = topologyVertex(edge.a);
      if (a && a.pointId === recipe.pointId) return edge;
    }
  }
  if (recipe.partId && recipe.key) {
    const exact = topologyEdge(topologyEdgeId(recipe.partId, recipe.key));
    if (exact) return exact;
  }
  if (recipe.kind === "loopCurve" && recipe.partId != null && recipe.loop != null && recipe.cap) {
    for (const edge of topology.edges.values()) {
      if (edge.partId === recipe.partId && edge.cap === recipe.cap && edge.curve && edge.recipe && edge.recipe.loop === recipe.loop) {
        return edge;
      }
    }
  }
  return null;
}

function resolveTopologyRef(id, sketch) {
  if (!isTopologyRef(id)) return null;
  const live = topologyVertex(id) || topologyEdge(id);
  if (live) return live;
  const stored = sketch && sketch.topologyRefs && sketch.topologyRefs[id];
  return topologyFromRecipe(stored) || topologyFromRecipe(recipeFromTopologyId(id));
}

function topologyRecipeSourceLive(recipe) {
  if (!recipe || typeof recipe !== "object") return false;
  if (recipe.pointId) {
    return sketches.some((sketch) => (sketch.points || []).some((point) => point && point.id === recipe.pointId));
  }
  if (recipe.a || recipe.b) {
    const ids = [recipe.a, recipe.b].filter(Boolean);
    return ids.every((id) => sketches.some((sketch) => (sketch.points || []).some((point) => point && point.id === id)));
  }
  if (recipe.featureId && featureById(recipe.featureId)) return true;
  if (recipe.partId) {
    return meshes.some((mesh) => mesh.userData.part && mesh.userData.part.id === recipe.partId);
  }
  return false;
}

function topologyRefLive(sketch, ref) {
  if (sketchEndpoint(sketch, ref)) return true;
  if (!isTopologyRef(ref)) return false;
  if (!topology.ready) return true;
  if (resolveTopologyRef(ref, sketch)) return true;
  const recipe = (sketch && sketch.topologyRefs && sketch.topologyRefs[ref]) || recipeFromTopologyId(ref);
  return topologyRecipeSourceLive(recipe);
}

function readTopologyRefs(record) {
  const refs = {};
  if (!record || typeof record !== "object") return refs;
  for (const [id, recipe] of Object.entries(record)) {
    if (!isTopologyRef(id) || !recipe || typeof recipe !== "object") continue;
    refs[id] = structuredClone(recipe);
  }
  return refs;
}

function packTopologyRefs(sketch) {
  rememberSketchTopologyRefs(sketch);
  const refs = sketch && sketch.topologyRefs;
  if (!refs) return null;
  const packed = {};
  for (const [id, recipe] of Object.entries(refs)) {
    if (!isTopologyRef(id) || !recipe) continue;
    packed[id] = structuredClone(recipe);
  }
  return Object.keys(packed).length ? packed : null;
}

function rememberSketchTopologyRefs(sketch) {
  if (!sketch) return;
  if (!sketch.topologyRefs) sketch.topologyRefs = {};
  const live = new Set();
  for (const relation of sketch.relations || []) {
    for (const ref of relationPointRefs(relation)) {
      if (!isTopologyRef(ref)) continue;
      live.add(ref);
      const item = topologyVertex(ref) || topologyEdge(ref) || resolveTopologyRef(ref, sketch);
      if (item && item.recipe) sketch.topologyRefs[ref] = structuredClone(item.recipe);
      else if (!sketch.topologyRefs[ref]) {
        const parsed = recipeFromTopologyId(ref);
        if (parsed) sketch.topologyRefs[ref] = parsed;
      }
    }
  }
  for (const id of Object.keys(sketch.topologyRefs)) {
    if (!live.has(id)) delete sketch.topologyRefs[id];
  }
}

function rewriteSketchTopologyRefs(sketch) {
  if (!sketch) return;
  rememberSketchTopologyRefs(sketch);
  const rename = (id) => {
    if (!isTopologyRef(id)) return id;
    const item = resolveTopologyRef(id, sketch);
    return item ? item.id : id;
  };
  for (const relation of sketch.relations || []) {
    if (!relation) continue;
    if (typeof relation.a === "string") relation.a = rename(relation.a);
    if (typeof relation.b === "string") relation.b = rename(relation.b);
    if (typeof relation.c === "string") relation.c = rename(relation.c);
    if (typeof relation.d === "string") relation.d = rename(relation.d);
    if (typeof relation.point === "string") relation.point = rename(relation.point);
    if (typeof relation.through === "string") relation.through = rename(relation.through);
    if (typeof relation.toward === "string") relation.toward = rename(relation.toward);
    if (typeof relation.center === "string") relation.center = rename(relation.center);
    if (typeof relation.start === "string") relation.start = rename(relation.start);
    if (typeof relation.end === "string") relation.end = rename(relation.end);
  }
  rememberSketchTopologyRefs(sketch);
}

function rewriteFeatureTopologyTargets() {
  for (const feature of features) {
    const target = feature && feature.target;
    if (!target || target.kind !== "solidVertex") continue;
    const item = topologyVertex(target.id) || topologyFromRecipe(target.recipe) || topologyFromRecipe(recipeFromTopologyId(target.id));
    if (!item) continue;
    feature.target = topologyTarget(item);
  }
}

function remapTopologyReferences() {
  for (const sketch of sketches) rewriteSketchTopologyRefs(sketch);
  rewriteFeatureTopologyTargets();
  if (selectedTopology) {
    const item = resolveTopologyRef(selectedTopology.id) || topologyItem(selectedTopology);
    selectedTopology = item ? { kind: item.kind, id: item.id } : null;
  }
}

function partCapOnSketch(part, cap, sketch) {
  if (part && part.id) {
    const mesh = meshes.find((entry) => entry.userData.part && entry.userData.part.id === part.id);
    if (mesh && mesh.userData.meshSolid) return meshSolidOnSketch(mesh, sketch);
  }
  if (!part || !part.plane || !sketch) return false;
  const frame = planeFrame(sketch.plane);
  const normal = new THREE.Vector3(part.plane.normal[0], part.plane.normal[1], part.plane.normal[2]);
  if (Math.abs(normal.dot(frame.normal)) < 0.98) return false;
  const origin = partCapWorld(part, [0, 0], cap);
  return Math.abs(frame.plane.distanceToPoint(origin)) <= TOPOLOGY_PLANE_MM;
}

function topologyShownInSketch(item, sketch) {
  if (!item || !sketch) return false;
  return !!item.featureId;
}

function topologySketchPoint(sketch, id) {
  const vertex = topologyVertex(id) || (resolveTopologyRef(id, sketch) && resolveTopologyRef(id, sketch).kind === "vertex" ? resolveTopologyRef(id, sketch) : null);
  if (!vertex || !sketch) return null;
  return worldOnSketchPlane(vertex.world, sketch.plane);
}

function topologySketchEdgeEnds(sketch, id) {
  const resolved = topologyEdge(id) || resolveTopologyRef(id, sketch);
  const edge = resolved && resolved.kind === "edge" ? resolved : null;
  if (!edge || !sketch || !edge.line) return null;
  const a = topologySketchPoint(sketch, edge.a);
  const b = topologySketchPoint(sketch, edge.b);
  if (!a || !b) return null;
  if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-6) return null;
  return [a, b];
}

function topologySketchCurve(sketch, id) {
  const resolved = topologyEdge(id) || resolveTopologyRef(id, sketch);
  const edge = resolved && resolved.kind === "edge" ? resolved : null;
  if (!edge || !sketch || !edge.curve || !edge.worldSamples) return null;
  return edge.worldSamples.map((world) => worldOnSketchPlane(world, sketch.plane)).filter(Boolean);
}

function clearTopologyGroup() {
  for (const child of [...topologyGroup.children]) {
    topologyGroup.remove(child);
    if (child.geometry) child.geometry.dispose();
  }
}

function addTopologyLine(points, material) {
  if (!points || points.length < 2) return;
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, material);
  line.raycast = () => {};
  line.renderOrder = 4;
  topologyGroup.add(line);
}

function addTopologyDot(world, selected) {
  const geometry = new THREE.BufferGeometry().setFromPoints([world]);
  const material = topologyVertexMaterial.clone();
  material.color.set(selected ? "#ffb020" : "#d7b56d");
  material.userData.owned = true;
  const points = new THREE.Points(geometry, material);
  points.raycast = () => {};
  points.renderOrder = 5;
  topologyGroup.add(points);
}

function paintTopology() {
  clearTopologyGroup();
  topologyGroup.visible = mode === "3d";
  const showSketch = sketchEditActive();
  const drawn = new Set();
  const drawEdge = (edge, material) => {
    if (!edge || drawn.has(edge.id)) return;
    drawn.add(edge.id);
    addTopologyLine(edge.worldSamples && edge.worldSamples.length > 1 ? edge.worldSamples : [edge.worldA, edge.worldB], material);
  };
  if (showSketch) {
    for (const edge of topology.edges.values()) {
      if (!topologyShownInSketch(edge, selectedSketch)) continue;
      drawEdge(edge, topologyEdgeMaterial);
    }
  }
  if (hoverTopology) {
    const item = topologyItem(hoverTopology);
    if (item && item.kind === "edge") drawEdge(item, topologyHoverMaterial);
    if (item && item.kind === "vertex") addTopologyDot(item.world, false);
  }
  if (selectedTopology) {
    const item = topologyItem(selectedTopology);
    if (item && item.kind === "edge") drawEdge(item, topologySelectedMaterial);
    if (item && item.kind === "vertex") addTopologyDot(item.world, true);
  }
  if (extrudeSession && extrudeSession.target && extrudeSession.target.kind === "solidVertex") {
    const vertex = topologyVertex(extrudeSession.target.id);
    if (vertex) addTopologyDot(vertex.world, true);
  }
}

function screenOfWorld(world, event) {
  const projected = world.clone().project(viewCamera());
  if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || projected.z > 1) return null;
  const host = renderer.domElement.getBoundingClientRect();
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  return {
    x: host.left + (projected.x * 0.5 + 0.5) * width,
    y: host.top + (-projected.y * 0.5 + 0.5) * height,
  };
}

function pickTopology(event, { sketchOnly = false } = {}) {
  if (!event || mode !== "3d") return null;
  let bestVertex = null;
  let bestVertexDist = VERTEX_PICK_PX;
  for (const vertex of topology.vertices.values()) {
    if (sketchOnly && selectedSketch && !topologyShownInSketch(vertex, selectedSketch)) continue;
    const mesh = meshes.find((entry) => entry.userData.part && entry.userData.part.id === vertex.partId);
    if (mesh && !mesh.visible) continue;
    const at = screenOfWorld(vertex.world, event);
    if (!at) continue;
    const dist = Math.hypot(event.clientX - at.x, event.clientY - at.y);
    if (dist <= bestVertexDist) {
      bestVertexDist = dist;
      bestVertex = vertex;
    }
  }
  if (bestVertex) return { kind: "vertex", id: bestVertex.id, item: bestVertex };
  let bestEdge = null;
  let bestEdgeDist = 8;
  for (const edge of topology.edges.values()) {
    if (sketchOnly && selectedSketch && !topologyShownInSketch(edge, selectedSketch)) continue;
    const mesh = meshes.find((entry) => entry.userData.part && entry.userData.part.id === edge.partId);
    if (mesh && !mesh.visible) continue;
    const samples = edge.worldSamples && edge.worldSamples.length > 1 ? edge.worldSamples : [edge.worldA, edge.worldB];
    for (let i = 0; i < samples.length - 1; i++) {
      const a = screenOfWorld(samples[i], event);
      const b = screenOfWorld(samples[i + 1], event);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((event.clientX - a.x) * dx + (event.clientY - a.y) * dy) / len2));
      const dist = Math.hypot(event.clientX - (a.x + dx * t), event.clientY - (a.y + dy * t));
      if (dist <= bestEdgeDist) {
        bestEdgeDist = dist;
        bestEdge = edge;
      }
    }
  }
  return bestEdge ? { kind: "edge", id: bestEdge.id, item: bestEdge } : null;
}

function selectTopology(item, { reveal = true } = {}) {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  if (!selectedSketch) {
    selectedFeature = null;
    selectedPlane = null;
    selectedOrigin = false;
  }
  selectedTopology = item ? { kind: item.kind, id: item.id } : null;
  paintPlanes();
  paintOrigin();
  paintTopology();
  rememberExclusiveSelection();
  syncTreeSelection(selectionKey(), { reveal });
  syncNameplate();
  paintObjectSelection();
}

function topologyTarget(vertex) {
  if (!vertex) return null;
  return {
    kind: "solidVertex",
    id: vertex.id,
    featureId: vertex.featureId || "",
    partId: vertex.partId,
    key: vertex.partId,
    recipe: vertex.recipe,
    label: vertex.label,
  };
}

let topologyFollowLock = 0;

function sketchUsesTopology(sketch) {
  return (sketch && sketch.relations || []).some((relation) => (
    relationPointRefs(relation).some(isTopologyRef)
  ));
}

function sketchPointStamp(sketch) {
  return (sketch.points || []).map((point) => (
    point && point.at ? `${point.id}:${point.at[0]}:${point.at[1]}` : ""
  )).join("|");
}

function resolveDependentSketches() {
  if (topologyFollowLock) return;
  topologyFollowLock += 1;
  try {
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      for (const sketch of sketches) {
        if (!sketchUsesTopology(sketch)) continue;
        const before = sketchPointStamp(sketch);
        solveSketchDistances(sketch);
        if (sketchPointStamp(sketch) !== before) moved = true;
      }
      if (!moved) break;
      rebuildSketchLines();
      rebuildTopology();
      if (selectedSketch) {
        syncDesignSketchModel();
        layoutDesignSketch();
      }
    }
  } finally {
    topologyFollowLock -= 1;
  }
}

function topologySummary() {
  return {
    vertices: [...topology.vertices.values()].map((vertex) => ({
      id: vertex.id,
      partId: vertex.partId,
      featureId: vertex.featureId,
      pointId: vertex.pointId,
      cap: vertex.cap,
      world: vertex.world.toArray(),
    })),
    edges: [...topology.edges.values()].map((edge) => ({
      id: edge.id,
      partId: edge.partId,
      featureId: edge.featureId,
      a: edge.a,
      b: edge.b,
      curve: edge.curve,
      cap: edge.cap,
    })),
  };
}

const FEATURE_KEYS = new Set(["id", "name", "type", "sketchId", "end", "depth", "reverse", "target", "partIds", "hidden", "operation", "startOffset", "startReverse", "offset", "offsetReverse", "method", "planeRef", "planeRefB", "lineRef", "pointRef", "angle", "offsetReverse", "depthVariable", "startOffsetVariable", "offsetVariable", "angleVariable", "depthExpression", "startOffsetExpression", "offsetExpression", "angleExpression", "toolIds", "targetIds", "keepTools", "sourceIds", "unite"]);
const PLANE_METHODS = new Set(["offset", "angle", "planePoint", "pointNormal", "mid"]);
const EXTRUDE_ENDS = new Set(["blind", "midPlane", "upTo", "upToNext", "throughAll"]);
const SOLID_OPERATIONS = new Set(["new", "add", "remove", "intersect"]);
const BOOLEAN_OPERATIONS = new Set(["add", "subtract", "intersect"]);
const MIN_EXTRUDE_MM = 0.01;
const VERTEX_PICK_PX = 12;
const MESH_EDGE_DOT = Math.cos(18 * Math.PI / 180);
let solidEvaluator = null;

function solidOperation(feature) {
  return feature && SOLID_OPERATIONS.has(feature.operation) ? feature.operation : "new";
}

function booleanReplayNeeded() {
  if (features.some((feature) => !itemIsRolled("feature", feature.id) && (isBooleanFeature(feature) || isMirrorFeature(feature) || solidOperation(feature) !== "new"))) return true;
  return meshes.some((mesh) => mesh.userData.booleaned || mesh.userData.meshSolid);
}

function booleanOperation(feature) {
  if (feature && BOOLEAN_OPERATIONS.has(feature.operation)) return feature.operation;
  if (feature && feature.operation === "remove") return "subtract";
  return "subtract";
}

function meshByPartId(id) {
  if (!id) return null;
  return meshes.find((mesh) => mesh.userData.treeKey === id || (mesh.userData.part && mesh.userData.part.id === id)) || null;
}

function meshesByPartIds(ids) {
  const found = [];
  const seen = new Set();
  for (const id of ids || []) {
    const mesh = meshByPartId(id);
    if (!mesh || seen.has(mesh)) continue;
    seen.add(mesh);
    found.push(mesh);
  }
  return found;
}

function solidCsgEvaluator() {
  if (solidEvaluator) return solidEvaluator;
  solidEvaluator = new Evaluator();
  solidEvaluator.attributes = ["position", "normal"];
  solidEvaluator.useGroups = false;
  return solidEvaluator;
}

function csgOperation(operation) {
  if (operation === "add") return ADDITION;
  if (operation === "intersect") return INTERSECTION;
  return SUBTRACTION;
}

function booleanCsgOperation(operation) {
  if (operation === "add") return ADDITION;
  if (operation === "intersect") return INTERSECTION;
  return SUBTRACTION;
}

function prepareSolidGeometry(geometry, matrixWorld) {
  let next = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  if (matrixWorld) next.applyMatrix4(matrixWorld);
  if (next.getAttribute("uv")) next.deleteAttribute("uv");
  if (next.getAttribute("skinIndex")) next.deleteAttribute("skinIndex");
  next = mergeVertices(next, 1e-4);
  next.computeVertexNormals();
  next.clearGroups();
  next.computeBoundingBox();
  next.computeBoundingSphere();
  return next;
}

function dropDegenerateTriangles(geometry) {
  const position = geometry && geometry.getAttribute("position");
  if (!position) return geometry;
  const index = geometry.index;
  const triCount = Math.floor((index ? index.count : position.count) / 3);
  const kept = [];
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const ac = new THREE.Vector3();
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index.getX(t * 3) : t * 3;
    const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    if (ia === ib || ib === ic || ic === ia) continue;
    a.fromBufferAttribute(position, ia);
    b.fromBufferAttribute(position, ib);
    c.fromBufferAttribute(position, ic);
    ab.subVectors(b, a);
    ac.subVectors(c, a);
    if (ab.cross(ac).lengthSq() < 1e-16) continue;
    kept.push(ia, ib, ic);
  }
  if (!kept.length) return geometry;
  const next = geometry.clone();
  next.setIndex(kept);
  return next;
}

function shadeSolidByPlanarFaces(geometry) {
  const position = geometry && geometry.getAttribute("position");
  if (!position) return geometry;
  const index = geometry.index;
  const triCount = Math.floor((index ? index.count : position.count) / 3);
  const points = [];
  const keyToIndex = new Map();
  const weldedIndex = (vertexIndex) => {
    const point = new THREE.Vector3(
      position.getX(vertexIndex),
      position.getY(vertexIndex),
      position.getZ(vertexIndex)
    );
    const key = weldKey(point);
    if (keyToIndex.has(key)) return keyToIndex.get(key);
    const next = points.length;
    keyToIndex.set(key, next);
    points.push(point);
    return next;
  };
  const faces = [];
  for (let t = 0; t < triCount; t++) {
    const ia = index ? index.getX(t * 3) : t * 3;
    const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
    const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
    const a = weldedIndex(ia);
    const b = weldedIndex(ib);
    const c = weldedIndex(ic);
    if (a === b || b === c || c === a) continue;
    const normal = new THREE.Vector3().subVectors(points[b], points[a]).cross(new THREE.Vector3().subVectors(points[c], points[a]));
    const area = normal.length() * 0.5;
    if (area < 1e-12) continue;
    normal.multiplyScalar(1 / (area * 2));
    faces.push({ a, b, c, normal, offset: normal.dot(points[a]), area });
  }
  if (!faces.length) return geometry;
  const clusters = [];
  for (const face of faces) {
    let cluster = clusters.find((item) => (
      item.normal.dot(face.normal) > 0.98
      && Math.abs(item.offset - face.offset) <= TOPOLOGY_PLANE_MM
    ));
    if (!cluster) {
      cluster = { normal: face.normal.clone(), sum: face.normal.clone().multiplyScalar(face.area), offset: face.offset, faces: [] };
      clusters.push(cluster);
    } else {
      cluster.sum.addScaledVector(face.normal, face.area);
      cluster.normal.copy(cluster.sum).normalize();
    }
    cluster.faces.push(face);
  }
  const positions = [];
  const normals = [];
  for (const cluster of clusters) {
    if (cluster.normal.lengthSq() < 1e-16) continue;
    cluster.normal.normalize();
    let offset = 0;
    let count = 0;
    for (const face of cluster.faces) {
      offset += cluster.normal.dot(points[face.a]) + cluster.normal.dot(points[face.b]) + cluster.normal.dot(points[face.c]);
      count += 3;
    }
    cluster.offset = count ? offset / count : cluster.offset;
    for (const face of cluster.faces) {
      if (face.normal.dot(cluster.normal) < 0) continue;
      for (const corner of [face.a, face.b, face.c]) {
        const point = points[corner];
        const dist = cluster.normal.dot(point) - cluster.offset;
        positions.push(
          point.x - cluster.normal.x * dist,
          point.y - cluster.normal.y * dist,
          point.z - cluster.normal.z * dist
        );
        normals.push(cluster.normal.x, cluster.normal.y, cluster.normal.z);
      }
    }
  }
  if (positions.length < 9) return geometry;
  const next = new THREE.BufferGeometry();
  next.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  next.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  next.computeBoundingBox();
  next.computeBoundingSphere();
  return next;
}

function finishSolidGeometry(geometry) {
  if (!geometry) return geometry;
  let next = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  const position = next.getAttribute("position");
  if (position) {
    for (let i = 0; i < position.count; i++) {
      position.setXYZ(i, position.getX(i) + 0, position.getY(i) + 0, position.getZ(i) + 0);
    }
    position.needsUpdate = true;
  }
  if (next.getAttribute("uv")) next.deleteAttribute("uv");
  if (next.getAttribute("normal")) next.deleteAttribute("normal");
  if (next.getAttribute("skinIndex")) next.deleteAttribute("skinIndex");
  next = mergeVertices(next, 1e-4);
  const cleaned = dropDegenerateTriangles(next);
  if (cleaned !== next) next.dispose();
  const shaded = shadeSolidByPlanarFaces(cleaned);
  if (shaded !== cleaned) cleaned.dispose();
  if (!shaded.getAttribute("normal")) shaded.computeVertexNormals();
  shaded.clearGroups();
  shaded.computeBoundingBox();
  shaded.computeBoundingSphere();
  return shaded;
}

function adoptFinishedGeometry(geometry) {
  const cleaned = finishSolidGeometry(geometry);
  if (cleaned !== geometry && geometry && geometry.dispose) geometry.dispose();
  return cleaned;
}

function brushFromMesh(mesh) {
  mesh.updateMatrixWorld(true);
  const geometry = prepareSolidGeometry(mesh.geometry, mesh.matrixWorld);
  const brush = new Brush(geometry);
  brush.updateMatrixWorld(true);
  return brush;
}

function brushFromPart(part, index) {
  const mesh = meshFromPart(part, index);
  if (!mesh) return null;
  const brush = brushFromMesh(mesh);
  mesh.geometry.dispose();
  mesh.material.dispose();
  if (mesh.userData.edges && mesh.userData.edges.geometry) mesh.userData.edges.geometry.dispose();
  return brush;
}

function geometryIsEmpty(geometry) {
  const position = geometry && geometry.getAttribute("position");
  return !position || position.count < 3;
}

function meshWorldBox(mesh) {
  mesh.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(mesh);
}

function meshesOverlap(a, b) {
  return meshWorldBox(a).intersectsBox(meshWorldBox(b));
}

function unionBrushes(brushes) {
  if (!brushes.length) return null;
  const evaluator = solidCsgEvaluator();
  let result = brushes[0];
  for (let i = 1; i < brushes.length; i++) {
    result = evaluator.evaluate(result, brushes[i], ADDITION);
  }
  return result;
}

function adoptSolidGeometry(mesh, geometry) {
  const cleaned = adoptFinishedGeometry(geometry);
  const previous = mesh.geometry;
  mesh.geometry = cleaned;
  if (previous && previous !== cleaned) previous.dispose();
  const identity = new THREE.Matrix4();
  mesh.matrix.copy(identity);
  mesh.matrixAutoUpdate = false;
  mesh.userData.assemblyMatrix = identity.clone();
  mesh.updateMatrixWorld(true);
  mesh.userData.meshSolid = true;
  mesh.userData.booleaned = true;
  attachPartEdges(mesh);
}

function restoreImportedMesh(mesh, part, index) {
  const next = meshFromPart(part, index);
  if (!next) return;
  const previous = mesh.geometry;
  mesh.geometry = next.geometry;
  if (previous && previous !== next.geometry) previous.dispose();
  mesh.matrix.copy(next.matrix);
  mesh.userData.assemblyMatrix = next.matrix.clone();
  mesh.userData.part = part;
  delete mesh.userData.meshSolid;
  delete mesh.userData.booleaned;
  if (part.featureId) mesh.userData.featureId = part.featureId;
  else delete mesh.userData.featureId;
  attachPartEdges(mesh);
  next.material.dispose();
  if (next.userData.edges && next.userData.edges.geometry) next.userData.edges.geometry.dispose();
}

function restoreImportedSolids() {
  const wanted = [];
  (partsDocument.parts || []).forEach((part, index) => {
    if (!part || typeof part !== "object" || !part.plane || part.featureId) return;
    wanted.push({ part, index, key: String(part.id || `part-${index}`) });
  });
  const wantedKeys = new Set(wanted.map((entry) => entry.key));
  for (const mesh of [...meshes]) {
    if (mesh.userData.featureId) continue;
    if (!wantedKeys.has(mesh.userData.treeKey)) disposePartMesh(mesh);
  }
  for (const entry of wanted) {
    let mesh = meshes.find((item) => item.userData.treeKey === entry.key && !item.userData.featureId);
    if (!mesh) {
      try {
        mesh = meshFromPart(entry.part, entry.index);
      } catch (error) {
        console.error(error);
      }
      if (!mesh) continue;
      partsGroup.add(mesh);
      meshes.push(mesh);
    } else if (mesh.userData.booleaned || mesh.userData.meshSolid) {
      restoreImportedMesh(mesh, entry.part, entry.index);
    } else {
      mesh.userData.part = entry.part;
    }
    if (entry.part.visible === false) setPartVisible(mesh, false);
    if (entry.part.seeThrough) setPartTransparent(mesh, true);
  }
}

function clearFeatureSolids() {
  for (const mesh of [...meshes]) {
    if (mesh.userData.featureId) disposePartMesh(mesh);
  }
  const listed = partsDocument.parts || [];
  for (let i = listed.length - 1; i >= 0; i--) {
    if (listed[i] && listed[i].featureId) listed.splice(i, 1);
  }
}

function toolPartsFromFeature(feature, sketch, profiles, depth) {
  const partIds = assignStablePartIds(feature, sketch, profiles);
  return profiles.map((profile, index) => partFromProfile(sketch, profile, depth, feature.reverse, feature, index, partIds[index]));
}

function overlappingSolidMeshes(toolMeshes) {
  return meshes.filter((mesh) => {
    if (!mesh.visible && !mesh.userData.featureId) return false;
    if (!mesh.userData.part) return false;
    return toolMeshes.some((tool) => meshesOverlap(mesh, tool));
  });
}

function applyBooleanOperation(feature, toolParts) {
  const toolMeshes = [];
  toolParts.forEach((part, index) => {
    const mesh = meshFromPart(part, index);
    if (mesh) toolMeshes.push(mesh);
  });
  if (!toolMeshes.length) {
    feature.error = "Could not build that solid.";
    feature.partIds = [];
    return;
  }
  const targets = overlappingSolidMeshes(toolMeshes);
  if (!targets.length) {
    feature.error = "This extrude does not meet a solid.";
    feature.partIds = [];
    for (const mesh of toolMeshes) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    return;
  }
  try {
    const toolBrush = unionBrushes(toolMeshes.map((mesh) => brushFromMesh(mesh)));
    const targetBrushes = targets.map((mesh) => brushFromMesh(mesh));
    const evaluator = solidCsgEvaluator();
    const operation = solidOperation(feature);
    if (operation === "remove") {
      const kept = [];
      targets.forEach((mesh, index) => {
        const result = evaluator.evaluate(targetBrushes[index], toolBrush, SUBTRACTION);
        if (geometryIsEmpty(result.geometry)) {
          disposePartMesh(mesh);
          const listed = partsDocument.parts || [];
          const partId = mesh.userData.part && mesh.userData.part.id;
          for (let i = listed.length - 1; i >= 0; i--) {
            if (listed[i] && listed[i].id === partId) listed.splice(i, 1);
          }
          return;
        }
        adoptSolidGeometry(mesh, result.geometry);
        kept.push(mesh.userData.part.id);
      });
      feature.partIds = kept;
    } else {
      let body = targetBrushes[0];
      for (let i = 1; i < targetBrushes.length; i++) {
        body = evaluator.evaluate(body, targetBrushes[i], ADDITION);
      }
      const result = evaluator.evaluate(body, toolBrush, csgOperation(operation));
      if (geometryIsEmpty(result.geometry)) {
        feature.error = operation === "intersect"
          ? "The intersect left no solid."
          : "The add left no solid.";
        feature.partIds = [];
      } else {
        const keep = targets[0];
        adoptSolidGeometry(keep, result.geometry);
        for (let i = 1; i < targets.length; i++) {
          const extra = targets[i];
          const partId = extra.userData.part && extra.userData.part.id;
          disposePartMesh(extra);
          const listed = partsDocument.parts || [];
          for (let j = listed.length - 1; j >= 0; j--) {
            if (listed[j] && listed[j].id === partId) listed.splice(j, 1);
          }
        }
        feature.partIds = [keep.userData.part.id];
      }
    }
    if (!feature.error) feature.error = "";
  } catch (error) {
    console.error(error);
    feature.error = "Could not combine that solid.";
    feature.partIds = [];
  }
  for (const mesh of toolMeshes) {
    mesh.geometry.dispose();
    mesh.material.dispose();
    if (mesh.userData.edges && mesh.userData.edges.geometry) mesh.userData.edges.geometry.dispose();
  }
}

function booleanFeatureInputs(feature) {
  const toolIds = Array.isArray(feature && feature.toolIds) ? feature.toolIds.filter((id) => typeof id === "string" && id) : [];
  const targetIds = Array.isArray(feature && feature.targetIds) ? feature.targetIds.filter((id) => typeof id === "string" && id) : [];
  if (booleanOperation(feature) === "add" && !targetIds.length) {
    if (toolIds.length < 2) return { error: "Select at least two parts to add." };
    const parts = [];
    for (const id of toolIds) {
      const mesh = meshByPartId(id);
      if (!mesh) return { error: "A tool part is missing." };
      parts.push(mesh);
    }
    return { tools: parts.slice(1), targets: parts.slice(0, 1), consumeTools: true, error: "" };
  }
  if (!toolIds.length) return { error: "Select at least one tool part." };
  if (!targetIds.length) return { error: "Select at least one target part." };
  if (toolIds.some((id) => targetIds.includes(id))) return { error: "A part cannot be both a tool and a target." };
  const tools = [];
  for (const id of toolIds) {
    const mesh = meshByPartId(id);
    if (!mesh) return { error: "A tool part is missing." };
    tools.push(mesh);
  }
  const targets = [];
  for (const id of targetIds) {
    const mesh = meshByPartId(id);
    if (!mesh) return { error: "A target part is missing." };
    targets.push(mesh);
  }
  return { tools, targets, error: "" };
}

function evaluateBooleanFeature(feature, tools, targets) {
  const toolBrush = unionBrushes(tools.map((mesh) => brushFromMesh(mesh)));
  const targetBrushes = targets.map((mesh) => brushFromMesh(mesh));
  const evaluator = solidCsgEvaluator();
  const operation = booleanOperation(feature);
  const results = [];
  if (operation === "subtract") {
    targets.forEach((mesh, index) => {
      const result = evaluator.evaluate(targetBrushes[index], toolBrush, SUBTRACTION);
      results.push({ mesh, geometry: result.geometry, empty: geometryIsEmpty(result.geometry) });
    });
    if (results.every((item) => item.empty)) return { error: "The subtract left no solid.", results: [] };
    return { error: "", results };
  }
  let body = targetBrushes[0];
  for (let i = 1; i < targetBrushes.length; i++) {
    body = evaluator.evaluate(body, targetBrushes[i], ADDITION);
  }
  const result = evaluator.evaluate(body, toolBrush, booleanCsgOperation(operation));
  if (geometryIsEmpty(result.geometry)) {
    return {
      error: operation === "intersect" ? "The intersect left no solid." : "The add left no solid.",
      results: [],
    };
  }
  results.push({ mesh: targets[0], geometry: result.geometry, empty: false });
  for (let i = 1; i < targets.length; i++) results.push({ mesh: targets[i], geometry: null, empty: true });
  return { error: "", results };
}

function applyBooleanFeature(feature) {
  feature.error = "";
  const inputs = booleanFeatureInputs(feature);
  if (inputs.error) {
    feature.error = inputs.error;
    feature.partIds = [];
    return;
  }
  try {
    const evaluated = evaluateBooleanFeature(feature, inputs.tools, inputs.targets);
    if (evaluated.error) {
      feature.error = evaluated.error;
      feature.partIds = [];
      return;
    }
    const kept = [];
    for (const item of evaluated.results) {
      if (item.empty) {
        disposePartMesh(item.mesh);
        continue;
      }
      adoptSolidGeometry(item.mesh, item.geometry);
      if (item.mesh.userData.part && item.mesh.userData.part.id) kept.push(item.mesh.userData.part.id);
    }
    if (inputs.consumeTools || feature.keepTools === false) {
      for (const mesh of inputs.tools) disposePartMesh(mesh);
    }
    feature.partIds = kept;
  } catch (error) {
    console.error(error);
    feature.error = "Could not combine those solids.";
    feature.partIds = [];
  }
}

function previewBooleanFeature(feature) {
  restoreBooleanPreviewVisibility();
  clearExtrudePreview();
  const inputs = booleanFeatureInputs(feature);
  if (inputs.error) return inputs;
  try {
    const evaluated = evaluateBooleanFeature(feature, inputs.tools, inputs.targets);
    if (evaluated.error) return evaluated;
    const hide = inputs.targets.slice();
    if (inputs.consumeTools || feature.keepTools === false) hide.push(...inputs.tools);
    hideBooleanPreviewTargets(hide);
    for (const item of evaluated.results) {
      if (!item.empty && item.geometry) paintWorldPreview(adoptFinishedGeometry(item.geometry), item.mesh.userData.part);
    }
    return { error: "" };
  } catch (error) {
    console.error(error);
    return { error: "Could not combine those solids." };
  }
}

function mirrorMatrix(frame) {
  const n = frame.normal.clone().normalize();
  const d = n.dot(frame.origin);
  return new THREE.Matrix4().set(
    1 - 2 * n.x * n.x, -2 * n.x * n.y, -2 * n.x * n.z, 2 * d * n.x,
    -2 * n.y * n.x, 1 - 2 * n.y * n.y, -2 * n.y * n.z, 2 * d * n.y,
    -2 * n.z * n.x, -2 * n.z * n.y, 1 - 2 * n.z * n.z, 2 * d * n.z,
    0, 0, 0, 1
  );
}

// A reflection turns the plate frame left-handed. Flipping y, and every loop
// point's v with it, keeps the frame right-handed and lands on the same solid.
function mirrorPartRecord(source, reflect, feature, index) {
  const plane = source.plane;
  const origin = new THREE.Vector3().fromArray(plane.origin).applyMatrix4(reflect);
  const x = new THREE.Vector3().fromArray(plane.x).transformDirection(reflect);
  const y = new THREE.Vector3().fromArray(plane.y).transformDirection(reflect).negate();
  const normal = new THREE.Vector3().fromArray(plane.normal).transformDirection(reflect);
  return {
    id: `${feature.id}-${source.id}`,
    name: profileName(feature, index),
    role: source.role || "mechanism",
    thickness: source.thickness,
    featureId: feature.id,
    mirrorOf: source.id,
    plane: {
      origin: origin.toArray(),
      x: x.toArray(),
      y: y.toArray(),
      normal: normal.toArray(),
    },
    loops: (source.loops || []).map((loop) => ({
      ...loop,
      points: (loop.points || []).map((point) => [point[0], -point[1]]),
    })),
  };
}

function partWorldGeometry(mesh) {
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  geometry.applyMatrix4(mesh.userData.assemblyMatrix || mesh.matrix);
  return geometry;
}

function reflectGeometry(geometry, reflect) {
  const next = geometry.index ? geometry.toNonIndexed() : geometry.clone();
  for (const name of Object.keys(next.attributes)) {
    if (name !== "position") next.deleteAttribute(name);
  }
  next.applyMatrix4(reflect);
  const position = next.getAttribute("position");
  for (let i = 0; i + 2 < position.count; i += 3) {
    const x = position.getX(i + 1);
    const y = position.getY(i + 1);
    const z = position.getZ(i + 1);
    position.setXYZ(i + 1, position.getX(i + 2), position.getY(i + 2), position.getZ(i + 2));
    position.setXYZ(i + 2, x, y, z);
  }
  position.needsUpdate = true;
  next.computeVertexNormals();
  return next;
}

function brushFromWorldGeometry(geometry) {
  const brush = new Brush(prepareSolidGeometry(geometry, null));
  brush.updateMatrixWorld(true);
  return brush;
}

const MIRROR_PLANE_MM = 1e-3;

function geometryCrossesPlane(geometry, plane) {
  const position = geometry.getAttribute("position");
  const point = new THREE.Vector3();
  let above = false;
  let below = false;
  for (let i = 0; i < position.count; i++) {
    const dist = plane.distanceToPoint(point.fromBufferAttribute(position, i));
    if (dist > MIRROR_PLANE_MM) above = true;
    else if (dist < -MIRROR_PLANE_MM) below = true;
    if (above && below) return true;
  }
  return false;
}

function sameVertexSet(a, b) {
  const keys = (geometry) => {
    const position = geometry.getAttribute("position");
    const point = new THREE.Vector3();
    const set = new Set();
    for (let i = 0; i < position.count; i++) set.add(weldKey(point.fromBufferAttribute(position, i)));
    return set;
  };
  const ka = keys(a);
  const kb = keys(b);
  if (ka.size !== kb.size) return false;
  for (const key of ka) if (!kb.has(key)) return false;
  return true;
}

// For a part on one side of the plane, its faces on the plane coincide with
// its mirror's, facing the other way. CSG keeps both as an internal wall, so
// drop them and join the two halves directly.
function joinMirrorHalves(geometries, plane) {
  const positions = [];
  const point = new THREE.Vector3();
  for (const geometry of geometries) {
    const position = geometry.getAttribute("position");
    for (let i = 0; i + 2 < position.count; i += 3) {
      let onPlane = true;
      for (let k = 0; k < 3 && onPlane; k++) {
        if (Math.abs(plane.distanceToPoint(point.fromBufferAttribute(position, i + k))) > MIRROR_PLANE_MM) onPlane = false;
      }
      if (onPlane) continue;
      for (let k = 0; k < 3; k++) positions.push(position.getX(i + k), position.getY(i + k), position.getZ(i + k));
    }
  }
  const next = new THREE.BufferGeometry();
  next.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  next.computeVertexNormals();
  return next;
}

function mirrorFeatureInputs(feature) {
  const ids = Array.isArray(feature && feature.sourceIds) ? feature.sourceIds.filter((id) => typeof id === "string" && id) : [];
  if (!ids.length) return { error: "Select at least one part to mirror." };
  if (!feature.planeRef) return { error: "Select a mirror plane." };
  const sources = [];
  for (const id of ids) {
    const mesh = meshByPartId(id);
    if (!mesh) return { error: "A part to mirror is missing." };
    if (!mesh.userData.part || !mesh.userData.part.plane) return { error: "That part cannot be mirrored." };
    if (!sources.includes(mesh)) sources.push(mesh);
  }
  const frame = resolvePlaneRef(feature.planeRef);
  if (!frame) return { error: "The mirror plane is missing." };
  return { sources, frame, error: "" };
}

// Each part unites only with its own mirror, so parts that started separate
// stay separate even where they or their mirrors touch.
function evaluateMirrorFeature(feature, inputs) {
  const reflect = mirrorMatrix(inputs.frame);
  const results = inputs.sources.map((mesh, index) => {
    const part = mirrorPartRecord(mesh.userData.part, reflect, feature, index);
    let geometry = null;
    if (mesh.userData.meshSolid) {
      const world = partWorldGeometry(mesh);
      geometry = reflectGeometry(world, reflect);
      world.dispose();
    }
    return { mesh, part, geometry, united: null };
  });
  if (!feature.unite) return { error: "", results };
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(inputs.frame.normal.clone().normalize(), inputs.frame.origin);
  const evaluator = solidCsgEvaluator();
  for (const item of results) {
    if (item.geometry) item.geometry.dispose();
    item.geometry = null;
    const world = partWorldGeometry(item.mesh);
    const mirrored = reflectGeometry(world, reflect);
    if (sameVertexSet(world, mirrored)) {
      item.united = world.clone();
    } else if (geometryCrossesPlane(world, plane)) {
      const sourceBrush = brushFromWorldGeometry(world);
      const mirrorBrush = brushFromWorldGeometry(mirrored);
      item.united = evaluator.evaluate(sourceBrush, mirrorBrush, ADDITION).geometry;
      sourceBrush.geometry.dispose();
      mirrorBrush.geometry.dispose();
    } else {
      item.united = joinMirrorHalves([world, mirrored], plane);
    }
    world.dispose();
    mirrored.dispose();
    if (geometryIsEmpty(item.united)) return { error: "The unite left no solid.", results: [] };
  }
  return { error: "", results };
}

function applyMirrorFeature(feature) {
  feature.error = "";
  const inputs = mirrorFeatureInputs(feature);
  if (inputs.error) {
    feature.error = inputs.error;
    feature.partIds = [];
    return;
  }
  try {
    const evaluated = evaluateMirrorFeature(feature, inputs);
    if (evaluated.error) {
      feature.error = evaluated.error;
      feature.partIds = [];
      return;
    }
    if (feature.unite) {
      for (const item of evaluated.results) adoptSolidGeometry(item.mesh, item.united);
      feature.partIds = evaluated.results.map((item) => item.mesh.userData.part && item.mesh.userData.part.id).filter(Boolean);
      return;
    }
    installFeatureParts(feature, evaluated.results.map((item) => item.part));
    for (const item of evaluated.results) {
      if (!item.geometry) continue;
      const mesh = meshByPartId(item.part.id);
      if (mesh) adoptSolidGeometry(mesh, item.geometry);
      else item.geometry.dispose();
    }
  } catch (error) {
    console.error(error);
    feature.error = "Could not mirror those parts.";
    feature.partIds = [];
  }
}

function previewMirrorFeature(feature) {
  restoreBooleanPreviewVisibility();
  clearExtrudePreview();
  const inputs = mirrorFeatureInputs(feature);
  if (inputs.error) return inputs;
  try {
    const evaluated = evaluateMirrorFeature(feature, inputs);
    if (evaluated.error) return evaluated;
    if (feature.unite) {
      hideBooleanPreviewTargets(inputs.sources);
      for (const item of evaluated.results) paintWorldPreview(adoptFinishedGeometry(item.united), item.mesh.userData.part);
      return { error: "" };
    }
    paintExtrudePreview(evaluated.results.filter((item) => !item.geometry).map((item) => item.part));
    for (const item of evaluated.results) {
      if (item.geometry) paintWorldPreview(adoptFinishedGeometry(item.geometry), item.part);
    }
    return { error: "" };
  } catch (error) {
    console.error(error);
    return { error: "Could not mirror those parts." };
  }
}

function meshSolidOnSketch(mesh, sketch) {
  if (!mesh || !sketch || !mesh.geometry) return false;
  const frame = planeFrame(sketch.plane);
  const position = mesh.geometry.getAttribute("position");
  if (!position) return false;
  mesh.updateMatrixWorld(true);
  const point = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    point.set(position.getX(i), position.getY(i), position.getZ(i)).applyMatrix4(mesh.matrixWorld);
    if (Math.abs(frame.plane.distanceToPoint(point)) <= TOPOLOGY_PLANE_MM) return true;
  }
  return false;
}

function topologyVertexNear(partId, world) {
  for (const vertex of topology.vertices.values()) {
    if (vertex.partId === partId && vertex.world.distanceTo(world) <= TOPOLOGY_MATCH_MM) return vertex;
  }
  return null;
}

function topologyHasEdgeBetween(a, b) {
  for (const edge of topology.edges.values()) {
    if ((edge.a === a && edge.b === b) || (edge.a === b && edge.b === a)) return true;
  }
  return false;
}

function emitMeshTopology(mesh) {
  const part = mesh.userData.part;
  if (!part) return;
  const analysis = meshFeatureAnalysis(mesh);
  const { world, weld, featureEdges } = analysis;
  if (!featureEdges.length) return;
  const adjacency = new Map();
  featureEdges.forEach((edge, edgeIndex) => {
    for (const end of [edge.a, edge.b]) {
      const list = adjacency.get(end) || [];
      list.push(edgeIndex);
      adjacency.set(end, list);
    }
  });
  const used = new Set();
  const chains = [];
  const walk = (start, firstEdge) => {
    const chain = [start];
    let current = start;
    let edgeIndex = firstEdge;
    while (edgeIndex != null && !used.has(edgeIndex)) {
      used.add(edgeIndex);
      const edge = featureEdges[edgeIndex];
      const next = edge.a === current ? edge.b : edge.a;
      chain.push(next);
      current = next;
      const options = (adjacency.get(current) || []).filter((item) => !used.has(item));
      edgeIndex = options.length === 1 && (adjacency.get(current) || []).length === 2 ? options[0] : null;
    }
    return chain;
  };
  for (let i = 0; i < featureEdges.length; i++) {
    if (used.has(i)) continue;
    const edge = featureEdges[i];
    const aEnds = adjacency.get(edge.a) || [];
    const bEnds = adjacency.get(edge.b) || [];
    if (aEnds.length !== 2) chains.push(walk(edge.a, i));
    else if (bEnds.length !== 2) chains.push(walk(edge.b, i));
  }
  for (let i = 0; i < featureEdges.length; i++) {
    if (used.has(i)) continue;
    chains.push(walk(featureEdges[i].a, i));
  }
  const vertexIds = new Map();
  const vertexIdFor = (index) => {
    if (vertexIds.has(index)) return vertexIds.get(index);
    const existing = topologyVertexNear(part.id, world[index]);
    if (existing) {
      vertexIds.set(index, existing.id);
      return existing.id;
    }
    const corner = { key: `m-${weld[index]}`, pointId: "", sketchId: "" };
    const id = addTopologyVertex(part, corner, "mesh", world[index].clone());
    vertexIds.set(index, id);
    return id;
  };
  const emitChain = (chain, chainIndex) => {
    if (chain.length < 2) return;
    const closed = chain[0] === chain[chain.length - 1];
    const corners = [0];
    for (let i = 1; i < chain.length - 1; i++) {
      const prev = world[chain[i - 1]];
      const curr = world[chain[i]];
      const next = world[chain[i + 1]];
      const incoming = curr.clone().sub(prev);
      const outgoing = next.clone().sub(curr);
      if (incoming.lengthSq() < 1e-12 || outgoing.lengthSq() < 1e-12) continue;
      incoming.normalize();
      outgoing.normalize();
      if (incoming.dot(outgoing) < MESH_EDGE_DOT) corners.push(i);
    }
    corners.push(chain.length - 1);
    if (closed && corners.length === 2) {
      const samples = chain.map((item) => world[item].clone());
      const a = vertexIdFor(chain[0]);
      if (topologyHasEdgeBetween(a, a)) return;
      addTopologyEdge(part, `c-mesh-${chainIndex}`, {
        a,
        b: a,
        cap: "mesh",
        curve: true,
        worldA: samples[0],
        worldB: samples[0],
        worldSamples: samples,
        recipe: { kind: "partEdge", partId: part.id, key: `mesh-${chainIndex}`, cap: "mesh" },
      });
      return;
    }
    for (let c = 0; c < corners.length - 1; c++) {
      const from = corners[c];
      const to = corners[c + 1];
      const slice = chain.slice(from, to + 1);
      if (slice.length < 2) continue;
      const samples = slice.map((item) => world[item].clone());
      const curve = slice.length > 2 && runIsCurveWorld(samples);
      const a = vertexIdFor(slice[0]);
      const b = vertexIdFor(slice[slice.length - 1]);
      if (topologyHasEdgeBetween(a, b)) continue;
      addTopologyEdge(part, `${curve ? "c" : "e"}-mesh-${chainIndex}-${c}`, {
        a,
        b,
        cap: "mesh",
        curve,
        worldA: samples[0],
        worldB: samples[samples.length - 1],
        worldSamples: samples,
        recipe: { kind: "partEdge", partId: part.id, key: `mesh-${chainIndex}-${c}`, cap: "mesh" },
      });
    }
  };
  chains.forEach((chain, chainIndex) => emitChain(chain, chainIndex));
}

function runIsCurveWorld(samples) {
  if (!samples || samples.length < 3) return false;
  const a = samples[0];
  const b = samples[samples.length - 1];
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 1e-8) return true;
  dir.multiplyScalar(1 / len);
  for (let i = 1; i < samples.length - 1; i++) {
    const offset = samples[i].clone().sub(a);
    const dist = offset.cross(dir).length();
    if (dist > TOPOLOGY_MATCH_MM) return true;
  }
  return false;
}

function rememberDesignItem(kind, id) {
  if (!kind || !id) return;
  if (designOrder.some((item) => item.kind === kind && item.id === id)) return;
  const record = designInstall ? null : rollbackRecord();
  if (record && record.kind === "start") designOrder.unshift({ kind, id });
  else if (record) {
    const index = rollbackIndex();
    if (index >= 0) designOrder.splice(index + 1, 0, { kind, id });
    else designOrder.push({ kind, id });
  } else designOrder.push({ kind, id });
  if (record) setRollback({ kind, id });
}

function forgetDesignItem(kind, id) {
  const index = designOrder.findIndex((item) => item.kind === kind && item.id === id);
  if (index >= 0) designOrder.splice(index, 1);
  const record = rollbackRecord();
  if (record && record.kind === kind && record.id === id) {
    if (index > 0) setRollback(designOrder[index - 1]);
    else if (designOrder.length) setRollback({ kind: "start", id: "" });
    else setRollback(null);
  } else normalizeRollback();
}

function ensureDesignOrder() {
  const live = [];
  const seen = new Set();
  for (const item of designOrder) {
    if (!item || (item.kind !== "sketch" && item.kind !== "feature") || typeof item.id !== "string") continue;
    const key = `${item.kind}:${item.id}`;
    if (seen.has(key)) continue;
    if (item.kind === "sketch" && !sketches.some((sketch) => sketch.id === item.id)) continue;
    if (item.kind === "feature" && !features.some((feature) => feature.id === item.id)) continue;
    seen.add(key);
    live.push({ kind: item.kind, id: item.id });
  }
  for (const sketch of sketches) {
    const key = `sketch:${sketch.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    live.push({ kind: "sketch", id: sketch.id });
  }
  for (const feature of features) {
    const key = `feature:${feature.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    live.push({ kind: "feature", id: feature.id });
  }
  designOrder.length = 0;
  designOrder.push(...live);
}

function rollbackRecord() {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) return null;
  const record = projectParameters.rollback;
  if (!record || typeof record !== "object") return null;
  if (record.kind === "start") return { kind: "start", id: "" };
  if ((record.kind === "sketch" || record.kind === "feature") && typeof record.id === "string" && record.id) {
    return { kind: record.kind, id: record.id };
  }
  return null;
}

function rollbackIndex() {
  const record = rollbackRecord();
  if (!record) return designOrder.length - 1;
  if (record.kind === "start") return -1;
  return designOrder.findIndex((item) => item.kind === record.kind && item.id === record.id);
}

function itemIsRolled(kind, id) {
  if (!rollbackRecord()) return false;
  if (kind !== "sketch" && kind !== "feature") return false;
  const index = designOrder.findIndex((item) => item.kind === kind && item.id === id);
  if (index < 0) return false;
  return index > rollbackIndex();
}

function normalizeRollback() {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) return;
  const record = rollbackRecord();
  if (!record) {
    delete projectParameters.rollback;
    return;
  }
  if (record.kind === "start") {
    if (!designOrder.length) delete projectParameters.rollback;
    return;
  }
  const index = rollbackIndex();
  if (index < 0 || index >= designOrder.length - 1) delete projectParameters.rollback;
}

function setRollback(record) {
  if (!projectParameters || typeof projectParameters !== "object" || Array.isArray(projectParameters)) {
    projectParameters = {};
  }
  if (!record) delete projectParameters.rollback;
  else projectParameters.rollback = record.kind === "start" ? { kind: "start" } : { kind: record.kind, id: record.id };
  normalizeRollback();
}

function rollTargetFromNode(kind, key, axis) {
  if (kind === "sketch") return { kind: "sketch", id: key };
  if (kind === "feature") return { kind: "feature", id: key };
  if (kind === "part") {
    const mesh = meshes.find((item) => item.userData.treeKey === key);
    const featureId = mesh && mesh.userData.featureId;
    if (featureId) return { kind: "feature", id: featureId };
    return designOrder.length ? { kind: designOrder[designOrder.length - 1].kind, id: designOrder[designOrder.length - 1].id } : null;
  }
  if (kind === "plane" && axis) {
    const plane = planeMeshByAxis(axis);
    if (plane && plane.userData.planeFeatureId) return { kind: "feature", id: plane.userData.planeFeatureId };
  }
  return { kind: "start", id: "" };
}

function rollTreeTo(kind, key, axis) {
  const target = rollTargetFromNode(kind, key, axis);
  historyNote();
  if (!target || (target.kind !== "start" && designOrder.length && target.kind === designOrder[designOrder.length - 1].kind && target.id === designOrder[designOrder.length - 1].id)) {
    setRollback(null);
  } else {
    setRollback(target);
  }
  rebuildFeatures();
  rebuildConstructionPlanes();
  refreshRolledSketches();
  applyConsumedSketchVisibility();
  rebuildSketchLines();
  rebuildTree();
  syncNameplate();
}

function refreshRolledSketches() {
  for (const sketch of sketches) {
    const consumed = sketchUsedByFeature(sketch.id);
    const consumedByRolled = features.some((feature) => feature.sketchId === sketch.id && itemIsRolled("feature", feature.id));
    if (!consumed && consumedByRolled) sketch.hidden = false;
  }
}

function treeRollItem(kind, key, axis) {
  return menuItem("Roll to here", () => rollTreeTo(kind, key, axis));
}

function isPlaneFeature(feature) {
  return !!(feature && feature.type === "plane");
}

function isBooleanFeature(feature) {
  return !!(feature && feature.type === "boolean");
}

function isMirrorFeature(feature) {
  return !!(feature && feature.type === "mirror");
}

function nextFeatureName() {
  const used = new Set(features.map((feature) => feature.name));
  let n = 1;
  while (used.has(`Extrude ${n}`)) n += 1;
  return `Extrude ${n}`;
}

function nextPlaneName() {
  const used = new Set(features.map((feature) => feature.name));
  let n = 1;
  while (used.has(`Plane ${n}`)) n += 1;
  return `Plane ${n}`;
}

function nextBooleanName() {
  const used = new Set(features.map((feature) => feature.name));
  let n = 1;
  while (used.has(`Boolean ${n}`)) n += 1;
  return `Boolean ${n}`;
}

function nextMirrorName() {
  const used = new Set(features.map((feature) => feature.name));
  let n = 1;
  while (used.has(`Mirror ${n}`)) n += 1;
  return `Mirror ${n}`;
}

function editingFeatureSkipId() {
  if (extrudeSession && extrudeSession.featureId) return extrudeSession.featureId;
  if (booleanSession && booleanSession.featureId) return booleanSession.featureId;
  if (mirrorSession && mirrorSession.featureId) return mirrorSession.featureId;
  return "";
}

function featureById(id) {
  return features.find((feature) => feature.id === id) || null;
}

function featureTitle(feature) {
  if (isPlaneFeature(feature)) {
    const method = PLANE_METHODS.has(feature.method) ? feature.method : "offset";
    const detail = method === "offset"
      ? `plane and offset ${formatSketchDistance(feature.offset || 0)} mm`
      : method === "angle"
        ? `line and angle ${formatSketchDistance(feature.angle || 0)}°`
        : method === "planePoint"
          ? "plane and point"
          : method === "pointNormal"
            ? "point and normal"
            : method === "mid"
              ? "midpoint"
              : method;
    const error = feature.error ? ` · ${feature.error}` : "";
    return `${feature.name}, ${detail}${error}`;
  }
  if (isBooleanFeature(feature)) {
    const operation = booleanOperation(feature);
    const unites = operation === "add" && !(feature.targetIds || []).length;
    const keep = !unites && feature.keepTools === false ? ", tools consumed" : "";
    const error = feature.error ? ` · ${feature.error}` : "";
    return `${feature.name}, ${operation}${keep}${error}`;
  }
  if (isMirrorFeature(feature)) {
    const plane = feature.planeRef && feature.planeRef.label ? ` across ${feature.planeRef.label}` : "";
    const unite = feature.unite ? ", united" : "";
    const error = feature.error ? ` · ${feature.error}` : "";
    return `${feature.name}${plane}${unite}${error}`;
  }
  const sketch = sketches.find((item) => item.id === feature.sketchId);
  const end = feature.end === "upTo" ? "up to selected"
    : feature.end === "upToNext" ? "up to next"
    : feature.end === "throughAll" ? "through all"
    : feature.end === "midPlane" ? "mid plane"
    : "blind";
  const host = sketch ? sketch.name : "missing sketch";
  const operation = solidOperation(feature);
  const result = operation === "new" ? "" : `, ${operation}`;
  return `${feature.name} from ${host}, ${end}${result}`;
}

function planeRefDependsOn(ref, kind, id) {
  if (!ref || !id) return false;
  if (kind === "plane" && ref.kind === "plane" && (ref.axis === id || ref.key === id || planeKey(ref.axis) === id)) return true;
  if (kind === "feature" && ref.kind === "plane" && constructionPlaneFeatureId(ref.axis) === id) return true;
  if (kind === "feature" && ref.featureId === id) return true;
  if (kind === "part" && (ref.kind === "face" || ref.kind === "edge") && (ref.key === id || ref.partId === id)) return true;
  if (kind === "sketch" && (ref.sketchId === id || (ref.kind === "sketchLine" && ref.sketchId === id))) return true;
  return false;
}

function featureDependsOn(feature, kind, id) {
  if (!feature || !id) return false;
  if (isPlaneFeature(feature)) {
    return planeRefDependsOn(feature.planeRef, kind, id)
      || planeRefDependsOn(feature.planeRefB, kind, id)
      || planeRefDependsOn(feature.lineRef, kind, id)
      || planeRefDependsOn(feature.pointRef, kind, id);
  }
  if (isBooleanFeature(feature) || isMirrorFeature(feature)) {
    if (isMirrorFeature(feature) && planeRefDependsOn(feature.planeRef, kind, id)) return true;
    const ids = isMirrorFeature(feature)
      ? (feature.sourceIds || [])
      : [...(feature.toolIds || []), ...(feature.targetIds || [])];
    if (kind === "part" && ids.includes(id)) return true;
    if (kind === "feature") {
      return ids.some((partId) => {
        const mesh = meshByPartId(partId);
        return !!(mesh && mesh.userData.featureId === id);
      });
    }
    return false;
  }
  if (kind === "sketch" && feature.sketchId === id) return true;
  const target = feature.target;
  if (!target) return false;
  if (kind === "plane" && target.kind === "plane" && target.key === id) return true;
  if (kind === "origin" && target.kind === "origin") return true;
  if (kind === "part" && (target.kind === "face" || target.kind === "vertex" || target.kind === "solidVertex") && target.key === id) return true;
  if (kind === "part" && target.kind === "solidVertex" && target.partId === id) return true;
  if (kind === "feature" && target.featureId === id) return true;
  if (kind === "sketch" && target.kind === "point" && target.sketchId === id) return true;
  return false;
}

function signedLoopArea(loop) {
  let area = 0;
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    area += a[0] * b[1] - b[0] * a[1];
  }
  return area / 2;
}

function loopContainsPoint(loop, point) {
  let inside = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const xi = loop[i][0];
    const yi = loop[i][1];
    const xj = loop[j][0];
    const yj = loop[j][1];
    const hit = ((yi > point[1]) !== (yj > point[1]))
      && (point[0] < (xj - xi) * (point[1] - yi) / ((yj - yi) || 1e-12) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

function loopSamplePoint(loop) {
  let x = 0;
  let y = 0;
  for (const point of loop) {
    x += point[0];
    y += point[1];
  }
  return [x / loop.length, y / loop.length];
}

function reverseLoop(loop) {
  return loop.slice().reverse();
}

function nestSketchLoops(loops) {
  const items = (loops || [])
    .filter((loop) => Array.isArray(loop) && loop.length >= 3)
    .map((loop) => ({
      loop,
      area: Math.abs(signedLoopArea(loop)),
      sample: loopSamplePoint(loop),
      parent: -1,
    }))
    .sort((a, b) => b.area - a.area);
  for (let i = 0; i < items.length; i++) {
    let parent = -1;
    let parentArea = Infinity;
    for (let j = 0; j < i; j++) {
      if (!loopContainsPoint(items[j].loop, items[i].sample)) continue;
      if (items[j].area < parentArea) {
        parent = j;
        parentArea = items[j].area;
      }
    }
    items[i].parent = parent;
  }
  const profiles = [];
  items.forEach((item, index) => {
    if (item.parent >= 0 && items[item.parent].parent < 0) return;
    if (item.parent >= 0) return;
    const outer = signedLoopArea(item.loop) < 0 ? reverseLoop(item.loop) : item.loop.slice();
    const holes = [];
    items.forEach((other, otherIndex) => {
      if (other.parent !== index) return;
      holes.push(signedLoopArea(other.loop) > 0 ? reverseLoop(other.loop) : other.loop.slice());
    });
    profiles.push({ outer, holes });
  });
  return profiles;
}

function sketchExtrudeProfiles(sketch) {
  if (!sketch) return [];
  return nestSketchLoops(sketchClosedLoops(sketch));
}

function sketchPlaneBasis(sketch) {
  const frame = planeFrame(sketch.plane);
  return {
    origin: frame.origin.clone(),
    x: frame.xAxis,
    y: frame.yAxis,
    normal: frame.normal,
  };
}

function extrudeAxis(sketch, reverse) {
  const axis = planeFrame(sketch.plane).normal.clone();
  if (reverse) axis.negate();
  return axis;
}

function featureMeasure(feature, field, variableField) {
  const variable = feature && variableById(feature[variableField]);
  if (variable && Number.isFinite(variableNumber(variable))) return variable.value;
  return Number(feature && feature[field]);
}

function extrudeOffsetMm(value) {
  const offset = Number(value);
  return offset > 0 ? offset : 0;
}

function extrudeStartShift(feature) {
  const offset = extrudeOffsetMm(featureMeasure(feature, "startOffset", "startOffsetVariable"));
  if (!offset) return 0;
  return feature && feature.startReverse ? -offset : offset;
}

function extrudeEndOffsetShift(feature) {
  if (!feature || feature.end !== "upTo") return 0;
  const offset = extrudeOffsetMm(featureMeasure(feature, "offset", "offsetVariable"));
  if (!offset) return 0;
  return feature.offsetReverse ? offset : -offset;
}

function distanceAlongAxis(origin, axis, point) {
  return point.clone().sub(origin).dot(axis);
}

function planeDistanceAlongAxis(origin, axis, planePoint, planeNormal) {
  const denom = axis.dot(planeNormal);
  if (Math.abs(denom) < 1e-8) return null;
  const distance = planePoint.clone().sub(origin).dot(planeNormal) / denom;
  return distance > MIN_EXTRUDE_MM ? distance : null;
}

function featureMeshes(feature, { ignoreFeatureId = "" } = {}) {
  return meshes.filter((mesh) => {
    if (!mesh.visible) return false;
    if (ignoreFeatureId && mesh.userData.featureId === ignoreFeatureId) return false;
    if (feature && mesh.userData.featureId === feature.id) return false;
    return true;
  });
}

function profileSamplePoints(sketch, profiles) {
  const basis = sketchPlaneBasis(sketch);
  const points = [];
  for (const profile of profiles) {
    const sample = loopSamplePoint(profile.outer);
    points.push(basis.origin.clone().addScaledVector(basis.x, sample[0]).addScaledVector(basis.y, sample[1]));
    for (const point of profile.outer) {
      points.push(basis.origin.clone().addScaledVector(basis.x, point[0]).addScaledVector(basis.y, point[1]));
    }
  }
  return points;
}

function rayHitsDistance(origin, axis, targets) {
  if (!targets.length) return null;
  const raycaster = new THREE.Raycaster(origin.clone().addScaledVector(axis, 1e-4), axis, 0, 1e6);
  const hits = raycaster.intersectObjects(targets, false);
  for (const hit of hits) {
    if (hit.distance > MIN_EXTRUDE_MM) return hit.distance + 1e-4;
  }
  return null;
}

function upToNextDistance(sketch, reverse, profiles, ignoreFeatureId, startShift = 0) {
  const axis = extrudeAxis(sketch, reverse);
  const targets = featureMeshes(null, { ignoreFeatureId });
  let best = null;
  for (const point of profileSamplePoints(sketch, profiles)) {
    const origin = point.clone().addScaledVector(axis, startShift);
    const distance = rayHitsDistance(origin, axis, targets);
    if (distance == null) continue;
    if (best == null || distance < best) best = distance;
  }
  return best;
}

function throughAllDistance(sketch, reverse, ignoreFeatureId) {
  const axis = extrudeAxis(sketch, reverse);
  const origin = sketchPlaneBasis(sketch).origin;
  let best = null;
  for (const mesh of featureMeshes(null, { ignoreFeatureId })) {
    const box = new THREE.Box3().setFromObject(mesh);
    if (box.isEmpty()) continue;
    const corners = [
      new THREE.Vector3(box.min.x, box.min.y, box.min.z),
      new THREE.Vector3(box.min.x, box.min.y, box.max.z),
      new THREE.Vector3(box.min.x, box.max.y, box.min.z),
      new THREE.Vector3(box.min.x, box.max.y, box.max.z),
      new THREE.Vector3(box.max.x, box.min.y, box.min.z),
      new THREE.Vector3(box.max.x, box.min.y, box.max.z),
      new THREE.Vector3(box.max.x, box.max.y, box.min.z),
      new THREE.Vector3(box.max.x, box.max.y, box.max.z),
    ];
    for (const corner of corners) {
      const distance = distanceAlongAxis(origin, axis, corner);
      if (distance > MIN_EXTRUDE_MM && (best == null || distance > best)) best = distance;
    }
  }
  return best == null ? null : best + 0.5;
}

function targetWorldPoint(target) {
  if (!target) return null;
  if (target.kind === "solidVertex") {
    const vertex = topologyVertex(target.id) || topologyFromRecipe(target.recipe) || topologyFromRecipe(recipeFromTopologyId(target.id));
    return vertex ? vertex.world.clone() : null;
  }
  if (target.kind === "origin") return new THREE.Vector3(0, 0, 0);
  if (target.kind === "point") {
    const sketch = sketches.find((item) => item.id === target.sketchId);
    const point = sketch && sketchPointById(sketch, target.pointId);
    if (!sketch || !point || !point.at) return null;
    const world = new THREE.Vector3();
    splineWorldAt(sketch.plane, point.at[0], point.at[1], world);
    const frame = planeFrame(sketch.plane);
    return world.addScaledVector(frame.normal, -0.9);
  }
  if (Array.isArray(target.point) && target.point.length >= 3) {
    return new THREE.Vector3(target.point[0], target.point[1], target.point[2]);
  }
  return null;
}

function upToSelectedDistance(sketch, reverse, target) {
  if (!target) return null;
  const origin = sketchPlaneBasis(sketch).origin;
  const axis = extrudeAxis(sketch, reverse);
  if (target.kind === "plane") {
    const plane = planeMeshByAxis(target.axis);
    if (!plane) return null;
    const frame = planeFrame(target.axis);
    return planeDistanceAlongAxis(origin, axis, frame.origin, frame.normal);
  }
  if (target.kind === "face" && Array.isArray(target.normal) && Array.isArray(target.point)) {
    const planePoint = new THREE.Vector3(target.point[0], target.point[1], target.point[2]);
    const planeNormal = new THREE.Vector3(target.normal[0], target.normal[1], target.normal[2]);
    const planar = planeDistanceAlongAxis(origin, axis, planePoint, planeNormal);
    if (planar != null) return planar;
  }
  const point = targetWorldPoint(target);
  if (!point) return null;
  const distance = distanceAlongAxis(origin, axis, point);
  return distance > MIN_EXTRUDE_MM ? distance : null;
}

function resolveExtrudeDepth(feature, sketch, profiles) {
  if (!feature || !sketch) return { depth: null, error: "Choose a sketch." };
  if (!profiles.length) return { depth: null, error: "The sketch needs a closed profile." };
  const startShift = extrudeStartShift(feature);
  if (feature.end === "blind" || feature.end === "midPlane") {
    const depth = Number(featureMeasure(feature, "depth", "depthVariable"));
    if (!(depth > MIN_EXTRUDE_MM)) return { depth: null, error: "Enter a depth greater than zero." };
    return { depth, error: "" };
  }
  if (feature.end === "upTo") {
    const targetDistance = upToSelectedDistance(sketch, feature.reverse, feature.target);
    if (targetDistance == null) return { depth: null, error: "Select a face, vertex, plane, or point in the extrude direction." };
    const depth = targetDistance + extrudeEndOffsetShift(feature) - startShift;
    if (!(depth > MIN_EXTRUDE_MM)) return { depth: null, error: "The offset leaves no extrude depth." };
    return { depth, error: "" };
  }
  if (feature.end === "upToNext") {
    const depth = upToNextDistance(sketch, feature.reverse, profiles, feature.id, startShift);
    if (depth == null) return { depth: null, error: "Nothing lies ahead of this sketch in that direction." };
    if (!(depth > MIN_EXTRUDE_MM)) return { depth: null, error: "The starting offset leaves no extrude depth." };
    return { depth, error: "" };
  }
  if (feature.end === "throughAll") {
    const far = throughAllDistance(sketch, feature.reverse, feature.id);
    if (far == null) return { depth: null, error: "Nothing lies ahead of this sketch in that direction." };
    const depth = far - startShift;
    if (!(depth > MIN_EXTRUDE_MM)) return { depth: null, error: "The starting offset leaves no extrude depth." };
    return { depth, error: "" };
  }
  return { depth: null, error: "Choose an end condition." };
}

function profilePointIds(sketch, profile) {
  const ids = new Set();
  const consider = (loop) => {
    for (const uv of loop || []) {
      const point = matchSketchPoint(sketch, uv);
      if (point) ids.add(point.id);
    }
  };
  consider(profile && profile.outer);
  for (const hole of (profile && profile.holes) || []) consider(hole);
  return ids;
}

function featurePartIdentity(feature) {
  const parts = [];
  for (const mesh of meshes) {
    if (!mesh.userData.part || mesh.userData.featureId !== feature.id) continue;
    const part = mesh.userData.part;
    const pointIds = new Set(part.profilePointIds || []);
    if (!pointIds.size) {
      for (const vertex of topology.vertices.values()) {
        if (vertex.partId === part.id && vertex.pointId) pointIds.add(vertex.pointId);
      }
    }
    parts.push({ id: part.id, pointIds });
  }
  return parts;
}

function takenPartIds(exceptFeatureId) {
  const taken = new Set();
  for (const mesh of meshes) {
    const part = mesh.userData.part;
    if (!part || !part.id) continue;
    if (exceptFeatureId && mesh.userData.featureId === exceptFeatureId) continue;
    taken.add(part.id);
  }
  for (const part of partsDocument.parts || []) {
    if (!part || !part.id) continue;
    if (exceptFeatureId && part.featureId === exceptFeatureId) continue;
    taken.add(part.id);
  }
  return taken;
}

function assignStablePartIds(feature, sketch, profiles) {
  const previous = featurePartIdentity(feature);
  const taken = takenPartIds(feature && feature.id);
  const used = new Set();
  const assigned = profiles.map(() => "");
  const scores = [];
  profiles.forEach((profile, profileIndex) => {
    const ids = profilePointIds(sketch, profile);
    previous.forEach((part) => {
      let score = 0;
      for (const id of ids) if (part.pointIds.has(id)) score += 1;
      if (score > 0) scores.push({ profileIndex, partId: part.id, score });
    });
  });
  scores.sort((a, b) => b.score - a.score);
  for (const item of scores) {
    if (assigned[item.profileIndex] || used.has(item.partId) || taken.has(item.partId)) continue;
    assigned[item.profileIndex] = item.partId;
    used.add(item.partId);
  }
  const leftover = [];
  for (const part of previous) {
    if (part.id && !used.has(part.id) && !taken.has(part.id)) leftover.push(part.id);
  }
  for (const id of feature.partIds || []) {
    if (id && !used.has(id) && !taken.has(id) && !leftover.includes(id)) leftover.push(id);
  }
  for (let i = 0; i < assigned.length; i++) {
    if (assigned[i]) continue;
    let id = leftover.shift() || "";
    while (id && (used.has(id) || taken.has(id))) id = leftover.shift() || "";
    assigned[i] = id || newId();
    used.add(assigned[i]);
  }
  return assigned;
}

function partFromProfile(sketch, profile, depth, reverse, feature, index, partId) {
  const basis = sketchPlaneBasis(sketch);
  const origin = basis.origin.clone();
  const startShift = extrudeStartShift(feature);
  if (feature && feature.end === "midPlane") origin.addScaledVector(basis.normal, startShift - depth / 2);
  else if (reverse) origin.addScaledVector(basis.normal, -(startShift + depth));
  else origin.addScaledVector(basis.normal, startShift);
  const loops = [{ kind: "outer", locked: true, points: profile.outer.map((point) => [point[0], point[1]]) }];
  for (const hole of profile.holes) {
    loops.push({ kind: "hole", locked: true, points: hole.map((point) => [point[0], point[1]]) });
  }
  if (!partId) partId = feature.partIds && feature.partIds[index] ? feature.partIds[index] : newId();
  return {
    id: partId,
    name: profileName(feature, index),
    role: "mechanism",
    thickness: depth,
    featureId: feature.id,
    profilePointIds: [...profilePointIds(sketch, profile)],
    plane: {
      origin: origin.toArray(),
      x: basis.x.toArray(),
      y: basis.y.toArray(),
      normal: basis.normal.toArray(),
    },
    loops,
  };
}

function profileName(feature, index) {
  return index ? `${feature.name}.${index + 1}` : feature.name;
}

function clearExtrudePreview() {
  restoreBooleanPreviewVisibility();
  for (const child of [...extrudePreview.children]) {
    extrudePreview.remove(child);
    if (child.geometry) child.geometry.dispose();
    if (child.material) child.material.dispose();
    if (child.userData.edges && child.userData.edges.geometry) child.userData.edges.geometry.dispose();
  }
}

function paintExtrudePreview(parts) {
  clearExtrudePreview();
  parts.forEach((part, index) => {
    const mesh = meshFromPart(part, index);
    if (!mesh) return;
    mesh.material.transparent = true;
    mesh.material.opacity = 0.55;
    mesh.material.depthWrite = false;
    mesh.raycast = () => {};
    extrudePreview.add(mesh);
  });
}

function paintWorldPreview(geometry, part) {
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
    color: objectColorFor(part, 0),
    roughness: 0.78,
    metalness: 0.02,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  }));
  mesh.matrixAutoUpdate = false;
  mesh.matrix.identity();
  mesh.raycast = () => {};
  mesh.userData.part = part;
  mesh.userData.meshSolid = true;
  mesh.updateMatrixWorld(true);
  attachPartEdges(mesh);
  extrudePreview.add(mesh);
}

function restoreBooleanPreviewVisibility() {
  for (const mesh of meshes) {
    if (mesh.userData.previewHidden == null) continue;
    mesh.visible = mesh.userData.previewHidden;
    delete mesh.userData.previewHidden;
  }
}

function hideBooleanPreviewTargets(targets) {
  restoreBooleanPreviewVisibility();
  for (const mesh of targets) {
    mesh.userData.previewHidden = mesh.visible;
    mesh.visible = false;
  }
}

function previewBooleanOperation(draft, toolParts) {
  const toolMeshes = [];
  toolParts.forEach((part, index) => {
    const mesh = meshFromPart(part, index);
    if (mesh) toolMeshes.push(mesh);
  });
  const disposeTools = () => {
    for (const mesh of toolMeshes) {
      mesh.geometry.dispose();
      mesh.material.dispose();
      if (mesh.userData.edges && mesh.userData.edges.geometry) mesh.userData.edges.geometry.dispose();
    }
  };
  if (!toolMeshes.length) {
    disposeTools();
    return { error: "Could not build that solid." };
  }
  const targets = overlappingSolidMeshes(toolMeshes);
  if (!targets.length) {
    disposeTools();
    return { error: "This extrude does not meet a solid." };
  }
  try {
    const toolBrush = unionBrushes(toolMeshes.map((mesh) => brushFromMesh(mesh)));
    const targetBrushes = targets.map((mesh) => brushFromMesh(mesh));
    const evaluator = solidCsgEvaluator();
    const operation = solidOperation(draft);
    const results = [];
    if (operation === "remove") {
      targets.forEach((mesh, index) => {
        const result = evaluator.evaluate(targetBrushes[index], toolBrush, SUBTRACTION);
        if (!geometryIsEmpty(result.geometry)) results.push({ geometry: result.geometry, part: mesh.userData.part });
      });
      if (!results.length) {
        disposeTools();
        return { error: "The remove left no solid." };
      }
    } else {
      let body = targetBrushes[0];
      for (let i = 1; i < targetBrushes.length; i++) {
        body = evaluator.evaluate(body, targetBrushes[i], ADDITION);
      }
      const result = evaluator.evaluate(body, toolBrush, csgOperation(operation));
      if (geometryIsEmpty(result.geometry)) {
        disposeTools();
        return { error: operation === "intersect" ? "The intersect left no solid." : "The add left no solid." };
      }
      results.push({ geometry: result.geometry, part: targets[0].userData.part });
    }
    clearExtrudePreview();
    hideBooleanPreviewTargets(targets);
    for (const item of results) paintWorldPreview(adoptFinishedGeometry(item.geometry), item.part);
    disposeTools();
    return { error: "" };
  } catch (error) {
    console.error(error);
    disposeTools();
    return { error: "Could not combine that solid." };
  }
}

function removeFeatureMeshes(featureId) {
  for (const mesh of [...meshes]) {
    if (mesh.userData.featureId === featureId) disposePartMesh(mesh);
  }
}

function installFeatureParts(feature, parts) {
  removeFeatureMeshes(feature.id);
  feature.partIds = parts.map((part) => part.id);
  parts.forEach((part, index) => {
    let mesh = null;
    try {
      mesh = meshFromPart(part, meshes.length + index);
    } catch (error) {
      console.error(error);
    }
    if (!mesh) return;
    partsGroup.add(mesh);
    meshes.push(mesh);
    if (feature.hidden) mesh.visible = false;
    if (extrudeSession && extrudeSession.featureId === feature.id) {
      mesh.userData.wasVisible = true;
      mesh.visible = false;
    }
  });
  const listed = partsDocument.parts || (partsDocument.parts = []);
  for (let i = listed.length - 1; i >= 0; i--) {
    if (listed[i] && listed[i].featureId === feature.id) listed.splice(i, 1);
  }
  listed.push(...parts);
}

function dropFeatureGeometry(feature) {
  if (!feature) return;
  removeFeatureMeshes(feature.id);
  const listed = partsDocument.parts || [];
  for (let i = listed.length - 1; i >= 0; i--) {
    if (listed[i] && listed[i].featureId === feature.id) listed.splice(i, 1);
  }
}

function rebuildFeature(feature) {
  if (itemIsRolled("feature", feature.id)) {
    dropFeatureGeometry(feature);
    if (isPlaneFeature(feature)) {
      rebuildConstructionPlanes();
      refreshSketchPlaneFrames();
    }
    return;
  }
  if (isPlaneFeature(feature)) {
    rebuildConstructionPlanes();
    refreshSketchPlaneFrames();
    return;
  }
  if (isBooleanFeature(feature)) {
    applyBooleanFeature(feature);
    return;
  }
  if (isMirrorFeature(feature)) {
    applyMirrorFeature(feature);
    return;
  }
  rebuildTopology();
  const sketch = sketches.find((item) => item.id === feature.sketchId);
  const profiles = sketchExtrudeProfiles(sketch);
  const resolved = resolveExtrudeDepth(feature, sketch, profiles);
  feature.error = resolved.error;
  feature.depthUsed = resolved.depth;
  if (!sketch || resolved.depth == null) {
    removeFeatureMeshes(feature.id);
    const listed = partsDocument.parts || [];
    for (let i = listed.length - 1; i >= 0; i--) {
      if (listed[i] && listed[i].featureId === feature.id) listed.splice(i, 1);
    }
    return;
  }
  const parts = toolPartsFromFeature(feature, sketch, profiles, resolved.depth);
  if (solidOperation(feature) === "new") {
    installFeatureParts(feature, parts);
    return;
  }
  applyBooleanOperation(feature, parts);
}

function orderedFeatures() {
  ensureDesignOrder();
  const ordered = [];
  const seen = new Set();
  for (const item of designOrder) {
    if (item.kind !== "feature") continue;
    const feature = featureById(item.id);
    if (!feature || seen.has(feature.id)) continue;
    seen.add(feature.id);
    ordered.push(feature);
  }
  for (const feature of features) {
    if (seen.has(feature.id)) continue;
    ordered.push(feature);
  }
  return ordered;
}

function rebuildBooleanFeatures({ skipId = "" } = {}) {
  restoreImportedSolids();
  clearFeatureSolids();
  for (const feature of orderedFeatures()) {
    if (skipId && feature.id === skipId) continue;
    if (isPlaneFeature(feature)) {
      rebuildFeature(feature);
      continue;
    }
    if (itemIsRolled("feature", feature.id)) {
      dropFeatureGeometry(feature);
      continue;
    }
    if (feature.hidden && (isBooleanFeature(feature) || (isMirrorFeature(feature) && feature.unite) || solidOperation(feature) !== "new")) continue;
    rebuildFeature(feature);
  }
}

function rebuildFeatures({ fromId = "", skipId = "" } = {}) {
  if (featureRebuildLock) return;
  featureRebuildLock += 1;
  try {
    restoreBooleanPreviewVisibility();
    ensureDesignOrder();
    if (booleanReplayNeeded()) {
      rebuildBooleanFeatures({ skipId });
    } else {
      if (skipId) removeFeatureMeshes(skipId);
      let started = !fromId;
      const keep = new Set();
      for (const item of designOrder) {
        if (item.kind === "feature" && item.id === fromId) started = true;
        if (item.kind === "sketch" && item.id === fromId) {
          started = true;
          continue;
        }
        if (!started || item.kind !== "feature") continue;
        const feature = featureById(item.id);
        if (!feature) continue;
        if (skipId && feature.id === skipId) continue;
        if (itemIsRolled("feature", feature.id)) {
          dropFeatureGeometry(feature);
          continue;
        }
        rebuildFeature(feature);
        keep.add(feature.id);
      }
      if (!fromId) {
        for (const feature of features) {
          if (keep.has(feature.id)) continue;
          if (skipId && feature.id === skipId) continue;
          if (itemIsRolled("feature", feature.id)) {
            dropFeatureGeometry(feature);
            continue;
          }
          rebuildFeature(feature);
        }
      }
    }
    for (const mesh of [...meshes]) {
      if (mesh.userData.featureId && !features.some((feature) => feature.id === mesh.userData.featureId)) {
        disposePartMesh(mesh);
      }
    }
    const listed = partsDocument.parts || [];
    for (let i = listed.length - 1; i >= 0; i--) {
      if (listed[i] && listed[i].featureId && !features.some((feature) => feature.id === listed[i].featureId)) {
        listed.splice(i, 1);
      }
    }
    partsGroup.updateMatrixWorld(true);
    layoutSheet();
    fitDatumPlanes();
    if (mode === "svg" || svgSheet.querySelector(".part")) rebuildSvg({ fit: false, quiet: true });
    rebuildTopology();
    resolveDependentSketches();
    paintObjectSelection();
  } finally {
    featureRebuildLock -= 1;
  }
}

function packFeature(feature) {
  if (isBooleanFeature(feature)) {
    const packed = {
      ...(feature.extras || {}),
      id: feature.id,
      name: feature.name,
      type: "boolean",
      operation: booleanOperation(feature),
      toolIds: (feature.toolIds || []).slice(),
      targetIds: (feature.targetIds || []).slice(),
      keepTools: feature.keepTools !== false,
    };
    if (feature.partIds && feature.partIds.length) packed.partIds = feature.partIds.slice();
    if (feature.hidden) packed.hidden = true;
    return packed;
  }
  if (isMirrorFeature(feature)) {
    const packed = {
      ...(feature.extras || {}),
      id: feature.id,
      name: feature.name,
      type: "mirror",
      sourceIds: (feature.sourceIds || []).slice(),
      unite: !!feature.unite,
    };
    if (feature.planeRef) packed.planeRef = structuredClone(feature.planeRef);
    if (feature.partIds && feature.partIds.length) packed.partIds = feature.partIds.slice();
    if (feature.hidden) packed.hidden = true;
    return packed;
  }
  if (isPlaneFeature(feature)) {
    const packed = {
      ...(feature.extras || {}),
      id: feature.id,
      name: feature.name,
      type: "plane",
      method: PLANE_METHODS.has(feature.method) ? feature.method : "offset",
    };
    if (feature.planeRef) packed.planeRef = structuredClone(feature.planeRef);
    if (feature.planeRefB) packed.planeRefB = structuredClone(feature.planeRefB);
    if (feature.lineRef) packed.lineRef = structuredClone(feature.lineRef);
    if (feature.pointRef) packed.pointRef = structuredClone(feature.pointRef);
    if (feature.method === "offset") {
      packed.offset = Number(featureMeasure(feature, "offset", "offsetVariable")) || 0;
      packed.offsetReverse = !!feature.offsetReverse;
      if (feature.offsetVariable) packed.offsetVariable = feature.offsetVariable;
      else if (feature.offsetExpression) packed.offsetExpression = feature.offsetExpression;
    }
    if (feature.method === "angle") {
      packed.angle = Number(featureMeasure(feature, "angle", "angleVariable")) || 0;
      packed.reverse = !!feature.reverse;
      if (feature.angleVariable) packed.angleVariable = feature.angleVariable;
      else if (feature.angleExpression) packed.angleExpression = feature.angleExpression;
    }
    if (feature.hidden) packed.hidden = true;
    return packed;
  }
  const packed = {
    ...(feature.extras || {}),
    id: feature.id,
    name: feature.name,
    type: "extrude",
    sketchId: feature.sketchId,
    end: feature.end,
    reverse: !!feature.reverse,
    startOffset: extrudeOffsetMm(featureMeasure(feature, "startOffset", "startOffsetVariable")),
    startReverse: !!feature.startReverse,
    offset: extrudeOffsetMm(featureMeasure(feature, "offset", "offsetVariable")),
    offsetReverse: !!feature.offsetReverse,
    operation: solidOperation(feature),
  };
  if (feature.startOffsetVariable) packed.startOffsetVariable = feature.startOffsetVariable;
  else if (feature.startOffsetExpression) packed.startOffsetExpression = feature.startOffsetExpression;
  if (feature.offsetVariable) packed.offsetVariable = feature.offsetVariable;
  else if (feature.offsetExpression) packed.offsetExpression = feature.offsetExpression;
  if (feature.end === "blind" || feature.end === "midPlane") {
    packed.depth = Number(featureMeasure(feature, "depth", "depthVariable")) || 0;
    if (feature.depthVariable) packed.depthVariable = feature.depthVariable;
    else if (feature.depthExpression) packed.depthExpression = feature.depthExpression;
  }
  if (feature.target) packed.target = structuredClone(feature.target);
  if (feature.partIds && feature.partIds.length) packed.partIds = feature.partIds.slice();
  if (feature.hidden) packed.hidden = true;
  return packed;
}

function readPlaneFeature(record) {
  if (!record || typeof record !== "object") return null;
  const method = readPlaneMethod(record);
  return {
    id: typeof record.id === "string" && record.id ? record.id : newId(),
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "",
    type: "plane",
    method,
    planeRef: record.planeRef && typeof record.planeRef === "object" ? structuredClone(record.planeRef) : null,
    planeRefB: record.planeRefB && typeof record.planeRefB === "object" ? structuredClone(record.planeRefB) : null,
    lineRef: record.lineRef && typeof record.lineRef === "object" ? structuredClone(record.lineRef) : null,
    pointRef: record.pointRef && typeof record.pointRef === "object" ? structuredClone(record.pointRef) : null,
    offset: Number.isFinite(Number(record.offset)) ? Number(record.offset) : 0,
    offsetReverse: !!record.offsetReverse,
    offsetVariable: typeof record.offsetVariable === "string" ? record.offsetVariable : "",
    offsetExpression: typeof record.offsetExpression === "string" ? record.offsetExpression : "",
    angle: Number.isFinite(Number(record.angle)) ? Number(record.angle) : 45,
    reverse: !!record.reverse,
    angleVariable: typeof record.angleVariable === "string" ? record.angleVariable : "",
    angleExpression: typeof record.angleExpression === "string" ? record.angleExpression : "",
    extras: splitRecord(record, FEATURE_KEYS),
    error: "",
    hidden: !!record.hidden,
  };
}

function readPlaneMethod(record) {
  if (record && PLANE_METHODS.has(record.method)) return record.method;
  if (record && record.method === "plane") return "offset";
  if (record && record.method === "line") return "pointNormal";
  return "offset";
}

function readBooleanFeature(record) {
  if (!record || typeof record !== "object") return null;
  const toolIds = Array.isArray(record.toolIds) ? record.toolIds.filter((id) => typeof id === "string" && id) : [];
  const targetIds = Array.isArray(record.targetIds) ? record.targetIds.filter((id) => typeof id === "string" && id) : [];
  return {
    id: typeof record.id === "string" && record.id ? record.id : newId(),
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "",
    type: "boolean",
    operation: booleanOperation(record),
    toolIds,
    targetIds,
    keepTools: record.keepTools !== false,
    partIds: Array.isArray(record.partIds) ? record.partIds.filter((id) => typeof id === "string") : [],
    extras: splitRecord(record, FEATURE_KEYS),
    error: "",
    hidden: !!record.hidden,
  };
}

function readMirrorFeature(record) {
  if (!record || typeof record !== "object") return null;
  return {
    id: typeof record.id === "string" && record.id ? record.id : newId(),
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "",
    type: "mirror",
    sourceIds: Array.isArray(record.sourceIds) ? record.sourceIds.filter((id) => typeof id === "string" && id) : [],
    planeRef: record.planeRef && typeof record.planeRef === "object" ? structuredClone(record.planeRef) : null,
    unite: !!record.unite,
    partIds: Array.isArray(record.partIds) ? record.partIds.filter((id) => typeof id === "string") : [],
    extras: splitRecord(record, FEATURE_KEYS),
    error: "",
    hidden: !!record.hidden,
  };
}

function readFeature(record) {
  if (!record || typeof record !== "object") return null;
  if (record.type === "plane") return readPlaneFeature(record);
  if (record.type === "boolean") return readBooleanFeature(record);
  if (record.type === "mirror") return readMirrorFeature(record);
  const sketchId = typeof record.sketchId === "string" ? record.sketchId : "";
  if (!sketchId) return null;
  const end = EXTRUDE_ENDS.has(record.end) ? record.end : "blind";
  return {
    id: typeof record.id === "string" && record.id ? record.id : newId(),
    name: typeof record.name === "string" && record.name.trim() ? record.name.trim() : "",
    type: "extrude",
    sketchId,
    end,
    depth: Number(record.depth) > 0 ? Number(record.depth) : 10,
    depthVariable: typeof record.depthVariable === "string" ? record.depthVariable : "",
    depthExpression: typeof record.depthExpression === "string" ? record.depthExpression : "",
    reverse: !!record.reverse,
    startOffset: extrudeOffsetMm(record.startOffset),
    startOffsetVariable: typeof record.startOffsetVariable === "string" ? record.startOffsetVariable : "",
    startOffsetExpression: typeof record.startOffsetExpression === "string" ? record.startOffsetExpression : "",
    startReverse: !!record.startReverse,
    offset: extrudeOffsetMm(record.offset),
    offsetVariable: typeof record.offsetVariable === "string" ? record.offsetVariable : "",
    offsetExpression: typeof record.offsetExpression === "string" ? record.offsetExpression : "",
    offsetReverse: !!record.offsetReverse,
    operation: SOLID_OPERATIONS.has(record.operation) ? record.operation : "new",
    target: record.target && typeof record.target === "object" ? structuredClone(record.target) : null,
    partIds: Array.isArray(record.partIds) ? record.partIds.filter((id) => typeof id === "string") : [],
    extras: splitRecord(record, FEATURE_KEYS),
    error: "",
    depthUsed: null,
    hidden: !!record.hidden,
  };
}

function installFeatures(list, order) {
  designInstall += 1;
  features.length = 0;
  designOrder.length = 0;
  selectedFeature = null;
  const seen = new Set();
  for (const record of Array.isArray(list) ? list : []) {
    const feature = readFeature(record);
    if (!feature || seen.has(feature.id)) continue;
    seen.add(feature.id);
    if (!feature.name) {
      feature.name = isPlaneFeature(feature) ? nextPlaneName()
        : isBooleanFeature(feature) ? nextBooleanName()
        : isMirrorFeature(feature) ? nextMirrorName()
        : nextFeatureName();
    }
    features.push(feature);
  }
  if (Array.isArray(order)) {
    for (const item of order) {
      if (!item || typeof item !== "object") continue;
      if (item.kind === "sketch" || item.kind === "feature") rememberDesignItem(item.kind, item.id);
    }
  }
  ensureDesignOrder();
  pruneVariableBindings();
  syncBoundDimensions(false);
  normalizeRollback();
  designInstall -= 1;
}

function selectFeature(feature, { reveal = true } = {}) {
  if (selectedImage) {
    dropHandleDrag();
    selectedImage = null;
    layoutHandles();
  }
  if (selected) {
    selected.material.color.copy(selected.userData.baseColor);
    selected.material.emissive.setHex(0x000000);
    selected = null;
  }
  if (editingKey) exitSketchEdit();
  selectedSketch = null;
  sketchEditing = false;
  selectedOrigin = false;
  selectedFeature = feature || null;
  selectedPlane = isPlaneFeature(feature) ? planeMeshByAxis(constructionPlaneAxis(feature.id)) : null;
  paintPlanes();
  paintOrigin();
  paintSvgSelection(null);
  rememberExclusiveSelection();
  if (mode !== "3d") setMode("3d");
  syncTreeSelection(feature ? feature.id : null, { reveal: !!(feature && reveal) });
  syncNameplate();
  syncSketchChrome();
}

function deleteFeature(feature, { history = true, rebuild = true } = {}) {
  const index = features.indexOf(feature);
  if (index < 0) return;
  if (history) historyNote();
  features.splice(index, 1);
  forgetDesignItem("feature", feature.id);
  removeFeatureMeshes(feature.id);
  const listed = partsDocument.parts || [];
  for (let i = listed.length - 1; i >= 0; i--) {
    if (listed[i] && listed[i].featureId === feature.id) listed.splice(i, 1);
  }
  if (isPlaneFeature(feature)) {
    const axis = constructionPlaneAxis(feature.id);
    const hosted = sketches.filter((sketch) => sketch.plane === axis);
    for (const sketch of hosted) deleteSketch(sketch);
    const dependents = features.filter((item) => featureDependsOn(item, "feature", feature.id) || featureDependsOn(item, "plane", constructionPlaneAxis(feature.id)));
    for (const item of dependents) deleteFeature(item, { history: false, rebuild: false });
  }
  if (selectedFeature === feature) selectedFeature = null;
  if (selectedPlane && selectedPlane.userData.planeFeatureId === feature.id) selectedPlane = null;
  objectSelection = objectSelection.filter((item) => item.kind !== "feature" || item.key !== feature.id);
  if (rebuild) {
    rebuildFeatures();
    rebuildTree();
    syncNameplate();
    paintObjectSelection();
  }
}

function setExtrudeNote(text) {
  if (!extrudeNote) return;
  extrudeNote.hidden = !text;
  extrudeNote.textContent = text || "";
}

const DEPTH_MEASURE = { kind: "distance", seed: 10, fitError: "Enter a depth greater than zero." };
const OFFSET_MEASURE = { kind: "offset", seed: 0, fitError: "Enter an offset of zero or more." };
const PLANE_OFFSET_MEASURE = { kind: "number", seed: 0, fitError: "Enter a number or equation." };
const PLANE_ANGLE_MEASURE = { kind: "number", seed: 45, fitError: "Enter a number or equation." };

function currentExtrudeDraft() {
  if (!extrudeSession) return null;
  const end = extrudeEndSelect ? extrudeEndSelect.value : "blind";
  const depth = readMeasureText(extrudeDepthInput && extrudeDepthInput.value, DEPTH_MEASURE);
  const start = readMeasureText(extrudeStartOffsetInput && extrudeStartOffsetInput.value, OFFSET_MEASURE);
  const offset = readMeasureText(extrudeOffsetInput && extrudeOffsetInput.value, OFFSET_MEASURE);
  const usesDepth = end === "blind" || end === "midPlane";
  return {
    id: extrudeSession.featureId || "preview",
    name: extrudeSession.name,
    type: "extrude",
    sketchId: extrudeSession.sketchId,
    end,
    depth: depth.ok ? depth.value : NaN,
    depthVariable: depth.variable || "",
    depthExpression: depth.expression || "",
    reverse: end === "midPlane"
      ? false
      : !!(extrudeReverseInput && extrudeReverseInput.checked),
    startOffset: start.ok ? start.value : NaN,
    startOffsetVariable: start.variable || "",
    startOffsetExpression: start.expression || "",
    startReverse: !!(extrudeStartReverseInput && extrudeStartReverseInput.checked),
    offset: offset.ok ? offset.value : NaN,
    offsetVariable: offset.variable || "",
    offsetExpression: offset.expression || "",
    offsetReverse: !!(extrudeOffsetReverseInput && extrudeOffsetReverseInput.checked),
    target: extrudeSession.target,
    partIds: extrudeSession.partIds || [],
    operation: extrudeOperationSelect && SOLID_OPERATIONS.has(extrudeOperationSelect.value)
      ? extrudeOperationSelect.value
      : "new",
    measureError: usesDepth && !depth.ok ? depth.error
      : !start.ok ? start.error
      : end === "upTo" && !offset.ok ? offset.error
      : "",
  };
}

async function settleExtrudeMeasures() {
  const end = extrudeEndSelect ? extrudeEndSelect.value : "blind";
  if (extrudeStartOffsetInput) {
    const start = await settleMeasureInput(extrudeStartOffsetInput, OFFSET_MEASURE);
    if (!start.ok) return start;
  }
  if (end === "blind" || end === "midPlane") {
    const depth = await settleMeasureInput(extrudeDepthInput, DEPTH_MEASURE);
    if (!depth.ok) return depth;
  }
  if (end === "upTo" && extrudeOffsetInput) {
    const offset = await settleMeasureInput(extrudeOffsetInput, OFFSET_MEASURE);
    if (!offset.ok) return offset;
  }
  return { ok: true };
}

function syncExtrudePrompt() {
  if (!extrudeSession || !extrudePrompt) return;
  restoreBooleanPreviewVisibility();
  const end = extrudeEndSelect.value;
  const usesDepth = end === "blind" || end === "midPlane";
  extrudeDepthLabel.hidden = !usesDepth;
  if (extrudeReverseLabel) extrudeReverseLabel.hidden = end === "midPlane";
  extrudeTargetNote.hidden = end !== "upTo";
  if (extrudeOffsetLabel) extrudeOffsetLabel.hidden = end !== "upTo";
  if (extrudeOffsetReverseLabel) extrudeOffsetReverseLabel.hidden = end !== "upTo";
  if (end === "upTo") {
    extrudeTargetNote.textContent = extrudeSession.target
      ? `Target: ${extrudeSession.target.label || extrudeSession.target.kind}`
      : "Select a face, vertex, plane, or point.";
  }
  const sketch = sketches.find((item) => item.id === extrudeSession.sketchId);
  const draft = currentExtrudeDraft();
  const profiles = sketchExtrudeProfiles(sketch);
  const resolved = draft.measureError ? { depth: null, error: draft.measureError } : resolveExtrudeDepth(draft, sketch, profiles);
  if (resolved.depth != null) {
    const parts = profiles.map((profile, index) => partFromProfile(sketch, profile, resolved.depth, draft.reverse, draft, index));
    if (solidOperation(draft) === "new") {
      restoreBooleanPreviewVisibility();
      paintExtrudePreview(parts);
      setExtrudeNote(end === "blind" ? ""
        : end === "midPlane" ? `${formatSketchDistance(resolved.depth / 2)} mm each side`
        : `Distance ${formatSketchDistance(resolved.depth)} mm`);
      extrudeGoButton.disabled = false;
    } else {
      const preview = previewBooleanOperation(draft, parts);
      if (preview.error) {
        clearExtrudePreview();
        setExtrudeNote(preview.error);
        extrudeGoButton.disabled = true;
      } else {
        setExtrudeNote(end === "blind" ? ""
          : end === "midPlane" ? `${formatSketchDistance(resolved.depth / 2)} mm each side`
          : `Distance ${formatSketchDistance(resolved.depth)} mm`);
        extrudeGoButton.disabled = false;
      }
    }
  } else {
    clearExtrudePreview();
    setExtrudeNote(resolved.error);
    extrudeGoButton.disabled = true;
  }
}

function hideExtrudePrompt() {
  if (!extrudePrompt) return;
  extrudePrompt.hidden = true;
  extrudeSession = null;
  clearExtrudePreview();
  if (extrudeButton) extrudeButton.setAttribute("aria-pressed", "false");
}

function restoreEditedFeatureVisibility() {
  if (!extrudeSession || !extrudeSession.featureId) return;
  for (const mesh of meshes) {
    if (mesh.userData.featureId !== extrudeSession.featureId) continue;
    if (mesh.userData.wasVisible != null) mesh.visible = mesh.userData.wasVisible;
    delete mesh.userData.wasVisible;
  }
}

function cancelExtrude() {
  restoreEditedFeatureVisibility();
  hideExtrudePrompt();
  if (features.length) rebuildFeatures();
}

function beginExtrude(sketch) {
  if (!sketch) {
    status.textContent = "Select a sketch to extrude.";
    return;
  }
  cancelSketchArm();
  cancelPlane();
  cancelBoolean();
  cancelMirror();
  closeMenu();
  if (mode !== "3d") setMode("3d");
  extrudeSession = {
    sketchId: sketch.id,
    featureId: "",
    name: nextFeatureName(),
    target: null,
    partIds: [],
  };
  extrudePromptText.textContent = `Extrude ${sketch.name}.`;
  if (extrudeOperationSelect) extrudeOperationSelect.value = "new";
  extrudeEndSelect.value = "blind";
  extrudeDepthInput.value = "10";
  if (extrudeStartOffsetInput) extrudeStartOffsetInput.value = "0";
  if (extrudeStartReverseInput) extrudeStartReverseInput.checked = false;
  if (extrudeOffsetInput) extrudeOffsetInput.value = "0";
  if (extrudeOffsetReverseInput) extrudeOffsetReverseInput.checked = false;
  extrudeReverseInput.checked = false;
  extrudePrompt.hidden = false;
  if (extrudeButton) extrudeButton.setAttribute("aria-pressed", "true");
  syncExtrudePrompt();
}

function beginExtrudeEdit(feature) {
  cancelBoolean();
  cancelMirror();
  const sketch = sketches.find((item) => item.id === feature.sketchId);
  if (!sketch) {
    status.textContent = "That extrude has no sketch.";
    return;
  }
  closeMenu();
  if (mode !== "3d") setMode("3d");
  extrudeSession = {
    sketchId: sketch.id,
    featureId: feature.id,
    name: feature.name,
    target: feature.target ? structuredClone(feature.target) : null,
    partIds: (feature.partIds || []).slice(),
  };
  extrudePromptText.textContent = `Edit ${feature.name}.`;
  if (extrudeOperationSelect) extrudeOperationSelect.value = solidOperation(feature);
  extrudeEndSelect.value = feature.end;
  extrudeDepthInput.value = shownMeasure(feature.depth || feature.depthUsed || 10, feature.depthVariable, feature.depthExpression);
  if (extrudeStartOffsetInput) extrudeStartOffsetInput.value = shownMeasure(feature.startOffset || 0, feature.startOffsetVariable, feature.startOffsetExpression);
  if (extrudeStartReverseInput) extrudeStartReverseInput.checked = !!feature.startReverse;
  if (extrudeOffsetInput) extrudeOffsetInput.value = shownMeasure(feature.offset || 0, feature.offsetVariable, feature.offsetExpression);
  if (extrudeOffsetReverseInput) extrudeOffsetReverseInput.checked = !!feature.offsetReverse;
  extrudeReverseInput.checked = !!feature.reverse;
  extrudePrompt.hidden = false;
  if (extrudeButton) extrudeButton.setAttribute("aria-pressed", "true");
  rebuildFeatures({ skipId: feature.id });
  selectFeature(feature);
  syncExtrudePrompt();
}

async function commitExtrude() {
  if (!extrudeSession) return;
  const settled = await settleExtrudeMeasures();
  if (!settled.ok) {
    setExtrudeNote(settled.error || "Could not extrude that sketch.");
    return;
  }
  const sketch = sketches.find((item) => item.id === extrudeSession.sketchId);
  const draft = currentExtrudeDraft();
  const profiles = sketchExtrudeProfiles(sketch);
  const resolved = resolveExtrudeDepth(draft, sketch, profiles);
  if (!sketch || resolved.depth == null) {
    setExtrudeNote(resolved.error || "Could not extrude that sketch.");
    return;
  }
  if (solidOperation(draft) !== "new") {
    const parts = profiles.map((profile, index) => partFromProfile(sketch, profile, resolved.depth, draft.reverse, draft, index));
    const preview = previewBooleanOperation(draft, parts);
    if (preview.error) {
      setExtrudeNote(preview.error);
      return;
    }
  }
  historyNote();
  let feature = extrudeSession.featureId ? featureById(extrudeSession.featureId) : null;
  if (!feature) {
    feature = {
      id: newId(),
      name: nextFeatureName(),
      type: "extrude",
      sketchId: sketch.id,
      end: draft.end,
      depth: draft.depth,
      depthVariable: draft.depthVariable || "",
      depthExpression: draft.depthExpression || "",
      reverse: draft.reverse,
      startOffset: draft.startOffset,
      startOffsetVariable: draft.startOffsetVariable || "",
      startOffsetExpression: draft.startOffsetExpression || "",
      startReverse: draft.startReverse,
      offset: draft.offset,
      offsetVariable: draft.offsetVariable || "",
      offsetExpression: draft.offsetExpression || "",
      offsetReverse: draft.offsetReverse,
      target: draft.target,
      operation: solidOperation(draft),
      partIds: [],
      extras: {},
      error: "",
      depthUsed: resolved.depth,
      hidden: false,
    };
    features.push(feature);
    rememberDesignItem("feature", feature.id);
  } else {
    feature.end = draft.end;
    feature.depth = draft.depth;
    feature.depthVariable = draft.depthVariable || "";
    feature.depthExpression = draft.depthExpression || "";
    feature.reverse = draft.reverse;
    feature.startOffset = draft.startOffset;
    feature.startOffsetVariable = draft.startOffsetVariable || "";
    feature.startOffsetExpression = draft.startOffsetExpression || "";
    feature.startReverse = draft.startReverse;
    feature.offset = draft.offset;
    feature.offsetVariable = draft.offsetVariable || "";
    feature.offsetExpression = draft.offsetExpression || "";
    feature.offsetReverse = draft.offsetReverse;
    feature.target = draft.target;
    feature.operation = solidOperation(draft);
  }
  restoreEditedFeatureVisibility();
  hideExtrudePrompt();
  sketch.hidden = true;
  if (selectedSketch === sketch) sketchEditing = false;
  rebuildFeatures({ fromId: feature.id });
  rebuildTree();
  selectFeature(feature);
}

function nearestScreenPoint(event, points, limit) {
  let best = null;
  let bestDist = limit;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const host = renderer.domElement.getBoundingClientRect();
  for (const item of points) {
    const projected = item.world.clone().project(viewCamera());
    if (!Number.isFinite(projected.x) || !Number.isFinite(projected.y) || projected.z > 1) continue;
    const x = host.left + (projected.x * 0.5 + 0.5) * width;
    const y = host.top + (-projected.y * 0.5 + 0.5) * height;
    const dist = Math.hypot(event.clientX - x, event.clientY - y);
    if (dist <= bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best;
}

function pickExtrudeTarget(event) {
  const solid = pickTopology(event);
  if (solid && solid.kind === "vertex") return topologyTarget(solid.item);
  const sketchPoints = [];
  for (const sketch of sketches) {
    for (const point of sketch.points || []) {
      if (!point || !point.at) continue;
      const world = new THREE.Vector3();
      splineWorldAt(sketch.plane, point.at[0], point.at[1], world);
      const frame = planeFrame(sketch.plane);
      world.addScaledVector(frame.normal, -0.9);
      sketchPoints.push({
        world,
        target: {
          kind: "point",
          sketchId: sketch.id,
          pointId: point.id,
          point: world.toArray(),
          label: `${sketch.name} point`,
        },
      });
    }
  }
  const sketchHit = nearestScreenPoint(event, sketchPoints, VERTEX_PICK_PX);
  if (sketchHit) return sketchHit.target;
  if (originNearPointer(event)) {
    return { kind: "origin", key: ORIGIN_KEY, point: [0, 0, 0], label: "Origin" };
  }
  const hit = pickHit(event, { images: false, planes: true });
  if (!hit) return null;
  if (hit.kind === "plane") {
    return {
      kind: "plane",
      axis: hit.mesh.userData.axis,
      key: planeKey(hit.mesh.userData.axis),
      label: hit.mesh.userData.name,
    };
  }
  const face = featurePlaneFromHit(hit);
  if (face) {
    return {
      kind: "plane",
      axis: face.userData.axis,
      key: planeKey(face.userData.axis),
      label: face.userData.name,
    };
  }
  if (hit.kind !== "part" || !hit.mesh) return null;
  const vertices = [];
  const position = hit.mesh.geometry && hit.mesh.geometry.getAttribute("position");
  if (position) {
    hit.mesh.updateMatrixWorld(true);
    const seen = new Set();
    for (let i = 0; i < position.count; i++) {
      const world = new THREE.Vector3(position.getX(i), position.getY(i), position.getZ(i)).applyMatrix4(hit.mesh.matrixWorld);
      const key = `${world.x.toFixed(4)}:${world.y.toFixed(4)}:${world.z.toFixed(4)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      vertices.push({
        world,
        target: {
          kind: "vertex",
          key: hit.mesh.userData.treeKey,
          featureId: hit.mesh.userData.featureId || "",
          point: world.toArray(),
          label: `${hit.mesh.userData.part.name} vertex`,
        },
      });
    }
  }
  const vertexHit = nearestScreenPoint(event, vertices, VERTEX_PICK_PX);
  if (vertexHit) return vertexHit.target;
  const normal = hit.faceNormal
    ? hit.faceNormal.clone().transformDirection(hit.mesh.matrixWorld).normalize()
    : null;
  return {
    kind: "face",
    key: hit.mesh.userData.treeKey,
    featureId: hit.mesh.userData.featureId || "",
    point: hit.point.toArray(),
    normal: normal ? normal.toArray() : null,
    label: `${hit.mesh.userData.part.name} face`,
  };
}

function bindExtrudePrompt() {
  if (!extrudePrompt) return;
  extrudePrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    commitExtrude();
  });
  document.getElementById("extrude-cancel").addEventListener("click", () => cancelExtrude());
  if (extrudeOperationSelect) extrudeOperationSelect.addEventListener("change", () => syncExtrudePrompt());
  extrudeEndSelect.addEventListener("change", () => syncExtrudePrompt());
  extrudeDepthInput.addEventListener("input", () => syncExtrudePrompt());
  extrudeDepthInput.addEventListener("change", async () => {
    await settleMeasureInput(extrudeDepthInput, DEPTH_MEASURE);
    syncExtrudePrompt();
  });
  extrudeReverseInput.addEventListener("change", () => syncExtrudePrompt());
  if (extrudeStartOffsetInput) {
    extrudeStartOffsetInput.addEventListener("input", () => syncExtrudePrompt());
    extrudeStartOffsetInput.addEventListener("change", async () => {
      await settleMeasureInput(extrudeStartOffsetInput, OFFSET_MEASURE);
      syncExtrudePrompt();
    });
  }
  if (extrudeStartReverseInput) extrudeStartReverseInput.addEventListener("change", () => syncExtrudePrompt());
  if (extrudeOffsetInput) {
    extrudeOffsetInput.addEventListener("input", () => syncExtrudePrompt());
    extrudeOffsetInput.addEventListener("change", async () => {
      await settleMeasureInput(extrudeOffsetInput, OFFSET_MEASURE);
      syncExtrudePrompt();
    });
  }
  if (extrudeOffsetReverseInput) extrudeOffsetReverseInput.addEventListener("change", () => syncExtrudePrompt());
}

bindExtrudePrompt();

function toggleExtrude() {
  if (extrudeSession) {
    cancelExtrude();
    return;
  }
  if (selectedSketch) {
    beginExtrude(selectedSketch);
    return;
  }
  const picked = objectSelection.find((item) => item.kind === "sketch");
  const sketch = picked && sketches.find((item) => item.id === picked.key);
  if (sketch) {
    beginExtrude(sketch);
    return;
  }
  status.textContent = "Select a sketch to extrude.";
}

if (extrudeButton) {
  extrudeButton.addEventListener("click", () => {
    closeMenu();
    toggleExtrude();
  });
}

function planeDisplayName(axis) {
  const plane = planeMeshByAxis(axis);
  return plane ? plane.userData.name : (axis || "");
}

function beginFeatureEdit(feature) {
  if (!feature) return;
  if (isPlaneFeature(feature)) beginPlaneEdit(feature);
  else if (isBooleanFeature(feature)) beginBooleanEdit(feature);
  else if (isMirrorFeature(feature)) beginMirrorEdit(feature);
  else beginExtrudeEdit(feature);
}

function setPlaneNote(text) {
  if (!planeNote) return;
  planeNote.hidden = !text;
  planeNote.textContent = text || "";
}

function currentPlaneDraft() {
  if (!planeSession) return null;
  const method = planeMethodSelect && PLANE_METHODS.has(planeMethodSelect.value) ? planeMethodSelect.value : "offset";
  return {
    id: planeSession.featureId || "preview",
    name: planeSession.name,
    type: "plane",
    method,
    planeRef: planeSession.planeRef,
    planeRefB: planeSession.planeRefB,
    lineRef: planeSession.lineRef,
    pointRef: planeSession.pointRef,
    offset: (() => {
      const parsed = readMeasureText(planeOffsetInput && planeOffsetInput.value, PLANE_OFFSET_MEASURE);
      return parsed.ok ? parsed.value : NaN;
    })(),
    offsetVariable: (() => {
      const parsed = readMeasureText(planeOffsetInput && planeOffsetInput.value, PLANE_OFFSET_MEASURE);
      return parsed.variable || "";
    })(),
    offsetExpression: (() => {
      const parsed = readMeasureText(planeOffsetInput && planeOffsetInput.value, PLANE_OFFSET_MEASURE);
      return parsed.expression || "";
    })(),
    offsetReverse: !!(planeOffsetReverseInput && planeOffsetReverseInput.checked),
    angle: (() => {
      const parsed = readMeasureText(planeAngleInput && planeAngleInput.value, PLANE_ANGLE_MEASURE);
      return parsed.ok ? parsed.value : NaN;
    })(),
    angleVariable: (() => {
      const parsed = readMeasureText(planeAngleInput && planeAngleInput.value, PLANE_ANGLE_MEASURE);
      return parsed.variable || "";
    })(),
    angleExpression: (() => {
      const parsed = readMeasureText(planeAngleInput && planeAngleInput.value, PLANE_ANGLE_MEASURE);
      return parsed.expression || "";
    })(),
    reverse: !!(planeAngleReverseInput && planeAngleReverseInput.checked),
  };
}

function planeSessionPrompt(method) {
  if (method === "offset") return "Select a plane or a face, then set the offset.";
  if (method === "angle") return "Select a line, then a plane or a face, then set the angle.";
  if (method === "planePoint") return "Select a plane or a face, then a point.";
  if (method === "pointNormal") return "Select a point, then a line for the normal.";
  if (method === "mid") return "Select two planes or faces.";
  return "Select a plane or a face.";
}

function planeSessionTargetText(draft) {
  if (!draft) return "";
  const bits = [];
  if ((draft.method === "offset" || draft.method === "angle" || draft.method === "planePoint" || draft.method === "mid") && draft.planeRef && draft.planeRef.label) {
    bits.push(draft.planeRef.label);
  }
  if (draft.method === "mid" && draft.planeRefB && draft.planeRefB.label) bits.push(draft.planeRefB.label);
  if ((draft.method === "angle" || draft.method === "pointNormal") && draft.lineRef && draft.lineRef.label) {
    bits.push(draft.lineRef.label);
  }
  if ((draft.method === "planePoint" || draft.method === "pointNormal") && draft.pointRef && draft.pointRef.label) {
    bits.push(draft.pointRef.label);
  }
  return bits.length ? bits.join(" · ") : planeSessionPrompt(draft.method);
}

function planeMeasureError(draft) {
  if (!draft) return "";
  if (draft.method === "offset") {
    const parsed = readMeasureText(planeOffsetInput && planeOffsetInput.value, PLANE_OFFSET_MEASURE);
    if (!parsed.ok) return parsed.error;
  }
  if (draft.method === "angle") {
    const parsed = readMeasureText(planeAngleInput && planeAngleInput.value, PLANE_ANGLE_MEASURE);
    if (!parsed.ok) return parsed.error;
  }
  return "";
}

function syncPlanePrompt() {
  if (!planeSession || !planePrompt) return;
  const draft = currentPlaneDraft();
  const method = draft.method;
  if (planeOffsetLabel) planeOffsetLabel.hidden = method !== "offset";
  if (planeOffsetReverseLabel) planeOffsetReverseLabel.hidden = method !== "offset";
  if (planeAngleLabel) planeAngleLabel.hidden = method !== "angle";
  if (planeAngleReverseLabel) planeAngleReverseLabel.hidden = method !== "angle";
  if (planeTargetNote) planeTargetNote.textContent = planeSessionTargetText(draft);
  const measureError = planeMeasureError(draft);
  const resolved = measureError ? null : resolvePlaneFeature(draft);
  clearPlanePreview();
  if (resolved) {
    planePreview = makeConstructionPlaneMesh({
      id: "cplane:preview",
      name: draft.name || "Plane",
      origin: resolved.origin,
      x: resolved.x,
      y: resolved.y,
      normal: resolved.normal,
      preview: true,
      color: "#e0b15a",
    });
    planePreview.raycast = () => {};
    fitDatumPlanes();
    setPlaneNote("");
    if (planeGoButton) planeGoButton.disabled = false;
  } else {
    setPlaneNote(measureError || draft.error || planeSessionPrompt(method));
    if (planeGoButton) planeGoButton.disabled = true;
  }
  paintPlanes();
}

function hidePlanePrompt() {
  if (planePrompt) planePrompt.hidden = true;
  planeSession = null;
  clearPlanePreview();
  if (planeButton) planeButton.setAttribute("aria-pressed", "false");
  rebuildConstructionPlanes();
}

function cancelPlane() {
  if (!planeSession && (!planePrompt || planePrompt.hidden)) return;
  hidePlanePrompt();
}

function fillPlanePrompt(feature) {
  if (planeMethodSelect) planeMethodSelect.value = feature && PLANE_METHODS.has(feature.method) ? feature.method : "offset";
  if (planeOffsetInput) planeOffsetInput.value = shownMeasure(feature && feature.offset != null ? feature.offset : 0, feature && feature.offsetVariable, feature && feature.offsetExpression);
  if (planeOffsetReverseInput) planeOffsetReverseInput.checked = !!(feature && feature.offsetReverse);
  if (planeAngleInput) planeAngleInput.value = shownMeasure(feature && feature.angle != null ? feature.angle : 45, feature && feature.angleVariable, feature && feature.angleExpression);
  if (planeAngleReverseInput) planeAngleReverseInput.checked = !!(feature && feature.reverse);
}

function seedPlaneSessionFromSelection() {
  if (!planeSession) return;
  if (selectedPlane) {
    planeSession.planeRef = planeRefFromMesh(selectedPlane);
  }
  if (selectedTopology && selectedTopology.kind === "edge") {
    const edge = topologyEdge(selectedTopology.id);
    if (edge && !edge.curve) planeSession.lineRef = lineRefFromEdge(edge);
  }
}

function beginPlane() {
  cancelSketchArm();
  cancelExtrude();
  cancelBoolean();
  cancelMirror();
  closeMenu();
  if (sketchEditActive()) exitDesignSketchEdit();
  if (mode !== "3d") setMode("3d");
  planeSession = {
    featureId: "",
    name: nextPlaneName(),
    planeRef: null,
    planeRefB: null,
    lineRef: null,
    pointRef: null,
  };
  if (planePromptText) planePromptText.textContent = "Add a plane.";
  fillPlanePrompt(null);
  seedPlaneSessionFromSelection();
  if (planePrompt) planePrompt.hidden = false;
  if (planeButton) planeButton.setAttribute("aria-pressed", "true");
  rebuildConstructionPlanes();
  syncPlanePrompt();
}

function beginPlaneEdit(feature) {
  if (!isPlaneFeature(feature)) return;
  cancelSketchArm();
  cancelExtrude();
  cancelBoolean();
  cancelMirror();
  closeMenu();
  if (mode !== "3d") setMode("3d");
  planeSession = {
    featureId: feature.id,
    name: feature.name,
    planeRef: feature.planeRef ? structuredClone(feature.planeRef) : null,
    planeRefB: feature.planeRefB ? structuredClone(feature.planeRefB) : null,
    lineRef: feature.lineRef ? structuredClone(feature.lineRef) : null,
    pointRef: feature.pointRef ? structuredClone(feature.pointRef) : null,
  };
  if (planePromptText) planePromptText.textContent = `Edit ${feature.name}.`;
  fillPlanePrompt(feature);
  if (planePrompt) planePrompt.hidden = false;
  if (planeButton) planeButton.setAttribute("aria-pressed", "true");
  rebuildConstructionPlanes();
  selectFeature(feature);
  syncPlanePrompt();
}

async function settlePlaneMeasures() {
  const method = planeMethodSelect && PLANE_METHODS.has(planeMethodSelect.value) ? planeMethodSelect.value : "offset";
  if (method === "offset" && planeOffsetInput) {
    const offset = await settleMeasureInput(planeOffsetInput, PLANE_OFFSET_MEASURE);
    if (!offset.ok) return offset;
  }
  if (method === "angle" && planeAngleInput) {
    const angle = await settleMeasureInput(planeAngleInput, PLANE_ANGLE_MEASURE);
    if (!angle.ok) return angle;
  }
  return { ok: true };
}

async function commitPlane() {
  if (!planeSession) return;
  const settled = await settlePlaneMeasures();
  if (!settled.ok) {
    setPlaneNote(settled.error || "Could not make that plane.");
    return;
  }
  const draft = currentPlaneDraft();
  const resolved = resolvePlaneFeature(draft);
  if (!resolved) {
    setPlaneNote(draft.error || "Could not make that plane.");
    return;
  }
  historyNote();
  let feature = planeSession.featureId ? featureById(planeSession.featureId) : null;
  if (!feature) {
    feature = {
      id: newId(),
      name: nextPlaneName(),
      type: "plane",
      extras: {},
      error: "",
      hidden: false,
    };
    features.push(feature);
    rememberDesignItem("feature", feature.id);
  }
  feature.method = draft.method;
  feature.planeRef = draft.planeRef ? structuredClone(draft.planeRef) : null;
  feature.planeRefB = draft.planeRefB ? structuredClone(draft.planeRefB) : null;
  feature.lineRef = draft.lineRef ? structuredClone(draft.lineRef) : null;
  feature.pointRef = draft.pointRef ? structuredClone(draft.pointRef) : null;
  feature.offset = Number.isFinite(draft.offset) ? draft.offset : 0;
  feature.offsetVariable = draft.offsetVariable || "";
  feature.offsetExpression = draft.offsetExpression || "";
  feature.offsetReverse = !!draft.offsetReverse;
  feature.angle = Number.isFinite(draft.angle) ? draft.angle : 45;
  feature.angleVariable = draft.angleVariable || "";
  feature.angleExpression = draft.angleExpression || "";
  feature.reverse = !!draft.reverse;
  hidePlanePrompt();
  rebuildFeatures({ fromId: feature.id });
  rebuildTree();
  selectFeature(feature);
}

function planeRefFromMesh(plane) {
  if (!plane) return null;
  const frame = livePlaneAxes(plane.userData.axis);
  return {
    kind: "plane",
    axis: plane.userData.axis,
    key: planeKey(plane.userData.axis),
    partId: plane.userData.partId || "",
    featureId: plane.userData.featureId || plane.userData.planeFeatureId || "",
    label: plane.userData.name,
    frame: packPlaneAxes(frame),
  };
}

function planeRefFromFaceHit(hit) {
  const face = featurePlaneFromHit(hit);
  if (face) return planeRefFromMesh(face);
  if (!hit || hit.kind !== "part" || !hit.mesh || !hit.point || !hit.faceNormal) return null;
  const normal = hit.faceNormal.clone().transformDirection(hit.mesh.matrixWorld).normalize();
  const basis = planeBasisFromNormal(normal);
  return {
    kind: "face",
    key: hit.mesh.userData.treeKey,
    partId: hit.mesh.userData.part && hit.mesh.userData.part.id,
    featureId: hit.mesh.userData.featureId || "",
    label: `${hit.mesh.userData.part.name} face`,
    frame: packPlaneAxes({
      origin: hit.point.clone(),
      x: basis.x,
      y: basis.y,
      normal: basis.normal,
    }),
  };
}

function lineRefFromEdge(edge) {
  if (!edge) return null;
  return {
    kind: "edge",
    id: edge.id,
    partId: edge.partId,
    featureId: edge.featureId || "",
    recipe: edge.recipe ? structuredClone(edge.recipe) : null,
    label: edge.label || "Edge",
    a: edge.worldA ? edge.worldA.toArray() : null,
    b: edge.worldB ? edge.worldB.toArray() : null,
  };
}

function lineRefFromSketchLine(sketch, line) {
  return {
    kind: "sketchLine",
    sketchId: sketch.id,
    lineId: line.id,
    label: `${sketch.name} line`,
  };
}

function pickSketchLine(event) {
  if (!event || mode !== "3d") return null;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const host = viewport.getBoundingClientRect();
  let best = null;
  let bestDist = 8;
  for (const sketch of sketches) {
    if (!sketchIsVisible(sketch)) continue;
    for (const line of sketch.lines || []) {
      const segment = sketchLineClientSegment(sketch, line, width, height, host);
      if (!segment) continue;
      const dx = segment[2] - segment[0];
      const dy = segment[3] - segment[1];
      const len2 = dx * dx + dy * dy;
      const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((event.clientX - segment[0]) * dx + (event.clientY - segment[1]) * dy) / len2));
      const dist = Math.hypot(event.clientX - (segment[0] + dx * t), event.clientY - (segment[1] + dy * t));
      if (dist <= bestDist) {
        bestDist = dist;
        best = { sketch, line };
      }
    }
  }
  return best;
}

function pickOriginAxis(event) {
  if (!event || mode !== "3d" || !originGroup.visible) return null;
  let reach = 80;
  const size = datumPlanes[0] ? datumPlanes[0].scale.x / 2.2 : 80;
  if (Number.isFinite(size) && size > 0) reach = size;
  const axes = [
    { axis: "x", a: new THREE.Vector3(-reach, 0, 0), b: new THREE.Vector3(reach, 0, 0), label: "X axis" },
    { axis: "y", a: new THREE.Vector3(0, -reach, 0), b: new THREE.Vector3(0, reach, 0), label: "Y axis" },
    { axis: "z", a: new THREE.Vector3(0, 0, -reach), b: new THREE.Vector3(0, 0, reach), label: "Z axis" },
  ];
  let best = null;
  let bestDist = 10;
  for (const item of axes) {
    const a = screenOfWorld(item.a, event);
    const b = screenOfWorld(item.b, event);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len2 = dx * dx + dy * dy;
    const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((event.clientX - a.x) * dx + (event.clientY - a.y) * dy) / len2));
    const dist = Math.hypot(event.clientX - (a.x + dx * t), event.clientY - (a.y + dy * t));
    if (dist <= bestDist) {
      bestDist = dist;
      best = { kind: "axis", axis: item.axis, label: item.label };
    }
  }
  return best;
}

function pickPlaneEdge(event) {
  if (!event || mode !== "3d") return null;
  let bestEdge = null;
  let bestEdgeDist = 8;
  for (const edge of topology.edges.values()) {
    if (edge.curve) continue;
    const mesh = meshes.find((entry) => entry.userData.part && entry.userData.part.id === edge.partId);
    if (mesh && !mesh.visible) continue;
    const samples = edge.worldSamples && edge.worldSamples.length > 1 ? edge.worldSamples : [edge.worldA, edge.worldB];
    for (let i = 0; i < samples.length - 1; i++) {
      const a = screenOfWorld(samples[i], event);
      const b = screenOfWorld(samples[i + 1], event);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len2 = dx * dx + dy * dy;
      const t = len2 < 1e-8 ? 0 : Math.max(0, Math.min(1, ((event.clientX - a.x) * dx + (event.clientY - a.y) * dy) / len2));
      const dist = Math.hypot(event.clientX - (a.x + dx * t), event.clientY - (a.y + dy * t));
      if (dist <= bestEdgeDist) {
        bestEdgeDist = dist;
        bestEdge = edge;
      }
    }
  }
  return bestEdge;
}

function pickPlaneLine(event) {
  const sketchHit = pickSketchLine(event);
  const edge = pickPlaneEdge(event);
  const axis = pickOriginAxis(event);
  if (edge) return lineRefFromEdge(edge);
  if (sketchHit) return lineRefFromSketchLine(sketchHit.sketch, sketchHit.line);
  return axis;
}

function pickPlanePoint(event) {
  const solid = pickTopology(event);
  if (solid && solid.kind === "vertex") {
    return {
      kind: "solidVertex",
      id: solid.item.id,
      point: solid.item.world.toArray(),
      label: solid.item.label || "Vertex",
    };
  }
  const sketchPoints = [];
  for (const sketch of sketches) {
    if (!sketchIsVisible(sketch)) continue;
    for (const point of sketch.points || []) {
      if (!point || !point.at) continue;
      const world = new THREE.Vector3();
      splineWorldAt(sketch.plane, point.at[0], point.at[1], world);
      const frame = planeFrame(sketch.plane);
      world.addScaledVector(frame.normal, -0.9);
      sketchPoints.push({
        world,
        target: {
          kind: "point",
          sketchId: sketch.id,
          pointId: point.id,
          point: world.toArray(),
          label: `${sketch.name} point`,
        },
      });
    }
  }
  const sketchHit = nearestScreenPoint(event, sketchPoints, VERTEX_PICK_PX);
  if (sketchHit) return sketchHit.target;
  if (originNearPointer(event)) {
    return { kind: "origin", key: ORIGIN_KEY, point: [0, 0, 0], label: "Origin" };
  }
  return null;
}

function pickPlaneSessionPlane(event) {
  const hit = pickHit(event, { images: false, planes: true });
  if (hit && hit.kind === "plane") {
    if (hit.mesh.userData.preview) return null;
    if (planeSession && planeSession.featureId && hit.mesh.userData.planeFeatureId === planeSession.featureId) return null;
    return planeRefFromMesh(hit.mesh);
  }
  return hit && hit.kind === "part" ? planeRefFromFaceHit(hit) : null;
}

function samePlaneRef(a, b) {
  if (!a || !b) return false;
  if (a.axis && b.axis && a.axis === b.axis) return true;
  if (a.kind === "face" && b.kind === "face" && a.partId && a.partId === b.partId && a.frame && b.frame) {
    const fa = readPlaneAxes(a.frame);
    const fb = readPlaneAxes(b.frame);
    return !!(fa && fb && fa.normal.dot(fb.normal) > 0.999 && Math.abs(fa.origin.clone().sub(fb.origin).dot(fa.normal)) < 0.2);
  }
  return false;
}

function takePlaneSessionTreePick(node) {
  if (!planeSession || !node) return false;
  const method = planeMethodSelect && PLANE_METHODS.has(planeMethodSelect.value) ? planeMethodSelect.value : "offset";
  if (node.dataset.kind === "origin" && (method === "planePoint" || method === "pointNormal")) {
    planeSession.pointRef = { kind: "origin", key: ORIGIN_KEY, point: [0, 0, 0], label: "Origin" };
    syncPlanePrompt();
    return true;
  }
  let plane = null;
  if (node.dataset.kind === "plane") plane = planeMeshByAxis(node.dataset.axis);
  if (node.dataset.kind === "feature") {
    const feature = featureById(node.dataset.partId);
    if (isPlaneFeature(feature)) plane = planeMeshByAxis(constructionPlaneAxis(feature.id));
  }
  if (!plane) return false;
  if (planeSession.featureId && plane.userData.planeFeatureId === planeSession.featureId) return true;
  const ref = planeRefFromMesh(plane);
  if (method === "mid") {
    if (!planeSession.planeRef || samePlaneRef(planeSession.planeRef, ref)) {
      planeSession.planeRef = ref;
      if (samePlaneRef(planeSession.planeRefB, ref)) planeSession.planeRefB = null;
    } else {
      planeSession.planeRefB = ref;
    }
    syncPlanePrompt();
    return true;
  }
  if (method === "offset" || method === "angle" || method === "planePoint") {
    planeSession.planeRef = ref;
    syncPlanePrompt();
    return true;
  }
  return false;
}

function pickPlaneSession(event) {
  if (!planeSession) return;
  const method = planeMethodSelect && PLANE_METHODS.has(planeMethodSelect.value) ? planeMethodSelect.value : "offset";
  if (method === "pointNormal") {
    const line = pickPlaneLine(event);
    const point = pickPlanePoint(event);
    if (planeSession.pointRef && line) {
      planeSession.lineRef = line;
      syncPlanePrompt();
      return;
    }
    if (planeSession.lineRef && point) {
      planeSession.pointRef = point;
      syncPlanePrompt();
      return;
    }
    if (point) {
      planeSession.pointRef = point;
      syncPlanePrompt();
      return;
    }
    if (line) {
      planeSession.lineRef = line;
      syncPlanePrompt();
    }
    return;
  }
  if (method === "planePoint") {
    const point = pickPlanePoint(event);
    if (point) {
      planeSession.pointRef = point;
      syncPlanePrompt();
      return;
    }
    const plane = pickPlaneSessionPlane(event);
    if (plane) {
      planeSession.planeRef = plane;
      syncPlanePrompt();
    }
    return;
  }
  if (method === "angle") {
    const line = pickPlaneLine(event);
    if (line) {
      planeSession.lineRef = line;
      syncPlanePrompt();
      return;
    }
    const plane = pickPlaneSessionPlane(event);
    if (plane) {
      planeSession.planeRef = plane;
      syncPlanePrompt();
    }
    return;
  }
  if (method === "mid") {
    const plane = pickPlaneSessionPlane(event);
    if (!plane) return;
    if (!planeSession.planeRef || samePlaneRef(planeSession.planeRef, plane)) {
      planeSession.planeRef = plane;
      if (samePlaneRef(planeSession.planeRefB, plane)) planeSession.planeRefB = null;
    } else {
      planeSession.planeRefB = plane;
    }
    syncPlanePrompt();
    return;
  }
  const plane = pickPlaneSessionPlane(event);
  if (plane) {
    planeSession.planeRef = plane;
    syncPlanePrompt();
  }
}

function bindPlanePrompt() {
  if (!planePrompt) return;
  planePrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    commitPlane();
  });
  const cancel = document.getElementById("plane-cancel");
  if (cancel) cancel.addEventListener("click", () => cancelPlane());
  if (planeMethodSelect) planeMethodSelect.addEventListener("change", () => {
    if (!planeSession) return;
    planeSession.planeRef = planeSession.planeRef;
    syncPlanePrompt();
  });
  if (planeOffsetInput) {
    planeOffsetInput.addEventListener("input", () => syncPlanePrompt());
    planeOffsetInput.addEventListener("change", async () => {
      await settleMeasureInput(planeOffsetInput, PLANE_OFFSET_MEASURE);
      syncPlanePrompt();
    });
  }
  if (planeOffsetReverseInput) planeOffsetReverseInput.addEventListener("change", () => syncPlanePrompt());
  if (planeAngleInput) {
    planeAngleInput.addEventListener("input", () => syncPlanePrompt());
    planeAngleInput.addEventListener("change", async () => {
      await settleMeasureInput(planeAngleInput, PLANE_ANGLE_MEASURE);
      syncPlanePrompt();
    });
  }
  if (planeAngleReverseInput) planeAngleReverseInput.addEventListener("change", () => syncPlanePrompt());
}

bindPlanePrompt();

function bindVariablePrompt() {
  if (!variablePrompt) return;
  variablePrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    submitVariablePrompt();
  });
  const cancel = document.getElementById("variable-cancel");
  if (cancel) cancel.addEventListener("click", () => closeVariablePrompt());
}

bindVariablePrompt();

function togglePlane() {
  if (planeSession) {
    cancelPlane();
    return;
  }
  beginPlane();
}

if (planeButton) {
  planeButton.addEventListener("click", () => {
    closeMenu();
    togglePlane();
  });
}

function pushUnique(list, id) {
  if (id && !list.includes(id)) list.push(id);
}

// An image selection also keeps its sketch current. A box selection can hold
// one image and a different sketch. Either pair is enough to export.
function tilePairFromSelection() {
  const imageIds = [];
  const sketchIds = [];
  for (const item of objectSelection) {
    if (item.kind === "image") pushUnique(imageIds, item.key);
    else if (item.kind === "sketch") pushUnique(sketchIds, item.key);
  }
  if (selectedImage) pushUnique(imageIds, selectedImage.userData.id);
  if (selectedSketch) pushUnique(sketchIds, selectedSketch.id);
  if (imageIds.length !== 1 || sketchIds.length !== 1) return null;
  const mesh = imageMeshes.find((item) => item.userData.id === imageIds[0]) || null;
  const sketch = sketches.find((item) => item.id === sketchIds[0]) || null;
  const image = mesh && imageRecordOf(mesh);
  if (!mesh || !image || image.retained || !image.dataUrl || !sketch) return null;
  return { mesh, image, sketch };
}

function tilePlaneNote(mesh, sketch) {
  const host = mesh && sketchOfImage(mesh);
  if (!mesh || !sketch) return "Choose an image and a sketch.";
  if (!host || host.plane !== sketch.plane) return "The image and the sketch need to be on the same plane.";
  return "";
}

function hidePdfPrompt() {
  if (!pdfPrompt) return;
  pdfPrompt.hidden = true;
  if (pdfNote) {
    pdfNote.hidden = true;
    pdfNote.textContent = "";
  }
}

function syncPdfPrompt() {
  if (!pdfImageSelect || !pdfSketchSelect || !pdfNote || !pdfGoButton) return;
  const mesh = imageMeshes.find((item) => item.userData.id === pdfImageSelect.value) || null;
  const sketch = sketches.find((item) => item.id === pdfSketchSelect.value) || null;
  const message = tilePlaneNote(mesh, sketch);
  pdfNote.hidden = !message;
  pdfNote.textContent = message;
  pdfGoButton.disabled = !!message || pdfBusy;
}

function fillPdfPrompt() {
  if (!pdfImageSelect || !pdfSketchSelect) return;
  pdfImageSelect.replaceChildren();
  const images = imageMeshes.filter((mesh) => mesh.userData.dataUrl);
  const imagePlaceholder = document.createElement("option");
  imagePlaceholder.value = "";
  imagePlaceholder.textContent = images.length ? "Choose an image" : "No image";
  pdfImageSelect.append(imagePlaceholder);
  for (const mesh of images) {
    const option = document.createElement("option");
    option.value = mesh.userData.id;
    const host = sketchOfImage(mesh);
    const where = host ? (host.name || planeDisplayName(host.plane)) : "";
    option.textContent = where ? `${mesh.userData.name || "image"} · ${where}` : (mesh.userData.name || "image");
    pdfImageSelect.append(option);
  }
  pdfSketchSelect.replaceChildren();
  const sketchPlaceholder = document.createElement("option");
  sketchPlaceholder.value = "";
  sketchPlaceholder.textContent = sketches.length ? "Choose a sketch" : "No sketch";
  pdfSketchSelect.append(sketchPlaceholder);
  for (const sketch of sketches) {
    const option = document.createElement("option");
    option.value = sketch.id;
    const name = sketch.name || "sketch";
    const plane = planeDisplayName(sketch.plane);
    option.textContent = plane ? `${name} · ${plane}` : name;
    pdfSketchSelect.append(option);
  }
  const pair = tilePairFromSelection();
  if (pair) {
    pdfImageSelect.value = pair.image.id;
    pdfSketchSelect.value = pair.sketch.id;
  } else if (selectedImage) {
    pdfImageSelect.value = selectedImage.userData.id;
    const host = sketchOfImage(selectedImage);
    if (host) pdfSketchSelect.value = host.id;
  } else if (selectedSketch) {
    pdfSketchSelect.value = selectedSketch.id;
    const onPlane = imageMeshes.find((mesh) => {
      const host = sketchOfImage(mesh);
      return host && host.plane === selectedSketch.plane && mesh.userData.dataUrl;
    });
    if (onPlane) pdfImageSelect.value = onPlane.userData.id;
  }
  syncPdfPrompt();
}

function showPdfPrompt() {
  closeMenu();
  fillPdfPrompt();
  pdfPrompt.hidden = false;
  const focus = pdfImageSelect && pdfImageSelect.value ? pdfSketchSelect : pdfImageSelect;
  if (focus) focus.focus();
}

function tilePdfName(image) {
  const raw = String(image.name || "tiles").replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim() || "tiles";
  return `${raw}-tiles.pdf`;
}

async function savePdfBlob(blob, filename) {
  try {
    if (typeof window.showSaveFilePicker === "function") {
      const handle = await window.showSaveFilePicker({
        suggestedName: filename,
        types: [{
          description: "PDF document",
          accept: { "application/pdf": [".pdf"] },
        }],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    }
  } catch (error) {
    if (error && error.name === "AbortError") return false;
    console.error(error);
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return true;
}

async function exportTilePdf(image, sketch) {
  if (pdfBusy) return;
  const mesh = imageMeshes.find((item) => item.userData.id === image.id) || null;
  const note = tilePlaneNote(mesh, sketch);
  if (note) {
    status.textContent = note;
    if (pdfPrompt && !pdfPrompt.hidden) syncPdfPrompt();
    return;
  }
  const loops = sketchClosedLoops(sketch);
  if (!loops.length) {
    status.textContent = "That sketch has no closed loops.";
    if (pdfNote && pdfPrompt && !pdfPrompt.hidden) {
      pdfNote.hidden = false;
      pdfNote.textContent = "That sketch has no closed loops.";
    }
    return;
  }
  pdfBusy = true;
  if (pdfGoButton) pdfGoButton.disabled = true;
  status.textContent = loops.length === 1 ? "Making 1 page…" : `Making ${loops.length} pages…`;
  try {
    const element = await loadImageElement(image.dataUrl);
    const pages = [];
    for (const loop of loops) {
      const painted = paintImageTile(image, element, loop);
      if (!painted) continue;
      const jpeg = await canvasToJpeg(painted.canvas);
      pages.push({
        jpeg,
        widthPx: painted.widthPx,
        heightPx: painted.heightPx,
        widthMm: painted.bounds.width,
        heightMm: painted.bounds.height,
      });
    }
    if (!pages.length) {
      status.textContent = "That sketch has no closed loops.";
      return;
    }
    const saved = await savePdfBlob(buildJpegPdf(pages), tilePdfName(image));
    if (!saved) {
      if (status.textContent.startsWith("Making")) status.textContent = "";
      return;
    }
    hidePdfPrompt();
    status.textContent = pages.length === 1 ? "Exported 1 page." : `Exported ${pages.length} pages.`;
  } catch (error) {
    console.error(error);
    status.textContent = "Could not export the PDF.";
  } finally {
    pdfBusy = false;
    if (pdfPrompt && !pdfPrompt.hidden) syncPdfPrompt();
  }
}

function requestTilePdf() {
  closeMenu();
  if (pdfBusy) return;
  const pair = tilePairFromSelection();
  if (!pair || tilePlaneNote(pair.mesh, pair.sketch)) {
    showPdfPrompt();
    return;
  }
  hidePdfPrompt();
  exportTilePdf(pair.image, pair.sketch);
}

if (exportPdfButton) {
  exportPdfButton.addEventListener("click", () => {
    requestTilePdf();
  });
}
if (pdfPrompt) {
  pdfPrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    if (pdfBusy) return;
    const mesh = imageMeshes.find((item) => item.userData.id === pdfImageSelect.value) || null;
    const sketch = sketches.find((item) => item.id === pdfSketchSelect.value) || null;
    const image = mesh && imageRecordOf(mesh);
    if (!image || !sketch) {
      syncPdfPrompt();
      return;
    }
    exportTilePdf(image, sketch);
  });
  pdfImageSelect.addEventListener("change", syncPdfPrompt);
  pdfSketchSelect.addEventListener("change", syncPdfPrompt);
}
document.getElementById("pdf-cancel").addEventListener("click", () => {
  hidePdfPrompt();
});

window.talkingHead = {
  open(path) {
    return openWorkspaceProject(path);
  },
  save(path) {
    const target = path || projectPath;
    if (!target) return Promise.resolve({ ok: false, error: "No project path" });
    return saveWorkspaceProject(target);
  },
  get path() {
    return projectPath;
  },
  github: {
    get source() {
      return githubSource ? { ...githubSource } : null;
    },
    async signIn(token) {
      try {
        const login = await githubWhoami(String(token || "").trim());
        setGithubToken(token);
        return { ok: true, login };
      } catch (error) {
        return { ok: false, error: error.message };
      }
    },
    async open({ owner, repo, path, branch }) {
      try {
        const ref = branch || (await getGithubRepo(owner, repo)).branch;
        return await openGithubFile({ owner, repo, path, branch: ref });
      } catch (error) {
        return { ok: false, error: githubFailure(error) };
      }
    },
    save() {
      return saveGithubProject();
    },
    saveAs({ owner, repo, path, branch }) {
      return saveGithubProjectAs({ owner, repo, path, branch });
    },
  },
  undo() {
    undoHistory();
  },
  redo() {
    redoHistory();
  },
  topology() {
    return topologySummary();
  },
};

function setBooleanNote(text) {
  if (!booleanNote) return;
  booleanNote.hidden = !text;
  booleanNote.textContent = text || "";
}

function partDisplayName(id) {
  const mesh = meshByPartId(id);
  if (mesh && mesh.userData.part && mesh.userData.part.name) return mesh.userData.part.name;
  const listed = (partsDocument.parts || []).find((part) => part && part.id === id);
  if (listed && listed.name) return listed.name;
  return id || "Part";
}

function selectedBooleanOperation() {
  return booleanOperationSelect && BOOLEAN_OPERATIONS.has(booleanOperationSelect.value)
    ? booleanOperationSelect.value
    : "subtract";
}

function currentBooleanDraft() {
  if (!booleanSession) return null;
  const operation = selectedBooleanOperation();
  return {
    id: booleanSession.featureId || "preview",
    name: booleanSession.name,
    type: "boolean",
    operation,
    toolIds: booleanSession.toolIds.slice(),
    targetIds: operation === "add" ? [] : booleanSession.targetIds.slice(),
    keepTools: !booleanKeepToolsInput || booleanKeepToolsInput.checked,
  };
}

function fillBooleanPickList(host, ids, pick) {
  if (!host) return;
  host.replaceChildren();
  if (!ids.length) {
    const empty = document.createElement("span");
    empty.className = "empty";
    empty.textContent = "Empty";
    host.append(empty);
    return;
  }
  for (const id of ids) {
    const item = document.createElement("div");
    item.className = "bin-item";
    const name = document.createElement("span");
    name.textContent = partDisplayName(id);
    name.title = name.textContent;
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "×";
    remove.title = "Remove";
    remove.setAttribute("aria-label", `Remove ${name.textContent}`);
    remove.addEventListener("click", () => {
      if (!booleanSession) return;
      const list = pick === "tools" ? booleanSession.toolIds : booleanSession.targetIds;
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1);
      booleanSession.pick = pick;
      syncBooleanPrompt();
      host.focus({ preventScroll: true });
    });
    item.append(name, remove);
    host.append(item);
  }
}

function paintBooleanBins() {
  const pick = booleanSession && booleanSession.pick === "targets" ? "targets" : "tools";
  if (booleanToolsList) booleanToolsList.classList.toggle("active", pick === "tools");
  if (booleanTargetsList) booleanTargetsList.classList.toggle("active", pick === "targets");
}

function setBooleanPick(pick) {
  if (!booleanSession) return;
  booleanSession.pick = pick === "targets" && selectedBooleanOperation() !== "add" ? "targets" : "tools";
  paintBooleanBins();
}

function syncBooleanPrompt() {
  if (!booleanSession || !booleanPrompt) return;
  const unite = selectedBooleanOperation() === "add";
  if (unite && booleanSession.targetIds.length) {
    booleanSession.toolIds = [
      ...booleanSession.targetIds,
      ...booleanSession.toolIds.filter((id) => !booleanSession.targetIds.includes(id)),
    ];
    booleanSession.targetIds = [];
  }
  if (unite) booleanSession.pick = "tools";
  if (booleanTargetsField) booleanTargetsField.hidden = unite;
  if (booleanKeepToolsLabel) booleanKeepToolsLabel.hidden = unite;
  paintBooleanBins();
  if (booleanPickNote) {
    booleanPickNote.textContent = unite
      ? "Click parts to add them together."
      : "Click a bin, then click parts to put them in it.";
  }
  fillBooleanPickList(booleanToolsList, booleanSession.toolIds, "tools");
  fillBooleanPickList(booleanTargetsList, booleanSession.targetIds, "targets");
  const draft = currentBooleanDraft();
  const preview = previewBooleanFeature(draft);
  if (preview.error) {
    clearExtrudePreview();
    setBooleanNote(preview.error);
    if (booleanGoButton) booleanGoButton.disabled = true;
  } else {
    setBooleanNote("");
    if (booleanGoButton) booleanGoButton.disabled = false;
  }
  paintObjectSelection();
}

function hideBooleanPrompt() {
  if (booleanPrompt) booleanPrompt.hidden = true;
  booleanSession = null;
  clearExtrudePreview();
  if (booleanButton) booleanButton.setAttribute("aria-pressed", "false");
}

function cancelBoolean() {
  if (!booleanSession && (!booleanPrompt || booleanPrompt.hidden)) return;
  hideBooleanPrompt();
  if (features.length) rebuildFeatures();
  paintObjectSelection();
}

function selectedPartIds() {
  const ids = [];
  const seen = new Set();
  const add = (id) => {
    if (!id || seen.has(id) || !meshByPartId(id)) return;
    seen.add(id);
    ids.push(id);
  };
  for (const item of objectSelection) {
    if (item.kind === "part") add(item.key);
    if (item.kind === "feature") {
      const feature = featureById(item.key);
      for (const mesh of meshesOfFeature(feature)) add(mesh.userData.treeKey);
    }
  }
  if (selected) add(selected.userData.treeKey);
  if (selectedFeature) {
    for (const mesh of meshesOfFeature(selectedFeature)) add(mesh.userData.treeKey);
  }
  return ids;
}

function beginBoolean() {
  cancelSketchArm();
  cancelExtrude();
  cancelPlane();
  cancelMirror();
  closeMenu();
  if (sketchEditActive()) exitDesignSketchEdit();
  if (mode !== "3d") setMode("3d");
  if (!meshes.length) {
    status.textContent = "Create a solid before using Boolean.";
    return;
  }
  const toolIds = selectedPartIds();
  booleanSession = {
    featureId: "",
    name: nextBooleanName(),
    toolIds,
    targetIds: [],
    pick: "tools",
  };
  if (booleanPromptText) booleanPromptText.textContent = "Boolean parts.";
  if (booleanOperationSelect) booleanOperationSelect.value = "subtract";
  if (booleanKeepToolsInput) booleanKeepToolsInput.checked = true;
  if (booleanPrompt) booleanPrompt.hidden = false;
  if (booleanButton) booleanButton.setAttribute("aria-pressed", "true");
  syncBooleanPrompt();
}

function beginBooleanEdit(feature) {
  if (!isBooleanFeature(feature)) return;
  cancelSketchArm();
  cancelExtrude();
  cancelPlane();
  cancelMirror();
  closeMenu();
  if (mode !== "3d") setMode("3d");
  booleanSession = {
    featureId: feature.id,
    name: feature.name,
    toolIds: (feature.toolIds || []).slice(),
    targetIds: (feature.targetIds || []).slice(),
    pick: "tools",
  };
  if (booleanPromptText) booleanPromptText.textContent = `Edit ${feature.name}.`;
  if (booleanOperationSelect) booleanOperationSelect.value = booleanOperation(feature);
  if (booleanKeepToolsInput) booleanKeepToolsInput.checked = feature.keepTools !== false;
  if (booleanPrompt) booleanPrompt.hidden = false;
  if (booleanButton) booleanButton.setAttribute("aria-pressed", "true");
  rebuildFeatures({ skipId: feature.id });
  selectFeature(feature);
  syncBooleanPrompt();
}

function commitBoolean() {
  if (!booleanSession) return;
  const draft = currentBooleanDraft();
  const preview = previewBooleanFeature(draft);
  if (preview.error) {
    setBooleanNote(preview.error);
    return;
  }
  historyNote();
  let feature = booleanSession.featureId ? featureById(booleanSession.featureId) : null;
  if (!feature) {
    feature = {
      id: newId(),
      name: nextBooleanName(),
      type: "boolean",
      extras: {},
      error: "",
      hidden: false,
      partIds: [],
    };
    features.push(feature);
    rememberDesignItem("feature", feature.id);
  }
  feature.operation = draft.operation;
  feature.toolIds = draft.toolIds.slice();
  feature.targetIds = draft.targetIds.slice();
  feature.keepTools = draft.keepTools;
  hideBooleanPrompt();
  rebuildFeatures();
  rebuildTree();
  selectFeature(feature);
}

function toggleBooleanPart(id) {
  if (!booleanSession || !id || !meshByPartId(id)) return;
  const pickingTools = booleanSession.pick !== "targets";
  const list = pickingTools ? booleanSession.toolIds : booleanSession.targetIds;
  const other = pickingTools ? booleanSession.targetIds : booleanSession.toolIds;
  if (other.includes(id)) {
    setBooleanNote(pickingTools ? "That part is already a target." : "That part is already a tool.");
    return;
  }
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  syncBooleanPrompt();
}

function toggleBooleanFeatureParts(feature) {
  if (!booleanSession || !feature) return;
  const ids = meshesOfFeature(feature).map((mesh) => mesh.userData.treeKey).filter(Boolean);
  if (!ids.length) return;
  const pickingTools = booleanSession.pick !== "targets";
  const list = pickingTools ? booleanSession.toolIds : booleanSession.targetIds;
  const other = pickingTools ? booleanSession.targetIds : booleanSession.toolIds;
  const usable = ids.filter((id) => !other.includes(id));
  if (!usable.length) {
    setBooleanNote(pickingTools ? "Those parts are already targets." : "Those parts are already tools.");
    return;
  }
  const allIn = usable.every((id) => list.includes(id));
  if (allIn) {
    for (const id of usable) {
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1);
    }
  } else {
    for (const id of usable) if (!list.includes(id)) list.push(id);
  }
  syncBooleanPrompt();
}

function pickBooleanSession(event) {
  const hit = pickHit(event, { images: false, planes: false });
  if (hit && hit.kind === "part" && hit.mesh) toggleBooleanPart(hit.mesh.userData.treeKey);
}

function takeBooleanSessionTreePick(node) {
  if (!booleanSession || !node) return false;
  if (node.dataset.kind === "part") {
    toggleBooleanPart(node.dataset.partId);
    return true;
  }
  if (node.dataset.kind === "feature") {
    const feature = featureById(node.dataset.partId);
    if (feature && !isPlaneFeature(feature)) {
      toggleBooleanFeatureParts(feature);
      return true;
    }
  }
  return false;
}

function applyBooleanMarquee(hits, gesture) {
  if (!booleanSession) return;
  const ids = hits.filter((item) => item.kind === "part").map((item) => item.key);
  const pickingTools = booleanSession.pick !== "targets";
  const list = pickingTools ? booleanSession.toolIds : booleanSession.targetIds;
  const other = pickingTools ? booleanSession.targetIds : booleanSession.toolIds;
  if (gesture === "replace") list.length = 0;
  if (gesture === "remove") {
    for (const id of ids) {
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1);
    }
  } else {
    for (const id of ids) {
      if (!other.includes(id) && !list.includes(id)) list.push(id);
    }
  }
  syncBooleanPrompt();
}

function bindBooleanPrompt() {
  if (!booleanPrompt) return;
  booleanPrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    commitBoolean();
  });
  const cancel = document.getElementById("boolean-cancel");
  if (cancel) cancel.addEventListener("click", () => cancelBoolean());
  if (booleanOperationSelect) booleanOperationSelect.addEventListener("change", () => syncBooleanPrompt());
  if (booleanKeepToolsInput) booleanKeepToolsInput.addEventListener("change", () => syncBooleanPrompt());
  for (const [host, pick] of [[booleanToolsList, "tools"], [booleanTargetsList, "targets"]]) {
    if (!host) continue;
    host.addEventListener("click", () => setBooleanPick(pick));
    host.addEventListener("focusin", () => setBooleanPick(pick));
  }
}

bindBooleanPrompt();

function toggleBoolean() {
  if (booleanSession) {
    cancelBoolean();
    return;
  }
  beginBoolean();
}

if (booleanButton) {
  booleanButton.addEventListener("click", () => {
    closeMenu();
    toggleBoolean();
  });
}

function setMirrorNote(text) {
  if (!mirrorNote) return;
  mirrorNote.hidden = !text;
  mirrorNote.textContent = text || "";
}

function currentMirrorDraft() {
  if (!mirrorSession) return null;
  return {
    id: mirrorSession.featureId || "preview",
    name: mirrorSession.name,
    type: "mirror",
    sourceIds: mirrorSession.sourceIds.slice(),
    planeRef: mirrorSession.planeRef,
    unite: !!(mirrorUniteInput && mirrorUniteInput.checked),
  };
}

function fillMirrorPartList() {
  if (!mirrorPartsList || !mirrorSession) return;
  mirrorPartsList.replaceChildren();
  if (!mirrorSession.sourceIds.length) {
    mirrorPartsList.textContent = "None";
    return;
  }
  for (const id of mirrorSession.sourceIds) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = partDisplayName(id);
    button.title = "Remove";
    button.addEventListener("click", () => {
      if (!mirrorSession) return;
      const index = mirrorSession.sourceIds.indexOf(id);
      if (index >= 0) mirrorSession.sourceIds.splice(index, 1);
      syncMirrorPrompt();
    });
    mirrorPartsList.append(button);
  }
}

function paintMirrorPlanePreview(draft) {
  clearPlanePreview();
  const frame = draft && draft.planeRef ? resolvePlaneRef(draft.planeRef) : null;
  if (frame) {
    planePreview = makeConstructionPlaneMesh({
      id: "cplane:preview",
      name: "Mirror plane",
      origin: frame.origin,
      x: frame.x,
      y: frame.y,
      normal: frame.normal,
      preview: true,
      color: "#e0b15a",
    });
    planePreview.raycast = () => {};
    fitDatumPlanes();
  }
  paintPlanes();
}

function syncMirrorPrompt() {
  if (!mirrorSession || !mirrorPrompt) return;
  const pick = mirrorSession.pick === "plane" ? "plane" : "parts";
  if (mirrorPickPartsButton) mirrorPickPartsButton.setAttribute("aria-pressed", pick === "parts" ? "true" : "false");
  if (mirrorPickPlaneButton) mirrorPickPlaneButton.setAttribute("aria-pressed", pick === "plane" ? "true" : "false");
  if (mirrorPickNote) {
    mirrorPickNote.textContent = pick === "parts"
      ? "Click parts to mirror them. Click a name to remove it."
      : "Click a face or a plane in the view, or a plane in the tree, to mirror across.";
  }
  fillMirrorPartList();
  if (mirrorPlaneText) {
    mirrorPlaneText.textContent = mirrorSession.planeRef ? (mirrorSession.planeRef.label || "Plane") : "None";
  }
  const draft = currentMirrorDraft();
  paintMirrorPlanePreview(draft);
  const preview = previewMirrorFeature(draft);
  if (preview.error) {
    clearExtrudePreview();
    setMirrorNote(preview.error);
    if (mirrorGoButton) mirrorGoButton.disabled = true;
  } else {
    setMirrorNote("");
    if (mirrorGoButton) mirrorGoButton.disabled = false;
  }
  paintObjectSelection();
}

function hideMirrorPrompt() {
  if (mirrorPrompt) mirrorPrompt.hidden = true;
  mirrorSession = null;
  clearExtrudePreview();
  clearPlanePreview();
  paintPlanes();
  if (mirrorButton) mirrorButton.setAttribute("aria-pressed", "false");
}

function cancelMirror() {
  if (!mirrorSession && (!mirrorPrompt || mirrorPrompt.hidden)) return;
  hideMirrorPrompt();
  if (features.length) rebuildFeatures();
  paintObjectSelection();
}

function beginMirror() {
  cancelSketchArm();
  cancelExtrude();
  cancelPlane();
  cancelBoolean();
  closeMenu();
  if (sketchEditActive()) exitDesignSketchEdit();
  if (mode !== "3d") setMode("3d");
  if (!meshes.length) {
    status.textContent = "Create a solid before using Mirror.";
    return;
  }
  const sourceIds = selectedPartIds();
  const planeRef = selectedPlane && !selectedPlane.userData.preview ? planeRefFromMesh(selectedPlane) : null;
  mirrorSession = {
    featureId: "",
    name: nextMirrorName(),
    sourceIds,
    planeRef,
    pick: sourceIds.length && !planeRef ? "plane" : "parts",
  };
  if (mirrorPromptText) mirrorPromptText.textContent = "Mirror parts.";
  if (mirrorUniteInput) mirrorUniteInput.checked = false;
  if (mirrorPrompt) mirrorPrompt.hidden = false;
  if (mirrorButton) mirrorButton.setAttribute("aria-pressed", "true");
  syncMirrorPrompt();
}

function beginMirrorEdit(feature) {
  if (!isMirrorFeature(feature)) return;
  cancelSketchArm();
  cancelExtrude();
  cancelPlane();
  cancelBoolean();
  closeMenu();
  if (mode !== "3d") setMode("3d");
  mirrorSession = {
    featureId: feature.id,
    name: feature.name,
    sourceIds: (feature.sourceIds || []).slice(),
    planeRef: feature.planeRef ? structuredClone(feature.planeRef) : null,
    pick: "parts",
  };
  if (mirrorPromptText) mirrorPromptText.textContent = `Edit ${feature.name}.`;
  if (mirrorUniteInput) mirrorUniteInput.checked = !!feature.unite;
  if (mirrorPrompt) mirrorPrompt.hidden = false;
  if (mirrorButton) mirrorButton.setAttribute("aria-pressed", "true");
  rebuildFeatures({ skipId: feature.id });
  selectFeature(feature);
  syncMirrorPrompt();
}

function commitMirror() {
  if (!mirrorSession) return;
  const draft = currentMirrorDraft();
  const preview = previewMirrorFeature(draft);
  if (preview.error) {
    setMirrorNote(preview.error);
    return;
  }
  historyNote();
  let feature = mirrorSession.featureId ? featureById(mirrorSession.featureId) : null;
  if (!feature) {
    feature = {
      id: newId(),
      name: nextMirrorName(),
      type: "mirror",
      extras: {},
      error: "",
      hidden: false,
      partIds: [],
    };
    features.push(feature);
    rememberDesignItem("feature", feature.id);
  }
  feature.sourceIds = draft.sourceIds.slice();
  feature.planeRef = draft.planeRef ? structuredClone(draft.planeRef) : null;
  feature.unite = draft.unite;
  hideMirrorPrompt();
  rebuildFeatures();
  rebuildTree();
  selectFeature(feature);
}

function toggleMirrorPart(id) {
  if (!mirrorSession || !id || !meshByPartId(id)) return;
  const list = mirrorSession.sourceIds;
  const index = list.indexOf(id);
  if (index >= 0) list.splice(index, 1);
  else list.push(id);
  syncMirrorPrompt();
}

function toggleMirrorFeatureParts(feature) {
  if (!mirrorSession || !feature) return;
  const ids = meshesOfFeature(feature).map((mesh) => mesh.userData.treeKey).filter(Boolean);
  if (!ids.length) return;
  const list = mirrorSession.sourceIds;
  if (ids.every((id) => list.includes(id))) {
    for (const id of ids) list.splice(list.indexOf(id), 1);
  } else {
    for (const id of ids) if (!list.includes(id)) list.push(id);
  }
  syncMirrorPrompt();
}

function setMirrorPlane(ref) {
  if (!mirrorSession || !ref) return;
  mirrorSession.planeRef = ref;
  mirrorSession.pick = "parts";
  syncMirrorPrompt();
}

function pickMirrorSession(event) {
  if (!mirrorSession) return;
  if (mirrorSession.pick === "plane") {
    setMirrorPlane(pickPlaneSessionPlane(event));
    return;
  }
  const hit = pickHit(event, { images: false, planes: false });
  if (hit && hit.kind === "part" && hit.mesh) toggleMirrorPart(hit.mesh.userData.treeKey);
}

function takeMirrorSessionTreePick(node) {
  if (!mirrorSession || !node) return false;
  if (node.dataset.kind === "part") {
    toggleMirrorPart(node.dataset.partId);
    return true;
  }
  if (node.dataset.kind === "plane") {
    setMirrorPlane(planeRefFromMesh(planeMeshByAxis(node.dataset.axis)));
    return true;
  }
  if (node.dataset.kind === "feature") {
    const feature = featureById(node.dataset.partId);
    if (isPlaneFeature(feature)) {
      setMirrorPlane(planeRefFromMesh(planeMeshByAxis(constructionPlaneAxis(feature.id))));
      return true;
    }
    if (feature) {
      toggleMirrorFeatureParts(feature);
      return true;
    }
  }
  return false;
}

function applyMirrorMarquee(hits, gesture) {
  if (!mirrorSession) return;
  const ids = hits.filter((item) => item.kind === "part").map((item) => item.key);
  const list = mirrorSession.sourceIds;
  if (gesture === "replace") list.length = 0;
  if (gesture === "remove") {
    for (const id of ids) {
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1);
    }
  } else {
    for (const id of ids) if (!list.includes(id)) list.push(id);
  }
  syncMirrorPrompt();
}

function bindMirrorPrompt() {
  if (!mirrorPrompt) return;
  mirrorPrompt.addEventListener("submit", (event) => {
    event.preventDefault();
    commitMirror();
  });
  const cancel = document.getElementById("mirror-cancel");
  if (cancel) cancel.addEventListener("click", () => cancelMirror());
  if (mirrorUniteInput) mirrorUniteInput.addEventListener("change", () => syncMirrorPrompt());
  if (mirrorPickPartsButton) {
    mirrorPickPartsButton.addEventListener("click", () => {
      if (!mirrorSession) return;
      mirrorSession.pick = "parts";
      syncMirrorPrompt();
    });
  }
  if (mirrorPickPlaneButton) {
    mirrorPickPlaneButton.addEventListener("click", () => {
      if (!mirrorSession) return;
      mirrorSession.pick = "plane";
      syncMirrorPrompt();
    });
  }
}

bindMirrorPrompt();

function toggleMirror() {
  if (mirrorSession) {
    cancelMirror();
    return;
  }
  beginMirror();
}

if (mirrorButton) {
  mirrorButton.addEventListener("click", () => {
    closeMenu();
    toggleMirror();
  });
}

main();
