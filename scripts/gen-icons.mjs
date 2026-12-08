// Generates PNG app icons with no image dependencies: a hexagon hero with a sword.
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
function png(size, pixel) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixel(x / size, y / size);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = r; raw[o + 1] = g; raw[o + 2] = b; raw[o + 3] = a;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}
function inPoly(px, py, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function art(scale) {
  // scale < 1 shrinks the art toward the centre (for maskable safe zone)
  const hex = Array.from({ length: 6 }, (_, i) => {
    const a = Math.PI / 6 + (i * Math.PI) / 3;
    return [0.42 + Math.cos(a) * 0.26, 0.56 + Math.sin(a) * 0.26];
  });
  const blade = [[0.62, 0.52], [0.68, 0.46], [0.9, 0.18], [0.84, 0.12], [0.6, 0.44]];
  const guard = [[0.55, 0.47], [0.6, 0.42], [0.72, 0.56], [0.67, 0.6]];
  return (u, v) => {
    const x = 0.5 + (u - 0.5) / scale, y = 0.5 + (v - 0.5) / scale;
    if (inPoly(x, y, blade)) return [230, 236, 255, 255];
    if (inPoly(x, y, guard)) return [255, 200, 70, 255];
    if (inPoly(x, y, hex)) return [80, 200, 255, 255];
    return [20, 20, 43, 255];
  };
}
mkdirSync('public/icons', { recursive: true });
const out = (name, size, scale = 1) => writeFileSync(`public/icons/${name}`, png(size, art(scale)));
out('icon-192.png', 192);
out('icon-512.png', 512);
out('icon-512-maskable.png', 512, 0.75);
out('apple-touch-icon.png', 180);
out('favicon.png', 64);
console.log('icons generated');
