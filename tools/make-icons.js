// Membuat ikon PNG tanpa dependensi: pelat nomor putih berbingkai hitam di atas merah.
// Jalankan: npm run icons
import { deflateSync, crc32 } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');
mkdirSync(outDir, { recursive: true });

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0);
  return Buffer.concat([len, body, crc]);
}

const PUTIH = [255, 255, 255];
const HITAM = [21, 24, 28];
const MERAH = [176, 22, 30];

const box = (u, v, x1, y1, x2, y2) => u >= x1 && u <= x2 && v >= y1 && v <= y2;
// Huruf B digambar dari kotak: tiang, tiga palang, dua lubang.
const hurufB = (u, v) => box(u, v, 0.2, 0.36, 0.42, 0.64) && !box(u, v, 0.265, 0.415, 0.355, 0.47) && !box(u, v, 0.265, 0.53, 0.355, 0.585) && !(u > 0.39 && v > 0.485 && v < 0.515);

function colorAt(u, v) {
  if (!box(u, v, 0.06, 0.22, 0.94, 0.78)) return MERAH;
  if (!box(u, v, 0.09, 0.25, 0.91, 0.75)) return HITAM;
  if (hurufB(u, v)) return HITAM;
  // dua baris catatan di samping huruf
  if (box(u, v, 0.5, 0.36, 0.8, 0.43) || box(u, v, 0.5, 0.465, 0.8, 0.535) || box(u, v, 0.5, 0.57, 0.69, 0.64)) return HITAM;
  return PUTIH;
}

function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < 3; sy++) {
        for (let sx = 0; sx < 3; sx++) {
          const c = colorAt((x + (sx + 0.5) / 3) / size, (y + (sy + 0.5) / 3) / size);
          for (let k = 0; k < 3; k++) sum[k] += c[k];
        }
      }
      for (let k = 0; k < 3; k++) raw[y * (size * 3 + 1) + 1 + x * 3 + k] = Math.round(sum[k] / 9);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180], ['favicon-32.png', 32]]) {
  writeFileSync(join(outDir, name), png(size));
  console.log('tulis', name);
}
