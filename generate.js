// generate.js — "Deny Everything: The Golden Retriever Sofa Cushion Contest"
// Editorial-cartoon style illustration, drawn with pure vector shapes into an
// RGBA pixel buffer, then encoded to PNG with a hand-rolled encoder
// (node:zlib only — no canvas library, no npm dependencies).
// Deterministic: same input always produces byte-identical PNG output.

"use strict";

const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const W = 1024;
const H = 1024;
const OUT = "/output/entry.png";

// ---- Palette (flat colours only) ----
const WALL = [0xf2, 0xf2, 0xf2]; // #F2F2F2 light grey wall
const FLOOR = [0xc2, 0xb2, 0x80]; // #C2B280 warm beige wood floor
const FUR = [0xf4, 0xc0, 0x5f]; // #F4C05F golden retriever fur
const DARK = [0x3b, 0x2e, 0x2a]; // #3B2E2A nose / pupils / mouth lines
const FEATHER = [0xe8, 0xe0, 0xd4]; // #E8E0D4 feather base
const FEATHER_SHADE = [0xd0, 0xc4, 0xb5]; // #D0C4B5 feather shadow
const FABRIC = [0xa5, 0x8f, 0x7d]; // #A58F7D torn cushion fabric remnant

// ---- Deterministic RNG (mulberry32) ----
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Pixel buffer ----
const buf = Buffer.alloc(W * H * 4);

function setPx(x, y, c) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
  buf[i + 3] = 255;
}

function fillRect(x0, y0, x1, y1, c) {
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) {
    for (let x = Math.max(0, x0); x < Math.min(W, x1); x++) setPx(x, y, c);
  }
}

function fillEllipse(cx, cy, rx, ry, c) {
  const x0 = Math.floor(cx - rx);
  const x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry);
  const y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c);
    }
  }
}

function fillCircle(cx, cy, r, c) {
  fillEllipse(cx, cy, r, r, c);
}

// Scanline polygon fill (even-odd).
function fillPolygon(points, c) {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, Math.ceil(maxY)); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        const t = (y - a[1]) / (b[1] - a[1]);
        xs.push(a[0] + t * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.max(0, Math.ceil(xs[k])); x <= Math.min(W - 1, Math.floor(xs[k + 1])); x++) {
        setPx(x, y, c);
      }
    }
  }
}

// Bresenham line with square-ish thickness.
function drawLine(x0, y0, x1, y1, c, thickness) {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  const r = Math.floor(thickness / 2);
  for (;;) {
    for (let oy = -r; oy <= r; oy++) {
      for (let ox = -r; ox <= r; ox++) setPx(x + ox, y + oy, c);
    }
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function strokePolygon(points, c, thickness) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    drawLine(Math.round(a[0]), Math.round(a[1]), Math.round(b[0]), Math.round(b[1]), c, thickness);
  }
}

// Ellipse with a 1px dark outline: draw dark slightly larger, then fill.
function outlinedEllipse(cx, cy, rx, ry, c) {
  fillEllipse(cx, cy, rx + 2, ry + 2, DARK);
  fillEllipse(cx, cy, rx, ry, c);
}

function outlinedCircle(cx, cy, r, c) {
  outlinedEllipse(cx, cy, r, r, c);
}

// ---- Feather: irregular leaf-shaped polygon radiating from the dog ----
function featherPoints(cx, cy, angle, len, wid, rnd) {
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  const px = -sa; // perpendicular
  const py = ca;
  const wob = () => (rnd() - 0.5) * wid * 0.35;
  const local = [
    [0.5, 0], // tip
    [0.28, 0.5],
    [-0.1, 0.42],
    [-0.42, 0.18],
    [-0.5, 0], // base
    [-0.42, -0.18],
    [-0.1, -0.42],
    [0.28, -0.5],
  ];
  return local.map(([u, v]) => {
    const along = u * len;
    const across = v * wid + wob();
    return [cx + ca * along + px * across, cy + sa * along + py * across];
  });
}

function drawFeather(cx, cy, angle, len, wid, rnd, color) {
  const pts = featherPoints(cx, cy, angle, len, wid, rnd);
  fillPolygon(pts, color);
  strokePolygon(pts, DARK, 1);
}

// ---- Scene ----
function draw() {
  // Background wall + wood floor.
  fillRect(0, 0, W, H, WALL);
  fillRect(0, 828, W, H, FLOOR);
  // Floorboard seams.
  drawLine(0, 884, W, 884, [0xa8, 0x98, 0x66], 2);
  drawLine(0, 950, W, 950, [0xa8, 0x98, 0x66], 2);
  drawLine(300, 828, 300, H, [0xa8, 0x98, 0x66], 2);
  drawLine(720, 828, 720, H, [0xa8, 0x98, 0x66], 2);

  const rnd = mulberry32(20261216);
  const DOG_X = 560;
  const DOG_Y = 620;

  // Soft shadow under the dog.
  fillEllipse(DOG_X, 892, 250, 34, FEATHER_SHADE);

  // --- Far feathers: loose halo ring, denser upper-right & lower-left ---
  const farAngles = [];
  for (let i = 0; i < 18; i++) {
    // Bias: extra feathers in upper-right (angle -80..-10 deg) and
    // lower-left (100..170 deg), a few upper-left to balance the halo;
    // screen coords: y grows downwards.
    let a;
    const pick = rnd();
    if (pick < 0.32) a = (-80 + rnd() * 70) * (Math.PI / 180);
    else if (pick < 0.62) a = (100 + rnd() * 70) * (Math.PI / 180);
    else if (pick < 0.78) a = (-170 + rnd() * 70) * (Math.PI / 180);
    else a = rnd() * Math.PI * 2;
    farAngles.push(a);
  }
  for (const a of farAngles) {
    const r = 300 + rnd() * 130;
    const fx = DOG_X + Math.cos(a) * r;
    const fy = DOG_Y + Math.sin(a) * r * 0.85;
    const len = 70 + rnd() * 70;
    const wid = 26 + rnd() * 22;
    const col = rnd() < 0.6 ? FEATHER : FEATHER_SHADE;
    drawFeather(fx, fy, a + (rnd() - 0.5) * 0.9, len, wid, rnd, col);
  }

  // --- Mid feathers ---
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 210 + rnd() * 90;
    const fx = DOG_X + Math.cos(a) * r;
    const fy = DOG_Y + Math.sin(a) * r * 0.85;
    const len = 60 + rnd() * 55;
    const wid = 24 + rnd() * 18;
    const col = rnd() < 0.55 ? FEATHER : FEATHER_SHADE;
    drawFeather(fx, fy, a + (rnd() - 0.5) * 1.1, len, wid, rnd, col);
  }

  // --- Torn cushion fabric remnants near the dog ---
  const remnants = [
    [[430, 800], [500, 770], [540, 830], [470, 860]],
    [[660, 810], [730, 780], [760, 840], [690, 860]],
    [[380, 700], [430, 660], [460, 710], [410, 740]],
  ];
  for (const poly of remnants) {
    fillPolygon(poly, FABRIC);
    strokePolygon(poly, DARK, 1);
  }

  // --- The golden retriever, sitting centre-right, 3/4 view ---
  // Tail sweeping out from behind the body, low on the floor to the left.
  const tail = [
    [430, 830], [350, 845], [295, 815], [285, 765],
    [315, 745], [345, 775], [395, 795], [440, 790],
  ];
  fillPolygon(tail, FUR);
  strokePolygon(tail, DARK, 2);

  // Body: sitting ellipse, slightly narrower than the head is wide.
  outlinedEllipse(DOG_X, 640, 160, 190, FUR);
  // Haunch shading hint: darker fur ellipse on the lower-left body edge.
  fillEllipse(455, 760, 90, 70, FUR);

  // Hind feet.
  outlinedEllipse(470, 845, 48, 26, FUR);
  outlinedEllipse(655, 845, 48, 26, FUR);

  // Front paws tucked at the chest.
  outlinedEllipse(508, 745, 34, 48, FUR);
  outlinedEllipse(612, 745, 34, 48, FUR);
  // Toe lines.
  drawLine(508, 705, 508, 780, DARK, 2);
  drawLine(612, 705, 612, 780, DARK, 2);

  // Head.
  outlinedCircle(585, 375, 128, FUR);
  // Floppy ears, hanging outward.
  const earL = [[492, 300], [438, 385], [468, 478], [516, 425], [528, 330]];
  const earR = [[678, 300], [732, 385], [702, 478], [654, 425], [642, 330]];
  fillPolygon(earL, FUR);
  strokePolygon(earL, DARK, 2);
  fillPolygon(earR, FUR);
  strokePolygon(earR, DARK, 2);

  // Eyes glancing up and to the side — guilty yet innocent.
  // Eye whites (wall colour) with dark pupils shifted up-left.
  fillEllipse(540, 348, 26, 30, WALL);
  fillEllipse(628, 342, 26, 30, WALL);
  fillCircle(531, 338, 13, DARK);
  fillCircle(619, 332, 13, DARK);
  // Tiny feather-coloured highlights in the pupils.
  fillCircle(527, 334, 4, FEATHER);
  fillCircle(615, 328, 4, FEATHER);
  // Raised inner brows = the "who, me?" look.
  drawLine(512, 306, 556, 296, DARK, 3);
  drawLine(600, 294, 644, 304, DARK, 3);

  // Nose + muzzle.
  outlinedEllipse(585, 428, 26, 18, DARK);
  // Mouth: a faint upward curl — the tiniest "I did nothing" smile.
  drawLine(585, 448, 556, 470, DARK, 2);
  drawLine(556, 470, 540, 460, DARK, 2);
  drawLine(585, 448, 614, 470, DARK, 2);
  drawLine(614, 470, 630, 460, DARK, 2);

  // --- Near feathers: bursting over the dog's legs and body edges ---
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 120 + rnd() * 90;
    const fx = DOG_X + Math.cos(a) * r;
    const fy = DOG_Y + Math.sin(a) * r * 0.85;
    const len = 55 + rnd() * 50;
    const wid = 22 + rnd() * 16;
    const col = rnd() < 0.55 ? FEATHER : FEATHER_SHADE;
    drawFeather(fx, fy, a + (rnd() - 0.5) * 1.2, len, wid, rnd, col);
  }
}

// ---- Minimal PNG encoder (RGBA, filter 0, zlib level 9) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}

function encodePNG() {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type 6 = RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const raw = Buffer.alloc(H * (1 + W * 4));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 4)] = 0; // filter: none
    buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Public entry: draw + encode, returns the PNG bytes ----
function generateEntry() {
  buf.fill(0);
  draw();
  return encodePNG();
}

function main() {
  const png = generateEntry();
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, png);
  console.log(`Wrote ${OUT}: ${W}x${H}, ${png.length} bytes`);
}

if (require.main === module) main();

module.exports = { generateEntry, WIDTH: W, HEIGHT: H, OUT_PATH: OUT };
