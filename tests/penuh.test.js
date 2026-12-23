// Data di batas: catatan terbesar masih di bawah batas berkas, cadangan penuh pulih utuh, dan pencarian tetap cepat.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, HARI, jasa } from './bantu.js';
import * as S from '../js/skema.js';
import { susunCadangan, bacaCadangan } from '../js/cadangan.js';
import { hampirPenuh } from '../js/repo.js';
import { cariKendaraan, daftarIngat, indeks } from '../js/riwayat.js';
import { halamanServis } from '../js/antrean.js';
import { laporan, saldoKomisi } from '../js/rahasia.js';
import { geser } from '../js/tanggal.js';
import { cap } from '../js/teks.js';
import { MAKS_RP, MAKS_JUMLAH, nilaiJumlah } from '../js/angka.js';

const { STORES, BATAS, MAKS, PANJANG: P, BYTE_TERBESAR, BYTE_BARIS } = S;
const lebar = (n) => '\u{20000}'.repeat(n); // 4 byte per huruf
const panjang = (n) => 'x'.repeat(n);
const byte = (x) => Buffer.byteLength(`${JSON.stringify(x)},\n`);
const larik = (n, f) => Array.from({ length: n }, (_, i) => f(i));

test('catatan terbesar tiap jenis masih di bawah angka penurun batas berkas', () => {
  const I = panjang(P.id), T = '2027-01-01', at = 8e15, d = { id: I, v: 1e9, at };
  const beku = { jml: 1000, harga: MAKS_RP, potongan: 0, nilai: MAKS_RP, nama: lebar(P.nama), tgl: T, at, lewat: 'langsung' };
  const baris = (i) => ({ id: `${panjang(P.id - 3)}${100 + i}`, j: 'suku', nama: lebar(P.nama), jml: 1000, satuan: lebar(P.satuan), harga: MAKS_RP, potongan: MAKS_RP, gHari: MAKS.hari, gKm: MAKS.garansiKm, jawab: 'setuju', setuju: beku, alasan: lebar(P.alasan), tutup: T, dari: { servis: I, baris: I }, suku: I, asal: 'rak', beli: MAKS_RP, ambil: MAKS_JUMLAH });
  const awal = (i) => ({ id: `${panjang(P.id - 3)}${100 + i}`, nama: lebar(P.nama), nilai: MAKS_RP });
  const bayar = (i) => ({ id: `${panjang(P.id - 2)}${10 + i}`, at, tgl: T, jenis: 'koreksi', cara: 'transfer', nilai: -MAKS_RP, untuk: I });
  const servis = (n, m) => ({ ...d, kendaraan: I, pemilik: I, tgl: T, km: MAKS.km, kmAlasan: 'spido', kmKet: lebar(P.ket), keadaan: 'selesai', sejak: T, keluhan: lebar(P.teks), kondisi: lebar(P.teks), catatan: lebar(P.teks), janji: T, baris: larik(n, baris), perkiraan: { at, tgl: T, baris: larik(Math.max(1, n), awal) }, potongan: 0, bayar: larik(m, bayar), serah: '', bekas: 'tinggal',
    berikut: larik(5, (i) => ({ id: `${panjang(P.id - 1)}${i}`, nama: lebar(P.nama), tgl: T, bulan: 60, km: MAKS.km, ingat: T, tutup: T })), ulang: { servis: I, baris: I }, lama: false, ditanya: true, cap: '0'.repeat(16) });
  const komisi = { baris: I, montir: I, persen: 100000, dasar: MAKS_RP, nilai: MAKS_RP };
  const nota = (n) => ({ ...d, nomor: MAKS.nomor, no: lebar(P.awalan + 3), servis: I, kendaraan: I, pemilik: I, tgl: T, batal: T, alasan: lebar(P.alasan), jasa: 6e10, suku: 0, potongan: 0, total: 6e10, beli: 6e10, tanpaBeli: 6e10, nTanpaBeli: 60, nBaris: 1, komisi: larik(n, () => komisi) });
  const satuNota = { j: 'jasa', nama: lebar(P.nama), jml: 1000, satuan: lebar(P.satuan), harga: MAKS_RP, potongan: 0, bawa: false, gHari: MAKS.hari, gKm: MAKS.garansiKm, montir: larik(5, () => lebar(P.orang)) };
  const beda = { nama: lebar(P.nama), awal: 6e10, kini: 6e10, ket: `belum dijawab pelanggan, semula ${lebar(P.nama)}` };
  const isi = (n) => ({ id: I, isi: { bengkel: { nama: lebar(P.nama), alamat: lebar(P.alamat), telepon: lebar(30) }, no: lebar(P.awalan + 3), tgl: T, tglServis: T, pelat: lebar(P.pelat), kendaraan: lebar(P.sebutan + P.merek + 20), km: MAKS.km, pemilik: lebar(P.orang), baris: larik(n, () => satuNota), jasa: n * MAKS_RP, suku: 0, potongan: 0, total: n * MAKS_RP, dibayar: 6e10, serah: T, bekas: 'tinggal',
    berikut: larik(5, () => ({ nama: lebar(P.nama), tgl: T, km: MAKS.km })), perkiraan: { awal: 6e10, tambahan: 6e10, beda: larik(2 * n, () => beda) } } });
  const contoh = {
    setelan: { ...d, id: 'setelan', nama: lebar(P.nama), alamat: lebar(P.alamat), telepon: lebar(30), awalan: lebar(P.awalan), urut: MAKS.nomor, montirTampil: false, gHari: MAKS.hari, gKm: MAKS.garansiKm },
    pemilik: { ...d, nama: lebar(P.orang), wa: '6'.repeat(15), jangan: false, hapus: false },
    kendaraan: { ...d, pelat: `B${lebar(P.pelat - 1)}`, sebutan: lebar(P.sebutan), jenis: 'motor', merek: lebar(P.merek), tahun: 2027, catatan: lebar(P.teks), pemilik: I, pelatLama: larik(20, () => ({ pelat: lebar(P.pelat), tgl: T })), pemilikLama: larik(20, () => ({ pemilik: I, tgl: T })) },
    montir: { ...d, nama: lebar(P.orang), persen: 100000, arsip: false },
    suku: { ...d, nama: lebar(P.nama), satuan: lebar(P.satuan), harga: MAKS_RP, beli: MAKS_RP, min: MAKS_JUMLAH, stok: false, arsip: false },
    servis: servis(0, 0), nota: nota(0), gerak: { ...d, suku: I, jenis: 'hitung', jml: MAKS_JUMLAH, tgl: T, servis: I, ket: lebar(P.ket) }, upah: { ...d, montir: I, tgl: T, nilai: MAKS_RP, cara: 'transfer', ket: lebar(P.ket) },
  };
  for (const k of STORES) assert.ok(S.berbentuk(k, contoh[k]), k);
  assert.ok(S.berbentuk('servis', servis(3, 3)) && S.berbentuk('isiNota', isi(3)) && S.berbentuk('nota', nota(3)));
  const ukur = { ...Object.fromEntries(STORES.map((k) => [k, byte([k, contoh[k]])])), isiNota: byte(['isiNota', isi(1)]) - (byte(isi(3)) - byte(isi(2))) };
  const rinci = { baris: byte(servis(3, 0)) - byte(servis(2, 0)), bayar: byte(servis(0, 3)) - byte(servis(0, 2)), barisNota: byte(isi(3)) - byte(isi(2)), komisi: byte(nota(3)) - byte(nota(2)) };
  for (const [a, b] of [[ukur, BYTE_TERBESAR], [rinci, BYTE_BARIS]]) for (const [k, n] of Object.entries(a)) assert.ok(n <= b[k] && n > b[k] * 0.75, `${k}: terukur ${n}, tertulis ${b[k]}`);
});

// Bengkel yang penuh: angka di brief, isi wajar.
function penuh() {
  const hari = (i) => geser('2019-01-01', i % 2900);
  const jamHari = (i) => 1.5e12 + i * 60000;
  const data = {
    setelan: [{ ...S.SETELAN_AWAL, v: 1, at: 1, nama: 'Bengkel Penuh', urut: 20000 }],
    pemilik: larik(5000, (i) => ({ id: `o${i}`, v: 1, at: 1, nama: `Pemilik ${i}`, wa: `62812${String(i).padStart(7, '0')}`, jangan: false, hapus: false })),
    kendaraan: larik(BATAS.kendaraan, (i) => ({ id: `k${i}`, v: 1, at: i, pelat: `B ${1000 + (i % 9000)} ${String.fromCharCode(65 + (i % 26), 65 + (Math.floor(i / 26) % 26))}`, sebutan: '', jenis: 'motor', merek: 'Vario 125', tahun: 2018, catatan: '', pemilik: `o${i}`, pelatLama: i % 10 ? [] : [{ pelat: `F ${i + 1} OLD`, tgl: '2020-01-01' }], pemilikLama: [] })),
    montir: larik(30, (i) => ({ id: `m${i}`, v: 1, at: 1, nama: `Montir ${i}`, persen: 35000, arsip: false })),
    suku: larik(BATAS.suku, (i) => ({ id: `x${i}`, v: 1, at: 1, nama: `Suku cadang ${i}`, satuan: 'pcs', harga: 50000, beli: 30000, min: 2000, stok: true, arsip: false })),
    servis: [], nota: [], gerak: [], upah: [],
  };
  const isi = [];
  for (let i = 0; i < BATAS.servis; i += 1) {
    const tgl = hari(i), at = jamHari(i);
    const baris = larik(5, (j) => ({ id: `b${i}-${j}`, j: j < 2 ? 'jasa' : 'suku', nama: j < 2 ? `Jasa ${j}` : `Suku cadang ${(i + j) % 2000}`, jml: 1000, satuan: '', harga: 50000, potongan: 0, gHari: j ? null : 7, gKm: null, jawab: 'belum', setuju: null, alasan: '', tutup: '', dari: null, ...(j < 2 ? { montir: [`m${i % 30}`] } : { suku: `x${(i + j) % 2000}`, asal: 'rak', beli: 30000, ambil: 1000 }) }));
    const buka = i >= BATAS.servis - 40;
    data.servis.push({ id: `s${i}`, v: 1, at, kendaraan: `k${i % BATAS.kendaraan}`, pemilik: `o${i % BATAS.kendaraan}`, tgl, km: null, kmAlasan: '', kmKet: '', keadaan: buka ? 'kerja' : 'serah', sejak: tgl, keluhan: 'Bunyi dari depan', kondisi: '', catatan: '', janji: '', baris, perkiraan: null, potongan: 0, bayar: buka ? [] : [{ id: `y${i}`, at, tgl, jenis: 'masuk', cara: 'tunai', nilai: 250000, untuk: '' }], serah: buka ? '' : tgl, bekas: '', berikut: buka ? [] : [{ id: `r${i}`, nama: 'Ganti oli', tgl: geser(tgl, 60), bulan: 2, km: null, ingat: '', tutup: '' }], ulang: null, lama: false, ditanya: false, cap: cap(i) });
    for (let j = 2; j < 5; j += 1) data.gerak.push({ id: `g${i}-${j}`, v: 1, at: at + j, suku: `x${(i + j) % 2000}`, jenis: 'pakai', jml: 1000, tgl, servis: `s${i}`, ket: '' });
    if (buka) continue;
    const no = String(i + 1).padStart(4, '0');
    data.nota.push({ id: `n${i}`, v: 1, at, nomor: i + 1, no, servis: `s${i}`, kendaraan: `k${i % BATAS.kendaraan}`, pemilik: `o${i % BATAS.kendaraan}`, tgl, batal: '', alasan: '', jasa: 100000, suku: 150000, potongan: 0, total: 250000, beli: 90000, tanpaBeli: 0, nTanpaBeli: 0, nBaris: 5, komisi: larik(2, (j) => ({ baris: `b${i}-${j}`, montir: `m${i % 30}`, persen: 35000, dasar: 50000, nilai: 17500 })) });
    isi.push({ id: `n${i}`, isi: { bengkel: { nama: 'Bengkel Penuh', alamat: '', telepon: '' }, no, tgl, tglServis: tgl, pelat: 'B 1 A', kendaraan: 'Vario 125', km: null, pemilik: 'Pemilik', baris: baris.map((b) => ({ j: b.j, nama: b.nama, jml: 1000, satuan: '', harga: 50000, potongan: 0, bawa: false, gHari: b.gHari, gKm: null, montir: [] })), jasa: 100000, suku: 150000, potongan: 0, total: 250000, dibayar: 250000, serah: tgl, bekas: '', berikut: [], perkiraan: null } });
  }
  return { data, isi };
}
test('di batas: cadangan pulih utuh, pencarian di bawah 200 ms, tambahan ditolak dengan jalan keluar', async () => {
  const { data, isi } = penuh();
  const s0 = { ...Object.fromEntries(STORES.map((k) => [k, new Map(data[k].map((r) => [r.id, r]))])), kv: {}, rusak: [] };
  const blob = new Blob(susunCadangan(s0, isi, 1));
  assert.ok(blob.size < S.MAKS_BERKAS);
  const p = await bacaCadangan(blob);
  assert.equal(p.rusak.length, 0, JSON.stringify(p.rusak[0]));
  const w = dunia(HARI);
  await w.repo.pulihkan(p);
  const s = await w.s();
  assert.equal(s.rusak.length, 0);
  assert.deepEqual([s.kendaraan.size, s.servis.size, [...s.servis.values()].reduce((a, x) => a + x.baris.length, 0), s.suku.size, s.montir.size], [5000, 20000, 100000, 2000, 30]);
  assert.deepEqual(hampirPenuh(s), ['kendaraan', 'suku cadang', 'servis', 'baris servis']);
  const lama = (f) => { const t = performance.now(); const x = f(); return [performance.now() - t, x]; };
  indeks(s); cariKendaraan(s, ''); // hitungan pertama sesudah data berubah, diukur di bawah
  for (const q of ['1234', 'b1', 'pemilik 49', 'old', 'zzz']) assert.ok(lama(() => cariKendaraan(s, q))[0] < 200, q);
  assert.equal(cariKendaraan(s, 'f 11 old')[0].lama, 'F 11 OLD');
  s.turunan = null;
  const [dingin] = lama(() => cariKendaraan(s, '1234'));
  assert.ok(dingin < 1500, `${dingin}`);
  for (const [nama, f] of [['servis', () => halamanServis(s, HARI)], ['ingat', () => daftarIngat(s, HARI)], ['laporan', () => laporan(s, '2020-01-01', '2020-01-31')], ['komisi', () => saldoKomisi(s)]]) { const [t] = lama(f); assert.ok(t < 1500, `${nama} ${t}`); }
  await assert.rejects(w.titip({ pelat: 'Z 1 Z', baris: [] }), /Penyimpanan penuh: paling banyak 5\.000 kendaraan/);
  await assert.rejects(w.baru({ kendaraan: 'k1', baris: [] }), /Penyimpanan penuh: paling banyak 20\.000 servis/);
  await assert.rejects(w.tambah('s19999', jasa('x', 1)), /paling banyak 100\.000 baris servis/);
  await assert.rejects(w.suku('Baru'), (err) => /paling banyak 2\.000 suku cadang/.test(err.message) && err.ke[1] === '#/data');
  // mengubah yang sudah ada tetap bisa
  await w.ubahBaris('s19999', 'b19999-0', { harga: '60000' });
  assert.equal((await w.baris('s19999', 'b19999-0')).harga, 60000);
  assert.equal(nilaiJumlah(MAKS_JUMLAH, 10), 1e6);
  // melebihi batas ditolak sebelum menyentuh data
  data.montir.push(...larik(BATAS.montir, (i) => ({ id: `lebih${i}`, v: 1, at: 1, nama: `L${i}`, persen: 0, arsip: true })));
  s0.montir = new Map(data.montir.map((r) => [r.id, r]));
  await assert.rejects(bacaCadangan(new Blob(susunCadangan(s0, isi, 1))), /melebihi batas/);
});
