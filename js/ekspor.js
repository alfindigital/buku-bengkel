// CSV untuk pemilik bengkel. Semuanya memuat data dalam, jadi bertanda internal. Murni.
import { csv } from './teks.js';
import { tulisJumlah, tulisPersen, jumlahkan, nilaiJumlah } from './angka.js';
import { KEADAAN, ASAL, LEWAT_SEMUA } from './skema.js';
import { nilaiBaris, jawaban, pengaruh } from './uang.js';
import { catatanKomisi } from './rahasia.js';
import { indeks } from './riwayat.js';

const JAWAB = { belum: 'belum ditanya', setuju: 'setuju', tidak: 'tidak dulu' };
const JENIS = { masuk: 'pembayaran', kembali: 'dikembalikan ke pelanggan', koreksi: 'pembetulan' };
const urut = (l) => l.sort((x, y) => (x.tgl < y.tgl ? -1 : x.tgl > y.tgl ? 1 : x.at - y.at));
const kepala = (D, contoh) => [['INTERNAL, jangan diberikan ke pelanggan'], ['Dibuat', D], ...(contoh ? [['DATA CONTOH, semuanya karangan']] : []), []];
const milik = (s, sv) => { const k = s.kendaraan.get(sv.kendaraan); return [k.pelat, k.sebutan, s.pemilik.get(sv.pemilik)?.nama || '']; };
export const csvServis = (s, D, contoh) => csv([...kepala(D, contoh),
  ['Tanggal', 'Pelat', 'Sebutan', 'Pemilik', 'KM', 'Keadaan', 'Nota', 'Jenis', 'Nama', 'Jumlah', 'Satuan', 'Harga (rupiah)', 'Potongan baris (rupiah)', 'Nilai (rupiah)', 'Jawaban', 'Nilai yang disetujui', 'Lewat', 'Asal', 'Harga beli satuan (rupiah)', 'Nilai beli (rupiah)', 'Montir', 'Potongan nota (rupiah)'],
  ...urut([...s.servis.values()]).flatMap((sv) => {
    const n = indeks(s).aktif.get(sv.id);
    return (sv.baris.length ? sv.baris : [null]).map((b, i) => [sv.tgl, ...milik(s, sv), sv.km ?? 'tidak dicatat', KEADAAN[sv.keadaan], n ? n.no : '', ...(b ? [b.j === 'jasa' ? 'jasa' : 'suku cadang', b.nama, tulisJumlah(b.jml), b.satuan, b.harga, b.potongan, nilaiBaris(b),
      JAWAB[jawaban(b)], b.setuju ? b.setuju.nilai : '', b.setuju ? LEWAT_SEMUA[b.setuju.lewat] : '', b.j === 'suku' ? ASAL[b.asal] : '', b.beli ?? '', b.beli === null || b.beli === undefined ? '' : nilaiJumlah(b.jml, b.beli),
      (b.montir || []).map((x) => s.montir.get(x)?.nama || '(montir tidak ada)').join(', ')] : Array(14).fill('')), i ? '' : sv.potongan]);
  })]);
export const csvBayar = (s, D, contoh) => csv([...kepala(D, contoh), ['Tanggal', 'Pelat', 'Sebutan', 'Pemilik', 'Tanggal servis', 'Nota', 'Jenis', 'Cara', 'Uang masuk (rupiah)'],
  ...urut([...s.servis.values()].flatMap((sv) => sv.bayar.map((b) => ({ tgl: b.tgl, at: b.at, sv, b })))).map(({ sv, b }) => [b.tgl, ...milik(s, sv), sv.tgl, indeks(s).aktif.get(sv.id)?.no || '', JENIS[b.jenis], b.cara, pengaruh(b)])]);
export const csvKomisi = (s, D, contoh) => csv([...kepala(D, contoh), ['Tanggal', 'Montir', 'Kejadian', 'Nota', 'Persen', 'Dasar (rupiah)', 'Komisi (rupiah)', 'Saldo sesudahnya (rupiah)', 'Keterangan'],
  ...[...s.montir.values()].flatMap((m) => {
    let saldo = 0;
    return catatanKomisi(s, m.id).map((x) => {
      const l = x.nota ? x.nota.komisi.filter((k) => k.montir === m.id) : [];
      saldo += x.nilai;
      return [x.tgl, m.nama, x.jenis, x.nota?.no || '', [...new Set(l.map((k) => tulisPersen(k.persen)))].join(' '), x.nota ? jumlahkan(l, (k) => k.dasar) : '', x.nilai, saldo, x.upah?.ket || ''];
    });
  })]);
