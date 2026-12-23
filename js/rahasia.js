// Harga beli, komisi, dan laporan. Semua di sini hanya untuk pemilik bengkel: js/dokumen.js tidak boleh mengimpor berkas ini. Murni.
import { nilaiJumlah, persenDari, jumlahkan } from './angka.js';
import { nilaiBaris, ikut, totalBaris, uangServis, pengaruh } from './uang.js';
import { geser, akhirBulan } from './tanggal.js';
import { CARA } from './skema.js';

// Dasar komisi dibagi rata; rupiah ganjil ke montir pertama. Komisi dibulatkan ke bawah.
export function komisiBaris(b, montir) {
  if (b.j !== 'jasa' || !ikut(b) || !b.montir.length) return [];
  const n = nilaiBaris(b);
  const rata = Math.floor(n / b.montir.length);
  return b.montir.map((id, i) => {
    const dasar = i ? rata : n - rata * (b.montir.length - 1);
    const { persen } = montir.get(id);
    return { baris: b.id, montir: id, persen, dasar, nilai: persenDari(dasar, persen) };
  });
}
// Ringkasan rahasia satu nota, dikunci saat terbit.
export function ringkasRahasia(baris, potongan, montir) {
  const suku = baris.filter((b) => b.j === 'suku' && ikut(b) && b.asal !== 'bawa');
  const tanpa = suku.filter((b) => b.beli === null);
  const t = totalBaris(baris, potongan);
  return {
    jasa: t.jasa, suku: t.suku, potongan, total: t.total, beli: jumlahkan(suku, (b) => (b.beli === null ? 0 : nilaiJumlah(b.jml, b.beli))),
    tanpaBeli: jumlahkan(tanpa, nilaiBaris), nTanpaBeli: tanpa.length, komisi: baris.flatMap((b) => komisiBaris(b, montir)), nBaris: baris.filter(ikut).length,
  };
}

// ---------- catatan komisi ----------
const urutTgl = (l) => l.sort((x, y) => (x.tgl < y.tgl ? -1 : x.tgl > y.tgl ? 1 : x.at - y.at));
// Semua kejadian satu montir, lama ke baru: diperoleh, dibatalkan, dibayar.
export function catatanKomisi(s, id) {
  const l = [];
  for (const n of s.nota.values()) {
    const nilai = jumlahkan(n.komisi, (k) => (k.montir === id ? k.nilai : 0));
    if (!n.komisi.some((k) => k.montir === id)) continue;
    l.push({ jenis: 'diperoleh', tgl: n.tgl, at: n.at, nilai, nota: n });
    if (n.batal) l.push({ jenis: 'dibatalkan', tgl: n.batal, at: n.at + 1, nilai: -nilai, nota: n });
  }
  for (const u of s.upah.values()) if (u.montir === id) l.push({ jenis: 'dibayar', tgl: u.tgl, at: u.at, nilai: -u.nilai, upah: u });
  return urutTgl(l);
}
// Map montir -> { diperoleh, dibatalkan, dibayar, saldo, belumLunas }. belumLunas: bagian dari nota yang masih punya sisa.
export function saldoKomisi(s) {
  const m = new Map([...s.montir.keys()].map((id) => [id, { diperoleh: 0, dibatalkan: 0, dibayar: 0, saldo: 0, belumLunas: 0 }]));
  for (const n of s.nota.values()) {
    if (!n.komisi.length) continue;
    const sv = s.servis.get(n.servis);
    const hutang = !n.batal && uangServis(sv).sisa > 0;
    for (const k of n.komisi) {
      const x = m.get(k.montir);
      if (!x) continue;
      x.diperoleh += k.nilai;
      if (n.batal) x.dibatalkan += k.nilai;
      if (hutang) x.belumLunas += k.nilai;
    }
  }
  for (const u of s.upah.values()) m.get(u.montir).dibayar += u.nilai;
  for (const x of m.values()) x.saldo = x.diperoleh - x.dibatalkan - x.dibayar;
  return m;
}

// ---------- laporan ----------
export const rentangBulan = (tgl) => [`${tgl.slice(0, 8)}01`, akhirBulan(tgl)];
export const geserBulan = (tgl, n) => (n < 0 ? `${geser(rentangBulan(tgl)[0], -1).slice(0, 8)}01` : geser(akhirBulan(tgl), 1));
// Nota dihitung pada hari terbit, pembatalannya dikurangkan pada hari dibatalkan. Uang masuk menurut tanggal bayar.
export function laporan(s, a, z) {
  const di = (t) => t >= a && t <= z;
  const x = { terbit: 0, batal: 0, jasa: 0, suku: 0, potongan: 0, total: 0, beli: 0, komisi: 0, tanpaBeli: 0, nTanpaBeli: 0, belumDibayar: 0, uang: Object.fromEntries(Object.keys(CARA).map((k) => [k, 0])), masuk: 0 };
  const kendaraan = new Set();
  const tambah = (n, t) => {
    for (const k of ['jasa', 'suku', 'potongan', 'total', 'beli', 'tanpaBeli', 'nTanpaBeli']) x[k] += t * n[k];
    x.komisi += t * jumlahkan(n.komisi, (k) => k.nilai);
  };
  for (const n of s.nota.values()) {
    if (di(n.tgl)) { x.terbit += 1; kendaraan.add(n.kendaraan); tambah(n, 1); if (!n.batal) x.belumDibayar += uangServis(s.servis.get(n.servis)).sisa; }
    if (n.batal && di(n.batal)) { x.batal += 1; tambah(n, -1); }
  }
  for (const sv of s.servis.values()) for (const b of sv.bayar) if (di(b.tgl)) { x.uang[b.cara] += pengaruh(b); x.masuk += pengaruh(b); }
  return { ...x, kendaraan: kendaraan.size, sisa: x.total - x.beli - x.komisi, lengkap: x.nTanpaBeli === 0 && x.tanpaBeli === 0 };
}
