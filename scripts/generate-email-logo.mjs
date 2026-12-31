// Generates public/email-logo.png at build time (pure Node, no dependency).
// Graduation-cap mark in ScholarEarn colours on the site navy, for email
// headers (Gmail does not render SVG in email). Text stays in HTML beside it.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const W = 240; const H = 240;
const px = new Uint8Array(W * H * 4);
const NAVY = [11, 15, 25, 255]; const SKY = [56, 189, 248, 255];
const AMBER = [252, 211, 77, 255]; const WHITE = [248, 250, 252, 255];
const PANEL = [19, 28, 49, 255];

function set(x, y, c) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 4;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3];
}
function fillAll(c) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) set(x, y, c); }
function roundedRect(x0, y0, x1, y1, r, c) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = Math.max(x0 + r - x, 0, x - (x1 - r));
    const dy = Math.max(y0 + r - y, 0, y - (y1 - r));
    if (dx * dx + dy * dy <= r * r) set(x, y, c);
  }
}
function polygon(points, c) {
  const ys = points.map((p) => p[1]);
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i]; const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.round(xs[i]); x <= Math.round(xs[i + 1]); x++) set(x, y, c);
    }
  }
}
function circle(cx, cy, r, c) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) set(x, y, c);
  }
}
function thickLine(x1, y1, x2, y2, w, c) {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= steps; i++) {
    circle(Math.round(x1 + ((x2 - x1) * i) / steps), Math.round(y1 + ((y2 - y1) * i) / steps), w, c);
  }
}

fillAll(NAVY);
roundedRect(8, 8, W - 9, H - 9, 36, PANEL);
// Cap board (diamond), head band, tassel
polygon([[120, 52], [216, 102], [120, 152], [24, 102]], SKY);
polygon([[120, 66], [196, 102], [120, 138], [44, 102]], [14, 116, 180, 255]);
polygon([[74, 128], [166, 128], [166, 168], [120, 188], [74, 168]], WHITE);
thickLine(216, 102, 216, 158, 5, AMBER);
circle(216, 168, 11, AMBER);
circle(120, 102, 10, AMBER);

// PNG encode
const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 6; // 8-bit RGBA
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  Buffer.from(px.buffer, y * W * 4, W * 4).copy(raw, y * (1 + W * 4) + 1);
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'email-logo.png');
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, png);
console.log(`email-logo.png written (${png.length} bytes)`);
