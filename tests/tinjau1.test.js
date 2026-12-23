// Temuan tinjauan pertama, satu tes tiap temuan. Semuanya gagal di kode sebelum diperbaiki.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jasa, barang, tolakTetap } from './bantu.js';
import { isiWa } from '../js/repo.js';
import { jawaban, belumDijawab, telusur, uangServis, totalServis } from '../js/uang.js';
import { susunNota, teksTanya, untukPelanggan } from '../js/dokumen.js';
import { kePolos } from '../js/dok.js';
import { SETELAN_AWAL } from '../js/skema.js';

const teksNota = async (w, id, x) => kePolos(susunNota(await w.repo.isiNota(id), x));

test('uang muka berlebih: nota menulis belum dikembalikan, dan tidak pernah mengaku sudah', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('Servis', 80000)], bayar: '100000', caraBayar: 'tunai' });
  const n = await w.terbit(id);
  assert.match(await teksNota(w, n), /Belum dikembalikan ke pelanggan: Rp20\.000/);
  await w.bayar(id, 5000, { jenis: 'kembali' });
  const sebagian = await teksNota(w, n, { kini: { dibayar: 95000, serah: '' }, hari: w.hari });
  assert.match(sebagian, /SESUDAH NOTA TERBIT[\s\S]*Belum dikembalikan ke pelanggan: Rp15\.000/);
  await w.bayar(id, 15000, { jenis: 'kembali' });
  assert.deepEqual(uangServis(await w.get('servis', id)), { total: 80000, dibayar: 80000, sisa: 0, kembalikan: 0 });
  const lunas = await teksNota(w, n, { kini: { dibayar: 80000, serah: '' }, hari: w.hari });
  assert.match(lunas.split('SESUDAH NOTA TERBIT')[1], /Sudah dibayar: Rp80\.000[\s\S]*Sisa: Rp0/);
  for (const t of [sebagian, lunas]) assert.doesNotMatch(t, /(^|\n)[^\n]*(sudah dikembalikan|Dikembalikan ke pelanggan)/);
});

test('pekerjaan diganti dengan harga sama atau lebih murah: ditanya lagi, dan bedanya tertulis di nota', async () => {
  const w = dunia();
  const id = await w.titip({ nama: 'Budi', baris: [jasa('Ganti kampas rem', 250000)] });
  await w.repo.buatPerkiraan(id);
  const b = (await w.get('servis', id)).baris[0].id;
  await w.jawab(id, b, 'setuju');
  await w.ubahBaris(id, b, { nama: 'ganti  KAMPAS rem' });
  assert.equal(jawaban(await w.baris(id, b)), 'setuju', 'beda huruf dan spasi bukan pekerjaan lain');
  for (const harga of ['250000', '200000']) {
    await w.ubahBaris(id, b, { nama: 'Ganti piston', harga });
    assert.equal(jawaban(await w.baris(id, b)), 'belum');
  }
  await tolakTetap(w, () => w.terbit(id), /Belum dijawab pelanggan: Ganti piston \(Rp200\.000\)/);
  await w.ubahBaris(id, b, { nama: 'Ganti piston', harga: '250000' });
  const sv = await w.get('servis', id);
  assert.match(teksTanya(untukPelanggan(sv), { k: await w.kendaraan('B 1234 ABC'), pemilik: 'Budi', bengkel: SETELAN_AWAL }), /Ganti piston: Rp250\.000, sebelumnya disetujui Ganti kampas rem, Rp250\.000/);
  await w.jawab(id, b, 'setuju');
  assert.deepEqual(telusur(await w.get('servis', id)).beda, [{ nama: 'Ganti piston', awal: 250000, kini: 250000, ket: 'diganti, disetujui, semula Ganti kampas rem' }]);
  assert.match(await teksNota(w, await w.terbit(id)), /Ganti piston: Rp250\.000 menjadi Rp250\.000 \(diganti, disetujui, semula Ganti kampas rem\)/);
});

test('pelanggan sedang ditanya, tanpa perkiraan awal: nota ditahan sampai semua dijawab', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('A', 1000), jasa('B', 2000), jasa('C', 3000)] });
  assert.deepEqual(belumDijawab(await w.get('servis', id)), [], 'belum ada pertanyaan, belum ada yang ditagih');
  await w.keadaan(id, 'tunggu');
  await tolakTetap(w, () => w.terbit(id), /Belum dijawab pelanggan: A .*B .* dan C /);
  await w.keadaan(id, 'kerja');
  await tolakTetap(w, () => w.terbit(id), /Belum dijawab pelanggan/);
});
test('satu baris ditolak, atau baris yang disetujui dihapus: sisanya tetap perlu dijawab', async () => {
  const w = dunia();
  const satu = await w.titip({ baris: [jasa('A', 1000), jasa('B', 2000)] });
  await w.jawab(satu, (await w.get('servis', satu)).baris[1].id, 'tidak');
  await tolakTetap(w, () => w.terbit(satu), /Belum dijawab pelanggan: A /);
  const dua = await w.titip({ pelat: 'B 2 B', baris: [jasa('A', 1000)] });
  const a = (await w.get('servis', dua)).baris[0].id;
  await w.jawab(dua, a, 'setuju');
  await w.tambah(dua, jasa('B', 2000));
  await w.hapusBaris(dua, a);
  await tolakTetap(w, () => w.terbit(dua), /Belum dijawab pelanggan: B /);
});

test('nomor WhatsApp: kode negara yang sudah ditulis tidak ditambah 62', () => {
  const l = { '+81 90 1234 5678': '819012345678', '+86 138 0013 8000': '8613800138000', '+852 5123 4567': '85251234567', '0081 90 1234 5678': '819012345678', '+1 212 555 0100': '12125550100',
    '00628123456789': '628123456789', '62 0812 3456 789': '628123456789', '+62 (0) 812-3456-789': '628123456789', '0812 3456 789': '628123456789', '812 3456 789': '628123456789', '+0812 3456 789': '628123456789' };
  for (const [a, b] of Object.entries(l)) {
    assert.equal(isiWa(a), b, a);
    assert.equal(isiWa(`+${b}`), b, `disimpan ulang: ${a}`);
  }
});

test('data pemilik sebelumnya bisa dihapus tanpa menyentuh pemilik sekarang', async () => {
  const w = dunia();
  const { nota } = await w.cepat({ nama: 'Orang Lama', wa: '081211112222', baris: [jasa('x', 1000)] });
  const k = await w.kendaraan('B 1234 ABC');
  await w.gantiPemilik(k.id, 'Orang Baru', '081233334444');
  const lama = (await w.kendaraan('B 1234 ABC')).pemilikLama[0].pemilik;
  await w.repo.hapusPemilik(lama, (await w.get('pemilik', lama)).v);
  assert.doesNotMatch(w.db.snapshot(), /Orang Lama|81211112222/);
  assert.match(w.db.snapshot(), /Orang Baru/);
  assert.equal((await w.repo.isiNota(nota)).pemilik, 'dihapus');
});
test('kendaraan salah catat dihapus: nama dan nomor yang tidak terpakai lagi ikut hilang, dan bisa diurungkan', async () => {
  const w = dunia();
  const id = await w.titip({ nama: 'Salah Orang', wa: '081255556666' });
  await w.repo.hapusServis(id, (await w.get('servis', id)).v);
  const k = await w.kendaraan('B 1234 ABC');
  const x = await w.repo.hapusKendaraan(k.id, k.v);
  assert.doesNotMatch(w.db.snapshot(), /Salah Orang|81255556666/);
  await w.repo.urungkan(x);
  assert.equal((await w.get('pemilik', (await w.kendaraan('B 1234 ABC')).pemilik)).nama, 'Salah Orang');
  // pemilik yang masih punya kendaraan lain tidak ikut terhapus
  await w.titip({ pelat: 'B 2 B', nama: 'Salah Orang', wa: '081255556666' });
  const lagi = await w.kendaraan('B 1234 ABC');
  await w.repo.hapusKendaraan(lagi.id, lagi.v);
  assert.match(w.db.snapshot(), /Salah Orang/);
});

test('harga beli dikali jumlah yang terlalu besar ditolak dengan nama barangnya', async () => {
  const w = dunia();
  await tolakTetap(w, () => w.titip({ baris: [barang('Baut', 100000, 1, { asal: 'beli', beli: '1000000' })] }), /Harga beli Baut dikali jumlahnya terlalu besar/);
});

test('servis batal lalu dilanjutkan: potongan notanya masih ada, dan selama batal tidak ada tagihan', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('x', 50000)], potonganNota: '5000' });
  await w.keadaan(id, 'batal');
  assert.deepEqual(totalServis(await w.get('servis', id)), { jasa: 0, suku: 0, sub: 0, potongan: 0, total: 0 });
  await w.keadaan(id, 'antre');
  assert.equal(totalServis(await w.get('servis', id)).total, 45000);
});

test('ganti pemilik: nota pengganti tetap atas nama yang ditagih, dan sebutan kendaraan bisa ikut diganti', async () => {
  const w = dunia();
  const { servis, nota } = await w.cepat({ nama: 'Orang Lama', baris: [jasa('x', 1000)] });
  await w.batalNota(nota);
  const k = await w.kendaraan('B 1234 ABC');
  await w.gantiPemilik(k.id, 'Orang Baru');
  assert.equal((await w.repo.isiNota(await w.terbit(servis))).pemilik, 'Orang Lama');

  const lain = await w.titip({ pelat: '', sebutan: 'Vario Pak Budi', nama: 'Budi', baris: [jasa('y', 1000)] });
  const id = (await w.get('servis', lain)).kendaraan;
  const isian = { id, v: (await w.get('kendaraan', id)).v, baru: 'baru-1', nama: 'Siti', wa: '', jangan: false };
  await tolakTetap(w, () => w.repo.gantiPemilik({ ...isian, sebutan: ' ' }), /Nama sebutan belum diisi/);
  await w.repo.gantiPemilik({ ...isian, sebutan: 'Vario hitam' });
  assert.doesNotMatch(await teksNota(w, await w.terbit(lain)), /Budi/);
});

test('pemilik baru diisi belakangan: nota pengganti memuat namanya, nota lama tetap beku', async () => {
  const w = dunia();
  const { servis, nota } = await w.cepat({ baris: [jasa('x', 1000)], serah: 'ya' });
  const k = await w.kendaraan('B 1234 ABC');
  await w.gantiPemilik(k.id, 'Ibu Ani', '081211112222');
  await w.batalNota(nota);
  const baru = await w.terbit(servis);
  assert.deepEqual([(await w.repo.isiNota(nota)).pemilik, (await w.repo.isiNota(baru)).pemilik], ['', 'Ibu Ani']);
  assert.equal((await w.get('pemilik', (await w.get('nota', baru)).pemilik)).wa, '6281211112222');
});
