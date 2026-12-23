// Tes acak: ratusan tindakan sembarang, dibandingkan dengan penghitung lugu yang ditulis terpisah
// (tidak memakai satu pun fungsi hitung dari js/).
import test from 'node:test';
import assert from 'node:assert/strict';
import { dunia, jasa, barang } from './bantu.js';
import { uangServis, jawaban, telusur, belumDijawab } from '../js/uang.js';
import { saldoKomisi, laporan, catatanKomisi } from '../js/rahasia.js';
import { halamanServis } from '../js/antrean.js';
import { indeks, saranTunda, pengingat } from '../js/riwayat.js';
import { angkaStok } from '../js/stok.js';
import { berbentuk, STORES } from '../js/skema.js';
import { bacaCadangan } from '../js/cadangan.js';
import { Ditolak } from '../js/galat.js';

function acakan(benih) {
  let a = benih >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { r, n: (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)), satu: (l) => l[Math.floor(r() * l.length)] };
}
// ---------- penghitung lugu ----------
const luguNilai = (b) => { const puluh = b.jml * b.harga; const sisa = puluh % 1000; return (puluh - sisa) / 1000 + (sisa >= 500 ? 1 : 0) - b.potongan; };
function luguUang(sv) {
  let total = 0;
  if (sv.keadaan !== 'batal') { for (const b of sv.baris) if (b.jawab !== 'tidak') total += luguNilai(b); total -= sv.potongan; }
  let masuk = 0;
  for (const x of sv.bayar) masuk = x.jenis === 'kembali' ? masuk - x.nilai : masuk + x.nilai;
  return { total, dibayar: masuk, sisa: total > masuk ? total - masuk : 0, kembalikan: masuk > total ? masuk - total : 0 };
}
// Buku besar yang ditulis tes ini sendiri tiap kali sebuah tindakan BERHASIL.
const bukuBesar = () => ({ komisi: new Map(), stok: new Map(), setuju: new Map() });

for (const benih of [11, 29, 47, 83]) {
  test(`tindakan sembarang tetap cocok dengan penghitung lugu (benih ${benih})`, async () => {
    const w = dunia('2027-01-28');
    const { n, satu, r } = acakan(benih);
    const B = bukuBesar();
    const montir = [];
    for (const [nama, p] of [['Ani', 35], ['Bayu', '27,5'], ['Cici', 10]]) { const id = await w.montir(nama, p); montir.push(id); B.komisi.set(id, 0); }
    const persen = new Map(montir.map((id, i) => [id, [35000, 27500, 10000][i]]));
    const suku = [];
    for (const nama of ['Kampas', 'Busi', 'Oli']) { const id = await w.suku(nama, { kini: String(n(0, 5)) }); suku.push(id); B.stok.set(id, (await w.stok(id)) * 1000); }
    const servis = [];
    const pelat = ['B 1 A', 'B 2 B', 'D 33 C', 'AB 4 D'];
    let ditolak = 0, jadi = 0;
    const buatBaris = () => (r() < 0.5
      ? jasa(satu(['Tune up', 'Ganti oli', 'CVT', 'Rem']), n(0, 200) * 501, { potongan: r() < 0.3 ? String(n(0, 900)) : '', montir: montir.filter(() => r() < 0.4) })
      : barang(satu(['Kampas', 'Busi', 'Oli', 'Baut']), satu(['1', '2', '0,8', '1,333', '3']), n(0, 90) * 777, { asal: satu(['rak', 'rak', 'beli', 'bawa']), suku: r() < 0.7 ? satu(suku) : '', beli: r() < 0.6 ? String(n(1, 40) * 1000) : '' }));
    const luguKomisi = (sv, tanda) => {
      for (const b of sv.baris) {
        if (b.j !== 'jasa' || b.jawab === 'tidak' || !b.montir.length) continue;
        const nilai = luguNilai(b), rata = (nilai - (nilai % b.montir.length)) / b.montir.length;
        b.montir.forEach((id, i) => { const dasar = i === 0 ? nilai - rata * (b.montir.length - 1) : rata; const kali = dasar * persen.get(id); B.komisi.set(id, B.komisi.get(id) + tanda * ((kali - (kali % 100000)) / 100000)); });
      }
    };
    const keluar = (b, jml) => { if (b.j === 'suku' && b.asal === 'rak' && B.stok.has(b.suku)) B.stok.set(b.suku, B.stok.get(b.suku) - jml); };
    for (let i = 0; i < 260; i += 1) {
      if (r() < 0.12) w.maju(60 * n(5, 30)); else w.maju(1);
      const id = servis.length ? satu(servis) : null;
      const sv = id && structuredClone(await w.get('servis', id));
      const b = sv?.baris.length ? satu(sv.baris) : null;
      const pilihan = n(0, 17);
      try {
        if (!sv || pilihan === 0) {
          const kid = (await w.kendaraan(satu(pelat)))?.id || '';
          const p = satu(pelat);
          const x = (await w.baru({ kendaraan: kid, pelat: (await w.kendaraan(p)) ? '' : p, sebutan: 'x', baris: [buatBaris(), buatBaris()], janji: r() < 0.5 ? w.hari : '' })).servis;
          servis.push(x);
        } else if (pilihan <= 3) await w.tambah(id, buatBaris());
        else if (pilihan === 4 && b) await w.ubahBaris(id, b.id, b.j === 'jasa' || b.asal !== 'bawa' ? { harga: String(n(0, 150) * 499) } : {});
        else if (pilihan === 5 && b && b.j === 'suku') await w.ubahBaris(id, b.id, { jml: satu(['1', '2', '4']) });
        else if (pilihan === 6 && b) {
          const rak = satu(['ya', 'tidak']);
          await w.hapusBaris(id, b.id, rak);
          if (rak === 'ya' && b.j === 'suku') keluar(b, -b.ambil);
        } else if (pilihan === 7 || pilihan === 8) {
          if (b) { const j = satu(['setuju', 'setuju', 'tidak', 'belum']); await w.jawab(id, b.id, j); B.setuju.set(`${id}:${b.id}`, j === 'setuju' ? luguNilai(b) : null); }
        } else if (pilihan === 9) await w.repo.buatPerkiraan(id);
        else if (pilihan === 10) await w.bayar(id, n(1, 300) * 1000, { cara: satu(['tunai', 'qris', 'transfer']) });
        else if (pilihan === 11) { const { kembalikan } = luguUang(sv); await w.bayar(id, kembalikan || 5000, { jenis: 'kembali' }); }
        else if (pilihan === 12) await w.potongan(id, n(0, 20) * 1000);
        else if (pilihan === 13 || pilihan === 14) {
          await w.terbit(id, { tahu: r() < 0.6, serah: r() < 0.5, berikut: r() < 0.4 ? [{ id: w.id(), nama: satu(['Ganti oli', 'CVT']), cara: 'bulan', isi: String(n(1, 4)), km: '' }] : [] });
          luguKomisi(sv, 1);
          for (const x of sv.baris) if (x.jawab !== 'tidak' && x.asal === 'rak' && x.jml > x.ambil) keluar(x, x.jml - x.ambil);
        } else if (pilihan === 15) {
          const nota = await w.nota(id);
          if (nota) { await w.batalNota(nota.id); luguKomisi(sv, -1); } else await w.keadaan(id, satu(['antre', 'kerja', 'tunggu', 'suku', 'selesai', 'serah', 'batal']));
        } else if (pilihan === 16 && b) { await w.repo.ambilRak(id, b.id); if (b.jml > b.ambil) keluar(b, b.jml - b.ambil); }
        else if (pilihan === 17) {
          if (r() < 0.5) { const m = satu(montir); const nilai = n(1, 20) * 1000; await w.upah(m, nilai, { lebih: r() < 0.5 }); B.komisi.set(m, B.komisi.get(m) - nilai); }
          else { const x = satu(suku), jml = n(1, 6), jenis = satu(['masuk', 'rusak', 'hitung']); await w.gerak(x, jenis, jml); B.stok.set(x, jenis === 'hitung' ? jml * 1000 : B.stok.get(x) + (jenis === 'masuk' ? 1000 : -1000) * jml); }
        }
        jadi += 1;
      } catch (err) { if (!(err instanceof Ditolak)) throw err; ditolak += 1; }

      const s = await w.s();
      assert.equal(s.rusak.length, 0);
      for (const x of s.servis.values()) assert.deepEqual(uangServis(x), luguUang(x));
      if (i % 5) continue;
      const saldo = saldoKomisi(s);
      for (const m of montir) { assert.equal(saldo.get(m).saldo, B.komisi.get(m), 'komisi'); assert.equal(catatanKomisi(s, m).reduce((a, x) => a + x.nilai, 0), B.komisi.get(m)); }
      for (const x of suku) assert.equal(angkaStok(indeks(s).gerak.get(x)), B.stok.get(x), 'stok');
      // persetujuan: jawaban yang tersimpan hanya berlaku selama nilainya tidak melebihi yang disetujui
      for (const x of s.servis.values()) {
        for (const y of x.baris) {
          const dulu = B.setuju.get(`${x.id}:${y.id}`);
          if (y.setuju && y.setuju.lewat !== 'tahu' && y.jawab === 'setuju') assert.equal(jawaban(y), luguNilai(y) <= dulu ? 'setuju' : 'belum');
        }
        const t = telusur(x);
        if (t && x.keadaan !== 'batal') assert.equal(t.awal + t.beda.reduce((a, y) => a + y.kini - y.awal, 0) - x.potongan, t.total);
        const nota = indeks(s).aktif.get(x.id);
        if (nota) { assert.equal(nota.total, luguUang(x).total); assert.equal(belumDijawab(x).length, 0); }
      }
      const aktif = [...s.nota.values()].filter((x) => !x.batal).map((x) => x.servis);
      assert.equal(new Set(aktif).size, aktif.length, 'dua nota aktif');
      assert.equal(new Set([...s.nota.values()].map((x) => x.nomor)).size, s.nota.size, 'nomor ganda');
    }
    assert.ok(jadi > 100 && ditolak > 10, `${jadi} jadi, ${ditolak} ditolak`);
    const semuaNota = [...(await w.s()).nota.values()];
    assert.ok(semuaNota.length >= 8 && semuaNota.some((x) => x.batal) && [...B.komisi.values()].some((x) => x !== 0), `nota ${semuaNota.length}`);

    // laporan: jumlah semua hari sama dengan jumlah nota yang masih berlaku dan semua uang yang tercatat
    const s = await w.s();
    const hari = laporan(s, '2027-01-01', '2027-12-31');
    const berlaku = [...s.nota.values()].filter((x) => !x.batal);
    assert.equal(hari.total, berlaku.reduce((a, x) => a + x.total, 0));
    assert.equal(hari.masuk, [...s.servis.values()].reduce((a, x) => a + luguUang(x).dibayar, 0));
    assert.equal(hari.sisa, hari.total - hari.beli - hari.komisi);
    // cadangan pulang pergi
    const p = await bacaCadangan(new Blob((await w.repo.cadangan()).potongan));
    assert.equal(p.rusak.length, 0);
    const v = dunia(w.hari);
    await v.repo.pulihkan(p);
    const t = await v.s();
    for (const k of STORES) { assert.equal(t[k].size, s[k].size, k); for (const x of s[k].values()) assert.deepEqual({ ...t[k].get(x.id), v: 0 }, { ...x, v: 0 }); }
    for (const k of STORES) for (const x of t[k].values()) assert.ok(berbentuk(k, x));
  });
}

// ---------- urutan halaman Servis ----------
test('halaman Servis: tiap servis di tempat yang benar dan urut, dibandingkan dengan penghitung lugu', async () => {
  const { n, satu, r } = acakan(5);
  const hari = '2027-02-10';
  const geser = (k) => new Date(Date.UTC(2027, 1, 10) + k * 86400000).toISOString().slice(0, 10);
  for (let putaran = 0; putaran < 120; putaran += 1) {
    const s = { rev: putaran, servis: new Map(), nota: new Map(), gerak: new Map(), kendaraan: new Map() };
    for (let i = 0; i < 25; i += 1) {
      const keadaan = satu(['antre', 'kerja', 'tunggu', 'suku', 'selesai', 'serah', 'batal']);
      const harga = n(0, 3) * 1000;
      const jawab = satu(['belum', 'setuju', 'tidak']);
      const baris = [{ id: 'a', j: 'jasa', nama: 'x', jml: 1000, harga, potongan: 0, jawab, setuju: jawab === 'setuju' ? { nama: satu(['x', 'X ', 'x', 'lain']), nilai: n(0, 3) * 1000 } : null }];
      const sv = { id: `s${i}`, at: n(1, 9), tgl: geser(-n(0, 5)), sejak: geser(-n(0, 5)), janji: r() < 0.5 ? geser(n(-3, 3)) : '', keadaan, baris, perkiraan: r() < 0.4 ? {} : null, ditanya: jawab === 'setuju' || r() < 0.3, potongan: 0, bayar: r() < 0.4 ? [{ jenis: 'masuk', nilai: n(1, 3) * 1000 }] : [], lama: false };
      s.servis.set(sv.id, sv);
      if (keadaan !== 'batal' && r() < 0.4) s.nota.set(`n${i}`, { id: `n${i}`, servis: sv.id, nomor: i, batal: '' });
    }
    const punyaNota = (id) => [...s.nota.values()].some((x) => x.servis === id);
    const peringkat = (sv) => {
      const u = luguUang(sv), jalan = !['selesai', 'serah', 'batal'].includes(sv.keadaan), nota = punyaNota(sv.id), b = sv.baris[0];
      if (jalan && sv.janji && sv.janji < hari) return 1;
      const tanya = (sv.perkiraan || sv.ditanya) && luguNilai(b) > 0 && (b.jawab === 'belum' || (b.jawab === 'setuju' && (luguNilai(b) > b.setuju.nilai || b.setuju.nama === 'lain')));
      if (jalan && ((tanya && !nota) || sv.keadaan === 'tunggu')) return 2;
      if (sv.keadaan === 'selesai') return 3;
      if (sv.keadaan === 'batal') return u.dibayar > 0 ? 4 : 0;
      if ((nota || sv.keadaan === 'serah') && u.kembalikan > 0) return 4;
      if (sv.keadaan === 'serah') return nota ? (u.sisa > 0 ? 6 : 0) : 5;
      return jalan ? 9 : 0;
    };
    const x = halamanServis(s, hari);
    const lugu = [...s.servis.values()].map((sv) => ({ sv, p: peringkat(sv) }));
    const susun = (l, kunci) => l.map(({ sv, p }) => [p, kunci(sv, p), sv.at, sv.id]).sort((a, b) => (a[0] - b[0]) || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) || (a[2] - b[2]) || 0);
    const butuh = susun(lugu.filter((y) => y.p > 0 && y.p < 9), (sv, p) => (p === 1 ? sv.janji : sv.sejak));
    const jalan = susun(lugu.filter((y) => y.p === 9), (sv) => `${sv.janji || '9999-99-99'}${sv.tgl}`);
    const cocok = (l, m) => { assert.equal(l.length, m.length); assert.deepEqual(new Set(l.map((y) => y.sv.id)), new Set(m.map((y) => y[3]))); };
    cocok(x.butuh, butuh);
    cocok(x.jalan, jalan);
    x.butuh.forEach((y, i) => { assert.equal(y.alasan[0].urut, butuh[i][0]); assert.equal(y.sv.at, butuh[i][2]); });
    x.jalan.forEach((y, i) => assert.equal(y.sv.at, jalan[i][2]));
  }
});

// ---------- saran tertunda dan pengingat ----------
test('saran tertunda dan pengingat: dibandingkan dengan penghitung lugu', () => {
  const { n, satu, r } = acakan(77);
  const nama = ['Ganti oli', 'CVT', 'Rem', 'Busi'];
  for (let putaran = 0; putaran < 300; putaran += 1) {
    const s = { rev: putaran, servis: new Map(), nota: new Map(), gerak: new Map(), kendaraan: new Map() };
    const l = [];
    for (let i = 0; i < 7; i += 1) {
      const sv = {
        id: `s${i}`, kendaraan: 'k', at: i, tgl: `2027-01-${String(n(1, 9)).padStart(2, '0')}`, keadaan: satu(['kerja', 'selesai', 'serah', 'batal']),
        baris: nama.filter(() => r() < 0.4).map((x, j) => ({ id: `b${j}`, nama: r() < 0.5 ? x : x.toUpperCase(), jawab: satu(['belum', 'setuju', 'tidak']), tutup: r() < 0.2 ? '2027-01-09' : '', dari: null })),
        berikut: nama.filter(() => r() < 0.3).map((x, j) => ({ id: `r${j}`, nama: x, tgl: '2027-03-01', km: null, tutup: r() < 0.2 ? '2027-01-09' : '' })),
      };
      s.servis.set(sv.id, sv);
      l.push(sv);
    }
    const sesudah = (a, b) => b.tgl > a.tgl || (b.tgl === a.tgl && b.at > a.at);
    const selesai = (sv) => ['selesai', 'serah'].includes(sv.keadaan);
    const kecil = (x) => x.toLowerCase();
    const saran = l.flatMap((sv) => sv.baris.filter((b) => b.jawab === 'tidak' && !b.tutup && !l.some((y) => sesudah(sv, y) && y.baris.some((c) => kecil(c.nama) === kecil(b.nama) && (c.jawab === 'tidak' || selesai(y))))).map((b) => `${sv.id}${b.id}`));
    const ingat = l.filter(selesai).flatMap((sv) => sv.berikut.filter((x) => !x.tutup && !l.some((y) => sesudah(sv, y) && selesai(y) && (y.berikut.some((z) => z.nama === x.nama) || y.baris.some((c) => c.jawab !== 'tidak' && kecil(c.nama) === kecil(x.nama))))).map((x) => `${sv.id}${x.id}`));
    assert.deepEqual(saranTunda(s, 'k').map((x) => x.sv.id + x.b.id).sort(), saran.sort());
    assert.deepEqual(pengingat(s, 'k').map((x) => x.sv.id + x.r.id).sort(), ingat.sort());
  }
});
