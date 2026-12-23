// Isi halaman Servis: yang butuh tindakan dengan alasannya, lalu yang dikerjakan. Murni.
import { rupiah, tulisBulat } from './angka.js';
import { selisih, tulisHari } from './tanggal.js';
import { uangServis, belumDijawab, dibayar } from './uang.js';
import { indeks } from './riwayat.js';

const JALAN = new Set(['antre', 'kerja', 'tunggu', 'suku']);
const lama = (n) => (n <= 0 ? 'sejak hari ini' : `sudah ${tulisBulat(n)} hari`);
// [{ urut, teks }], yang paling mendesak dulu. nota: nota aktif servis itu atau null.
export function alasanTindakan(sv, nota, hari) {
  const out = [];
  if (JALAN.has(sv.keadaan)) {
    if (sv.janji && sv.janji < hari) out.push({ urut: 1, teks: `Lewat janji ${tulisBulat(selisih(sv.janji, hari))} hari (${tulisHari(sv.janji)})` });
    const belum = nota ? [] : belumDijawab(sv);
    if (belum.length) out.push({ urut: 2, teks: `Menunggu jawaban pelanggan: ${belum.length === 1 ? belum[0].nama : `${belum.length} hal`}` });
    else if (sv.keadaan === 'tunggu') out.push({ urut: 2, teks: `Menunggu jawaban pelanggan, ${lama(selisih(sv.sejak, hari))}` });
  }
  if (sv.keadaan === 'selesai') out.push({ urut: 3, teks: `Selesai, belum diambil, ${lama(selisih(sv.sejak, hari))}` });
  if (sv.keadaan === 'batal') {
    const n = dibayar(sv);
    if (n > 0) out.push({ urut: 4, teks: `Batal, uang ${rupiah(n)} belum dikembalikan` });
  } else if (!sv.lama && (nota || sv.keadaan === 'serah')) {
    const u = uangServis(sv);
    if (u.kembalikan) out.push({ urut: 4, teks: `Kembalikan ${rupiah(u.kembalikan)}` });
    if (!nota) out.push({ urut: 5, teks: 'Sudah diserahkan, nota belum terbit' });
    if (u.sisa && nota && sv.keadaan === 'serah') out.push({ urut: 6, teks: `Sudah diserahkan, belum dibayar ${rupiah(u.sisa)}` });
  }
  return out.sort((x, y) => x.urut - y.urut);
}
const banding = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export function halamanServis(s, hari) {
  const { aktif } = indeks(s);
  const butuh = [], jalan = [];
  for (const sv of s.servis.values()) {
    const alasan = alasanTindakan(sv, aktif.get(sv.id) || null, hari);
    if (alasan.length) butuh.push({ sv, alasan });
    else if (JALAN.has(sv.keadaan)) jalan.push({ sv, alasan });
  }
  const kunci = (x) => (x.alasan[0]?.urut === 1 ? x.sv.janji : x.sv.sejak);
  butuh.sort((x, y) => x.alasan[0].urut - y.alasan[0].urut || banding(kunci(x), kunci(y)) || x.sv.at - y.sv.at);
  jalan.sort((x, y) => banding(x.sv.janji || '9', y.sv.janji || '9') || banding(x.sv.tgl, y.sv.tgl) || x.sv.at - y.sv.at);
  return { butuh, jalan };
}
