// Uang satu servis: nilai baris, jawaban pelanggan, total, dan pembayaran. Tidak memuat harga beli, untung, atau komisi,
// jadi boleh dipakai penyusun dokumen pelanggan. Murni.
import { nilaiJumlah, jumlahkan, rupiah } from './angka.js';
import { samakan } from './teks.js';

export const kotor = (b) => nilaiJumlah(b.jml, b.harga);
export const nilaiBaris = (b) => kotor(b) - b.potongan;
// Pekerjaan atau barang yang diganti bukan lagi yang disetujui, walau harganya sama.
export const diganti = (b) => !!b.setuju && samakan(b.setuju.nama) !== samakan(b.nama);
// Nilai yang naik melebihi yang disetujui kembali menjadi belum ditanya. Turun atau sama tetap setuju.
export const jawaban = (b) => (b.jawab === 'setuju' && (nilaiBaris(b) > b.setuju.nilai || diganti(b)) ? 'belum' : b.jawab);
export const dulunya = (b) => `sebelumnya disetujui ${diganti(b) ? `${b.setuju.nama}, ` : ''}${rupiah(b.setuju.nilai)}`;
export const ikut = (b) => b.jawab !== 'tidak';
// Baris bernilai nol tidak menambah tagihan, jadi tidak perlu ditanyakan.
export const perluTanya = (b) => jawaban(b) === 'belum' && nilaiBaris(b) > 0;

export function totalBaris(baris, potongan = 0) {
  const l = baris.filter(ikut);
  const jasa = jumlahkan(l, (b) => (b.j === 'jasa' ? nilaiBaris(b) : 0));
  const suku = jumlahkan(l, (b) => (b.j === 'suku' ? nilaiBaris(b) : 0));
  return { jasa, suku, sub: jasa + suku, potongan, total: jasa + suku - potongan };
}
export const totalServis = (sv) => (sv.keadaan === 'batal' ? { jasa: 0, suku: 0, sub: 0, potongan: 0, total: 0 } : totalBaris(sv.baris, sv.potongan));
// Pengaruh satu catatan pembayaran ke uang yang dipegang bengkel.
export const pengaruh = (x) => (x.jenis === 'kembali' ? -x.nilai : x.nilai);
export const dibayar = (sv) => jumlahkan(sv.bayar, pengaruh);
// { total, dibayar, sisa, kembalikan }: sisa dan kembalikan tidak pernah minus.
export function uangServis(sv) {
  const { total } = totalServis(sv);
  const masuk = dibayar(sv);
  return { total, dibayar: masuk, sisa: Math.max(0, total - masuk), kembalikan: Math.max(0, masuk - total) };
}

// ---------- perkiraan dan persetujuan ----------
// Tanpa perkiraan dan tanpa satu pun pertanyaan atau jawaban yang dicatat, harga dianggap disebut di tempat.
// ditanya: pernah menunggu atau mencatat jawaban pelanggan. Tidak hilang walau baris yang dijawab dihapus.
export const pakaiPerkiraan = (sv) => !!sv.perkiraan || sv.ditanya;
export const belumDijawab = (sv) => (pakaiPerkiraan(sv) ? sv.baris.filter(perluTanya) : []);
export const totalKalauSetuju = (sv) => totalBaris(sv.baris, sv.potongan).total;
// Dari perkiraan awal ke total akhir, baris demi baris. Jumlah beda = total akhir dikurangi perkiraan awal.
export function telusur(sv) {
  if (!sv.perkiraan) return null;
  const awal = new Map(sv.perkiraan.baris.map((x) => [x.id, x]));
  const beda = [];
  let tambahan = 0;
  for (const b of sv.baris) {
    const a = awal.get(b.id);
    awal.delete(b.id);
    const n = a ? a.nilai : 0;
    const kini = ikut(b) ? nilaiBaris(b) : 0;
    if (kini > n && jawaban(b) === 'setuju') tambahan += kini - n;
    const lain = !!a && samakan(a.nama) !== samakan(b.nama);
    if (kini === n && ikut(b) && !lain) continue;
    const ket = !ikut(b) ? 'tidak dikerjakan dulu' : perluTanya(b) ? 'belum dijawab pelanggan' : !a ? (b.setuju ? 'tambahan, disetujui' : 'tambahan tanpa biaya') : kini > n ? 'naik, disetujui' : kini < n ? 'turun' : b.setuju ? 'diganti, disetujui' : 'diganti';
    beda.push({ nama: b.nama, awal: n, kini, ket: lain ? `${ket}, semula ${a.nama}` : ket });
  }
  for (const a of awal.values()) beda.push({ nama: a.nama, awal: a.nilai, kini: 0, ket: 'tidak jadi' });
  return { awal: jumlahkan(sv.perkiraan.baris, (x) => x.nilai), tambahan, beda, potongan: totalServis(sv).potongan, total: totalServis(sv).total };
}
