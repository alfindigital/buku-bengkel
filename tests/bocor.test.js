// Rahasia bengkel tidak pernah ikut ke nota, pertanyaan, pengingat, kartu riwayat, atau nama berkasnya.
// Semua kolom rahasia diisi penanda unik, lalu dicari di setiap keluaran untuk pelanggan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dunia, jasa, barang } from './bantu.js';
import { kePolos } from '../js/dok.js';
import { untukPelanggan, susunNota, teksTanya, teksIngat, susunKartu, tautanWa } from '../js/dokumen.js';
import { pengingat, servisKendaraan } from '../js/riwayat.js';
import { setelan } from '../js/skema.js';
import { csvServis, csvKomisi } from '../js/ekspor.js';

const angkaAda = (t, x) => new RegExp(`(^|\\D)${x}(\\D|$)`).test(t.replace(/(\d)\.(?=\d{3})/g, '$1'));
test('penanda rahasia tidak muncul di keluaran mana pun untuk pelanggan', async () => {
  const w = dunia();
  const rahasia = ['RHSmontirA', 'RHSmontirB', 'RHScatatan', 'RHSkendaraan', 'RHSstok', 'RHSupah'];
  await w.setelan({ nama: 'Bengkel BOLEH', awalan: 'BU-' });
  const [a, b] = [await w.montir('RHSmontirA', '37,317'), await w.montir('RHSmontirB', '41,719')];
  const x = await w.suku('Kampas BOLEH', { kini: '7919', beli: '61937', min: '7907' });
  await w.gerak(x, 'rusak', 1, { ket: 'RHSstok' });
  const isian = { nama: 'Budi BOLEH', wa: '081234567890', merek: 'Vario BOLEH', km: '12.000', catatan: 'RHScatatan', catatanKendaraan: 'RHSkendaraan', keluhan: 'bunyi', berikut: [{ id: 'r', nama: 'Oli BOLEH', cara: 'bulan', isi: '2', km: '14000' }],
    baris: [jasa('Rem BOLEH', 100003, { montir: [a, b], gHari: '7' }), barang('Kampas BOLEH', 2, 85000, { suku: x, beli: '61937' }), barang('Belt BOLEH', 1, 180000, { asal: 'beli', beli: '131719' })] };
  const { servis, nota } = await w.cepat({ ...isian, bayar: '50000', caraBayar: 'tunai' });
  await w.upah(a, 7331, { ket: 'RHSupah' });
  const kid = (await w.get('servis', servis)).kendaraan;
  const lain = (await w.baru({ kendaraan: kid, km: '12500', catatan: 'RHScatatan', baris: [jasa('CVT BOLEH', 75000, { montir: [a] }), barang('Kampas BOLEH', 1, 85000, { suku: x, beli: '61937', alasan: 'tipis BOLEH' })] })).servis;
  await w.repo.buatPerkiraan(lain);
  const s = await w.s();
  const n = s.nota.get(nota);
  const k = s.kendaraan.get(kid);
  const sv = s.servis.get(servis);
  const bengkel = setelan(s);
  const angka = [61937, 131719, 37317, 41719, 7919, 7918, 7907, 7331, n.beli, ...n.komisi.map((y) => y.nilai), n.total - n.beli];
  const p = untukPelanggan(sv);
  const isi = await w.repo.isiNota(nota);
  const keluaran = {
    isiBeku: JSON.stringify(isi), nota: kePolos(susunNota(isi, { kini: { dibayar: 99000, serah: '2027-02-04' }, hari: w.hari })), batal: kePolos(susunNota(isi, { batal: w.hari })), salinan: JSON.stringify(p),
    tanya: teksTanya(untukPelanggan(s.servis.get(lain)), { k, pemilik: 'Budi BOLEH', bengkel }), ingat: teksIngat(pengingat(s, kid).map((y) => y.r), { k, pemilik: 'Budi BOLEH', bengkel }),
    kartu: kePolos(susunKartu(k, servisKendaraan(s, kid), { harga: true, tgl: w.hari, bengkel })), kartuJson: JSON.stringify(susunKartu(k, servisKendaraan(s, kid), { harga: false, tgl: w.hari, bengkel })),
  };
  keluaran.wa = decodeURIComponent(tautanWa('6281234567890', keluaran.nota));
  for (const [nama, t] of Object.entries(keluaran)) {
    assert.match(t, /BOLEH/, nama);
    for (const r of rahasia) assert.ok(!t.includes(r), `${nama} memuat ${r}`);
    for (const y of angka) assert.ok(!angkaAda(t, y), `${nama} memuat angka ${y}`);
    assert.doesNotMatch(t.replaceAll('"montir":[]', ''), /montir|komisi|harga beli|untung|stok|"beli"|"ambil"|catatan sendiri/i, nama);
  }
  for (const t of [keluaran.kartu, keluaran.kartuJson]) assert.doesNotMatch(t, /Budi|812345/);
  assert.doesNotMatch(keluaran.kartuJson, /Rp/);
  // penandanya memang tersimpan, jadi pencariannya tidak kosong
  const dalam = csvServis(s, w.hari, false) + csvKomisi(s, w.hari, false) + w.db.snapshot();
  for (const r of rahasia) assert.ok(dalam.includes(r), r);
  for (const y of angka.slice(0, 4)) assert.ok(angkaAda(dalam, y), `${y}`);
});
test('alasan pembatalan nota tidak ikut ke pelanggan', async () => {
  const w = dunia();
  const { nota } = await w.cepat({ baris: [jasa('x', 1000)] });
  await w.batalNota(nota, 'RHSalasanbatal');
  const t = kePolos(susunNota(await w.repo.isiNota(nota), { batal: (await w.get('nota', nota)).batal }));
  assert.match(t, /BATAL/);
  assert.doesNotMatch(t, /RHS/);
});
test('kartu riwayat kendaraan tanpa pelat tidak memakai nama sebutannya', async () => {
  const w = dunia();
  await w.cepat({ pelat: '', sebutan: 'Motor Pak Budi', baris: [jasa('x', 1000)] });
  const s = await w.s();
  const [k] = s.kendaraan.values();
  assert.doesNotMatch(kePolos(susunKartu(k, servisKendaraan(s, k.id), { harga: true, tgl: w.hari, bengkel: setelan(s) })), /Budi/);
});
test('penyusun dokumen pelanggan tidak bisa menjangkau hitungan rahasia', () => {
  const baca = (f) => readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8');
  const impor = (f) => [...baca(f).matchAll(/from '\.\/([\w-]+)\.js'/g)].map((m) => m[1]);
  const jangkau = new Set();
  const telusuri = (f) => { if (jangkau.has(f)) return; jangkau.add(f); impor(f).forEach(telusuri); };
  for (const f of ['dokumen', 'dok', 'uang']) telusuri(f);
  for (const f of ['rahasia', 'stok', 'ekspor', 'repo', 'riwayat', 'cadangan']) assert.ok(!jangkau.has(f), f);
  // isinya disaring dengan menyebut yang BOLEH, bukan yang dilarang
  assert.doesNotMatch(baca('dokumen').replace(/^\s*\/\/.*$/gm, '').replace(/namaMontir|montirTampil|b\.montir|montir:/g, ''), /\b(beli|ambil:|komisi|persen|catatan:|untung|stok)\b/);
  assert.match(baca('repo'), /isiNota\(untukPelanggan\(jadi\)/);
  for (const f of ['view-servis', 'view-nota', 'view-ingat', 'view-kendaraan']) assert.doesNotMatch(baca(f), /teksTanya\((?!untukPelanggan)/, f);
});
