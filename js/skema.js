// Bentuk tiap catatan. Dipakai saat membaca penyimpanan, menyimpan, dan memulihkan cadangan.
import { hariBenar } from './tanggal.js';
import { jumlahHuruf } from './teks.js';
import { MAKS_RP, MAKS_JUMLAH, PENUH, nilaiJumlah, jumlahkan } from './angka.js';
import { kunciPelat } from './pelat.js';

export const APP = 'buku-bengkel';
export const VERSI_CADANGAN = 1;
export const STORES = ['setelan', 'pemilik', 'kendaraan', 'montir', 'suku', 'servis', 'nota', 'gerak', 'upah'];
// Isi nota dipisah dari ringkasannya: daftar tetap ringan dibaca, dan yang untuk pelanggan tidak bercampur dengan harga beli.
export const STORE_ISI = ['isiNota'];
export const SEMUA_STORE = [...STORES, ...STORE_ISI, 'kv'];
export const BATAS = { setelan: 1, pemilik: 10000, kendaraan: 5000, montir: 200, suku: 2000, servis: 20000, nota: 25000, gerak: 150000, upah: 5000 };
export const NAMA_STORE = { setelan: 'pengaturan', pemilik: 'pemilik', kendaraan: 'kendaraan', montir: 'montir', suku: 'suku cadang', servis: 'servis', nota: 'nota', gerak: 'catatan stok', upah: 'pembayaran komisi' };
export const MAKS = {
  montirAktif: 30, baris: 100000, barisServis: 60, barisNota: 125000, bayar: 60000, bayarServis: 30, montirBaris: 5, berikut: 5, gantian: 20,
  km: 9999999, hari: 3650, garansiKm: 999999, bulan: 60, nomor: 9999999,
};
export const PANJANG = { nama: 60, orang: 60, wa: 15, pelat: 15, sebutan: 40, merek: 60, alamat: 120, awalan: 10, satuan: 12, alasan: 120, ket: 60, teks: 300, id: 60 };
// Batas berkas pulihkan diturunkan dari catatan terbesar tiap jenis, dalam byte. Diukur di tests/penuh.test.js.
export const BYTE_TERBESAR = { setelan: 1200, pemilik: 450, kendaraan: 6000, montir: 420, suku: 560, servis: 7200, nota: 1150, gerak: 620, upah: 520, isiNota: 3700 };
// baris: termasuk barisnya di perkiraan awal. barisNota: termasuk nama montir dan dua beda dari perkiraan.
export const BYTE_BARIS = { baris: 2100, barisNota: 2900, komisi: 205, bayar: 260 };
export const MAKS_BERKAS = Math.ceil((STORES.reduce((a, s) => a + BATAS[s] * BYTE_TERBESAR[s], 0) + BATAS.nota * BYTE_TERBESAR.isiNota
  + MAKS.baris * BYTE_BARIS.baris + MAKS.barisNota * (BYTE_BARIS.barisNota + MAKS.montirBaris * BYTE_BARIS.komisi) + MAKS.bayar * BYTE_BARIS.bayar) * 1.05);

export const JENIS_KENDARAAN = { motor: 'Motor', mobil: 'Mobil', lain: 'Lain' };
export const KEADAAN = { antre: 'Antre', kerja: 'Dikerjakan', tunggu: 'Menunggu jawaban pelanggan', suku: 'Menunggu suku cadang', selesai: 'Selesai, belum diambil', serah: 'Diserahkan', batal: 'Batal' };
export const ALASAN_KM = { spido: 'Spidometer diganti', salah: 'Salah catat sebelumnya', lain: 'Lain' };
export const LEWAT = { langsung: 'Langsung', telepon: 'Telepon', wa: 'WhatsApp' };
// "tahu": dicentang pemakai waktu nota terbit, bukan jawaban yang dicatat satu-satu
export const LEWAT_SEMUA = { ...LEWAT, tahu: 'dicentang saat nota terbit' };
export const ASAL = { rak: 'Dari rak', beli: 'Dibeli untuk servis ini', bawa: 'Dibawa pelanggan' };
export const CARA = { tunai: 'Tunai', qris: 'QRIS', transfer: 'Transfer' };
export const BEKAS = { pulang: 'Dibawa pulang pelanggan', tinggal: 'Ditinggal di bengkel', '': 'Tidak ditanya' };
export const GERAK = { awal: 'Jumlah awal', masuk: 'Masuk (belanja)', pakai: 'Dipakai servis', balik: 'Kembali ke rak', rusak: 'Rusak atau hilang', hitung: 'Hitung rak' };

const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max, min = 0) => typeof x === 'string' && x.length >= min && (x.length <= max || (x.length <= max * 2 && jumlahHuruf(x) <= max));
const bil = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const atau = (x, f) => x === null || f(x);
const pilih = (x, o) => typeof x === 'string' && Object.hasOwn(o, x);
const bool = (x) => typeof x === 'boolean';
const id = (x) => str(x, PANJANG.id, 1);
const taut = (x) => x === '' || id(x);
const ms = (x) => bil(x, 0, 8e15);
const tgl = (x) => hariBenar(x);
const tglKosong = (x) => x === '' || tgl(x);
const rp = (x) => bil(x, 0, MAKS_RP);
const uang = (x) => bil(x, 0, MAKS_RP * MAKS.barisServis);
const km = (x) => atau(x, (y) => bil(y, 0, MAKS.km));
const daftar = (x, maks, f) => Array.isArray(x) && x.length <= maks && x.every((y) => f(y));
const unik = (l, f) => new Set(l.map(f)).size === l.length;
const dasar = (r) => id(r.id) && bil(r.v, 1, 1e9) && ms(r.at);
const P = PANJANG;
const garansi = (r) => atau(r.gHari, (x) => bil(x, 1, MAKS.hari)) && atau(r.gKm, (x) => bil(x, 1, MAKS.garansiKm));
const nilaiBenar = (r) => { const n = nilaiJumlah(r.jml, r.harga); return n <= MAKS_RP && r.potongan <= n; };

const setuju = (x) => obj(x) && bil(x.jml, 1, MAKS_JUMLAH) && rp(x.harga) && rp(x.potongan) && rp(x.nilai) && x.nilai === nilaiJumlah(x.jml, x.harga) - x.potongan
  && str(x.nama, P.nama, 1) && tgl(x.tgl) && ms(x.at) && pilih(x.lewat, LEWAT_SEMUA);
const baris = (r) => obj(r) && id(r.id) && (r.j === 'jasa' || r.j === 'suku') && str(r.nama, P.nama, 1) && bil(r.jml, 1, MAKS_JUMLAH) && str(r.satuan, P.satuan) && rp(r.harga) && rp(r.potongan) && nilaiBenar(r)
  && garansi(r) && pilih(r.jawab, { belum: 1, setuju: 1, tidak: 1 }) && atau(r.setuju, setuju) && (r.jawab !== 'setuju' || r.setuju !== null) && str(r.alasan, P.alasan) && tglKosong(r.tutup)
  && atau(r.dari, (x) => obj(x) && id(x.servis) && id(x.baris))
  && (r.j === 'jasa' ? r.jml === 1000 && daftar(r.montir, MAKS.montirBaris, id) && unik(r.montir, (x) => x)
    : taut(r.suku) && pilih(r.asal, ASAL) && atau(r.beli, rp) && bil(r.ambil, 0, MAKS_JUMLAH) && (r.asal !== 'bawa' || (r.harga === 0 && r.beli === null)));
const bayar = (r) => obj(r) && id(r.id) && ms(r.at) && tgl(r.tgl) && pilih(r.cara, CARA)
  && (r.jenis === 'koreksi' ? bil(r.nilai, -MAKS_RP, MAKS_RP) && r.nilai !== 0 && id(r.untuk) : (r.jenis === 'masuk' || r.jenis === 'kembali') && bil(r.nilai, 1, MAKS_RP) && r.untuk === '');
const berikut = (r) => obj(r) && id(r.id) && str(r.nama, P.nama, 1) && tglKosong(r.tgl) && atau(r.bulan, (x) => bil(x, 1, MAKS.bulan)) && km(r.km) && (r.tgl !== '' || r.km !== null) && tglKosong(r.ingat) && tglKosong(r.tutup);
const perkiraan = (x) => obj(x) && ms(x.at) && tgl(x.tgl) && daftar(x.baris, MAKS.barisServis, (y) => obj(y) && id(y.id) && str(y.nama, P.nama, 1) && rp(y.nilai)) && x.baris.length > 0 && unik(x.baris, (y) => y.id);
const komisi = (x) => obj(x) && id(x.baris) && id(x.montir) && bil(x.persen, 0, PENUH) && rp(x.dasar) && bil(x.nilai, 0, x.dasar);
const barisNota = (r) => obj(r) && (r.j === 'jasa' || r.j === 'suku') && str(r.nama, P.nama, 1) && bil(r.jml, 1, MAKS_JUMLAH) && str(r.satuan, P.satuan) && rp(r.harga) && rp(r.potongan) && nilaiBenar(r) && bool(r.bawa) && garansi(r)
  && daftar(r.montir, MAKS.montirBaris, (x) => str(x, P.orang, 1));
const isi = (x) => obj(x) && obj(x.bengkel) && str(x.bengkel.nama, P.nama) && str(x.bengkel.alamat, P.alamat) && str(x.bengkel.telepon, 30) && str(x.no, P.awalan + 7, 1) && tgl(x.tgl) && tgl(x.tglServis)
  && str(x.pelat, P.pelat) && str(x.kendaraan, P.sebutan + P.merek + 30, 1) && km(x.km) && str(x.pemilik, P.orang) && daftar(x.baris, MAKS.barisServis, barisNota) && x.baris.length > 0
  && uang(x.jasa) && uang(x.suku) && uang(x.potongan) && uang(x.total) && x.jasa + x.suku - x.potongan === x.total && uang(x.dibayar) && tglKosong(x.serah) && pilih(x.bekas, BEKAS)
  && jumlahkan(x.baris, (r) => (r.j === 'jasa' ? nilaiJumlah(r.jml, r.harga) - r.potongan : 0)) === x.jasa && jumlahkan(x.baris, (r) => (r.j === 'suku' ? nilaiJumlah(r.jml, r.harga) - r.potongan : 0)) === x.suku
  && daftar(x.berikut, MAKS.berikut, (r) => obj(r) && str(r.nama, P.nama, 1) && tglKosong(r.tgl) && km(r.km))
  && atau(x.perkiraan, (y) => obj(y) && uang(y.awal) && uang(y.tambahan) && daftar(y.beda, MAKS.barisServis * 2, (z) => obj(z) && str(z.nama, P.nama, 1) && uang(z.awal) && uang(z.kini) && str(z.ket, 110)));

const BENTUK = {
  setelan: (r) => dasar(r) && r.id === 'setelan' && str(r.nama, P.nama) && str(r.alamat, P.alamat) && str(r.telepon, 30) && str(r.awalan, P.awalan) && bil(r.urut, 0, MAKS.nomor) && bool(r.montirTampil) && garansi(r),
  pemilik: (r) => dasar(r) && str(r.nama, P.orang, 1) && /^(\d{8,15})?$/.test(r.wa) && bool(r.jangan) && bool(r.hapus),
  kendaraan: (r) => dasar(r) && str(r.pelat, P.pelat) && str(r.sebutan, P.sebutan) && (kunciPelat(r.pelat) !== '' || (r.pelat === '' && r.sebutan !== '')) && pilih(r.jenis, JENIS_KENDARAAN) && str(r.merek, P.merek)
    && atau(r.tahun, (x) => bil(x, 1900, 2150)) && str(r.catatan, P.teks) && taut(r.pemilik) && daftar(r.pelatLama, MAKS.gantian, (x) => obj(x) && str(x.pelat, P.pelat, 1) && tgl(x.tgl)) && daftar(r.pemilikLama, MAKS.gantian, (x) => obj(x) && id(x.pemilik) && tgl(x.tgl)),
  montir: (r) => dasar(r) && str(r.nama, P.orang, 1) && bil(r.persen, 0, PENUH) && bool(r.arsip),
  suku: (r) => dasar(r) && str(r.nama, P.nama, 1) && str(r.satuan, P.satuan) && rp(r.harga) && atau(r.beli, rp) && atau(r.min, (x) => bil(x, 1, MAKS_JUMLAH)) && bool(r.stok) && bool(r.arsip),
  servis: (r) => dasar(r) && id(r.kendaraan) && taut(r.pemilik) && tgl(r.tgl) && km(r.km) && (r.kmAlasan === '' || pilih(r.kmAlasan, ALASAN_KM)) && str(r.kmKet, P.ket) && pilih(r.keadaan, KEADAAN) && tgl(r.sejak)
    && str(r.keluhan, P.teks) && str(r.kondisi, P.teks) && str(r.catatan, P.teks) && tglKosong(r.janji) && daftar(r.baris, MAKS.barisServis, baris) && unik(r.baris, (x) => x.id) && atau(r.perkiraan, perkiraan) && uang(r.potongan)
    && r.potongan <= jumlahkan(r.baris, (x) => (x.jawab === 'tidak' ? 0 : nilaiJumlah(x.jml, x.harga) - x.potongan))
    && daftar(r.bayar, MAKS.bayarServis, bayar) && unik(r.bayar, (x) => x.id) && (r.keadaan === 'serah') === (r.serah !== '') && tglKosong(r.serah) && pilih(r.bekas, BEKAS) && daftar(r.berikut, MAKS.berikut, berikut) && unik(r.berikut, (x) => x.id)
    && atau(r.ulang, (x) => obj(x) && id(x.servis) && id(x.baris)) && bool(r.lama) && bool(r.ditanya) && (r.ditanya || r.baris.every((x) => x.setuju === null)) && /^[0-9a-f]{16}$/.test(r.cap),
  nota: (r) => dasar(r) && bil(r.nomor, 1, MAKS.nomor) && str(r.no, P.awalan + 7, 1) && id(r.servis) && id(r.kendaraan) && taut(r.pemilik) && tgl(r.tgl) && tglKosong(r.batal) && str(r.alasan, P.alasan) && (r.batal === '') === (r.alasan === '')
    && uang(r.jasa) && uang(r.suku) && uang(r.potongan) && uang(r.total) && r.jasa + r.suku - r.potongan === r.total && uang(r.beli) && uang(r.tanpaBeli) && bil(r.nTanpaBeli, 0, MAKS.barisServis) && bil(r.nBaris, 1, MAKS.barisServis)
    && daftar(r.komisi, MAKS.barisServis * MAKS.montirBaris, komisi),
  gerak: (r) => dasar(r) && id(r.suku) && pilih(r.jenis, GERAK) && bil(r.jml, r.jenis === 'hitung' || r.jenis === 'awal' ? 0 : 1, MAKS_JUMLAH) && tgl(r.tgl) && taut(r.servis) && str(r.ket, P.ket),
  upah: (r) => dasar(r) && id(r.montir) && tgl(r.tgl) && bil(r.nilai, 1, MAKS_RP) && pilih(r.cara, CARA) && str(r.ket, P.ket),
  isiNota: (r) => id(r.id) && isi(r.isi),
};
export function berbentuk(store, row) {
  try { return obj(row) && BENTUK[store](row) === true; } catch { return false; }
}
export const KV = {
  backup: (v) => obj(v) && ms(v.at),
  // naik tiap kali data diganti dari cadangan, supaya "Urungkan" dari data lama ditolak
  zaman: (v) => bil(v, 0, 1e9),
};
export const SETELAN_AWAL = { id: 'setelan', v: 0, at: 0, nama: '', alamat: '', telepon: '', awalan: '', urut: 0, montirTampil: false, gHari: null, gKm: null };
export const setelan = (s) => s.setelan.get('setelan') || SETELAN_AWAL;

// Catatan yang induknya hilang, atau bertabrakan dengan catatan lain, dipisah dan disebut; tidak dihitung diam-diam.
// s: tiap jenis berisi Map. isiNota: Set id nota yang isinya ada.
export function lepaskanYatim(s, isiNota) {
  const out = [];
  const lepas = (store, r) => { s[store].delete(r.id); out.push({ store, row: r }); };
  const pelat = new Set();
  for (const r of [...s.kendaraan.values()]) {
    const k = kunciPelat(r.pelat);
    if (k && pelat.has(k)) lepas('kendaraan', r); else pelat.add(k);
  }
  for (const r of [...s.servis.values()]) if (!s.kendaraan.has(r.kendaraan)) lepas('servis', r);
  const nomor = new Set(), aktif = new Set();
  for (const r of [...s.nota.values()]) {
    if (!s.servis.has(r.servis) || !isiNota.has(r.id) || nomor.has(r.nomor) || (!r.batal && aktif.has(r.servis))) { lepas('nota', r); continue; }
    nomor.add(r.nomor);
    if (!r.batal) aktif.add(r.servis);
  }
  for (const r of [...s.gerak.values()]) if (!s.suku.has(r.suku)) lepas('gerak', r);
  for (const r of [...s.upah.values()]) if (!s.montir.has(r.montir)) lepas('upah', r);
  return out;
}
