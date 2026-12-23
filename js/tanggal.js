// Tanggal setempat berbentuk YYYY-MM-DD. Hitungan tanggal memakai UTC supaya tidak bergeser. Murni.
const p = (n) => String(n).padStart(2, '0');
const utc = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const dariUtc = (ms) => new Date(ms).toISOString().slice(0, 10);
export function hariBenar(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const y = Number(s.slice(0, 4));
  return y >= 1950 && y <= 2150 && dariUtc(utc(s)) === s;
}
export const hariDari = (ms) => { const d = new Date(ms); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const geser = (s, n) => dariUtc(utc(s) + n * 86400000);
export const selisih = (a, b) => Math.round((utc(b) - utc(a)) / 86400000); // b - a, dalam hari
export const akhirBulan = (s) => { const [y, m] = s.split('-').map(Number); return dariUtc(Date.UTC(y, m, 0)); };
// Tanggal yang tidak ada di bulan tujuan dijepit ke akhir bulan itu.
export function tambahBulan(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const akhir = akhirBulan(dariUtc(Date.UTC(y, m - 1 + n, 1)));
  return `${akhir.slice(0, 8)}${p(Math.min(d, Number(akhir.slice(8))))}`;
}
const BLN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const tulisHari = (s) => (hariBenar(s) ? `${Number(s.slice(8))} ${BLN[Number(s.slice(5, 7))]} ${s.slice(0, 4)}` : '');
export const tulisBulan = (s) => `${BLN[Number(s.slice(5, 7))]} ${s.slice(0, 4)}`;
