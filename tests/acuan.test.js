// Contoh acuan dari arahan, satu per satu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jasa, barang, tolakTetap } from './bantu.js';
import { totalServis, uangServis, jawaban, nilaiBaris, telusur, belumDijawab } from '../js/uang.js';
import { komisiBaris } from '../js/rahasia.js';
import { garansi, saranTunda, cariKendaraan, servisKendaraan } from '../js/riwayat.js';
import { tambahBulan } from '../js/tanggal.js';
import { susunKartu, teksTanya, untukPelanggan } from '../js/dokumen.js';
import { kePolos } from '../js/dok.js';
import { jejakStok, kalimatStok } from '../js/stok.js';
import { indeks } from '../js/riwayat.js';
import { SETELAN_AWAL } from '../js/skema.js';

test('servis CVT dan V-belt: total Rp255.000, komisi 35% hanya dari jasa Rp26.250', async () => {
  const w = dunia();
  const m = await w.montir('Dedi', '35');
  const { servis, nota } = await w.cepat({ km: '12.000', baris: [jasa('Servis CVT', '75.000', { montir: [m] }), barang('V-belt', 1, '180.000')] });
  const n = await w.get('nota', nota);
  assert.equal(totalServis(await w.get('servis', servis)).total, 255000);
  assert.deepEqual([n.total, n.jasa, n.suku, n.komisi], [255000, 75000, 180000, [{ baris: n.komisi[0].baris, montir: m, persen: 35000, dasar: 75000, nilai: 26250 }]]);
  assert.equal((await w.saldo(m)).saldo, 26250);
});
test('oli 0,8 liter x Rp65.000 = Rp52.000', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [barang('Oli', '0,8', 65000, { satuan: 'liter' })] });
  assert.equal(totalServis(await w.get('servis', id)).total, 52000);
});
test('potongan baris mengurangi dasar komisi, potongan nota tidak', async () => {
  const w = dunia();
  const [a, b] = [await w.montir('A', '35'), await w.montir('B', '30')];
  const { nota } = await w.cepat({ baris: [jasa('Turun mesin', 100000, { potongan: '10000', montir: [a, b] })], potonganNota: '5.000' });
  const n = await w.get('nota', nota);
  assert.deepEqual(n.komisi.map((k) => [k.dasar, k.nilai]), [[45000, 15750], [45000, 13500]]);
  assert.equal(n.total, 85000);
});
test('rupiah ganjil ke montir pertama, komisi dibulatkan ke bawah', () => {
  const montir = new Map([['a', { persen: 35000 }], ['b', { persen: 35000 }]]);
  const k = komisiBaris({ id: 'x', j: 'jasa', jawab: 'belum', jml: 1000, harga: 50001, potongan: 0, montir: ['a', 'b'] }, montir);
  assert.deepEqual(k.map((x) => [x.montir, x.dasar, x.nilai]), [['a', 25001, 8750], ['b', 25000, 8750]]);
});
test('kampas disetujui Rp85.000: naik ditanya lagi, turun tetap setuju, jumlah naik ditanya lagi', async () => {
  const w = dunia();
  const id = await w.titip({ merek: 'Honda Beat', nama: 'Budi', wa: '081234567890' });
  const k = await w.tambah(id, barang('Kampas rem depan', 1, 85000));
  await w.jawab(id, k, 'setuju', 'wa');
  assert.equal(jawaban(await w.baris(id, k)), 'setuju');
  await w.ubahBaris(id, k, { harga: '95000' });
  let b = await w.baris(id, k);
  assert.equal(jawaban(b), 'belum');
  assert.equal(b.setuju.nilai, 85000);
  const kd = await w.kendaraan('B 1234 ABC');
  assert.match(teksTanya(untukPelanggan(await w.get('servis', id)), { k: kd, pemilik: 'Budi', bengkel: SETELAN_AWAL }), /Kampas rem depan: Rp95\.000, sebelumnya disetujui Rp85\.000/);
  await w.ubahBaris(id, k, { harga: '80000' });
  assert.equal(jawaban(await w.baris(id, k)), 'setuju');
  await w.ubahBaris(id, k, { harga: '85000' });
  await w.ubahBaris(id, k, { jml: '2' });
  b = await w.baris(id, k);
  assert.deepEqual([jawaban(b), nilaiBaris(b), b.setuju.jml, b.setuju.lewat], ['belum', 170000, 1000, 'wa']);
});
test('perkiraan awal 255.000 + tambahan 85.000, satu ditolak 120.000: nota 340.000 dan yang ditolak muncul lagi', async () => {
  const w = dunia('2027-01-03');
  const id = await w.titip({ baris: [jasa('Servis CVT', 75000), barang('V-belt', 1, 180000)] });
  await w.repo.buatPerkiraan(id);
  for (const b of (await w.get('servis', id)).baris) await w.jawab(id, b.id, 'setuju');
  const a = await w.tambah(id, barang('Kampas rem depan', 1, 85000));
  const c = await w.tambah(id, barang('Kampas rem belakang', 1, 120000));
  assert.deepEqual(belumDijawab(await w.get('servis', id)).map((b) => b.id), [a, c]);
  await tolakTetap(w, () => w.terbit(id), /Belum dijawab pelanggan: Kampas rem depan \(Rp85\.000\) dan Kampas rem belakang \(Rp120\.000\)/);
  await w.jawab(id, a, 'setuju', 'telepon');
  await w.jawab(id, c, 'tidak');
  const x = telusur(await w.get('servis', id));
  assert.deepEqual([x.awal, x.tambahan, x.total], [255000, 85000, 340000]);
  const nota = await w.terbit(id, { serah: true });
  assert.equal((await w.get('nota', nota)).total, 340000);
  const isi = await w.repo.isiNota(nota);
  assert.deepEqual([isi.perkiraan.awal, isi.perkiraan.tambahan, isi.baris.map((b) => b.nama)], [255000, 85000, ['Servis CVT', 'V-belt', 'Kampas rem depan']]);
  w.ke('2027-03-01');
  const kd = await w.kendaraan('B 1234 ABC');
  const lagi = (await w.baru({ kendaraan: kd.id })).servis;
  const l = saranTunda(await w.s(), kd.id);
  assert.deepEqual(l.map((y) => [y.b.nama, y.sv.tgl]), [['Kampas rem belakang', '2027-01-03']]);
  // dikerjakan di servis ini: sesudah selesai tidak muncul lagi
  await w.tambah(lagi, barang('kampas rem  BELAKANG', 1, 120000));
  assert.equal(saranTunda(await w.s(), kd.id).length, 1);
  await w.terbit(lagi);
  assert.equal(saranTunda(await w.s(), kd.id).length, 0);
});
test('uang muka Rp100.000, nota Rp80.000: kembalikan Rp20.000', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('Servis ringan', 80000)] });
  await w.bayar(id, 100000);
  await w.terbit(id);
  assert.deepEqual(uangServis(await w.get('servis', id)), { total: 80000, dibayar: 100000, sisa: 0, kembalikan: 20000 });
  await tolakTetap(w, () => w.bayar(id, 25000, { jenis: 'kembali' }), /Yang perlu dikembalikan Rp20\.000/);
  await w.bayar(id, 20000, { jenis: 'kembali' });
  assert.deepEqual(uangServis(await w.get('servis', id)), { total: 80000, dibayar: 80000, sisa: 0, kembalikan: 0 });
});
test('komisi sudah dibayar lalu notanya dibatalkan: minus 26.250; nota pengganti yang sama: 0', async () => {
  const w = dunia();
  const m = await w.montir('Dedi', '35');
  const { servis, nota } = await w.cepat({ baris: [jasa('Servis CVT', 75000, { montir: [m] })], bayar: '75000', caraBayar: 'tunai' });
  await w.upah(m, 26250);
  await w.batalNota(nota);
  assert.equal((await w.saldo(m)).saldo, -26250);
  assert.equal(uangServis(await w.get('servis', servis)).dibayar, 75000); // pembayaran tetap
  const baru = await w.terbit(servis);
  assert.equal((await w.saldo(m)).saldo, 0);
  assert.deepEqual([(await w.get('nota', nota)).no, (await w.get('nota', baru)).no], ['0001', '0002']);
});
test('KM 12.000 lalu 11.500 butuh alasan; servis lama bertanggal mundur dengan KM 9.000 diterima', async () => {
  const w = dunia();
  await w.cepat({ km: '12000', baris: [jasa('Ganti oli', 20000)] });
  const k = await w.kendaraan('B 1234 ABC');
  w.ke('2027-02-20');
  await tolakTetap(w, () => w.baru({ kendaraan: k.id, km: '11500' }), /KM 11\.500 lebih kecil dari KM 12\.000 pada 3 Feb 2027/);
  await w.baru({ kendaraan: k.id, km: '11500', kmAlasan: 'spido' });
  await w.baru({ kendaraan: k.id, cara: 'riwayat', tgl: '2026-11-01', km: '9000', baris: [jasa('Tune up', 50000)] });
  assert.deepEqual(servisKendaraan(await w.s(), k.id).map((x) => [x.km, x.kmAlasan]), [[9000, ''], [12000, ''], [11500, 'spido']]);
});
test('diserahkan 3 Feb 2027 garansi 7 hari: 10 Feb hari terakhir, 11 Feb lewat 1 hari', () => {
  const b = { gHari: 7, gKm: null };
  assert.deepEqual(['2027-02-09', '2027-02-10', '2027-02-11'].map((h) => { const g = garansi(b, '2027-02-03', 12000, h); return [g.k, g.teks]; }),
    [['jalan', 'sampai 10 Feb 2027'], ['jalan', 'hari terakhir'], ['lewat', 'lewat 1 hari']]);
  assert.match(garansi({ gHari: 7, gKm: 500 }, '2027-02-03', null, '2027-02-05').teks, /bagian KM tidak bisa dihitung/);
  assert.equal(garansi({ gHari: 30, gKm: 500 }, '2027-02-03', 12000, '2027-02-05', 12501).k, 'lewat');
});
test('menambah bulan menjepit ke akhir bulan', () => {
  assert.equal(tambahBulan('2027-01-31', 1), '2027-02-28');
  assert.equal(tambahBulan('2027-11-30', 3), '2028-02-29');
  assert.equal(tambahBulan('2027-03-15', 12), '2028-03-15');
});
test('stok 1 dipakai 2: nota terbit, catatan minus 1; hitung rak 4 menjadi 4, selisih 5 tercatat', async () => {
  const w = dunia();
  const x = await w.suku('Kampas rem', { kini: '1' });
  await w.cepat({ baris: [barang('Kampas rem', 2, 50000, { suku: x })] });
  assert.equal(await w.stok(x), -1);
  assert.equal(kalimatStok(await w.get('suku', x), -1000), 'catatan minus 1 pcs, hitung rak');
  await w.gerak(x, 'hitung', 4);
  assert.equal(await w.stok(x), 4);
  assert.deepEqual(jejakStok(indeks(await w.s()).gerak.get(x)).map((y) => [y.g.jenis, y.kini, y.selisih]), [['awal', 1000, 0], ['pakai', -1000, 0], ['hitung', 4000, 5000]]);
});
test('ganti pemilik lalu kartu riwayat: tanpa nama pemilik lama maupun baru', async () => {
  const w = dunia();
  await w.cepat({ nama: 'Budi Santoso', wa: '0812 3456 7890', merek: 'Honda Beat', baris: [jasa('Ganti oli', 20000)] });
  const k = await w.kendaraan('B 1234 ABC');
  await w.gantiPemilik(k.id, 'Siti Aminah', '081999888777');
  const s = await w.s();
  const t = kePolos(susunKartu(s.kendaraan.get(k.id), servisKendaraan(s, k.id), { harga: true, tgl: w.hari, bengkel: SETELAN_AWAL }));
  assert.match(t, /Catatan dari bengkel ini saja/);
  assert.match(t, /Ganti oli: Rp20\.000/);
  assert.doesNotMatch(t, /Budi|Santoso|Siti|Aminah|812|819/);
  assert.equal((await w.repo.isiNota([...s.nota.keys()][0])).pemilik, 'Budi Santoso'); // nota lama tetap atas nama lama
});
test('mencari pelat: huruf kecil, sebagian, dan pelat lama', async () => {
  const w = dunia();
  await w.titip({ pelat: 'b1234abc' });
  const k = await w.kendaraan('B 1234 ABC');
  assert.deepEqual(cariKendaraan(await w.s(), 'b1234abc').map((x) => [x.k.id, x.lama]), [[k.id, '']]);
  await w.gantiPelat(k.id, 'B 9 XY');
  assert.deepEqual(cariKendaraan(await w.s(), '1234').map((x) => [x.k.pelat, x.lama]), [['B 9 XY', 'B 1234 ABC']]);
  assert.deepEqual(cariKendaraan(await w.s(), 'b9').map((x) => x.lama), ['']);
});
