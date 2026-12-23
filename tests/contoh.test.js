// Data contoh: enam keadaan yang dijanjikan, kapan pun dibuka.
import test from 'node:test';
import assert from 'node:assert/strict';
import { memDb } from './memdb.js';
import { jam } from './bantu.js';
import { isiContoh } from '../js/contoh.js';
import { createRepo } from '../js/repo.js';
import { halamanServis } from '../js/antrean.js';
import { saranTunda, daftarIngat, garansiServis } from '../js/riwayat.js';
import { hariDari } from '../js/tanggal.js';

test('enam kendaraan: tambahan menunggu jawaban, servis ulang bergaransi, saran tertunda, belum diambil, tiga pengingat', async () => {
  for (const t of [jam('2027-02-05', 14), jam('2027-03-15', 0, 5), jam('2026-11-01', 23, 59), jam('2028-02-29', 9)]) {
    const db = memDb();
    await isiContoh(db, t);
    const s = await createRepo({ db, contoh: true, now: () => t }).muat();
    const D = hariDari(t);
    assert.equal(s.rusak.length, 0);
    assert.equal(s.kendaraan.size, 6);
    const { butuh, jalan } = halamanServis(s, D);
    const teks = butuh.flatMap((x) => x.alasan.map((y) => y.teks)).join('\n');
    assert.match(teks, /Menunggu jawaban pelanggan: Roller/);
    assert.match(teks, /Selesai, belum diambil/);
    assert.equal(jalan.length, 2);
    assert.deepEqual([...s.kendaraan.values()].flatMap((k) => saranTunda(s, k.id).map((x) => x.b.nama)), ['Kampas rem belakang']);
    assert.equal(daftarIngat(s).length, 3);
    const ulang = [...s.servis.values()].find((x) => x.ulang);
    assert.equal(garansiServis(s, s.servis.get(ulang.ulang.servis), D)[0].g.k, 'jalan');
    for (const p of s.pemilik.values()) assert.match(p.nama, /^Contoh /);
    for (const k of s.kendaraan.values()) assert.ok(k.pelat === '' || k.pelat.startsWith('X 100'));
    for (const store of ['servis', 'nota', 'gerak']) for (const r of s[store].values()) assert.ok(r.at <= t + 60, store);
  }
});
