import { buildJpegPdf, closedLoopsFromSegments, imageDrawTransform, loopBounds } from "./tile-pdf.js";

function rect(x0, y0, x1, y1) {
  return [
    { a: [x0, y0], b: [x1, y0] },
    { a: [x1, y0], b: [x1, y1] },
    { a: [x1, y1], b: [x0, y1] },
    { a: [x0, y1], b: [x0, y0] },
  ];
}

function area(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}

function assert(cond, message) {
  if (!cond) throw new Error(message);
}

const one = closedLoopsFromSegments(rect(0, 0, 10, 4));
assert(one.length === 1, `one rectangle -> ${one.length}`);
assert(Math.abs(area(one[0]) - 40) < 1e-6, `area ${area(one[0])}`);

const shared = closedLoopsFromSegments([
  ...rect(0, 0, 10, 10),
  ...rect(10, 0, 20, 10),
]);
assert(shared.length === 2, `shared edge -> ${shared.length}`);
assert(shared.every((loop) => Math.abs(area(loop) - 100) < 1e-6), "shared areas");
const sharedBounds = shared.map(loopBounds);
assert(sharedBounds[0].minX === 0 && sharedBounds[1].minX === 10, "left then right");

const grid = [];
for (const y of [0, 10, 20]) grid.push({ a: [0, y], b: [20, y] });
for (const x of [0, 10, 20]) grid.push({ a: [x, 0], b: [x, 20] });
const cells = closedLoopsFromSegments(grid);
assert(cells.length === 4, `grid -> ${cells.length}`);
assert(cells.every((loop) => Math.abs(area(loop) - 100) < 1e-6), "grid areas");
const order = cells.map(loopBounds);
assert(order[0].maxY === 20 && order[0].minX === 0, "top left first");
assert(order[1].maxY === 20 && order[1].minX === 10, "top right second");
assert(order[2].maxY === 10 && order[2].minX === 0, "bottom left third");

const split = closedLoopsFromSegments([
  ...rect(0, 0, 20, 10),
  { a: [0, 5], b: [20, 5] },
]);
assert(split.length === 2, `cut rectangle -> ${split.length}`);
assert(split.every((loop) => Math.abs(area(loop) - 100) < 1e-6), "cut areas");

const spur = closedLoopsFromSegments([
  ...rect(0, 0, 10, 10),
  { a: [10, 10], b: [16, 14] },
]);
assert(spur.length === 1, `spur -> ${spur.length}`);
assert(Math.abs(area(spur[0]) - 100) < 1e-6, "spur area");
assert(!spur[0].some((point) => point[0] === 16), "spur point dropped");

const open = closedLoopsFromSegments([
  { a: [0, 0], b: [5, 0] },
  { a: [5, 0], b: [5, 4] },
]);
assert(open.length === 0, "open chain");

const duplicate = closedLoopsFromSegments([...rect(0, 0, 8, 8), ...rect(0, 0, 8, 8)]);
assert(duplicate.length === 1, `duplicate rectangle -> ${duplicate.length}`);

const image = { center: [0, 0], width: 100, height: 50, angle: 0, flipX: false, flipY: false };
const bounds = { minX: 0, maxY: 0 };
const upright = imageDrawTransform(image, 4, 2, bounds, 1);
const map = (t, ix, iy) => [t.a * ix + t.c * iy + t.e, -(t.b * ix + t.d * iy + t.f)];
const topLeft = map(upright, 0, 0);
assert(Math.abs(topLeft[0] + 50) < 1e-6 && Math.abs(topLeft[1] - 25) < 1e-6, `top left ${topLeft}`);
const bottomRight = map(upright, 4, 2);
assert(Math.abs(bottomRight[0] - 50) < 1e-6 && Math.abs(bottomRight[1] + 25) < 1e-6, `bottom right ${bottomRight}`);

const turned = imageDrawTransform({ ...image, angle: Math.PI / 2 }, 4, 2, bounds, 1);
const turnedTopLeft = map(turned, 0, 0);
assert(Math.abs(turnedTopLeft[0] + 25) < 1e-6 && Math.abs(turnedTopLeft[1] + 50) < 1e-6, `turned ${turnedTopLeft}`);

const flipped = imageDrawTransform({ ...image, flipX: true }, 4, 2, bounds, 1);
const flippedTopLeft = map(flipped, 0, 0);
assert(Math.abs(flippedTopLeft[0] - 50) < 1e-6 && Math.abs(flippedTopLeft[1] - 25) < 1e-6, `flipped ${flippedTopLeft}`);

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9, 1, 2, 3]);
const blob = buildJpegPdf([
  { jpeg, widthPx: 4, heightPx: 2, widthMm: 10, heightMm: 5 },
  { jpeg, widthPx: 3, heightPx: 3, widthMm: 8, heightMm: 8 },
]);
const bytes = new Uint8Array(await blob.arrayBuffer());
const text = new TextDecoder("latin1").decode(bytes);
assert(text.startsWith("%PDF-1.4\n"), "header");
assert(text.includes("/Count 2"), "page count");
assert((text.match(/\/Type \/Page\b/g) || []).length === 2, "two pages");
const xrefAt = text.indexOf("\nxref\n") + 1;
const startxref = Number(text.match(/startxref\n(\d+)/)[1]);
assert(startxref === xrefAt, `xref ${startxref} vs ${xrefAt}`);
const body = text.slice(0, xrefAt);
for (const match of text.matchAll(/\n(\d{10}) 00000 n \n/g)) {
  const offset = Number(match[1]);
  assert(body.slice(offset, offset + 6).match(/^\d+ 0 ob/), `object at ${offset} is ${body.slice(offset, offset + 12)}`);
}
assert(text.includes("/Width 4") && text.includes("/Width 3"), "image sizes");
const media = [...text.matchAll(/\/MediaBox \[0 0 ([0-9.]+) ([0-9.]+)\]/g)];
assert(media.length === 2, "media boxes");
const pt = 72 / 25.4;
assert(Math.abs(Number(media[0][1]) - 10 * pt) < 0.001, "page width");
assert(Math.abs(Number(media[0][2]) - 5 * pt) < 0.001, "page height");

console.log("tile pdf checks passed");
