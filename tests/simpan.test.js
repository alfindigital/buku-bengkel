// Penyimpanan: dua tab, ketukan dobel, gagal simpan, urungkan, dan cadangan (utuh, rusak, dan yang janggal).
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jasa, barang, tolakTetap } from './bantu.js';
import { bacaCadangan } from '../js/cadangan.js';
import { createRepo, capIsi } from '../js/repo.js';
import { STORES, SEMUA_STORE } from '../js/skema.js';
import { jelaskan, GAGAL_SIMPAN, GALAT_LAIN } from '../js/galat.js';
import { uangServis } from '../js/uang.js';

async function isi() {
  const w = dunia();
  const m = await w.montir('Dedi', '35');
  const x = await w.suku('Kampas', { kini: '5' });
  await w.setelan({ nama: 'Bengkel Uji', awalan: 'BU-' });
  const a = await w.cepat({ nama: 'Budi', wa: '0812345678', km: '1000', baris: [jasa('CVT', 75000, { montir: [m] }), barang('Kampas', 1, 85000, { suku: x, beli: '50000' })], bayar: '160000', caraBayar: 'tunai', serah: 'ya', berikut: [{ id: 'r', nama: 'Oli', cara: 'bulan', isi: '2', km: '3000' }] });
  const b = await w.titip({ pelat: 'B 2 B', baris: [jasa('Rem', 30000)] });
  await w.upah(m, 10000);
  return { w, m, x, a, b };
}
const teks = async (w) => new Blob((await w.repo.cadangan()).potongan).text();

test('dua tab menerbitkan nota servis yang sama: hanya satu berhasil, yang lain diberi tahu', async () => {
  const { w, b } = await isi();
  const lain = w.lain();
  await lain.muat();
  const f = { servis: b, tgl: w.hari, bekas: '', berikut: [] };
  const hasil = await Promise.allSettled([w.repo.terbitkan({ ...f, id: 'nA' }), lain.terbitkan({ ...f, id: 'nB' })]);
  assert.deepEqual(hasil.map((x) => x.status), ['fulfilled', 'rejected']);
  assert.match(hasil[1].reason.message, /Nota BU-0002 sudah terbit/);
  assert.match(hasil[1].reason.ke[1], /#\/nota\/nA/);
  const s = await w.s();
  assert.deepEqual([...s.nota.values()].map((n) => n.nomor), [1, 2]);
});
test('dua tab menerbitkan nota servis berbeda bersamaan: nomornya tidak ganda', async () => {
  const w = dunia();
  const id = [];
  for (let i = 0; i < 6; i += 1) id.push(await w.titip({ pelat: `B ${i + 1} A`, baris: [jasa('x', 1000)] }));
  const tab = [w.repo, w.lain(), w.lain()];
  await Promise.all(id.map((servis, i) => tab[i % 3].terbitkan({ id: `n${i}`, servis, tgl: w.hari, bekas: '', berikut: [] })));
  assert.deepEqual([...(await w.s()).nota.values()].map((n) => n.nomor).sort(), [1, 2, 3, 4, 5, 6]);
});
test('ketukan dobel tidak membuat dua servis, dua nota, atau dua pembayaran', async () => {
  const w = dunia();
  const f = w.isian({ pelat: 'B 1 A', cara: 'cepat', baris: [jasa('x', 1000)], bayar: '1000', caraBayar: 'tunai' });
  const [a, b] = await Promise.all([w.repo.baru(f), w.repo.baru(f)]);
  assert.deepEqual(a, b);
  await tolakTetap(w, () => w.repo.baru({ ...f, km: '5' }), /bertanda sama/);
  const id = await w.titip({ pelat: 'B 2 B', baris: [jasa('x', 9000)] });
  const p = { id: 'p1', servis: id, jenis: 'masuk', nilai: '5000', cara: 'tunai', tgl: w.hari, lihat: 0 };
  await Promise.all([w.repo.bayar(p), w.repo.bayar(p)]);
  await tolakTetap(w, () => w.repo.bayar({ ...p, nilai: '6000' }), /bertanda sama/);
  const r = { ...jasa('y', 500), id: 'b1', servis: id };
  await Promise.all([w.repo.simpanBaris(r), w.repo.simpanBaris(r)]);
  await tolakTetap(w, () => w.repo.simpanBaris({ ...r, harga: '600' }), /bertanda sama/);
  const baru = { ...barang('Lampu', 1, 45000, { daftar: true }), id: 'b2', servis: id };
  await Promise.all([w.repo.simpanBaris(baru), w.repo.simpanBaris(baru)]);
  const s = await w.s();
  assert.deepEqual([s.servis.size, s.nota.size, s.servis.get(id).bayar.length, s.servis.get(id).baris.length, s.suku.size], [2, 1, 1, 3, 1]);
});
test('pembayaran dan komisi dari tab yang basi ditolak', async () => {
  const { w, m, b } = await isi();
  await w.bayar(b, 10000);
  await tolakTetap(w, () => w.bayar(b, 20000, { lihat: 0 }), /baru saja berubah menjadi Rp10\.000/);
  await tolakTetap(w, () => w.upah(m, 1000, { lihat: 26250 }), /Saldo komisi Dedi baru saja berubah menjadi Rp16\.250/);
  const r = (await w.get('servis', b)).baris[0];
  const v = capIsi(await w.get('servis', b));
  await w.ubahBaris(b, r.id, { harga: '31000' });
  await tolakTetap(w, () => w.terbit(b, { v }), /sudah diubah atau dihapus/);
  await tolakTetap(w, () => w.repo.jawab(b, r.id, 30000, 'setuju', 'wa'), /baru saja berubah menjadi Rp31\.000/);
  await tolakTetap(w, () => w.repo.simpanBaris({ ...jasa('Rem', 1), servis: b, id: r.id, v: 'basi' }), /sudah diubah atau dihapus/);
});
test('gagal simpan di penulisan mana pun tidak meninggalkan data campuran', async () => {
  const { w, b, a } = await isi();
  const aksi = [
    () => w.repo.baru(w.isian({ pelat: 'B 7 G', cara: 'cepat', nama: 'Eka', baris: [jasa('x', 1000), barang('Baru', 1, 5000, { daftar: true })], bayar: '6000', caraBayar: 'tunai' })),
    () => w.terbit(b), () => w.batalNota(a.nota), () => w.bayar(b, 1000), () => w.gerak('i2', 'masuk', 1, { beli: '9000' }),
    async () => { const p = [...(await w.s()).pemilik.values()][0]; return w.repo.hapusPemilik(p.id, p.v); },
  ];
  for (const f of aksi) {
    const awal = w.db.snapshot();
    let n = 0;
    for (;;) {
      n += 1;
      w.db.arm(n);
      let galat = null;
      try { await f(); } catch (err) { galat = err; }
      w.db.failAt = 0;
      if (!galat) break;
      assert.equal(jelaskan(galat), GAGAL_SIMPAN);
      assert.equal(w.db.snapshot(), awal);
    }
    assert.ok(n > 2, `${n}`);
  }
  w.db.failCommit = true;
  const awal = w.db.snapshot();
  await assert.rejects(w.bayar(b, 2000));
  w.db.failCommit = false;
  assert.equal(w.db.snapshot(), awal);
  await w.bayar(b, 2000); // sesudah gagal tetap bisa dipakai
  assert.equal(jelaskan(new TypeError('x')), GALAT_LAIN);
});
test('urungkan: kembali utuh, dan ditolak kalau artinya sudah berubah', async () => {
  const { w, b, m } = await isi();
  // baris
  const r = (await w.get('servis', b)).baris[0];
  let x = await w.hapusBaris(b, r.id);
  await w.repo.urungkan(x);
  await w.repo.urungkan(x); // dobel
  assert.deepEqual((await w.get('servis', b)).baris, [r]);
  x = await w.hapusBaris(b, r.id);
  await w.tambah(b, jasa('Lain', 1000));
  await w.terbit(b);
  await tolakTetap(w, () => w.repo.urungkan(x), /isinya terkunci/);
  // pembayaran: tagihannya sudah lunas oleh catatan lain
  const p = await w.bayar(b, 1000);
  x = await w.repo.betulkanBayar(b, p);
  await w.bayar(b, 1000);
  await tolakTetap(w, () => w.repo.urungkan(x), /angkanya tidak lagi cocok/);
  // servis
  const c = await w.titip({ pelat: 'B 5 E' });
  x = await w.repo.hapusServis(c, (await w.get('servis', c)).v);
  const k = await w.kendaraan('B 5 E');
  const y = await w.repo.hapusKendaraan(k.id, k.v);
  await tolakTetap(w, () => w.repo.urungkan(x), /Kendaraannya sudah dihapus/);
  await w.repo.urungkan(y);
  await w.repo.urungkan(x);
  // komisi, montir, suku cadang
  const u = [...(await w.s()).upah.values()][0];
  x = await w.repo.hapusUpah(u.id, u.v);
  await w.repo.urungkan(x);
  assert.equal((await w.saldo(m)).dibayar, 10000);
  const z = await w.suku('Aki');
  x = await w.repo.hapusSuku(z, 1);
  await w.suku('AKI');
  await tolakTetap(w, () => w.repo.urungkan(x), /Nama "Aki" sudah dipakai lagi/);
  // sesudah pulihkan cadangan
  const cad = await bacaCadangan(new Blob([await teks(w)]));
  x = await w.repo.hapusMontir(await w.montir('Eko', '5'), 1);
  await w.repo.pulihkan(cad);
  await tolakTetap(w, () => w.repo.urungkan(x), /sudah diganti dari cadangan/);
});
test('cadangan pulang pergi, juga saat tanda waktunya gagal ditulis', async () => {
  const { w } = await isi();
  w.db.arm(1);
  const { potongan, tanda } = await w.repo.cadangan();
  w.db.failAt = 0;
  assert.equal(tanda, false);
  const p = await bacaCadangan(new Blob(potongan));
  assert.deepEqual([p.rusak.length, p.rusakLama], [0, 0]);
  const v = dunia();
  await v.titip({ pelat: 'B 99 Z' }); // tergantikan seluruhnya
  await v.repo.pulihkan(p);
  const [s, t] = [await w.s(), await v.s()];
  for (const k of STORES) assert.deepEqual([...t[k].values()].map((r) => ({ ...r, v: 0 })), [...s[k].values()].map((r) => ({ ...r, v: 0 })), k);
  assert.equal((await v.repo.isiNota([...t.nota.keys()][0])).pemilik, 'Budi');
  // nomor nota berlanjut, tidak mengulang
  const id = [...t.servis.values()].find((x) => !x.serah).id;
  assert.equal((await v.get('nota', await v.terbit(id))).no, 'BU-0002');
  // yang dirapikan editor tetap terbaca
  const rapi = await bacaCadangan(new Blob(['\uFEFF', JSON.stringify(JSON.parse(await new Blob(potongan).text()), null, 2)]));
  assert.equal(rapi.data.servis.size, s.servis.size);
});
test('cadangan rusak: bingkai ditolak, catatan cacat dipisah dan disebut', async () => {
  const { w, a } = await isi();
  const t = await teks(w);
  const baca = (x) => bacaCadangan(new Blob([x]));
  for (const x of ["", "halo", "{}", "[]", `{"app":"buku-proyek","versi":1,"jumlah":0,"baris":[\n]}\n`]) await assert.rejects(baca(x), /bukan (berkas )?cadangan Buku Bengkel/);
  await assert.rejects(baca(t.slice(0, t.length - 40)), /terpotong/);
  await assert.rejects(baca(t.replace(/\n\["montir".*\n/, '\n')), /terpotong/);
  await assert.rejects(baca(t.replace('"versi":1', '"versi":2')), /Versi/);
  const ganti = async (dari, ke) => { assert.ok(t.includes(dari), dari); return baca(t.replace(dari, ke)); };
  let p = await ganti('"total":160000,"beli"', '"total":160001,"beli"');
  assert.equal(p.data.nota.size, 0); // jumlahnya tidak cocok lagi: nota dan isinya dipisah
  assert.ok(p.rusak.length >= 1);
  p = await ganti('"dibayar":160000', '"dibayar":-5');
  assert.equal(p.data.nota.size, 0);
  p = await ganti('"persen":35000,"arsip"', '"persen":"35","arsip"');
  assert.equal(p.data.montir.size, 0);
  assert.equal(p.data.upah.size, 0); // pembayaran komisi tanpa montir ikut dipisah
  const baris = t.split('\n');
  const n = baris.findIndex((x) => x.startsWith('["nota"'));
  // dua nota aktif atau nomor ganda untuk servis yang sama tidak diterima diam-diam
  const kembar = baris.with(n, `${baris[n]}\n${baris[n].replace(a.nota, 'lain')}`).join('\n').replace(/"jumlah":(\d+)/, (_, x) => `"jumlah":${Number(x) + 1}`);
  p = await baca(kembar);
  assert.deepEqual([p.data.nota.size, p.rusak.length], [1, 1]);
  await w.repo.pulihkan(p);
  assert.equal((await w.s()).nota.size, 1);
});
test('catatan rusak di penyimpanan dipisah, sisanya tetap jalan, dan isinya ikut ke cadangan', async () => {
  const { w, a } = await isi();
  w.db.data.get('servis').set(a.servis, { ...w.db.data.get('servis').get(a.servis), km: 'dua belas' });
  const r = createRepo({ db: w.db, now: () => w.t });
  const s = await r.muat();
  assert.deepEqual(s.rusak.map((x) => x.store).sort(), ['nota', 'servis']);
  assert.equal(s.servis.size, 1);
  const p = await bacaCadangan(new Blob((await r.cadangan()).potongan));
  assert.deepEqual([p.rusak.length, p.rusakLama], [0, 3]); // servis, nota, dan isi notanya
  assert.match(await new Blob((await r.cadangan()).potongan).text(), /dua belas/);
});
test('pulihkan gagal di tengah: data lama tetap utuh', async () => {
  const { w } = await isi();
  const p = await bacaCadangan(new Blob([await teks(w)]));
  const v = dunia();
  await v.titip({ pelat: 'B 5 E' });
  const awal = v.db.snapshot();
  for (const n of [1, 3, 6, 9]) { v.db.arm(n); await assert.rejects(v.repo.pulihkan(p)); v.db.failAt = 0; assert.equal(v.db.snapshot(), awal); }
  await v.repo.pulihkan(p);
  assert.ok(await v.kendaraan('B 1234 ABC'));
});
test('mode contoh menolak unduh dan pulihkan cadangan', async () => {
  const { w } = await isi();
  const c = createRepo({ db: w.db, now: () => w.t, contoh: true });
  await tolakTetap(w, () => c.cadangan(), /Keluar dari contoh dulu/);
  await tolakTetap(w, () => c.pulihkan({}), /Keluar dari contoh dulu/);
});
test('isian lama di tab lain tidak menimpa data hasil pulihkan', async () => {
  const { w, b } = await isi();
  const p = await bacaCadangan(new Blob([await teks(w)]));
  const v = (await w.get('montir', 'i1')).v;
  await w.repo.pulihkan(p);
  await tolakTetap(w, () => w.repo.simpanMontir({ id: 'i1', v, nama: 'Lama', persen: '1' }), /sudah diubah atau dihapus/);
  assert.equal(uangServis(await w.get('servis', b)).total, 30000);
  assert.equal(SEMUA_STORE.length, 11);
});
