// Riwayat kendaraan: urutan servis, KM, garansi, saran tertunda, pengingat, dan pencarian pelat. Murni.
import { geser, selisih, tulisHari } from './tanggal.js';
import { tulisBulat } from './angka.js';
import { samakan, rapikan } from './teks.js';
import { kunciPelat } from './pelat.js';
import { ikut } from './uang.js';

const urut = (l) => l.sort((x, y) => (x.tgl < y.tgl ? -1 : x.tgl > y.tgl ? 1 : x.at - y.at || (x.id < y.id ? -1 : 1)));
const kumpul = (m, k, v) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
// Daftar turunan, dihitung sekali untuk tiap keadaan data.
export function indeks(s) {
  if (s.turunan?.rev === s.rev) return s.turunan;
  const servis = new Map(), nota = new Map(), aktif = new Map(), gerak = new Map(), milik = new Map();
  for (const sv of s.servis.values()) kumpul(servis, sv.kendaraan, sv);
  for (const l of servis.values()) urut(l);
  for (const n of s.nota.values()) { kumpul(nota, n.servis, n); if (!n.batal) aktif.set(n.servis, n); }
  for (const l of nota.values()) l.sort((x, y) => x.nomor - y.nomor);
  for (const g of s.gerak.values()) kumpul(gerak, g.suku, g);
  for (const k of s.kendaraan.values()) if (k.pemilik) kumpul(milik, k.pemilik, k);
  s.turunan = { rev: s.rev, servis, nota, aktif, gerak, milik, cari: null };
  return s.turunan;
}
export const servisKendaraan = (s, id) => indeks(s).servis.get(id) || []; // lama ke baru
export const notaAktif = (s, id) => indeks(s).aktif.get(id) || null;
export const dikerjakan = (s, sv) => sv.keadaan !== 'batal' && (sv.keadaan === 'selesai' || sv.keadaan === 'serah' || !!notaAktif(s, sv.id));
export const namaKendaraan = (k) => k.pelat || k.sebutan;
export const rincianKendaraan = (k) => [k.merek, k.tahun].filter(Boolean).join(' ');

// ---------- KM ----------
// Catatan KM tepat sebelum dan sesudah sebuah servis menurut tanggalnya. Servis batal tidak dipakai.
export function kmSekitar(l, tgl, at, id = '') {
  let sebelum = null, sesudah = null;
  for (const x of l) {
    if (x.id === id || x.km === null || x.keadaan === 'batal') continue;
    if (x.tgl < tgl || (x.tgl === tgl && x.at <= at)) sebelum = x; else { sesudah = x; break; }
  }
  return { sebelum, sesudah };
}
// '' atau kalimat kenapa KM ini butuh alasan.
export function kmJanggal(l, km, tgl, at, id = '') {
  if (km === null) return '';
  const { sebelum, sesudah } = kmSekitar(l, tgl, at, id);
  if (sebelum && km < sebelum.km) return `KM ${tulisBulat(km)} lebih kecil dari KM ${tulisBulat(sebelum.km)} pada ${tulisHari(sebelum.tgl)}.`;
  if (sesudah && km > sesudah.km && !sesudah.kmAlasan) return `KM ${tulisBulat(km)} lebih besar dari KM ${tulisBulat(sesudah.km)} yang tercatat sesudahnya, pada ${tulisHari(sesudah.tgl)}.`;
  return '';
}
// KM terakhir yang tercatat, dan sah tidaknya dibandingkan dengan KM di servis `sv`.
function kmSesudah(l, sv) {
  let km = null, sambung = true, lewat = false;
  for (const x of l) {
    if (x.id === sv.id) { lewat = true; continue; }
    if (!lewat || x.km === null || x.keadaan === 'batal') continue;
    if (x.kmAlasan) sambung = false;
    km = x.km;
  }
  return { km, sambung };
}

// ---------- garansi ----------
// b: { gHari, gKm }. Dihitung dari tanggal diserahkan. kmKini null = tidak diketahui. sambung false = angka KM tidak lagi berurutan.
export function garansi(b, serah, kmServis, hari, kmKini = null, sambung = true) {
  if (b.gHari === null && b.gKm === null) return null;
  const syarat = [b.gHari === null ? '' : `${tulisBulat(b.gHari)} hari`, b.gKm === null ? '' : `${tulisBulat(b.gKm)} KM`].filter(Boolean).join(' atau ') + (b.gHari !== null && b.gKm !== null ? ', mana yang lebih dulu' : '');
  if (!serah) return { k: 'belum', syarat, teks: 'dihitung mulai tanggal diserahkan', batas: '', batasKm: null };
  const batas = b.gHari === null ? '' : geser(serah, b.gHari);
  const batasKm = b.gKm === null || kmServis === null ? null : kmServis + b.gKm;
  const bagian = [];
  let lewat = false;
  if (batas) {
    const n = selisih(hari, batas);
    lewat = n < 0;
    bagian.push(n < 0 ? `lewat ${tulisBulat(-n)} hari` : n === 0 ? 'hari terakhir' : `sampai ${tulisHari(batas)}`);
  }
  if (b.gKm !== null) {
    if (batasKm === null) bagian.push('bagian KM tidak bisa dihitung, KM waktu servis tidak dicatat');
    else if (!sambung) bagian.push('bagian KM tidak bisa dihitung, angka KM sesudahnya tidak berurutan');
    else if (kmKini !== null && kmKini > batasKm) { bagian.push(`lewat ${tulisBulat(kmKini - batasKm)} KM`); lewat = true; } else bagian.push(`sampai KM ${tulisBulat(batasKm)}`);
  }
  return { k: lewat ? 'lewat' : 'jalan', syarat, teks: bagian.join(', '), batas, batasKm };
}
// Garansi baris-baris satu servis pada hari tertentu, memakai KM terakhir yang tercatat.
export function garansiServis(s, sv, hari, kmKini) {
  const x = kmKini === undefined ? kmSesudah(servisKendaraan(s, sv.kendaraan), sv) : { km: kmKini, sambung: true };
  return sv.baris.filter((b) => ikut(b)).map((b) => ({ sv, b, g: garansi(b, sv.serah, sv.km, hari, x.km, x.sambung) })).filter((y) => y.g);
}
export const garansiJalan = (s, kid, hari) => servisKendaraan(s, kid).filter((sv) => sv.keadaan === 'serah').flatMap((sv) => garansiServis(s, sv, hari)).filter((x) => x.g.k === 'jalan').reverse();

// ---------- saran yang ditunda ----------
// Baris "tidak dulu" yang belum dikerjakan di servis sesudahnya dan belum ditutup.
export function saranTunda(s, kid) {
  let l = [];
  for (const sv of servisKendaraan(s, kid)) {
    const selesai = dikerjakan(s, sv);
    const jadi = sv.baris.filter((b) => (ikut(b) ? selesai : true));
    if (jadi.length && l.length) {
      const nama = new Set(jadi.map((b) => samakan(b.nama)));
      const dari = new Set(jadi.filter((b) => b.dari).map((b) => `${b.dari.servis}:${b.dari.baris}`));
      l = l.filter((x) => !nama.has(samakan(x.b.nama)) && !dari.has(`${x.sv.id}:${x.b.id}`));
    }
    for (const b of sv.baris) if (!ikut(b) && !b.tutup) l.push({ sv, b });
  }
  return l;
}

// ---------- pengingat ----------
// Hal yang sama dikerjakan lagi, atau diisi lagi di servis berikutnya, membuat pengingat lamanya selesai.
export function pengingat(s, kid) {
  let l = [];
  for (const sv of servisKendaraan(s, kid)) {
    if (!dikerjakan(s, sv)) continue;
    if (l.length) {
      const nama = new Set([...sv.baris.filter(ikut), ...sv.berikut].map((b) => samakan(b.nama)));
      l = l.filter((x) => !nama.has(samakan(x.r.nama)));
    }
    for (const r of sv.berikut) if (!r.tutup) l.push({ sv, r });
  }
  return l;
}
const awal = (l) => l.reduce((a, x) => (x.r.tgl && (!a || x.r.tgl < a) ? x.r.tgl : a), '');
// Semua kendaraan yang punya pengingat, urut tanggal; yang hanya ber-KM di akhir. sampai '' = tanpa saringan.
export function daftarIngat(s, sampai = '') {
  const out = [];
  for (const [kid, servis] of indeks(s).servis) {
    if (!servis.some((sv) => sv.berikut.length)) continue;
    const semua = pengingat(s, kid);
    const l = sampai ? semua.filter((x) => x.r.tgl && x.r.tgl <= sampai) : semua;
    if (l.length) out.push({ k: s.kendaraan.get(kid), l: l.sort((x, y) => ((x.r.tgl || '9') < (y.r.tgl || '9') ? -1 : 1)), tgl: awal(l) });
  }
  return out.sort((x, y) => ((x.tgl || '9') < (y.tgl || '9') ? -1 : (x.tgl || '9') > (y.tgl || '9') ? 1 : x.k.at - y.k.at));
}
// Isian terakhir untuk nama yang sama, di kendaraan mana pun: { bulan, km } dengan km sebagai tambahan dari KM servisnya.
export function isianTerakhir(s, nama) {
  const cari = samakan(nama);
  if (!cari) return null;
  let hasil = null, at = -1;
  for (const sv of s.servis.values()) {
    if (sv.at < at) continue;
    for (const r of sv.berikut) if (samakan(r.nama) === cari) { hasil = { bulan: r.bulan, km: r.km !== null && sv.km !== null ? r.km - sv.km : null }; at = sv.at; }
  }
  return hasil && (hasil.bulan !== null || hasil.km !== null) ? hasil : null;
}

// ---------- mencari kendaraan ----------
function daftarCari(s) {
  const x = indeks(s);
  x.cari ||= [...s.kendaraan.values()].map((k) => ({
    k, kunci: kunciPelat(k.pelat), lama: k.pelatLama.map((y) => ({ pelat: y.pelat, kunci: kunciPelat(y.pelat) })), nama: samakan(`${k.sebutan} ${s.pemilik.get(k.pemilik)?.nama || ''}`), akhir: (x.servis.get(k.id) || []).at(-1) || null,
  })).sort((a, b) => ((a.akhir?.tgl || '') > (b.akhir?.tgl || '') ? -1 : (a.akhir?.tgl || '') < (b.akhir?.tgl || '') ? 1 : b.k.at - a.k.at));
  return x.cari;
}
// Hasil: [{ k, akhir, lama: pelat lama yang cocok atau '' }]. Yang sama persis dulu, lalu yang berawalan sama, lalu yang memuat.
export function cariKendaraan(s, ketik) {
  const l = daftarCari(s);
  const kunci = kunciPelat(ketik);
  const nama = samakan(rapikan(ketik));
  if (!nama) return l.map((x) => ({ k: x.k, akhir: x.akhir, lama: '' }));
  const out = [];
  for (const x of l) {
    let nilai = 9, lama = '';
    if (kunci && x.kunci.includes(kunci)) nilai = x.kunci === kunci ? 0 : x.kunci.startsWith(kunci) ? 2 : 3;
    else {
      const y = kunci && x.lama.find((z) => z.kunci.includes(kunci));
      if (y) { nilai = y.kunci === kunci ? 1 : 4; lama = y.pelat; } else if (nama.length > 1 && x.nama.includes(nama)) nilai = 5;
    }
    if (nilai < 9) out.push({ k: x.k, akhir: x.akhir, lama, nilai });
  }
  return out.sort((a, b) => a.nilai - b.nilai);
}
export const pakaiPelat = (s, pelat, kecuali = '') => { const k = kunciPelat(pelat); return k ? [...s.kendaraan.values()].find((x) => x.id !== kecuali && kunciPelat(x.pelat) === k) || null : null; };
