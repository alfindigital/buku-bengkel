// Teks bersama: perapian isian, CSV yang tidak dibaca sebagai rumus, nama berkas. Murni.
import { tolak } from './galat.js';

const utuh = (s) => String(s ?? '').replace(/[\uD800-\uDFFF]/gu, '');
export const jumlahHuruf = (s) => { let n = 0; for (const _ of s) n += 1; return n; };
// Satu baris: spasi dirapatkan, karakter kendali dan pembalik arah tulisan dibuang.
export const rapikan = (s) => utuh(s).replace(/\s+/g, ' ').replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim();
export const rapikanBaris = (s) => utuh(s).replace(/\r\n?/g, '\n').split('\n').map(rapikan).join('\n').replace(/\n{3,}/g, '\n\n').trim();
export const besar = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

// Teks yang kepanjangan ditolak, tidak dipotong diam-diam.
function ukur(t, n, label, wajib) {
  if (wajib && !t) tolak(`${label} belum diisi.`);
  const ada = jumlahHuruf(t);
  if (ada > n) tolak(`${label} terlalu panjang: ${ada} huruf, paling banyak ${n}.`);
  return t;
}
export const isiTeks = (x, n, label, wajib = false) => ukur(rapikan(x), n, label, wajib);
export const isiBaris = (x, n, label, wajib = false) => ukur(rapikanBaris(x), n, label, wajib);

// Teks yang bisa dibaca spreadsheet sebagai rumus diberi kutip tunggal. Angka asli dibiarkan.
export function selCsv(v) {
  if (typeof v === 'number') return String(v);
  let s = String(v ?? '');
  if (/^'*(\s*[=+\-@\uff1d\uff0b\uff0d\uff20]|[\t\r\n])/.test(s)) s = "'" + s;
  // Excel berbahasa Indonesia memisah kolom di titik koma, jadi awal potongannya ikut dijaga.
  s = s.replace(/[;\t\r\n](?=[\s"]*[=+\-@\uff1d\uff0b\uff0d\uff20])/g, "$&'");
  return /[",;\r\n\t]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export const csv = (rows) => '\uFEFF' + rows.map((r) => r.map(selCsv).join(',')).join('\r\n') + '\r\n';
export const jadiNama = (s) => rapikan(s).normalize('NFKD').toLowerCase().replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40).replace(/^-+|-+$/g, '');
export const namaBerkas = (awal, hari, akhiran) => `buku-bengkel-${awal}-${hari}.${akhiran}`;
export const daftarKata = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} dan ${l.at(-1)}` : l[0] || '');
export const titik = (t) => (/[.!?]["')]*$/.test(t) ? t : `${t}.`);
// Pembanding nama pekerjaan: "Ganti  OLI" dan "ganti oli" adalah hal yang sama.
export const samakan = (s) => rapikan(s).normalize('NFKC').toLowerCase();
// Tanda pendek untuk tahu apakah isi berubah. Bukan pengaman.
export function cap(x) {
  const s = JSON.stringify(x);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
}
