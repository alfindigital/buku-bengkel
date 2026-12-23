// Tepi dan masukan buruk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jasa, barang, tolakTetap } from './bantu.js';
import { isiJumlah, isiRupiah, isiBulat, isiPersen, nilaiJumlah, tulisJumlah } from '../js/angka.js';
import { rapikanPelat, kunciPelat } from '../js/pelat.js';
import { geser, selisih } from '../js/tanggal.js';
import { isiWa } from '../js/repo.js';
import { uangServis, pakaiPerkiraan, telusur, jawaban } from '../js/uang.js';
import { laporan, geserBulan, rentangBulan, saldoKomisi } from '../js/rahasia.js';
import { garansiJalan, garansiServis, daftarIngat, isianTerakhir, servisKendaraan, saranTunda, pengingat } from '../js/riwayat.js';
import { halamanServis, alasanTindakan } from '../js/antrean.js';
import { susunNota, teksIngat, teksTanya, untukPelanggan } from '../js/dokumen.js';
import { kePolos } from '../js/dok.js';
import { csvServis, csvBayar, csvKomisi } from '../js/ekspor.js';
import { SETELAN_AWAL } from '../js/skema.js';

test('angka isian: yang bermakna dua ditolak, yang jelas diterima', () => {
  assert.throws(() => isiJumlah('1.500', 'Jumlah'), /bisa dibaca dua cara\. Tulis 1500 atau 1,5/);
  assert.throws(() => isiJumlah('0.800', 'Jumlah'), /Tulis 800 atau 0,8/);
  assert.deepEqual(['1', '0,8', '1,333', '1500', '1.500,5'].map((x) => isiJumlah(x, 'J')), [1000, 800, 1333, 1500000, 1500500]);
  for (const x of ['', ' ', '0', '-1', '1,2345', '1.5', '1,', 'dua', '1e3', '100001', '١']) assert.throws(() => isiJumlah(x, 'J'), undefined, x);
  assert.deepEqual(['0', '75.000', 'Rp 75.000', '75000'].map((x) => isiRupiah(x, 'H')), [0, 75000, 75000, 75000]);
  for (const x of ['', '75,5', '7.50', '-5', '1000000001', '75.0000']) assert.throws(() => isiRupiah(x, 'H'), undefined, x);
  assert.deepEqual([isiBulat('12.000', 'KM', 0, 9999999), isiBulat('12000', 'KM', 0, 9999999)], [12000, 12000]);
  for (const x of ['12.00', '12,5', '-1', '']) assert.throws(() => isiBulat(x, 'KM', 0, 9), undefined, x);
  assert.deepEqual([isiPersen('35%', 'P'), isiPersen('27,5', 'P'), isiPersen('0', 'P')], [35000, 27500, 0]);
  assert.throws(() => isiPersen('100,1', 'P'));
});
test('nilai baris dibulatkan setengah ke atas dengan bilangan bulat', () => {
  assert.deepEqual([nilaiJumlah(500, 1), nilaiJumlah(499, 1), nilaiJumlah(1333, 3), nilaiJumlah(100, 5), nilaiJumlah(35, 1e9)], [1, 0, 4, 1, 35000000]);
  assert.equal(nilaiJumlah(1e8, 1e9), 1e14); // jauh di atas batas, tetap tepat
  assert.equal(tulisJumlah(-1500), '-1,5');
});
test('pelat: bentuk biasa dirapikan, yang tidak biasa apa adanya', () => {
  for (const x of ['b 1234 abc', 'B1234ABC', 'B-1234-ABC', ' b.1234.abc ']) assert.equal(rapikanPelat(x), 'B 1234 ABC');
  assert.deepEqual(['ab1cd', 'RI 1', 'CD 12 345', 'uji coba 7', 'B 12345 A'].map(rapikanPelat), ['AB 1 CD', 'RI 1', 'CD 12 345', 'uji coba 7', 'B 12345 A']);
  assert.equal(kunciPelat('cd-12 345'), kunciPelat('CD 12345'));
  assert.equal(kunciPelat(' -- '), '');
});
test('nomor WhatsApp disimpan dengan kode negara', () => {
  assert.deepEqual(['0812 3456 7890', '+62 812-3456-7890', '81234567890', '6281234567890', ''].map(isiWa), ['6281234567890', '6281234567890', '6281234567890', '6281234567890', '']);
  for (const x of ['abc', '08', '0812x3456789', '0812345678901234567']) assert.throws(() => isiWa(x), undefined, x);
});
test('kendaraan: pelat ganda, tanpa pelat, dan pelat kosong', async () => {
  const w = dunia();
  await w.titip({ pelat: 'B 1234 ABC', merek: 'Vario', nama: 'Budi' });
  await tolakTetap(w, () => w.baru({ pelat: 'b-1234-abc' }), /Pelat B 1234 ABC sudah dipakai kendaraan lain \(Vario, Budi\)/);
  await tolakTetap(w, () => w.baru({ pelat: '' }), /Kalau belum berpelat, isi nama sebutannya/);
  await tolakTetap(w, () => w.baru({ pelat: '- -' }), /harus memuat huruf atau angka/);
  await w.baru({ pelat: '', sebutan: 'Beat merah baru' });
  await w.baru({ pelat: '', sebutan: 'Beat merah baru' }); // dua yang belum berpelat boleh
  assert.equal((await w.s()).kendaraan.size, 3);
  // pelat yang sudah dilepas boleh dipakai kendaraan lain
  const k = await w.kendaraan('B 1234 ABC');
  await w.gantiPelat(k.id, 'B 9 XY');
  await w.titip({ pelat: 'B 1234 ABC' });
  await tolakTetap(w, async () => w.gantiPelat(k.id, 'B 1234 ABC'), /sudah dipakai/);
});
test('tanggal depan ditolak, tanggal belum lengkap menahan simpan', async () => {
  const w = dunia();
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', tgl: '2027-02-04' }), /4 Feb 2027 belum tiba/);
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', tgl: '?' }), /Tanggal servis belum lengkap/);
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', janji: '?' }), /Janji selesai belum lengkap/);
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', janji: '2027-02-01' }), /sebelum tanggal servis/);
});
test('KM: kosong tidak ditebak, servis lama ber-KM lebih besar juga ditanya', async () => {
  const w = dunia();
  await w.titip({ km: '' });
  const k = await w.kendaraan('B 1234 ABC');
  assert.equal(servisKendaraan(await w.s(), k.id)[0].km, null);
  await w.baru({ kendaraan: k.id, km: '12.000' });
  await tolakTetap(w, () => w.baru({ kendaraan: k.id, tgl: '2026-01-01', km: '15000', cara: 'riwayat' }), /lebih besar dari KM 12\.000 yang tercatat sesudahnya/);
  await tolakTetap(w, () => w.baru({ kendaraan: k.id, km: '100', kmAlasan: 'lain' }), /Keterangan KM belum diisi/);
  // servis batal tidak dipakai sebagai pembanding
  const batal = (await w.baru({ kendaraan: k.id, km: '13000' })).servis;
  await w.keadaan(batal, 'batal');
  await w.baru({ kendaraan: k.id, km: '12500' });
});
test('servis batal yang dibuka lagi: KM yang jadi janggal ditahan', async () => {
  const w = dunia();
  const a = await w.titip({ km: '13000' });
  const k = await w.kendaraan('B 1234 ABC');
  await w.keadaan(a, 'batal');
  await w.baru({ kendaraan: k.id, km: '12500' });
  await tolakTetap(w, () => w.keadaan(a, 'antre'), /lebih besar dari KM 12\.500.*Betulkan KM/);
});
test('potongan tidak boleh melebihi nilainya, juga sesudah baris lain dihapus atau ditolak', async () => {
  const w = dunia();
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', baris: [jasa('Rem', 10000, { potongan: '10001' })] }), /Potongan Rem \(Rp10\.001\) lebih besar/);
  const id = await w.titip({ baris: [jasa('Rem', 10000), jasa('Oli', 20000)] });
  await w.potongan(id, 25000);
  const [a, b] = (await w.get('servis', id)).baris;
  await tolakTetap(w, () => w.hapusBaris(id, b.id), /Potongan nota Rp25\.000 jadi lebih besar dari jumlahnya \(Rp10\.000\)/);
  await tolakTetap(w, () => w.jawab(id, b.id, 'tidak'), /Kecilkan potongan notanya dulu/);
  await tolakTetap(w, () => w.ubahBaris(id, a.id, { harga: '0' }), /Kecilkan potongan/);
  await tolakTetap(w, () => w.potongan(id, 30001), /lebih besar dari jumlahnya/);
});
test('suku cadang dibawa pelanggan berharga nol dan tidak menyentuh stok', async () => {
  const w = dunia();
  const x = await w.suku('Oli', { kini: '3' });
  await w.cepat({ baris: [barang('Oli', 1, 99000, { suku: x, asal: 'bawa', beli: '50000' }), jasa('Pasang', 10000)] });
  assert.equal(await w.stok(x), 3);
  const sv = [...(await w.s()).servis.values()][0];
  assert.deepEqual([sv.baris[0].harga, sv.baris[0].beli, uangServis(sv).total], [0, null, 10000]);
});
test('servis cepat tidak bertanya soal persetujuan dan notanya tidak menulis "disetujui"', async () => {
  const w = dunia();
  const { servis, nota } = await w.cepat({ baris: [jasa('Ganti oli', 15000), barang('Oli', 1, 60000)], bayar: '75.000', caraBayar: 'qris', serah: 'ya' });
  const sv = await w.get('servis', servis);
  assert.equal(pakaiPerkiraan(sv), false);
  assert.deepEqual([sv.keadaan, sv.serah, uangServis(sv).sisa], ['serah', w.hari, 0]);
  const t = kePolos(susunNota(await w.repo.isiNota(nota)));
  assert.doesNotMatch(t, /setuju|perkiraan/i);
  assert.match(t, /Total: Rp75\.000/);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [jasa('x', 1000)], bayar: '1001', caraBayar: 'tunai' }), /lebih besar dari totalnya/);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [jasa('x', 1000)], bayar: '1000' }), /Cara bayar belum dipilih/);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [] }), /Belum ada jasa atau suku cadang/);
});
test('baris belum dijawab boleh dicentang "pelanggan sudah tahu", dan itu tercatat', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('CVT', 75000)] });
  await w.repo.buatPerkiraan(id);
  await w.terbit(id, { tahu: true });
  const b = (await w.get('servis', id)).baris[0];
  assert.deepEqual([jawaban(b), b.setuju.lewat, b.setuju.nilai], ['setuju', 'tahu', 75000]);
});
test('perkiraan awal boleh disusun ulang selama belum ada jawaban; baris hapus tetap tertelusur', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('CVT', 75000), jasa('Rem', 30000)] });
  await w.repo.buatPerkiraan(id);
  const [a, b] = (await w.get('servis', id)).baris;
  await w.hapusBaris(id, b.id);
  await w.ubahBaris(id, a.id, { harga: '70000' });
  const x = telusur(await w.get('servis', id));
  assert.deepEqual([x.awal, x.total, x.beda.map((y) => [y.nama, y.awal, y.kini, y.ket])], [105000, 70000, [['CVT', 75000, 70000, 'belum dijawab pelanggan'], ['Rem', 30000, 0, 'tidak jadi']]]);
  await w.jawab(id, a.id, 'setuju');
  await tolakTetap(w, () => w.repo.buatPerkiraan(id), /Sudah ada jawaban pelanggan/);
});
test('nota aktif mengunci isi, tetapi tidak mengunci pembayaran, keadaan, dan catatan', async () => {
  const w = dunia();
  const { servis, nota } = await w.cepat({ km: '1000', baris: [jasa('CVT', 75000)] });
  const b = (await w.get('servis', servis)).baris[0];
  for (const f of [() => w.tambah(servis, jasa('x', 1)), () => w.ubahBaris(servis, b.id, { harga: '1' }), () => w.hapusBaris(servis, b.id), () => w.jawab(servis, b.id, 'tidak'), () => w.potongan(servis, 1), () => w.repo.buatPerkiraan(servis)]) await tolakTetap(w, f, /Nota 0001 sudah terbit, jadi isinya terkunci/);
  await tolakTetap(w, () => w.info(servis, { km: '1001' }), /Tanggal dan KM sudah tertulis di nota 0001/);
  await tolakTetap(w, () => w.keadaan(servis, 'batal'), /Batalkan notanya dulu/);
  await w.info(servis, { catatan: 'motor sering telat' });
  await w.bayar(servis, 50000);
  await tolakTetap(w, () => w.bayar(servis, 25001), /Sisa tagihannya Rp25\.000/);
  await w.keadaan(servis, 'serah');
  await w.batalNota(nota);
  await tolakTetap(w, () => w.batalNota(nota), /sudah dibatalkan/);
  await w.ubahBaris(servis, b.id, { harga: '60000' });
  const n2 = await w.terbit(servis);
  assert.deepEqual([(await w.get('nota', n2)).total, (await w.repo.isiNota(n2)).dibayar], [60000, 50000]);
  assert.match(kePolos(susunNota(await w.repo.isiNota(nota), { batal: (await w.get('nota', nota)).batal })), /BATAL\. Nota ini dibatalkan 3 Feb 2027/);
});
test('batal nota tidak mengembalikan suku cadang ke rak, nota pengganti tidak mengambil dua kali', async () => {
  const w = dunia();
  const x = await w.suku('Busi', { kini: '5' });
  const { servis, nota } = await w.cepat({ baris: [barang('Busi', 2, 20000, { suku: x })] });
  assert.equal(await w.stok(x), 3);
  await w.batalNota(nota);
  assert.equal(await w.stok(x), 3);
  const b = (await w.get('servis', servis)).baris[0];
  // jumlahnya dikecilkan: kelebihannya tetap di luar sampai dikembalikan, dan nota baru tidak mengubahnya
  await w.ubahBaris(servis, b.id, { jml: '1' });
  await w.terbit(servis);
  assert.equal(await w.stok(x), 3);
  assert.equal((await w.baris(servis, b.id)).ambil, 2000);
  await w.repo.kembaliRak(servis, b.id);
  assert.equal(await w.stok(x), 4);
  await tolakTetap(w, () => w.repo.kembaliRak(servis, b.id, true), /masih berlaku/);
});
test('sudah diambil dari rak: ganti barang ditolak, hapus baris harus memilih kembali atau tidak', async () => {
  const w = dunia();
  const [x, y] = [await w.suku('Busi', { kini: '5' }), await w.suku('Kampas', { kini: '5' })];
  const id = await w.titip({ baris: [barang('Busi', 1, 20000, { suku: x })] });
  const b = (await w.get('servis', id)).baris[0];
  await w.repo.ambilRak(id, b.id);
  await w.repo.ambilRak(id, b.id); // ketukan dobel
  assert.equal(await w.stok(x), 4);
  await tolakTetap(w, () => w.ubahBaris(id, b.id, { suku: y }), /sudah diambil dari rak\. Kembalikan/);
  await tolakTetap(w, () => w.hapusBaris(id, b.id), /Pilih dulu: barangnya kembali ke rak, atau tidak/);
  await w.hapusBaris(id, b.id, 'ya');
  assert.equal(await w.stok(x), 5);
});
test('urutan stok menurut waktu dimasukkan, juga kalau jam perangkat mundur; stok bisa tidak dihitung sama sekali', async () => {
  const w = dunia();
  const x = await w.suku('Busi', { kini: '5' });
  await w.gerak(x, 'hitung', 9);
  w.ke('2027-02-01'); // jam mundur dua hari
  await w.cepat({ tgl: '2027-01-20', baris: [barang('Busi', 2, 20000, { suku: x })] });
  assert.equal(await w.stok(x), 7);
  const y = await w.suku('Baut', { stok: 'tidak', kini: '' });
  await w.cepat({ pelat: 'B 2 B', baris: [barang('Baut', 3, 1000, { suku: y })] });
  await tolakTetap(w, () => w.gerak(y, 'masuk', 1), /Stok Baut tidak dihitung/);
  const v = await w.get('suku', y);
  await tolakTetap(w, () => w.repo.simpanSuku({ ...v, harga: '1', beli: '', min: '', stok: 'ya', kini: '' }), /Jumlah di rak sekarang belum diisi/);
  await w.repo.simpanSuku({ ...v, harga: '1000', beli: '', min: '', stok: 'ya', kini: '10' });
  assert.equal(await w.stok(y), 10); // yang dipakai sebelum dihitung tidak mengurangi
});
test('harga daftar yang berubah tidak mengubah baris lama', async () => {
  const w = dunia();
  const x = await w.suku('Busi');
  const { servis } = await w.cepat({ baris: [barang('Busi', 1, 50000, { suku: x, beli: '30000' })] });
  await w.gerak(x, 'masuk', 5, { beli: '41000' });
  await w.repo.simpanSuku({ ...await w.get('suku', x), harga: '70000', beli: '45000', min: '', stok: 'ya' });
  const b = (await w.get('servis', servis)).baris[0];
  assert.deepEqual([b.harga, b.beli, (await w.get('suku', x)).beli], [50000, 30000, 45000]);
});
test('suku cadang baru langsung masuk daftar, yang bernama sama ditolak', async () => {
  const w = dunia();
  await w.cepat({ baris: [barang('Lampu depan', 1, 45000, { daftar: true, beli: '30000', satuan: 'pcs' })] });
  const x = [...(await w.s()).suku.values()][0];
  assert.deepEqual([x.nama, x.harga, x.beli, x.stok], ['Lampu depan', 45000, 30000, false]);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [barang('LAMPU  depan', 1, 45000, { daftar: true })] }), /sudah ada di daftar suku cadang/);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [barang('X', 1, 1, { suku: 'hilang' })] }), /sudah tidak ada di daftar\. Pilih lagi/);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 2 B', baris: [jasa('X', 1, { montir: ['hilang'] })] }), /Montir untuk X sudah tidak ada/);
});
test('servis batal: uang muka tampil belum dikembalikan sampai dicatat kembali', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('Turun mesin', 500000)] });
  await w.bayar(id, 100000);
  await w.keadaan(id, 'batal');
  assert.match(halamanServis(await w.s(), w.hari).butuh[0].alasan[0].teks, /Batal, uang Rp100\.000 belum dikembalikan/);
  await tolakTetap(w, () => w.bayar(id, 1000), /batal, jadi tidak menerima pembayaran/);
  await w.bayar(id, 100000, { jenis: 'kembali' });
  assert.equal(halamanServis(await w.s(), w.hari).butuh.length, 0);
  await tolakTetap(w, () => w.tambah(id, jasa('x', 1)), /sudah batal/);
});
test('pembayaran salah catat: hari yang sama dihapus, hari lain dibetulkan tanpa mengubah laporan lama', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('x', 100000)] });
  const a = await w.bayar(id, 30000);
  const lama = await w.repo.betulkanBayar(id, a);
  assert.equal((await w.get('servis', id)).bayar.length, 0);
  await w.repo.urungkan(lama);
  assert.equal((await w.get('servis', id)).bayar.length, 1);
  w.ke('2027-02-04');
  const kemarin = laporan(await w.s(), '2027-02-03', '2027-02-03');
  assert.equal(await w.repo.betulkanBayar(id, a), null);
  assert.deepEqual(laporan(await w.s(), '2027-02-03', '2027-02-03'), kemarin);
  assert.equal(laporan(await w.s(), '2027-02-04', '2027-02-04').uang.tunai, -30000);
  assert.equal(uangServis(await w.get('servis', id)).dibayar, 0);
  await tolakTetap(w, () => w.repo.betulkanBayar(id, a), /sudah dibetulkan/);
});
test('laporan: nota batal dikurangkan pada hari dibatalkan, hari lama tetap, tanpa harga beli disebut belum lengkap', async () => {
  const w = dunia('2027-01-31');
  const m = await w.montir('A', '10');
  const { nota } = await w.cepat({ baris: [jasa('CVT', 100000, { montir: [m] }), barang('Belt', 1, 50000, { asal: 'beli', beli: '30000' })], potonganNota: '5000', bayar: '45000', caraBayar: 'transfer' });
  await w.cepat({ pelat: 'B 2 B', baris: [barang('Baut', 2, 1000)] });
  const jan = laporan(await w.s(), ...rentangBulan('2027-01-15'));
  assert.deepEqual([jan.terbit, jan.kendaraan, jan.jasa, jan.suku, jan.potongan, jan.total, jan.beli, jan.komisi, jan.masuk, jan.belumDibayar], [2, 2, 100000, 52000, 5000, 147000, 30000, 10000, 45000, 102000]);
  assert.deepEqual([jan.lengkap, jan.tanpaBeli], [false, 2000]);
  w.ke('2027-02-02');
  await w.batalNota(nota);
  const { belumDibayar, ...tetap } = laporan(await w.s(), ...rentangBulan('2027-01-15'));
  const { belumDibayar: dulu, ...lama } = jan;
  assert.deepEqual(tetap, lama);
  assert.deepEqual([dulu, belumDibayar], [102000, 2000]); // keadaan sekarang, bukan keadaan hari itu
  const feb = laporan(await w.s(), ...rentangBulan('2027-02-15'));
  assert.deepEqual([feb.batal, feb.terbit, feb.total, feb.beli, feb.komisi, feb.sisa], [1, 0, -145000, -30000, -10000, -105000]);
  assert.deepEqual([geserBulan('2027-03-31', -1), geserBulan('2027-01-31', 1), geserBulan('2027-01-05', -1)], ['2027-02-01', '2027-02-01', '2026-12-01']);
});
test('komisi: belum lunas disebut terpisah, bayar lebih harus sengaja, persen lama tetap di nota', async () => {
  const w = dunia();
  const m = await w.montir('A', '35');
  const { servis } = await w.cepat({ baris: [jasa('CVT', 100000, { montir: [m] })] });
  assert.deepEqual([(await w.saldo(m)).saldo, (await w.saldo(m)).belumLunas], [35000, 35000]);
  await w.repo.simpanMontir({ ...await w.get('montir', m), persen: '50' });
  await w.bayar(servis, 100000);
  assert.deepEqual([(await w.saldo(m)).saldo, (await w.saldo(m)).belumLunas], [35000, 0]);
  await tolakTetap(w, () => w.upah(m, 40000), /lebih besar dari saldonya \(Rp35\.000\).*bayar lebih dulu/);
  await w.upah(m, 40000, { lebih: true });
  assert.equal((await w.saldo(m)).saldo, -5000);
  const { v } = await w.get('montir', m);
  await tolakTetap(w, () => w.repo.hapusMontir(m, v), /sudah punya catatan pekerjaan/);
});
test('servis ulang: menunjuk baris lama, garansinya disebut menurut catatan', async () => {
  const w = dunia();
  const { servis } = await w.cepat({ km: '10000', serah: 'ya', baris: [jasa('Rem', 50000, { gHari: '30', gKm: '1000' })] });
  const lama = await w.get('servis', servis);
  w.ke('2027-02-20');
  const id = (await w.baru({ kendaraan: lama.kendaraan, km: '10.900', ulang: { servis, baris: lama.baris[0].id }, baris: [jasa('Rem', 0)] })).servis;
  const sv = await w.get('servis', id);
  assert.deepEqual([sv.ulang.servis, uangServis(sv).total], [servis, 0]);
  const g = garansiServis(await w.s(), lama, sv.tgl, sv.km)[0].g;
  assert.deepEqual([g.k, g.teks], ['jalan', 'sampai 5 Mar 2027, sampai KM 11.000']);
  assert.equal(garansiJalan(await w.s(), lama.kendaraan, w.hari).length, 1);
  await w.terbit(id);
  await tolakTetap(w, () => w.baru({ kendaraan: lama.kendaraan, ulang: { servis: 'x', baris: 'y' } }), /Servis lama yang ditunjuk sudah tidak ada/);
  // spidometer diganti sesudahnya: bagian KM tidak lagi bisa dibandingkan
  await w.baru({ kendaraan: lama.kendaraan, km: '5', kmAlasan: 'spido' });
  assert.match(garansiJalan(await w.s(), lama.kendaraan, w.hari)[0].g.teks, /tidak berurutan/);
});
test('pengingat: bulan dijepit, urut tanggal, digabung per kendaraan, dan ditandai', async () => {
  const w = dunia('2027-01-31');
  const { servis } = await w.cepat({ km: '12000', nama: 'Budi', wa: '0812345678', merek: 'Vario', baris: [jasa('Ganti oli', 1)], berikut: [
    { id: 'a', nama: 'Ganti oli', cara: 'bulan', isi: '1', km: '14.000' }, { id: 'b', nama: 'CVT', cara: '', isi: '', km: '20000' }, { id: 'c', nama: 'Rem', cara: 'tgl', isi: '2027-02-10', km: '' }] });
  let l = daftarIngat(await w.s());
  assert.deepEqual(l.map((x) => [x.tgl, x.l.map((y) => [y.r.nama, y.r.tgl])]), [['2027-02-10', [['Rem', '2027-02-10'], ['Ganti oli', '2027-02-28'], ['CVT', '']]]]);
  assert.deepEqual(daftarIngat(await w.s(), '2027-02-10')[0].l.map((y) => y.r.nama), ['Rem']);
  const t = teksIngat(l[0].l.map((y) => y.r), { k: l[0].k, pemilik: 'Budi', bengkel: { ...SETELAN_AWAL, nama: 'Bengkel Uji' } });
  assert.match(t, /Halo Budi, dari Bengkel Uji\./);
  assert.match(t, /- Ganti oli: 28 Feb 2027 atau di KM 14\.000/);
  assert.deepEqual(isianTerakhir(await w.s(), ' ganti OLI '), { bulan: 1, km: 2000 });
  const u = await w.repo.tandaiIngat(l[0].l.map((y) => ({ servis, id: y.r.id })));
  assert.equal((await w.get('servis', servis)).berikut[0].ingat, w.hari);
  await w.repo.urungkan(u);
  assert.equal((await w.get('servis', servis)).berikut[0].ingat, '');
  // dikerjakan lagi: yang lama selesai
  w.ke('2027-02-25');
  await w.cepat({ kendaraan: l[0].k.id, km: '13000', baris: [jasa('ganti oli', 1)] });
  l = daftarIngat(await w.s());
  assert.deepEqual(l[0].l.map((y) => y.r.nama), ['Rem', 'CVT']);
  await w.repo.tutupIngat([{ servis, id: 'c' }]);
  assert.deepEqual(pengingat(await w.s(), l[0].k.id).map((y) => y.r.nama), ['CVT']);
});
test('servis berikutnya: masukan buruk ditolak', async () => {
  const w = dunia();
  const id = await w.titip({ km: '12000', baris: [jasa('x', 1)] });
  for (const [x, pola] of [[{ nama: 'Oli' }, /Isi tanggal, jumlah bulan, atau KM/], [{ nama: '', isi: '2' }, /Nama hal/], [{ nama: 'Oli', cara: 'tgl', isi: '?' }, /belum lengkap/], [{ nama: 'Oli', cara: 'tgl', isi: '2027-02-03' }, /harus sesudah/], [{ nama: 'Oli', km: '12000' }, /harus lebih besar dari KM servis ini/]]) await tolakTetap(w, () => w.berikut(id, [x]), pola);
  await tolakTetap(w, () => w.berikut(id, [{ nama: 'Oli', isi: '1' }, { nama: 'oli', isi: '2' }]), /ditulis dua kali/);
  await tolakTetap(w, () => w.berikut(id, Array.from({ length: 6 }, (_, i) => ({ nama: `a${i}`, isi: '1' }))), /paling banyak 5/);
});
test('pemilik: nama dan nomor sama memakai orang yang sama, hapus data membersihkan nota', async () => {
  const w = dunia();
  await w.cepat({ nama: 'Budi', wa: '0812345678', baris: [jasa('x', 50000)] });
  await w.cepat({ pelat: 'B 2 B', nama: 'budi', wa: '+62812345678', baris: [jasa('x', 50000)] });
  let s = await w.s();
  assert.equal(s.pemilik.size, 1);
  await tolakTetap(w, () => w.cepat({ pelat: 'B 3 C', wa: '0812345678', baris: [jasa('x', 1)] }), /Nama pemilik belum diisi/);
  const [p] = s.pemilik.values();
  await w.repo.hapusPemilik(p.id, p.v);
  s = await w.s();
  const x = s.pemilik.get(p.id);
  assert.deepEqual([x.nama, x.wa, x.jangan], ['dihapus', '', true]);
  for (const n of s.nota.values()) { const isi = await w.repo.isiNota(n.id); assert.deepEqual([isi.pemilik, isi.total], ['dihapus', 50000]); }
  assert.doesNotMatch(w.db.snapshot(), /udi"|812345678/);
  assert.equal(laporan(s, w.hari, w.hari).total, 100000);
  await tolakTetap(w, () => w.repo.simpanPemilik({ ...x, nama: 'Lagi' }), /sudah dihapus/);
});
test('ganti pemilik: servis yang masih terbuka ikut, nota lama tidak', async () => {
  const w = dunia();
  const { servis } = await w.cepat({ nama: 'Budi', wa: '0812345678', baris: [jasa('x', 1)] });
  const k = await w.kendaraan('B 1234 ABC');
  const buka = (await w.baru({ kendaraan: k.id, baris: [jasa('y', 1)] })).servis;
  await w.gantiPemilik(k.id, 'Siti', '0813999999');
  const s = await w.s();
  const nama = (id) => s.pemilik.get(s.servis.get(id).pemilik).nama;
  assert.deepEqual([nama(servis), nama(buka), s.kendaraan.get(k.id).pemilikLama.length], ['Budi', 'Siti', 1]);
  await tolakTetap(w, () => w.gantiPemilik(k.id, 'siti', '0813999999'), /masih orang yang sama/);
});
test('nomor nota: awalan, mulai dari nomor lama, tidak pernah mundur', async () => {
  const w = dunia();
  await w.setelan({ nama: 'Bengkel Uji', awalan: 'BU-', urut: '120' });
  const { nota, servis } = await w.cepat({ baris: [jasa('x', 1)] });
  assert.equal((await w.get('nota', nota)).no, 'BU-0121');
  await tolakTetap(w, () => w.setelan({ urut: '120' }), /tidak bisa lebih kecil dari 121/);
  await w.batalNota(nota);
  assert.equal((await w.get('nota', await w.terbit(servis))).no, 'BU-0122');
});
test('nama montir di nota hanya kalau diaktifkan', async () => {
  const w = dunia();
  const m = await w.montir('DediMontir', '35');
  const a = await w.cepat({ baris: [jasa('x', 1, { montir: [m] })] });
  assert.doesNotMatch(kePolos(susunNota(await w.repo.isiNota(a.nota))), /DediMontir/);
  await w.setelan({ montirTampil: true });
  const b = await w.cepat({ pelat: 'B 2 B', baris: [jasa('x', 1, { montir: [m] })] });
  assert.match(kePolos(susunNota(await w.repo.isiNota(b.nota))), /Dikerjakan DediMontir/);
});
test('nota yang sudah terbit tidak berubah; keadaan sesudahnya disebut terpisah', async () => {
  const w = dunia();
  const { servis, nota } = await w.cepat({ km: '1000', baris: [jasa('Rem', 80000, { gHari: '7', gKm: '500' })], bayar: '30000', caraBayar: 'tunai' });
  const beku = await w.repo.isiNota(nota);
  w.ke('2027-02-05');
  await w.bayar(servis, 50000);
  await w.keadaan(servis, 'serah');
  assert.deepEqual(await w.repo.isiNota(nota), beku);
  const t = kePolos(susunNota(beku, { kini: { dibayar: 80000, serah: '2027-02-05' }, hari: w.hari }));
  assert.match(t, /Sudah dibayar: Rp30\.000\nSisa: Rp50\.000/);
  assert.match(t, /SESUDAH NOTA TERBIT, KEADAAN 5 FEB 2027\n\nSudah dibayar: Rp80\.000\nSisa: Rp0\nDiserahkan: 5 Feb 2027/);
  assert.match(t, /Garansi 7 hari atau 500 KM, sampai 12 Feb 2027 atau KM 1\.500, mana yang lebih dulu/);
});
test('halaman Servis dihitung ulang lewat tengah malam', async () => {
  const w = dunia();
  const id = await w.titip({ janji: '2027-02-03' });
  assert.equal(halamanServis(await w.s(), '2027-02-03').jalan.length, 1);
  assert.match(alasanTindakan(await w.get('servis', id), null, '2027-02-04')[0].teks, /Lewat janji 1 hari \(3 Feb 2027\)/);
});
test('riwayat lama: tanpa nota, tanpa pembayaran, tidak masuk laporan atau daftar tindakan', async () => {
  const w = dunia();
  await tolakTetap(w, () => w.baru({ pelat: 'B 1 A', cara: 'riwayat', tgl: '2026-05-01', baris: [jasa('x', 1000)], bayar: '1000', caraBayar: 'tunai' }), /tidak memuat pembayaran/);
  const { servis } = await w.baru({ pelat: 'B 1 A', cara: 'riwayat', tgl: '2026-05-01', baris: [jasa('x', 1000)], berikut: [{ id: 'q', nama: 'Oli', cara: 'bulan', isi: '9', km: '' }] });
  const s = await w.s();
  assert.equal(halamanServis(s, w.hari).butuh.length, 0);
  assert.equal(laporan(s, '2026-05-01', '2026-05-01').total, 0);
  assert.equal(daftarIngat(s)[0].tgl, '2027-02-01');
  await tolakTetap(w, () => w.bayar(servis, 1), /riwayat tanpa nota/);
  await w.info(servis, { tgl: '2026-06-01' }).catch((e) => assert.match(e.message, /sesudah tanggal diserahkan/));
});
test('saran tertunda bisa ditutup dan diurungkan', async () => {
  const w = dunia();
  const id = await w.titip({ baris: [jasa('CVT', 1000), jasa('Rem', 2000)] });
  const b = (await w.get('servis', id)).baris[1];
  await w.jawab(id, b.id, 'tidak');
  await w.terbit(id, { tahu: true });
  const k = (await w.get('servis', id)).kendaraan;
  const x = await w.repo.tutupSaran(id, b.id);
  assert.equal(saranTunda(await w.s(), k).length, 0);
  await w.repo.urungkan(x);
  assert.equal(saranTunda(await w.s(), k).length, 1);
  await w.repo.tutupSaran(id, b.id);
  await tolakTetap(w, async () => { await w.repo.urungkan({ ...x, jejak: [{ ...x.jejak[0], ke: 'lain' }] }); }, /sudah diubah lagi/);
});
test('pertanyaan ke pelanggan: hanya yang belum dijawab, dengan alasan dan total baru', async () => {
  const w = dunia();
  const id = await w.titip({ nama: 'Budi', baris: [jasa('CVT', 75000), barang('Kampas', 2, 40000, { alasan: 'sudah tipis' }), jasa('Cuci', 0)] });
  await w.repo.buatPerkiraan(id);
  await w.jawab(id, (await w.get('servis', id)).baris[0].id, 'setuju');
  const t = teksTanya(untukPelanggan(await w.get('servis', id)), { k: await w.kendaraan('B 1234 ABC'), pemilik: 'Budi', bengkel: SETELAN_AWAL });
  assert.equal(t, 'Halo Budi.\nUntuk B 1234 ABC (Motor), mohon jawabannya:\n\n1. Kampas: Rp80.000 (2)\n   Alasannya: sudah tipis.\n\nYang sudah disetujui: Rp75.000.\nTotal kalau semuanya disetujui: Rp155.000.\nMohon dibalas "setuju" atau "tidak dulu" untuk tiap nomor. Terima kasih.');
});
test('CSV tidak bisa dibaca sebagai rumus dan bertanda internal', async () => {
  const w = dunia();
  const m = await w.montir('=1+1', '35');
  await w.cepat({ nama: '+62', sebutan: '@x', baris: [jasa('=HYPERLINK("x")', 10000, { montir: [m] }), barang('-2;=1', 1, 5000)], bayar: '15000', caraBayar: 'tunai' });
  const s = await w.s();
  for (const f of [csvServis, csvBayar, csvKomisi]) {
    const t = f(s, w.hari, false);
    assert.match(t, /^\uFEFF"INTERNAL, jangan diberikan ke pelanggan"/);
    for (const sel of t.replace(/^\uFEFF/, '').split(/\r\n|,|;/)) assert.doesNotMatch(sel, /^"?\s*[=+@]/, sel);
  }
  assert.match(csvBayar(s, w.hari, true), /DATA CONTOH/);
  assert.match(csvKomisi(s, w.hari, false), /,35%,10000,3500,3500,/);
});
test('tanggal sekitar pergantian waktu musim panas tidak bergeser', () => {
  assert.equal(geser('2027-03-13', 1), '2027-03-14');
  assert.equal(geser('2027-03-14', 1), '2027-03-15');
  assert.equal(selisih('2027-11-06', '2027-11-08'), 2);
});
test('saldo komisi montir yang tidak punya catatan adalah nol', async () => {
  const w = dunia();
  const m = await w.montir('A', '0');
  assert.deepEqual(saldoKomisi(await w.s()).get(m), { diperoleh: 0, dibatalkan: 0, dibayar: 0, saldo: 0, belumLunas: 0 });
});
