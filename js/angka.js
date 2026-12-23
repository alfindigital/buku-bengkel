// Angka isian dan tulisannya. Jumlah barang disimpan sebagai bilangan bulat seperseribu (1,5 = 1500),
// persen juga seperseribu (35% = 35000), rupiah bulat. Tidak ada hitungan koma mengambang. Murni.
import { tolak } from './galat.js';

export const MAKS_RP = 1e9; // Rp1 miliar per isian
export const MAKS_JUMLAH = 1e8; // seperseribu, jadi 100.000 satuan
export const PENUH = 100000; // 100%
export const kosong = (t) => String(t ?? '').trim() === '';
const pisah = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const tulisBulat = (n) => (n < 0 ? '-' : '') + pisah(String(n < 0 ? -n : n));
export const rupiah = (n) => (n < 0 ? `-Rp${tulisBulat(-n)}` : `Rp${tulisBulat(n)}`);

export function isiRupiah(t, label, min = 0) {
  const s = String(t ?? '').trim().replace(/^rp\.?\s*/i, '');
  if (!s) tolak(`${label} belum diisi.`);
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(s)) tolak(`${label} harus angka rupiah bulat, misalnya 25000 atau 25.000.`);
  const n = Number(s.replace(/\./g, ''));
  if (n > MAKS_RP) tolak(`${label} terlalu besar, paling banyak ${rupiah(MAKS_RP)}.`);
  if (n < min) tolak(`${label} paling kecil ${rupiah(min)}.`);
  return n;
}
// Jumlah barang atau persen: koma untuk desimal, paling banyak 3 angka di belakangnya.
export function isiJumlah(t, label, min = 1, maks = MAKS_JUMLAH) {
  const s = String(t ?? '').trim();
  if (!s) tolak(`${label} belum diisi.`);
  if (/^\d{1,3}\.\d{3}$/.test(s)) {
    const [a, b] = s.split('.');
    tolak(`${label} "${s}" bisa dibaca dua cara. Tulis ${Number(a + b)} atau ${a},${b.replace(/0+$/, '') || '0'}.`);
  }
  const m = /^(\d+|\d{1,3}(?:\.\d{3}){2,}|\d{1,3}(?:\.\d{3})+(?=,))(?:,(\d{1,3}))?$/.exec(s);
  if (!m) tolak(`${label} harus angka, misalnya 2 atau 0,8 (koma untuk desimal, paling banyak 3 angka di belakangnya).`);
  const n = Number(m[1].replace(/\./g, '')) * 1000 + Number((m[2] || '').padEnd(3, '0'));
  if (n > maks) tolak(`${label} paling banyak ${tulisJumlah(maks)}.`);
  if (n < min) tolak(`${label} harus lebih dari 0.`);
  return n;
}
export const isiPersen = (t, label) => isiJumlah(String(t ?? '').trim().replace(/\s*%$/, ''), label, 0, PENUH);
// Bilangan bulat; titik ribuan boleh ("12.000" untuk KM).
export function isiBulat(t, label, min, maks) {
  const s = String(t ?? '').trim();
  if (!s) tolak(`${label} belum diisi.`);
  const n = /^(\d{1,9}|\d{1,3}(\.\d{3})+)$/.test(s) ? Number(s.replace(/\./g, '')) : -1;
  if (n < min || n > maks) tolak(`${label} harus angka bulat ${tulisBulat(min)} sampai ${tulisBulat(maks)}.`);
  return n;
}
const ekor = (n) => { const f = String(n % 1000).padStart(3, '0').replace(/0+$/, ''); return f ? `,${f}` : ''; };
export const tulisJumlah = (n) => (n < 0 ? '-' : '') + pisah(String(Math.floor(Math.abs(n) / 1000))) + ekor(Math.abs(n));
// Untuk mengisi kotak ubah: tanpa titik ribuan, jadi selalu terbaca lagi dengan nilai yang sama.
export const isianJumlah = (n) => (n === null || n === undefined ? '' : Math.floor(n / 1000) + ekor(n));
export const isianRupiah = (n) => (n === null || n === undefined ? '' : tulisBulat(n));
export const tulisPersen = (n) => `${tulisJumlah(n)}%`;
// Jumlah (seperseribu) x harga, dibulatkan setengah ke atas ke rupiah.
export const nilaiJumlah = (jml, harga) => Number((BigInt(jml) * BigInt(harga) + 500n) / 1000n);
// Bagian persen dari rupiah, dibulatkan ke bawah.
export const persenDari = (rp, persen) => Number((BigInt(rp) * BigInt(persen)) / 100000n);
export const jumlahkan = (l, f) => { let n = 0; for (const x of l) n += f(x); return n; };
