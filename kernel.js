// OpenCascade B-rep kernel. Solids are TopoDS shapes; Three.js meshes are
// tessellations for display, picking, and edges. Units are millimetres.

import { createInstance } from "https://cdn.jsdelivr.net/npm/libcascade@3.1.0/dist/init.single.js";

const CASCADE_CDN = "https://cdn.jsdelivr.net/npm/libcascade@3.1.0/dist/";
const LINEAR_DEFLECTION = 0.08;
const ANGULAR_DEFLECTION = 0.35;
const BOOLEAN_FUZZY_MM = 1e-4;
const MIN_SOLID_VOLUME = 1e-4;

let oc = null;
let loadPromise = null;

function drop(item) {
  if (item && typeof item.delete === "function") {
    try { item.delete(); } catch { /* already released */ }
  }
}

function fail(error) {
  if (oc && error && typeof oc.getExceptionMessage === "function") {
    try {
      const decoded = oc.getExceptionMessage(error);
      if (decoded && decoded[1]) return new Error(decoded[1]);
    } catch { /* not a wasm exception */ }
  }
  return error instanceof Error ? error : new Error(String(error));
}

function requireKernel() {
  if (!oc) throw new Error("The solid kernel is not loaded.");
  return oc;
}

export function kernelReady() {
  return !!oc;
}

export function loadKernel() {
  if (oc) return Promise.resolve(oc);
  if (loadPromise) return loadPromise;
  loadPromise = createInstance({
    locateFile: (file) => CASCADE_CDN + file,
  }).then((instance) => {
    oc = instance;
    return oc;
  }).catch((error) => {
    loadPromise = null;
    throw fail(error);
  });
  return loadPromise;
}

function copyShape(shape) {
  const maker = new oc.BRepBuilderAPI_Copy(shape, true, false);
  const copied = maker.Shape();
  drop(maker);
  return copied;
}

export function cloneShape(shape) {
  requireKernel();
  if (!shape || shape.IsNull()) return null;
  return copyShape(shape);
}

export function deleteShape(shape) {
  drop(shape);
}

function pnt(x, y, z) {
  return new oc.gp_Pnt(x, y, z);
}

function localPoint(uv) {
  return pnt(uv[0], uv[1], 0);
}

function cleanLoopPoints(points) {
  const clean = [];
  for (const point of points || []) {
    if (!point) continue;
    const x = Number(point[0]);
    const y = Number(point[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    const last = clean[clean.length - 1];
    if (last && Math.hypot(x - last[0], y - last[1]) <= 1e-7) continue;
    clean.push([x, y]);
  }
  if (clean.length > 2 && Math.hypot(clean[0][0] - clean[clean.length - 1][0], clean[0][1] - clean[clean.length - 1][1]) <= 1e-7) {
    clean.pop();
  }
  return clean;
}

function makeLineEdge(a, b) {
  const p1 = localPoint(a);
  const p2 = localPoint(b);
  const maker = new oc.BRepBuilderAPI_MakeEdge(p1, p2);
  if (!maker.IsDone()) {
    drop(maker); drop(p1); drop(p2);
    throw new Error("Could not build a sketch line.");
  }
  const edge = maker.Edge();
  drop(maker); drop(p1); drop(p2);
  return edge;
}

function circleAxis(center) {
  const origin = localPoint(center);
  const normal = new oc.gp_Dir(0, 0, 1);
  const xDir = new oc.gp_Dir(1, 0, 0);
  const axis = new oc.gp_Ax2(origin, normal, xDir);
  drop(origin); drop(normal); drop(xDir);
  return axis;
}

function makeCircleEdge(center, radius) {
  const axis = circleAxis(center);
  const circ = new oc.gp_Circ(axis, radius);
  const maker = new oc.BRepBuilderAPI_MakeEdge(circ);
  if (!maker.IsDone()) {
    drop(maker); drop(circ); drop(axis);
    throw new Error("Could not build a sketch circle.");
  }
  const edge = maker.Edge();
  drop(maker); drop(circ); drop(axis);
  return edge;
}

function makeArcEdge(curve) {
  const axis = circleAxis(curve.center);
  const radius = Math.hypot(curve.start[0] - curve.center[0], curve.start[1] - curve.center[1]);
  const circ = new oc.gp_Circ(axis, radius);
  const start = localPoint(curve.start);
  const end = localPoint(curve.end);
  const sense = !curve.clockwise;
  const arcMaker = new oc.GC_MakeArcOfCircle(circ, start, end, sense);
  if (!arcMaker.IsDone()) {
    drop(arcMaker); drop(start); drop(end); drop(circ); drop(axis);
    throw new Error("Could not build a sketch arc.");
  }
  const trimmed = arcMaker.Value();
  const maker = new oc.BRepBuilderAPI_MakeEdge(trimmed);
  if (!maker.IsDone()) {
    drop(maker); drop(trimmed); drop(arcMaker); drop(start); drop(end); drop(circ); drop(axis);
    throw new Error("Could not build a sketch arc.");
  }
  const edge = maker.Edge();
  drop(maker); drop(trimmed); drop(arcMaker); drop(start); drop(end); drop(circ); drop(axis);
  return edge;
}

function edgesFromCurves(curves) {
  const edges = [];
  for (const curve of curves || []) {
    if (!curve) continue;
    if (curve.type === "circle") {
      edges.push(makeCircleEdge(curve.center, curve.radius));
      continue;
    }
    if (curve.type === "arc") {
      edges.push(makeArcEdge(curve));
      continue;
    }
    if (curve.type === "polyline") {
      const points = cleanLoopPoints(curve.points);
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) <= 1e-7) continue;
        edges.push(makeLineEdge(a, b));
      }
      continue;
    }
    if (curve.a && curve.b) edges.push(makeLineEdge(curve.a, curve.b));
  }
  return edges;
}

function edgesFromPoints(points) {
  const clean = cleanLoopPoints(points);
  if (clean.length < 3) return [];
  const edges = [];
  for (let i = 0; i < clean.length; i++) {
    edges.push(makeLineEdge(clean[i], clean[(i + 1) % clean.length]));
  }
  return edges;
}

function wireFromEdges(edges) {
  if (!edges.length) throw new Error("A profile wire is empty.");
  const maker = new oc.BRepBuilderAPI_MakeWire();
  for (const edge of edges) maker.Add(edge);
  if (!maker.IsDone()) {
    drop(maker);
    throw new Error("Could not close a sketch profile.");
  }
  const wire = maker.Wire();
  drop(maker);
  return wire;
}

function reverseWire(wire) {
  return oc.TopoDS.Wire(wire.Reversed());
}

function faceArea(face) {
  const props = new oc.GProp_GProps();
  oc.BRepGProp.SurfaceProperties(face, props, false, false);
  const area = Math.abs(props.Mass());
  drop(props);
  return area;
}

function makePlanarFace(wire) {
  const maker = new oc.BRepBuilderAPI_MakeFace(wire, true);
  if (!maker.IsDone()) {
    drop(maker);
    return null;
  }
  const face = maker.Face();
  drop(maker);
  return face;
}

function addHoleToFace(face, holeWire) {
  const before = faceArea(face);
  const candidates = [holeWire, reverseWire(holeWire)];
  for (const candidate of candidates) {
    const maker = new oc.BRepBuilderAPI_MakeFace(face);
    maker.Add(candidate);
    if (maker.IsDone()) {
      const next = maker.Face();
      const area = faceArea(next);
      drop(maker);
      if (area > 1e-8 && area < before - 1e-6) {
        if (candidate !== holeWire) drop(candidate);
        return next;
      }
      drop(next);
    } else {
      drop(maker);
    }
    if (candidate !== holeWire) drop(candidate);
  }
  return null;
}

function faceFromProfile(outerCurves, holeCurves, outerPoints, holePoints) {
  const outerEdges = outerCurves && outerCurves.length ? edgesFromCurves(outerCurves) : edgesFromPoints(outerPoints);
  const outerWire = wireFromEdges(outerEdges);
  for (const edge of outerEdges) drop(edge);
  let face = makePlanarFace(outerWire);
  drop(outerWire);
  if (!face) throw new Error("Could not make a face from the sketch.");
  const holes = holeCurves && holeCurves.length ? holeCurves : (holePoints || []).map((points) => [{ type: "polyline", points }]);
  for (const hole of holes) {
    const holeEdges = Array.isArray(hole) && hole[0] && hole[0].type
      ? edgesFromCurves(hole)
      : edgesFromPoints(hole);
    if (holeEdges.length < 1) continue;
    const holeWire = wireFromEdges(holeEdges);
    for (const edge of holeEdges) drop(edge);
    const next = addHoleToFace(face, holeWire);
    drop(holeWire);
    if (!next) {
      drop(face);
      throw new Error("Could not cut holes in the sketch face.");
    }
    drop(face);
    face = next;
  }
  return face;
}

function prismFromFace(face, depth) {
  const vec = new oc.gp_Vec(0, 0, depth);
  const maker = new oc.BRepPrimAPI_MakePrism(face, vec, false, true);
  drop(vec);
  if (!maker.IsDone()) {
    drop(maker);
    throw new Error("Could not extrude that profile.");
  }
  const shape = copyShape(maker.Shape());
  drop(maker);
  return shape;
}

function trsfFromMatrixElements(elements) {
  const trsf = new oc.gp_Trsf();
  trsf.SetValues(
    elements[0], elements[4], elements[8], elements[12],
    elements[1], elements[5], elements[9], elements[13],
    elements[2], elements[6], elements[10], elements[14],
  );
  return trsf;
}

export function transformShape(shape, elements) {
  requireKernel();
  const trsf = trsfFromMatrixElements(elements);
  const maker = new oc.BRepBuilderAPI_Transform(shape, trsf, true);
  drop(trsf);
  if (!maker.IsDone()) {
    drop(maker);
    throw new Error("Could not transform that solid.");
  }
  const moved = copyShape(maker.Shape());
  drop(maker);
  return moved;
}

export function translateShape(shape, dx, dy, dz) {
  return transformShape(shape, [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    dx, dy, dz, 1,
  ]);
}

export function mirrorShape(shape, origin, normal, xDir) {
  requireKernel();
  const p = pnt(origin[0], origin[1], origin[2]);
  const n = new oc.gp_Dir(normal[0], normal[1], normal[2]);
  const x = new oc.gp_Dir(xDir[0], xDir[1], xDir[2]);
  const ax = new oc.gp_Ax2(p, n, x);
  const trsf = new oc.gp_Trsf();
  trsf.SetMirror(ax);
  drop(p); drop(n); drop(x); drop(ax);
  const maker = new oc.BRepBuilderAPI_Transform(shape, trsf, true);
  drop(trsf);
  if (!maker.IsDone()) {
    drop(maker);
    throw new Error("Could not mirror that solid.");
  }
  const mirrored = copyShape(maker.Shape());
  drop(maker);
  return mirrored;
}

function unifyShape(shape) {
  const unify = new oc.ShapeUpgrade_UnifySameDomain(shape, true, true, true);
  unify.SetLinearTolerance(BOOLEAN_FUZZY_MM);
  unify.Build();
  const unified = copyShape(unify.Shape());
  drop(unify);
  return unified;
}

function fixShape(shape) {
  const fixer = new oc.ShapeFix_Shape(shape);
  fixer.Perform();
  const fixed = copyShape(fixer.Shape());
  drop(fixer);
  return fixed;
}

function solidsOf(shape) {
  const solids = [];
  const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_SOLID, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while (explorer.More()) {
    solids.push(oc.TopoDS.Solid(explorer.Current()));
    explorer.Next();
  }
  drop(explorer);
  return solids;
}

function shapeVolume(shape) {
  const props = new oc.GProp_GProps();
  oc.BRepGProp.VolumeProperties(shape, props, false, false, false);
  const volume = Math.abs(props.Mass());
  drop(props);
  return volume;
}

export function shapeIsEmpty(shape) {
  requireKernel();
  if (!shape || shape.IsNull()) return true;
  const solids = solidsOf(shape);
  if (!solids.length) return shapeVolume(shape) <= MIN_SOLID_VOLUME;
  return solids.every((solid) => shapeVolume(solid) <= MIN_SOLID_VOLUME);
}

export function shapeSolidCount(shape) {
  requireKernel();
  if (!shape || shape.IsNull()) return 0;
  return solidsOf(shape).filter((solid) => shapeVolume(solid) > MIN_SOLID_VOLUME).length;
}

function keepSubstantialSolids(shape) {
  const solids = solidsOf(shape);
  if (solids.length <= 1) return copyShape(shape);
  const kept = solids.filter((solid) => shapeVolume(solid) > MIN_SOLID_VOLUME);
  if (!kept.length) return copyShape(shape);
  if (kept.length === 1) return copyShape(kept[0]);
  const builder = new oc.TopoDS_Builder();
  const compound = new oc.TopoDS_Compound();
  builder.MakeCompound(compound);
  for (const solid of kept) builder.Add(compound, solid);
  drop(builder);
  return compound;
}

function runBoolean(kind, a, b) {
  const maker = kind === "fuse"
    ? new oc.BRepAlgoAPI_Fuse(a, b)
    : kind === "common"
      ? new oc.BRepAlgoAPI_Common(a, b)
      : new oc.BRepAlgoAPI_Cut(a, b);
  maker.SetFuzzyValue(BOOLEAN_FUZZY_MM);
  maker.Build();
  if (!maker.IsDone() || maker.HasErrors()) {
    drop(maker);
    throw new Error("Could not combine those solids.");
  }
  maker.SimplifyResult(true, true, 1e-4);
  let result = copyShape(maker.Shape());
  drop(maker);
  const unified = unifyShape(result);
  drop(result);
  const fixed = fixShape(unified);
  drop(unified);
  const cleaned = keepSubstantialSolids(fixed);
  drop(fixed);
  return cleaned;
}

export function fuseShapes(shapes) {
  requireKernel();
  const list = (shapes || []).filter((shape) => shape && !shape.IsNull());
  if (!list.length) return null;
  let body = copyShape(list[0]);
  for (let i = 1; i < list.length; i++) {
    const next = runBoolean("fuse", body, list[i]);
    drop(body);
    body = next;
  }
  return body;
}

export function cutShapes(body, tools) {
  requireKernel();
  const list = (tools || []).filter((shape) => shape && !shape.IsNull());
  if (!body || body.IsNull()) throw new Error("Could not combine those solids.");
  if (!list.length) return copyShape(body);
  let tool = fuseShapes(list);
  const result = runBoolean("cut", body, tool);
  drop(tool);
  return result;
}

export function commonShapes(a, b) {
  requireKernel();
  return runBoolean("common", a, b);
}

export function extrudePartShape(part) {
  requireKernel();
  if (!part || !part.plane) throw new Error("Could not build that solid.");
  const loops = part.loops || [];
  const outer = loops.find((loop) => loop.kind === "outer") || loops[0];
  if (!outer) throw new Error("Could not build that solid.");
  const holes = loops.filter((loop) => loop.kind === "hole");
  const curves = part.profileCurves || {};
  const face = faceFromProfile(
    curves.outer,
    curves.holes,
    outer.points,
    holes.map((loop) => loop.points),
  );
  const depth = Number(part.thickness);
  if (!(Math.abs(depth) > 1e-9)) {
    drop(face);
    throw new Error("Enter a depth greater than zero.");
  }
  let local = prismFromFace(face, depth);
  drop(face);
  if (shapeVolume(local) <= MIN_SOLID_VOLUME) {
    drop(local);
    throw new Error("Could not build that solid.");
  }
  const origin = part.plane.origin;
  const x = part.plane.x;
  const y = part.plane.y;
  const normal = part.plane.normal;
  const world = transformShape(local, [
    x[0], x[1], x[2], 0,
    y[0], y[1], y[2], 0,
    normal[0], normal[1], normal[2], 0,
    origin[0], origin[1], origin[2], 1,
  ]);
  drop(local);
  return world;
}

function meshShape(shape) {
  oc.BRepTools.Clean(shape, true);
  const mesher = new oc.BRepMesh_IncrementalMesh(shape, LINEAR_DEFLECTION, false, ANGULAR_DEFLECTION, false);
  drop(mesher);
}

function nodeXYZ(triangulation, location, index) {
  const node = triangulation.Node(index);
  const moved = location.IsIdentity() ? node : node.Transformed(location.Transformation());
  const xyz = [moved.X(), moved.Y(), moved.Z()];
  if (moved !== node) drop(moved);
  drop(node);
  return xyz;
}

export function tessellateShape(shape, inverseElements) {
  requireKernel();
  if (!shape || shape.IsNull()) {
    return { positions: [], normals: [], indices: [], edges: [] };
  }
  meshShape(shape);
  const positions = [];
  const normals = [];
  const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_FACE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while (explorer.More()) {
    const face = oc.TopoDS.Face(explorer.Current());
    const location = new oc.TopLoc_Location();
    const triangulation = oc.BRep_Tool.Triangulation(face, location, 0);
    if (triangulation && triangulation.HasGeometry && triangulation.HasGeometry()) {
      const reversed = face.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED;
      const triangles = triangulation.NbTriangles();
      for (let t = 1; t <= triangles; t++) {
        const triangle = triangulation.Triangle(t);
        let n1 = triangle.Value(1);
        let n2 = triangle.Value(2);
        let n3 = triangle.Value(3);
        drop(triangle);
        if (reversed) {
          const swap = n2;
          n2 = n3;
          n3 = swap;
        }
        let a = nodeXYZ(triangulation, location, n1);
        let b = nodeXYZ(triangulation, location, n2);
        let c = nodeXYZ(triangulation, location, n3);
        if (inverseElements) {
          a = applyInverse(inverseElements, a);
          b = applyInverse(inverseElements, b);
          c = applyInverse(inverseElements, c);
        }
        const ux = b[0] - a[0];
        const uy = b[1] - a[1];
        const uz = b[2] - a[2];
        const vx = c[0] - a[0];
        const vy = c[1] - a[1];
        const vz = c[2] - a[2];
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len; ny /= len; nz /= len;
        positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
        normals.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
      }
    }
    drop(location);
    explorer.Next();
  }
  drop(explorer);
  return {
    positions,
    normals,
    indices: [],
    edges: tessellateEdges(shape, inverseElements),
  };
}

function applyInverse(elements, point) {
  // Inverse of a rigid column-major matrix: R^T (p - t)
  const x = point[0] - elements[12];
  const y = point[1] - elements[13];
  const z = point[2] - elements[14];
  return [
    elements[0] * x + elements[1] * y + elements[2] * z,
    elements[4] * x + elements[5] * y + elements[6] * z,
    elements[8] * x + elements[9] * y + elements[10] * z,
  ];
}

function tessellateEdges(shape, inverseElements) {
  const edges = [];
  const seen = new Set();
  const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_EDGE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while (explorer.More()) {
    const edge = oc.TopoDS.Edge(explorer.Current());
    explorer.Next();
    if (oc.BRep_Tool.Degenerated(edge)) continue;
    const key = edgeKey(edge);
    if (seen.has(key)) continue;
    seen.add(key);
    const samples = sampleEdge(edge);
    for (let i = 0; i < samples.length - 1; i++) {
      let a = samples[i];
      let b = samples[i + 1];
      if (inverseElements) {
        a = applyInverse(inverseElements, a);
        b = applyInverse(inverseElements, b);
      }
      edges.push(a[0], a[1], a[2], b[0], b[1], b[2]);
    }
  }
  drop(explorer);
  return edges;
}

function edgeKey(edge) {
  const vexp = new oc.TopExp_Explorer(edge, oc.TopAbs_ShapeEnum.TopAbs_VERTEX, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  const pts = [];
  while (vexp.More()) {
    const vertex = oc.TopoDS.Vertex(vexp.Current());
    const p = oc.BRep_Tool.Pnt(vertex);
    pts.push(`${p.X().toFixed(5)},${p.Y().toFixed(5)},${p.Z().toFixed(5)}`);
    drop(p);
    vexp.Next();
  }
  drop(vexp);
  pts.sort();
  return pts.join("|");
}

function sampleEdge(edge) {
  const adaptor = new oc.BRepAdaptor_Curve(edge);
  const discret = new oc.GCPnts_TangentialDeflection(adaptor, ANGULAR_DEFLECTION, LINEAR_DEFLECTION);
  const samples = [];
  const count = discret.NbPoints();
  for (let i = 1; i <= count; i++) {
    const p = discret.Value(i);
    samples.push([p.X(), p.Y(), p.Z()]);
    drop(p);
  }
  drop(discret);
  drop(adaptor);
  if (samples.length < 2) {
    const first = adaptor.Value(adaptor.FirstParameter());
    const last = adaptor.Value(adaptor.LastParameter());
    samples.push([first.X(), first.Y(), first.Z()], [last.X(), last.Y(), last.Z()]);
    drop(first); drop(last);
  }
  return samples;
}

export function boundingBox(shape) {
  requireKernel();
  const box = new oc.Bnd_Box();
  oc.BRepBndLib.Add(shape, box, true);
  if (box.IsVoid()) {
    drop(box);
    return null;
  }
  const min = box.CornerMin();
  const max = box.CornerMax();
  const result = {
    min: [min.X(), min.Y(), min.Z()],
    max: [max.X(), max.Y(), max.Z()],
  };
  drop(min); drop(max); drop(box);
  return result;
}

export function boxesOverlap(a, b, gap = 1e-4) {
  if (!a || !b) return false;
  return a.min[0] <= b.max[0] + gap && a.max[0] >= b.min[0] - gap
    && a.min[1] <= b.max[1] + gap && a.max[1] >= b.min[1] - gap
    && a.min[2] <= b.max[2] + gap && a.max[2] >= b.min[2] - gap;
}

const FACE_PLANE_MM = 0.25;
const FACE_NORMAL_DOT = 0.98;
const CURVE_CLOSE_MM = 1e-6;

function isEnum(value, enumeration, name) {
  if (!enumeration) return false;
  const expected = enumeration[name];
  if (value === expected) return true;
  if (value && expected && value.value !== undefined && expected.value !== undefined) {
    return value.value === expected.value;
  }
  return false;
}

function xyzOf(point) {
  const xyz = [point.X(), point.Y(), point.Z()];
  drop(point);
  return xyz;
}

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

function faceOutwardNormal(face) {
  const surf = new oc.BRepAdaptor_Surface(face, true);
  try {
    if (!isEnum(surf.GetType(), oc.GeomAbs_SurfaceType, "GeomAbs_Plane")) return null;
    const plane = surf.Plane();
    const axis = plane.Axis();
    const dir = axis.Direction();
    const loc = plane.Location();
    let normal = [dir.X(), dir.Y(), dir.Z()];
    if (face.Orientation() === oc.TopAbs_Orientation.TopAbs_REVERSED) {
      normal = [-normal[0], -normal[1], -normal[2]];
    }
    const origin = [loc.X(), loc.Y(), loc.Z()];
    drop(loc); drop(dir); drop(axis); drop(plane);
    return { origin, normal };
  } finally {
    drop(surf);
  }
}

function faceMatchesFront(face, point, normal) {
  const plane = faceOutwardNormal(face);
  if (!plane) return false;
  const dot = plane.normal[0] * normal[0] + plane.normal[1] * normal[1] + plane.normal[2] * normal[2];
  if (dot < FACE_NORMAL_DOT) return false;
  const dx = point[0] - plane.origin[0];
  const dy = point[1] - plane.origin[1];
  const dz = point[2] - plane.origin[2];
  return Math.abs(dx * plane.normal[0] + dy * plane.normal[1] + dz * plane.normal[2]) <= FACE_PLANE_MM;
}

function findFrontFace(shape, point, normal) {
  let best = null;
  let bestArea = -1;
  const explorer = new oc.TopExp_Explorer(shape, oc.TopAbs_ShapeEnum.TopAbs_FACE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while (explorer.More()) {
    const face = oc.TopoDS.Face(explorer.Current());
    explorer.Next();
    if (!faceMatchesFront(face, point, normal)) continue;
    const area = faceArea(face);
    if (area > bestArea) {
      best = face;
      bestArea = area;
    }
  }
  drop(explorer);
  return best;
}

function sampleCurvePoints(adaptor, reversed) {
  const discret = new oc.GCPnts_TangentialDeflection(adaptor, ANGULAR_DEFLECTION, LINEAR_DEFLECTION);
  const samples = [];
  const count = discret.NbPoints();
  for (let i = 1; i <= count; i++) samples.push(xyzOf(discret.Value(i)));
  drop(discret);
  if (samples.length < 2) {
    samples.push(xyzOf(adaptor.Value(adaptor.FirstParameter())));
    samples.push(xyzOf(adaptor.Value(adaptor.LastParameter())));
  }
  if (reversed) samples.reverse();
  return samples;
}

function curveFromAdaptor(adaptor, reversed) {
  const first = adaptor.FirstParameter();
  const last = adaptor.LastParameter();
  const startU = reversed ? last : first;
  const endU = reversed ? first : last;
  const midU = (first + last) * 0.5;
  const start = xyzOf(adaptor.Value(startU));
  const end = xyzOf(adaptor.Value(endU));
  const mid = xyzOf(adaptor.Value(midU));
  const closed = adaptor.IsClosed() || dist3(start, end) <= CURVE_CLOSE_MM;
  const type = adaptor.GetType();

  if (isEnum(type, oc.GeomAbs_CurveType, "GeomAbs_Line")) {
    return { type: "line", start, end };
  }

  if (isEnum(type, oc.GeomAbs_CurveType, "GeomAbs_Circle")) {
    const circ = adaptor.Circle();
    const center = xyzOf(circ.Location());
    const radius = circ.Radius();
    const axis = circ.Axis();
    const dir = axis.Direction();
    const normal = [dir.X(), dir.Y(), dir.Z()];
    drop(dir); drop(axis); drop(circ);
    if (closed) return { type: "circle", center, radius, normal, start, mid };
    return { type: "arc", start, end, center, radius, mid };
  }

  if (isEnum(type, oc.GeomAbs_CurveType, "GeomAbs_Ellipse")) {
    const ellipse = adaptor.Ellipse();
    const center = xyzOf(ellipse.Location());
    const major = ellipse.MajorRadius();
    const minor = ellipse.MinorRadius();
    const xAxis = ellipse.XAxis();
    const yAxis = ellipse.YAxis();
    const xDir = xAxis.Direction();
    const yDir = yAxis.Direction();
    const x = [xDir.X(), xDir.Y(), xDir.Z()];
    const y = [yDir.X(), yDir.Y(), yDir.Z()];
    drop(xDir); drop(yDir); drop(xAxis); drop(yAxis); drop(ellipse);
    return {
      type: "ellipse",
      start,
      end: closed ? start : end,
      center,
      major,
      minor,
      x,
      y,
      mid,
      closed,
    };
  }

  return { type: "polyline", points: sampleCurvePoints(adaptor, reversed) };
}

function curveEnds(curve) {
  if (!curve) return null;
  if (curve.type === "polyline") {
    const points = curve.points || [];
    if (points.length < 2) return null;
    return [points[0], points[points.length - 1]];
  }
  if (curve.type === "circle") return [curve.start, curve.start];
  return [curve.start, curve.end];
}

function reverseCurve(curve) {
  if (!curve) return curve;
  if (curve.type === "line" || curve.type === "arc") {
    return { ...curve, start: curve.end, end: curve.start };
  }
  if (curve.type === "ellipse") {
    return { ...curve, start: curve.end, end: curve.start };
  }
  if (curve.type === "polyline") {
    return { ...curve, points: [...(curve.points || [])].reverse() };
  }
  return curve;
}

function chainCurves(curves) {
  if (curves.length < 2) return curves;
  const unused = curves.slice();
  const chained = [unused.shift()];
  while (unused.length) {
    const prev = curveEnds(chained[chained.length - 1]);
    let best = 0;
    let bestDist = Infinity;
    let reverse = false;
    for (let i = 0; i < unused.length; i++) {
      const ends = curveEnds(unused[i]);
      if (!prev || !ends) continue;
      const toStart = dist3(prev[1], ends[0]);
      const toEnd = dist3(prev[1], ends[1]);
      if (toStart < bestDist) {
        bestDist = toStart;
        best = i;
        reverse = false;
      }
      if (toEnd < bestDist) {
        bestDist = toEnd;
        best = i;
        reverse = true;
      }
    }
    let next = unused.splice(best, 1)[0];
    if (reverse) next = reverseCurve(next);
    chained.push(next);
  }
  return chained;
}

function curvesFromWire(wire, face) {
  const curves = [];
  const explorer = new oc.BRepTools_WireExplorer(wire, face);
  while (explorer.More()) {
    const edge = oc.TopoDS.Edge(explorer.Current());
    const orientation = explorer.Orientation();
    explorer.Next();
    if (oc.BRep_Tool.Degenerated(edge)) continue;
    const adaptor = new oc.BRepAdaptor_Curve(edge);
    const reversed = orientation !== edge.Orientation();
    try {
      const curve = curveFromAdaptor(adaptor, reversed);
      if (curve) curves.push(curve);
    } finally {
      drop(adaptor);
    }
  }
  drop(explorer);
  return chainCurves(curves);
}

function wiresOfFace(face) {
  const wires = [];
  const explorer = new oc.TopExp_Explorer(face, oc.TopAbs_ShapeEnum.TopAbs_WIRE, oc.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while (explorer.More()) {
    wires.push(oc.TopoDS.Wire(explorer.Current()));
    explorer.Next();
  }
  drop(explorer);
  const outer = oc.BRepTools.OuterWire(face);
  wires.sort((a, b) => {
    const aOuter = a.IsSame(outer) ? 0 : 1;
    const bOuter = b.IsSame(outer) ? 0 : 1;
    return aOuter - bOuter;
  });
  drop(outer);
  return wires;
}

// Front-face wires of a solid, as analytic curves in the same millimetre
// space as the B-rep. Circles and arcs stay circles and arcs.
export function planarFaceLoops(shape, point, normal) {
  requireKernel();
  if (!shape || shape.IsNull() || !point || !normal) return [];
  const face = findFrontFace(shape, point, normal);
  if (!face) return [];
  const loops = [];
  const wires = wiresOfFace(face);
  wires.forEach((wire, index) => {
    const curves = curvesFromWire(wire, face);
    if (!curves.length) return;
    loops.push({ kind: index === 0 ? "outer" : "hole", curves });
  });
  return loops;
}
