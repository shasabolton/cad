// Closed loops of a sketch become PDF pages. A loop is a bounded face of the
// line, rectangle, and spline arrangement, so a shared edge belongs to two
// pages. Page content is drawn in sketch millimetres. The image painter is the
// first source; a later one can draw parts on the same pages.

const TILE_ROUND = 10000;
const MIN_TILE_MM = 0.05;
const MIN_TILE_AREA = 0.01;

function cross(ax, ay, bx, by) {
  return ax * by - ay * bx;
}

function weldPoint(point) {
  return [
    Math.round(point[0] * TILE_ROUND) / TILE_ROUND,
    Math.round(point[1] * TILE_ROUND) / TILE_ROUND,
  ];
}

function pointKey(point) {
  const welded = weldPoint(point);
  return `${Math.round(welded[0] * TILE_ROUND)}:${Math.round(welded[1] * TILE_ROUND)}`;
}

// Parameters strictly inside AB where CD meets it, including a T-junction and
// the ends of a collinear overlap. Endpoint-to-endpoint touches are omitted.
function splitParameters(a, b, c, d) {
  const rx = b[0] - a[0];
  const ry = b[1] - a[1];
  const sx = d[0] - c[0];
  const sy = d[1] - c[1];
  const lenR = Math.hypot(rx, ry);
  const lenS = Math.hypot(sx, sy);
  if (lenR < 1e-9 || lenS < 1e-9) return [];
  const rxs = cross(rx, ry, sx, sy);
  const qpx = c[0] - a[0];
  const qpy = c[1] - a[1];
  const qpxr = cross(qpx, qpy, rx, ry);
  const parallel = Math.abs(rxs) <= 1e-9 * lenR * lenS;
  const inside = (t) => t > 1e-8 && t < 1 - 1e-8;
  if (parallel && Math.abs(qpxr) <= 1e-8 * lenR * lenR) {
    const rr = rx * rx + ry * ry;
    const t0 = (qpx * rx + qpy * ry) / rr;
    const t1 = ((d[0] - a[0]) * rx + (d[1] - a[1]) * ry) / rr;
    const splits = [];
    if (inside(t0)) splits.push(t0);
    if (inside(t1)) splits.push(t1);
    return splits;
  }
  if (parallel) return [];
  const t = cross(qpx, qpy, sx, sy) / rxs;
  const u = qpxr / rxs;
  if (!inside(t) || u < -1e-8 || u > 1 + 1e-8) return [];
  return [t];
}

function arrangeSegments(segments) {
  const segs = [];
  for (const segment of segments || []) {
    if (!segment || !segment.a || !segment.b) continue;
    const ax = Number(segment.a[0]);
    const ay = Number(segment.a[1]);
    const bx = Number(segment.b[0]);
    const by = Number(segment.b[1]);
    if (![ax, ay, bx, by].every(Number.isFinite)) continue;
    if (Math.hypot(bx - ax, by - ay) <= 1e-6) continue;
    segs.push({ a: [ax, ay], b: [bx, by] });
  }
  const splits = segs.map(() => [0, 1]);
  for (let i = 0; i < segs.length; i++) {
    for (let j = i + 1; j < segs.length; j++) {
      for (const t of splitParameters(segs[i].a, segs[i].b, segs[j].a, segs[j].b)) splits[i].push(t);
      for (const t of splitParameters(segs[j].a, segs[j].b, segs[i].a, segs[i].b)) splits[j].push(t);
    }
  }
  const pieces = [];
  for (let i = 0; i < segs.length; i++) {
    const marks = splits[i].slice().sort((p, q) => p - q);
    const unique = [];
    for (const t of marks) {
      if (!unique.length || t - unique[unique.length - 1] > 1e-9) unique.push(Math.min(1, Math.max(0, t)));
    }
    const a = segs[i].a;
    const b = segs[i].b;
    for (let k = 0; k < unique.length - 1; k++) {
      const t0 = unique[k];
      const t1 = unique[k + 1];
      if (t1 - t0 <= 1e-9) continue;
      const p = weldPoint([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0]);
      const q = weldPoint([a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1]);
      if (p[0] === q[0] && p[1] === q[1]) continue;
      pieces.push({ a: p, b: q });
    }
  }
  return pieces;
}

function samePoint(a, b) {
  return !!a && !!b && a[0] === b[0] && a[1] === b[1];
}

function cleanLoop(poly) {
  const pts = poly.map((point) => [point[0], point[1]]);
  let guard = 0;
  while (pts.length >= 3 && guard++ < pts.length + 4) {
    let cut = -1;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i + pts.length - 1) % pts.length];
      const next = pts[(i + 1) % pts.length];
      if (samePoint(prev, next) || samePoint(pts[i], next)) {
        cut = i;
        break;
      }
    }
    if (cut < 0) break;
    pts.splice(cut, 1);
  }
  if (pts.length >= 2 && samePoint(pts[0], pts[pts.length - 1])) pts.pop();
  return pts;
}

export function loopBounds(poly) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of poly) {
    if (point[0] < minX) minX = point[0];
    if (point[1] < minY) minY = point[1];
    if (point[0] > maxX) maxX = point[0];
    if (point[1] > maxY) maxY = point[1];
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

function signedArea(poly) {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    area += p[0] * q[1] - q[0] * p[1];
  }
  return area / 2;
}

function sortTileLoops(loops) {
  return loops.slice().sort((a, b) => {
    const ba = loopBounds(a);
    const bb = loopBounds(b);
    const dy = bb.maxY - ba.maxY;
    if (Math.abs(dy) > 0.05) return dy > 0 ? 1 : -1;
    return ba.minX - bb.minX;
  });
}

// Faces are walked with the interior on the left. At each vertex the outgoing
// edges are ordered counter-clockwise, and the walk takes the one before the
// edge it arrived on. That is the next clockwise turn. The unbounded outside
// comes back clockwise and is dropped.
export function closedLoopsFromSegments(segments) {
  const verts = new Map();
  const edges = new Set();
  const vertex = (point) => {
    const key = pointKey(point);
    let found = verts.get(key);
    if (!found) {
      const at = weldPoint(point);
      found = { key, x: at[0], y: at[1], outs: [] };
      verts.set(key, found);
    }
    return found;
  };
  for (const piece of arrangeSegments(segments)) {
    const a = vertex(piece.a);
    const b = vertex(piece.b);
    if (a.key === b.key) continue;
    const edgeKey = a.key < b.key ? `${a.key}|${b.key}` : `${b.key}|${a.key}`;
    if (edges.has(edgeKey)) continue;
    edges.add(edgeKey);
    a.outs.push({ to: b.key, ang: Math.atan2(b.y - a.y, b.x - a.x) });
    b.outs.push({ to: a.key, ang: Math.atan2(a.y - b.y, a.x - b.x) });
  }
  for (const vert of verts.values()) {
    vert.outs.sort((p, q) => p.ang - q.ang || (p.to < q.to ? -1 : p.to > q.to ? 1 : 0));
  }

  const used = new Set();
  const loops = [];
  const limit = edges.size * 2 + 8;
  for (const start of verts.values()) {
    for (const first of start.outs) {
      const startDir = `${start.key}>${first.to}`;
      if (used.has(startDir)) continue;
      const poly = [];
      let fromKey = start.key;
      let toKey = first.to;
      let guard = 0;
      let closed = false;
      while (guard++ < limit) {
        const dir = `${fromKey}>${toKey}`;
        if (used.has(dir)) break;
        used.add(dir);
        const from = verts.get(fromKey);
        poly.push([from.x, from.y]);
        const to = verts.get(toKey);
        const back = to.outs.findIndex((edge) => edge.to === fromKey);
        if (back < 0) break;
        const next = to.outs[(back - 1 + to.outs.length) % to.outs.length];
        fromKey = toKey;
        toKey = next.to;
        if (fromKey === start.key && toKey === first.to) {
          closed = true;
          break;
        }
      }
      if (!closed) continue;
      const cleaned = cleanLoop(poly);
      if (cleaned.length < 3) continue;
      const area = signedArea(cleaned);
      const bounds = loopBounds(cleaned);
      if (area <= MIN_TILE_AREA) continue;
      if (bounds.width < MIN_TILE_MM || bounds.height < MIN_TILE_MM) continue;
      loops.push(cleaned);
    }
  }
  return sortTileLoops(loops);
}

// Canvas transform from image pixels (origin top-left, y down) to a y-down
// page whose origin is the top-left of bounds. scaleX and scaleY are page
// pixels per sketch millimetre.
export function imageDrawTransform(image, imgW, imgH, bounds, scaleX, scaleY = scaleX) {
  const angle = image.angle || 0;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const xSign = image.flipX ? -1 : 1;
  const ySign = image.flipY ? -1 : 1;
  const ax = image.width / imgW;
  const ay = image.height / imgH;
  return {
    a: scaleX * ax * c * xSign,
    b: -scaleY * ax * s * xSign,
    c: scaleX * ay * s * ySign,
    d: scaleY * ay * c * ySign,
    e: scaleX * (
      image.center[0] - bounds.minX
      - (image.width / 2) * c * xSign
      - (image.height / 2) * s * ySign
    ),
    f: scaleY * (
      bounds.maxY - image.center[1]
      + (image.width / 2) * s * xSign
      - (image.height / 2) * c * ySign
    ),
  };
}

export function paintImageTile(image, element, loop) {
  const bounds = loopBounds(loop);
  const imgW = element.naturalWidth || element.width;
  const imgH = element.naturalHeight || element.height;
  if (!(imgW > 0) || !(imgH > 0) || !(image.width > 0) || !(image.height > 0)) return null;
  if (bounds.width < MIN_TILE_MM || bounds.height < MIN_TILE_MM) return null;
  let scale = Math.max(imgW / image.width, imgH / image.height);
  if (!Number.isFinite(scale) || scale <= 0) scale = 300 / 25.4;
  const longest = Math.max(bounds.width, bounds.height) * scale;
  if (longest > 8192) scale *= 8192 / longest;
  const widthPx = Math.max(1, Math.round(bounds.width * scale));
  const heightPx = Math.max(1, Math.round(bounds.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, widthPx, heightPx);
  ctx.save();
  ctx.beginPath();
  loop.forEach((point, index) => {
    const x = (point[0] - bounds.minX) * (widthPx / bounds.width);
    const y = (bounds.maxY - point[1]) * (heightPx / bounds.height);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.closePath();
  ctx.clip();
  const transform = imageDrawTransform(
    image,
    imgW,
    imgH,
    bounds,
    widthPx / bounds.width,
    heightPx / bounds.height
  );
  ctx.setTransform(transform.a, transform.b, transform.c, transform.d, transform.e, transform.f);
  ctx.drawImage(element, 0, 0);
  ctx.restore();
  return { canvas, bounds, widthPx, heightPx };
}

export function canvasToJpeg(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Could not encode a page."));
        return;
      }
      blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject);
    }, "image/jpeg", 0.92);
  });
}

const MM_TO_PT = 72 / 25.4;

export function buildJpegPdf(pages) {
  const enc = new TextEncoder();
  const parts = [];
  let length = 0;
  const add = (data) => {
    const bytes = typeof data === "string" ? enc.encode(data) : data;
    parts.push(bytes);
    length += bytes.length;
  };
  const offsets = [];
  const startObj = (id) => {
    offsets[id] = length;
    add(`${id} 0 obj\n`);
  };
  const endObj = () => add("\nendobj\n");
  add("%PDF-1.4\n");
  const count = pages.length;
  const kids = [];
  for (let i = 0; i < count; i++) kids.push(`${3 + i * 3} 0 R`);
  startObj(1);
  add("<< /Type /Catalog /Pages 2 0 R >>");
  endObj();
  startObj(2);
  add(`<< /Type /Pages /Count ${count} /Kids [${kids.join(" ")}] >>`);
  endObj();
  pages.forEach((page, index) => {
    const pageObj = 3 + index * 3;
    const contentObj = pageObj + 1;
    const imageObj = pageObj + 2;
    const wPt = (page.widthMm * MM_TO_PT).toFixed(4);
    const hPt = (page.heightMm * MM_TO_PT).toFixed(4);
    const stream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
    const streamBytes = enc.encode(stream);
    startObj(pageObj);
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Contents ${contentObj} 0 R /Resources << /XObject << /Im0 ${imageObj} 0 R >> >> >>`);
    endObj();
    startObj(contentObj);
    add(`<< /Length ${streamBytes.length} >>\nstream\n`);
    add(streamBytes);
    add("\nendstream");
    endObj();
    startObj(imageObj);
    add(`<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`);
    add(page.jpeg);
    add("\nendstream");
    endObj();
  });
  const xref = length;
  const size = 3 + count * 3;
  add(`xref\n0 ${size}\n`);
  add("0000000000 65535 f \n");
  for (let id = 1; id < size; id++) {
    add(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  }
  add(`trailer\n<< /Size ${size} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}
