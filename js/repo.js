// Semua operasi. Tiap perubahan satu transaksi dan diperiksa terhadap isi terbaru di dalam transaksi itu,
// jadi dua tab tidak bisa saling menimpa diam-diam, dan satu servis tidak bisa punya dua nota aktif.
import { tolak, Kembar } from './galat.js';
import { hariDari, hariBenar, tulisHari, tambahBulan } from './tanggal.js';
import { isiTeks, isiBaris, samakan, cap, daftarKata } from './teks.js';
import { kosong, isiRupiah, isiJumlah, isiPersen, isiBulat, tulisBulat, rupiah, MAKS_RP, jumlahkan, nilaiJumlah } from './angka.js';
import { rapikanPelat, kunciPelat } from './pelat.js';
import { nilaiBaris, kotor, ikut, totalBaris, uangServis, dibayar, belumDijawab, pengaruh } from './uang.js';
import { ringkasRahasia, saldoKomisi } from './rahasia.js';
import { servisKendaraan, notaAktif, indeks, kmJanggal, pakaiPelat } from './riwayat.js';
import { untukPelanggan, isiNota } from './dokumen.js';
import { susunCadangan, banyakBaris, banyakBayar } from './cadangan.js';
import * as S from './skema.js';

const { STORES, KV, BATAS, MAKS, PANJANG: P } = S;
export function idBaru() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}
const BASI = 'Data ini sudah diubah atau dihapus (mungkin di tab lain). Isianmu belum disimpan. Ambil data terbaru, lalu ulangi.';
const KEMBAR = 'Isian ini bertanda sama dengan yang sudah tersimpan (biasanya karena tab digandakan), tetapi isinya berbeda, jadi BELUM disimpan. Periksa dulu yang sudah tersimpan. Kalau isian ini memang tambahan, tekan Simpan sekali lagi.';
export const perluCadangan = (s, now) => s.servis.size > 0 && (!s.kv.backup || now - s.kv.backup.at > 7 * 86400000);
// Nama bagian yang sudah terisi 90 persen atau lebih.
export const hampirPenuh = (s) => [...STORES.filter((k) => k !== 'setelan' && s[k].size >= BATAS[k] * 0.9).map((k) => S.NAMA_STORE[k]),
  ...(banyakBaris(s.servis.values()) >= MAKS.baris * 0.9 ? ['baris servis'] : []), ...(banyakBayar(s.servis.values()) >= MAKS.bayar * 0.9 ? ['pembayaran'] : [])];

export function serupa(a, b, abai = []) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  return Object.keys({ ...a, ...b }).every((k) => abai.includes(k) || serupa(a[k], b[k], abai));
}
// Isian bertanda sama: isinya sama berarti ketukan dobel, isinya beda ditolak.
const harusSerupa = (cek) => {
  let ok = false;
  try { ok = cek(); } catch { ok = false; }
  if (!ok) throw new Kembar(KEMBAR);
  return { tetap: true };
};
const pilih = (x, o, label) => (typeof x === 'string' && Object.hasOwn(o, x) ? x : tolak(`${label} belum dipilih.`));
const tanggal = (d, label) => (hariBenar(d) ? d : tolak(`${label} belum lengkap atau belum benar.`));
const tanggalKosong = (d, label) => (d ? tanggal(d, label) : '');
const daftar = (a) => (Array.isArray(a) ? a : []);
const rpKosong = (x, label) => (kosong(x) ? 0 : isiRupiah(x, label));
export function isiWa(x) {
  if (kosong(x)) return '';
  // "+" atau "00" di depan berarti kode negaranya sudah ditulis, jadi tidak ditambah 62
  let n = String(x).replace(/[\s().-]/g, '').replace(/^\+?00/, '+');
  if (n.startsWith('+') && n[1] !== '0') n = n.slice(1);
  else { n = n.replace(/^\+/, ''); if (n.startsWith('0')) n = `62${n.slice(1)}`; else if (n.startsWith('8')) n = `62${n}`; }
  n = n.replace(/^620+/, '62');
  if (!/^\d{9,15}$/.test(n)) tolak('Nomor WhatsApp harus angka, misalnya 0812 3456 7890. Nomor luar negeri ditulis dengan tanda + dan kode negaranya.');
  return n;
}
const garansiDari = (f) => ({ gHari: kosong(f.gHari) ? null : isiBulat(f.gHari, 'Garansi (hari)', 1, MAKS.hari), gKm: kosong(f.gKm) ? null : isiBulat(f.gKm, 'Garansi (KM)', 1, MAKS.garansiKm) });
// Tanda bagian servis yang dilihat formulir. Berubah = isian itu bukan lagi untuk keadaan sekarang.
export const capBaris = (b) => cap(b);
export const capInfo = (sv) => cap([sv.tgl, sv.km, sv.kmAlasan, sv.kmKet, sv.keluhan, sv.kondisi, sv.janji, sv.catatan]);
export const capIsi = (sv) => cap([sv.baris, sv.potongan]);
export const capBerikut = (sv) => cap(sv.berikut);
const keServis = (id, sub = '') => `#/servis/${id}${sub}`;

export function createRepo({ db, now = Date.now, newId = idBaru, onChange = () => {}, contoh = false }) {
  let cache = null;
  const hariIni = () => hariDari(now());

  async function muat(t) {
    const rev = (await t.get('kv', 'rev'))?.v || 0;
    if (cache && cache.rev === rev) return cache;
    const s = { rev, rusak: [], kv: {} };
    const semua = await Promise.all(STORES.map((store) => t.all(store)));
    const isi = new Set(await t.keys('isiNota'));
    for (const store of STORES) {
      s[store] = new Map();
      for (const row of semua.shift()) {
        if (S.berbentuk(store, row)) s[store].set(row.id, row); else s.rusak.push({ store, row });
      }
    }
    s.rusak.push(...S.lepaskanYatim(s, isi));
    for (const [k, cek] of Object.entries(KV)) {
      const row = await t.get('kv', k);
      if (row === undefined) continue;
      if (cek(row.v)) s.kv[k] = row.v; else s.rusak.push({ store: 'kv', row });
    }
    cache = s;
    return s;
  }
  const baca = () => db.tx('readonly', muat);

  // fn(w, s): w menulis, s isi terbaru (jangan diubah langsung). Kembalikan { hasil, tetap }.
  async function tulis(fn) {
    const patch = [];
    let lama = null, ulang = false;
    const out = await db.tx('readwrite', async (t) => {
      const s = await muat(t);
      lama = s.rev;
      const jumlah = Object.fromEntries(STORES.map((k) => [k, s[k].size]));
      const adaKini = new Map(); // yang ditambah atau dihapus di transaksi ini
      const penuh = (n, nama) => tolak(`Penyimpanan penuh: paling banyak ${tulisBulat(n)} ${nama}. Unduh cadangan dan simpan baik-baik, lalu mulai buku baru di profil browser lain.`, ['Buka halaman Data', '#/data']);
      const w = {
        put: async (store, v) => {
          if (store !== 'kv' && !S.berbentuk(store, v)) tolak('Isian belum benar.');
          if (STORES.includes(store) && !(adaKini.get(store + v.id) ?? s[store].has(v.id))) {
            adaKini.set(store + v.id, true);
            jumlah[store] += 1;
            if (jumlah[store] > BATAS[store]) penuh(BATAS[store], S.NAMA_STORE[store]);
          }
          if (store === 'servis') {
            const dulu = s.servis.get(v.id);
            if (v.baris.length > (dulu?.baris.length || 0) && banyakBaris(s.servis.values()) - (dulu?.baris.length || 0) + v.baris.length > MAKS.baris) penuh(MAKS.baris, 'baris servis');
            if (v.bayar.length > (dulu?.bayar.length || 0) && banyakBayar(s.servis.values()) - (dulu?.bayar.length || 0) + v.bayar.length > MAKS.bayar) penuh(MAKS.bayar, 'pembayaran');
          }
          await t.put(store, v); patch.push([store, v.id ?? v.k, v]);
        },
        del: async (store, k) => {
          if (STORES.includes(store) && (adaKini.get(store + k) ?? s[store].has(k))) { adaKini.set(store + k, false); jumlah[store] -= 1; }
          await t.del(store, k); patch.push([store, k, undefined]);
        },
        clear: async (store) => { await t.clear(store); ulang = true; },
        putMany: async (store, rows) => { await t.putMany(store, rows); ulang = true; },
        get: t.get,
      };
      const r = await fn(w, s);
      if (r?.tetap) patch.length = 0;
      else await t.put('kv', { k: 'rev', v: s.rev + 1 });
      return r;
    });
    if (out?.tetap) return out.hasil;
    if (ulang || !cache || cache.rev !== lama) cache = null;
    else {
      for (const [store, k, v] of patch) {
        if (S.STORE_ISI.includes(store)) continue;
        if (store === 'kv') cache.kv[k] = v.v;
        else if (v === undefined) cache[store].delete(k); else cache[store].set(k, v);
      }
      cache.rev = lama + 1;
    }
    onChange();
    return out?.hasil;
  }

  const versi = (ada, v) => { if (!ada || ada.v !== v) tolak(BASI); return ada; };
  const zaman = (s) => s.kv.zaman || 0;
  const lalu = (d, label) => (tanggal(d, label) > hariIni() ? tolak(`${label} ${tulisHari(d)} belum tiba. Isi hari ini atau sebelumnya.`) : d);
  const naik = (r, x) => ({ ...r, ...x, v: r.v + 1 });

  // Menyimpan satu catatan dari isian: id baru, ketukan dobel, versi basi, dan tanpa perubahan.
  async function simpan(w, s, store, f, susun, awal = {}) {
    const lama = s[store].get(f.id) || null;
    const baru = f.v === undefined || f.v === null;
    if (baru && lama) return { ...harusSerupa(() => serupa(lama, { ...lama, ...susun(null) }, Object.keys(awal))), hasil: f.id };
    if (!baru) versi(lama, f.v);
    const r = { ...(lama || { id: f.id, at: now(), ...awal }), ...susun(lama), v: lama ? lama.v + 1 : 1 };
    if (lama && serupa(lama, r, ['v'])) return { tetap: true, hasil: f.id };
    await w.put(store, r);
    return { hasil: f.id };
  }

  // ---------- servis ----------
  const ambilServis = (s, id) => s.servis.get(id) || tolak('Servis ini sudah dihapus (mungkin di tab lain).', ['Ke halaman Servis', '#/']);
  // Selama notanya berlaku, isi servis terkunci.
  function terbuka(s, id) {
    const sv = ambilServis(s, id);
    const n = notaAktif(s, id);
    if (n) tolak(`Nota ${n.no} sudah terbit, jadi isinya terkunci. Kalau memang salah, batalkan notanya dulu.`, ['Buka nota', `#/nota/${n.id}`]);
    if (sv.keadaan === 'batal') tolak('Servis ini sudah batal. Ganti dulu keadaannya kalau mau dilanjutkan.', ['Ganti keadaan', keServis(id, '/keadaan')]);
    return sv;
  }
  const cekPotongan = (sv) => {
    const { sub } = totalBaris(sv.baris);
    if (sv.potongan > sub) tolak(`Potongan nota ${rupiah(sv.potongan)} jadi lebih besar dari jumlahnya (${rupiah(sub)}). Kecilkan potongan notanya dulu.`, ['Ubah potongan nota', keServis(sv.id, '/potongan')]);
    return sv;
  };
  const ubahServis = (id, fn, buka = terbuka) => tulis(async (w, s) => {
    const sv = buka(s, id);
    const r = await fn(sv, s, w);
    if (r === sv || serupa(sv, r)) return { tetap: true, hasil: id };
    await w.put('servis', naik(sv, cekPotongan({ ...r, v: sv.v })));
    return { hasil: id };
  });

  function kmDari(f, l, at, id) {
    const km = kosong(f.km) ? null : isiBulat(f.km, 'KM', 0, MAKS.km);
    const sebab = kmJanggal(l, km, f.tgl, at, id);
    if (!sebab) return { km, kmAlasan: '', kmKet: '' };
    if (!f.kmAlasan) tolak(`${sebab} Pilih alasannya, atau betulkan angkanya.`);
    return { km, kmAlasan: pilih(f.kmAlasan, S.ALASAN_KM, 'Alasan KM'), kmKet: isiTeks(f.kmKet, P.ket, 'Keterangan KM', f.kmAlasan === 'lain') };
  }
  function infoDari(f, l, at, id) {
    const tgl = lalu(f.tgl, 'Tanggal servis');
    const janji = tanggalKosong(f.janji, 'Janji selesai');
    if (janji && janji < tgl) tolak(`Janji selesai ${tulisHari(janji)} sebelum tanggal servisnya.`);
    return { tgl, ...kmDari(f, l, at, id), keluhan: isiBaris(f.keluhan, P.teks, 'Keluhan'), kondisi: isiBaris(f.kondisi, P.teks, 'Kondisi masuk dan barang'), catatan: isiBaris(f.catatan, P.teks, 'Catatan sendiri'), janji };
  }

  // Satu baris dari isian. Harga beli disalin ke baris, jadi perubahan daftar sesudahnya tidak mengubah baris lama.
  function barisDari(s, f, lama, sukuBaru) {
    const j = lama ? lama.j : pilih(f.j, { jasa: 1, suku: 1 }, 'Jenis baris');
    const nama = isiTeks(f.nama, P.nama, j === 'jasa' ? 'Nama jasa' : 'Nama suku cadang', true);
    const bawa = j === 'suku' && f.asal === 'bawa';
    const r = {
      id: lama ? lama.id : isiTeks(f.id, P.id, 'Tanda baris', true), j, nama, jml: j === 'jasa' ? 1000 : isiJumlah(f.jml, `Jumlah ${nama}`), satuan: j === 'jasa' ? '' : isiTeks(f.satuan, P.satuan, `Satuan ${nama}`),
      harga: bawa ? 0 : isiRupiah(f.harga, `Harga ${nama}`), potongan: bawa ? 0 : rpKosong(f.potongan, `Potongan ${nama}`), ...garansiDari(f),
      jawab: lama ? lama.jawab : 'belum', setuju: lama ? lama.setuju : null, alasan: isiTeks(f.alasan, P.alasan, 'Alasan'), tutup: lama ? lama.tutup : '', dari: lama ? lama.dari : f.dari || null,
    };
    if (kotor(r) > MAKS_RP) tolak(`Nilai ${nama} terlalu besar, paling banyak ${rupiah(MAKS_RP)}.`);
    if (r.potongan > kotor(r)) tolak(`Potongan ${nama} (${rupiah(r.potongan)}) lebih besar dari nilainya (${rupiah(kotor(r))}).`);
    if (j === 'jasa') {
      r.montir = daftar(f.montir);
      if (r.montir.length > MAKS.montirBaris) tolak(`Satu jasa paling banyak ${MAKS.montirBaris} montir.`);
      for (const id of r.montir) if (!s.montir.has(id)) tolak(`Montir untuk ${nama} sudah tidak ada. Pilih lagi.`);
      return r;
    }
    r.asal = pilih(f.asal, S.ASAL, `Asal ${nama}`);
    r.suku = '';
    r.ambil = lama ? lama.ambil : 0;
    r.beli = bawa || kosong(f.beli) ? null : isiRupiah(f.beli, `Harga beli ${nama}`);
    if (r.beli !== null && nilaiJumlah(r.jml, r.beli) > MAKS_RP) tolak(`Harga beli ${nama} dikali jumlahnya terlalu besar, paling banyak ${rupiah(MAKS_RP)}. Periksa jumlah dan harga belinya.`);
    if (f.suku) r.suku = s.suku.has(f.suku) ? f.suku : tolak(`Suku cadang "${nama}" sudah tidak ada di daftar. Pilih lagi, atau ketik sebagai barang baru.`);
    else if (f.daftar) {
      if ([...s.suku.values(), ...sukuBaru].some((x) => samakan(x.nama) === samakan(nama))) tolak(`"${nama}" sudah ada di daftar suku cadang. Pilih dari daftar, jangan dimasukkan lagi.`);
      r.suku = `${r.id}-s`.slice(-P.id);
      sukuBaru.push({ id: r.suku, v: 1, at: now(), nama, satuan: r.satuan, harga: r.harga, beli: r.beli, min: null, stok: false, arsip: false });
    }
    if (lama && lama.ambil > 0 && (lama.suku !== r.suku || lama.asal !== r.asal)) tolak(`${lama.nama} sudah diambil dari rak. Kembalikan ke rak dulu sebelum mengganti barang atau asalnya.`, ['Lihat servisnya', keServis(f.servis || '')]);
    return r;
  }

  // ---------- stok ----------
  // Waktu catat selalu naik, supaya urutan "menurut waktu dimasukkan" tetap benar walau jam perangkat mundur.
  const waktuGerak = (s, suku) => (indeks(s).gerak.get(suku) || []).reduce((a, g) => Math.max(a, g.at + 1), now());
  // butuh: Map baris -> jumlah yang seharusnya sudah di luar rak. Hasil: baris dengan ambil yang baru.
  async function pindahRak(w, s, sv, baris, ke, jenis) {
    const geser = new Map();
    let n = 0;
    const out = [];
    for (const b of baris) {
      const tuju = ke(b);
      if (b.j !== 'suku' || tuju === undefined || tuju === b.ambil) { out.push(b); continue; }
      const x = s.suku.get(b.suku);
      if (x?.stok) {
        geser.set(b.suku, (geser.get(b.suku) ?? waktuGerak(s, b.suku) - 1) + 1);
        await w.put('gerak', { id: newId(), v: 1, at: geser.get(b.suku), suku: b.suku, jenis, jml: Math.abs(tuju - b.ambil), tgl: hariIni(), servis: sv.id, ket: '' });
        n += 1;
      }
      out.push({ ...b, ambil: tuju });
    }
    return { baris: out, n };
  }

  // ---------- kendaraan dan pemilik ----------
  // Nama dan nomor yang sama persis dengan pemilik yang sudah tercatat memakai catatan itu, bukan membuat orang baru.
  async function pemilikDari(w, s, f, id) {
    const nama = isiTeks(f.nama, P.orang, 'Nama pemilik', !kosong(f.wa) || !!f.jangan);
    const wa = isiWa(f.wa);
    if (!nama) return '';
    const ada = wa && [...s.pemilik.values()].find((p) => !p.hapus && p.wa === wa && samakan(p.nama) === samakan(nama));
    if (ada) { if (f.jangan && !ada.jangan) await w.put('pemilik', naik(ada, { jangan: true })); return ada.id; }
    await w.put('pemilik', { id, v: 1, at: now(), nama, wa, jangan: !!f.jangan, hapus: false });
    return id;
  }
  function pelatDari(s, x, kecuali) {
    const pelat = rapikanPelat(isiTeks(x, P.pelat, 'Pelat'));
    if (pelat && !kunciPelat(pelat)) tolak('Pelat harus memuat huruf atau angka. Kosongkan kalau kendaraannya belum berpelat.');
    const ada = pakaiPelat(s, pelat, kecuali);
    if (ada) tolak(`Pelat ${ada.pelat} sudah dipakai kendaraan lain (${[ada.merek || S.JENIS_KENDARAAN[ada.jenis], s.pemilik.get(ada.pemilik)?.nama].filter(Boolean).join(', ')}). Kalau pelat itu sudah pindah tangan, ganti dulu pelat kendaraan yang lama.`, ['Buka kendaraan itu', `#/kendaraan/${ada.id}`]);
    return pelat;
  }
  const kendaraanDari = (f, pelat) => ({
    pelat, sebutan: isiTeks(f.sebutan, P.sebutan, pelat ? 'Nama sebutan' : 'Nama sebutan (karena tanpa pelat)', !pelat), jenis: pilih(f.jenis, S.JENIS_KENDARAAN, 'Jenis kendaraan'), merek: isiTeks(f.merek, P.merek, 'Merek dan tipe'),
    tahun: kosong(f.tahun) ? null : isiBulat(f.tahun, 'Tahun', 1900, Number(hariIni().slice(0, 4)) + 1), catatan: isiBaris(f.catatanKendaraan, P.teks, 'Catatan kendaraan'),
  });

  // ---------- nota ----------
  function berikutDari(l, sv) {
    const isi = daftar(l).filter((x) => !kosong(x.nama) || !kosong(x.isi) || !kosong(x.km));
    if (isi.length > MAKS.berikut) tolak(`Servis berikutnya paling banyak ${MAKS.berikut} hal.`);
    const nama = new Set();
    return isi.map((x) => {
      const r = { id: isiTeks(x.id, P.id, 'Tanda pengingat', true), nama: isiTeks(x.nama, P.nama, 'Nama hal di servis berikutnya', true), tgl: '', bulan: null, km: kosong(x.km) ? null : isiBulat(x.km, `KM berikutnya untuk ${x.nama}`, 1, MAKS.km), ingat: '', tutup: '' };
      if (nama.has(samakan(r.nama))) tolak(`"${r.nama}" ditulis dua kali di servis berikutnya.`);
      nama.add(samakan(r.nama));
      if (x.cara === 'bulan' && !kosong(x.isi)) { r.bulan = isiBulat(x.isi, `Jumlah bulan untuk ${r.nama}`, 1, MAKS.bulan); r.tgl = tambahBulan(sv.tgl, r.bulan); }
      if (x.cara === 'tgl') r.tgl = tanggalKosong(x.isi, `Tanggal untuk ${r.nama}`);
      if (!r.tgl && r.km === null) tolak(`Isi tanggal, jumlah bulan, atau KM untuk "${r.nama}".`);
      if (r.tgl && r.tgl <= sv.tgl) tolak(`Tanggal "${r.nama}" harus sesudah tanggal servisnya (${tulisHari(sv.tgl)}).`);
      if (r.km !== null && sv.km !== null && r.km <= sv.km) tolak(`KM berikutnya untuk "${r.nama}" harus lebih besar dari KM servis ini (${tulisBulat(sv.km)}).`);
      const lama = sv.berikut.find((y) => y.id === r.id);
      return lama && serupa(lama, r, ['ingat', 'tutup']) ? lama : r;
    });
  }
  async function terbit(w, s, sv, k, namaPemilik, f) {
    const ada = notaAktif(s, sv.id);
    if (ada) tolak(`Servis ini sudah punya nota ${ada.no}, mungkin terbit di tab lain. Tidak dibuat dua.`, ['Buka nota itu', `#/nota/${ada.id}`]);
    const tgl = lalu(f.tgl, 'Tanggal nota');
    if (tgl < sv.tgl) tolak(`Tanggal nota sebelum tanggal servisnya (${tulisHari(sv.tgl)}).`);
    if (!sv.baris.some(ikut)) tolak('Belum ada jasa atau suku cadang yang dikerjakan, jadi notanya belum bisa terbit.');
    const belum = belumDijawab(sv);
    if (belum.length && !f.tahu) tolak(`Belum dijawab pelanggan: ${daftarKata(belum.map((b) => `${b.nama} (${rupiah(nilaiBaris(b))})`))}. Catat jawabannya, atau centang bahwa pelanggan sudah tahu dan setuju.`);
    const tanya = new Set(belum.map((b) => b.id));
    let baris = sv.baris.map((b) => (tanya.has(b.id) ? { ...b, ...setujuKini(b, 'tahu') } : b));
    for (const b of baris) for (const m of b.montir || []) if (!s.montir.has(m)) tolak(`Montir untuk ${b.nama} sudah tidak ada. Pilih lagi.`, ['Ubah barisnya', keServis(sv.id, `/baris/${b.id}`)]);
    const p = S.setelan(s);
    const nomor = Math.max(p.urut, ...[...s.nota.values()].map((n) => n.nomor)) + 1;
    if (nomor > MAKS.nomor) tolak('Nomor nota sudah habis.');
    const no = `${p.awalan}${String(nomor).padStart(4, '0')}`;
    baris = (await pindahRak(w, s, sv, baris, (b) => (ikut(b) && b.asal === 'rak' ? Math.max(b.ambil, b.jml) : undefined), 'pakai')).baris;
    const serah = f.serah ? tgl : sv.serah;
    const jadi = {
      ...sv, baris, lama: false, ditanya: sv.ditanya || tanya.size > 0, bekas: pilih(f.bekas ?? '', S.BEKAS, 'Suku cadang lama'), berikut: berikutDari(f.berikut, sv), serah,
      keadaan: serah ? 'serah' : 'selesai', sejak: serah && !sv.serah ? serah : !serah && sv.keadaan !== 'selesai' ? tgl : sv.sejak,
    };
    const namaMontir = new Map(p.montirTampil ? baris.filter((b) => b.montir?.length).map((b) => [b.id, b.montir.map((m) => s.montir.get(m).nama)]) : []);
    const isi = isiNota(untukPelanggan(jadi), { no, tgl, bengkel: p, k, pemilik: namaPemilik, namaMontir });
    const rahasia = ringkasRahasia(baris, sv.potongan, s.montir);
    if (jumlahkan(s.nota.values(), (n) => n.nBaris) + rahasia.nBaris > MAKS.barisNota) tolak('Penyimpanan penuh: baris nota sudah terlalu banyak. Unduh cadangan, lalu mulai buku baru di profil browser lain.', ['Buka halaman Data', '#/data']);
    await w.put('nota', { id: f.id, v: 1, at: now(), nomor, no, servis: sv.id, kendaraan: k.id, pemilik: sv.pemilik, tgl, batal: '', alasan: '', ...rahasia });
    await w.put('isiNota', { id: f.id, isi });
    await w.put('setelan', { ...p, v: p.v + 1, at: p.at || now(), urut: nomor });
    return jadi;
  }
  const setujuKini = (b, lewat) => ({ jawab: 'setuju', setuju: { jml: b.jml, harga: b.harga, potongan: b.potongan, nilai: nilaiBaris(b), nama: b.nama, tgl: hariIni(), at: now(), lewat } });
  const namaPemilik = (s, id) => s.pemilik.get(id)?.nama || '';
  // Mengubah satu isi kecil di beberapa servis sekaligus; bisa diurungkan selama nilainya masih yang ditulis di sini.
  const tandai = (l, bagian, kunci, nilai) => tulis(async (w, s) => {
    const ubah = new Map();
    const jejak = [];
    for (const { servis, id } of l) {
      const sv = ubah.get(servis) || ambilServis(s, servis);
      const x = sv[bagian].find((y) => y.id === id) || tolak(BASI);
      if (x[kunci] === nilai) continue;
      jejak.push({ servis, id, bagian, kunci, dari: x[kunci], ke: nilai });
      ubah.set(servis, { ...sv, [bagian]: sv[bagian].map((y) => (y.id === id ? { ...y, [kunci]: nilai } : y)) });
    }
    if (!ubah.size) return { tetap: true, hasil: null };
    for (const sv of ubah.values()) await w.put('servis', naik(sv, {}));
    return { hasil: { jenis: 'tanda', zaman: zaman(s), jejak } };
  });

  return {
    muat: baca,
    hariIni,
    now,
    newId,

    // ---------- servis baru, dari satu layar ----------
    // f.cara: cepat (langsung nota), titip (masuk antrean), riwayat (catatan lama tanpa nota)
    baru: (f) => tulis(async (w, s) => {
      const tanda = cap(f);
      const lama = s.servis.get(f.id);
      if (lama) return { ...harusSerupa(() => lama.cap === tanda), hasil: { servis: f.id, nota: notaAktif(s, f.id)?.id || '' } };
      const cara = pilih(f.cara, { cepat: 1, titip: 1, riwayat: 1 }, 'Cara mencatat');
      let k;
      if (f.kendaraan) k = s.kendaraan.get(f.kendaraan) || tolak('Kendaraan ini sudah dihapus (mungkin di tab lain).');
      else {
        const pelat = pelatDari(s, f.pelat, '');
        if (!pelat && kosong(f.sebutan)) tolak('Isi pelatnya. Kalau belum berpelat, isi nama sebutannya.');
        k = { id: `${f.id}-k`, v: 1, at: now(), ...kendaraanDari(f, pelat), pemilik: await pemilikDari(w, s, f, `${f.id}-o`), pelatLama: [], pemilikLama: [] };
        await w.put('kendaraan', k);
      }
      const at = now();
      const info = infoDari(f, servisKendaraan(s, k.id), at, f.id);
      const sukuBaru = [];
      const l = daftar(f.baris);
      if (l.length > MAKS.barisServis) tolak(`Satu servis paling banyak ${MAKS.barisServis} baris.`);
      const baris = l.map((x) => barisDari(s, x, null, sukuBaru));
      let sv = {
        id: f.id, v: 1, at, kendaraan: k.id, pemilik: k.pemilik, ...info, keadaan: cara === 'riwayat' ? 'serah' : 'antre', sejak: cara === 'riwayat' ? info.tgl : hariIni(), baris, perkiraan: null, potongan: rpKosong(f.potonganNota, 'Potongan nota'), bayar: [],
        serah: cara === 'riwayat' ? info.tgl : '', bekas: '', berikut: [], ulang: null, lama: cara === 'riwayat', ditanya: false, cap: tanda,
      };
      if (f.ulang) {
        const asal = s.servis.get(f.ulang.servis);
        if (!asal?.baris.some((b) => b.id === f.ulang.baris) || asal.kendaraan !== k.id) tolak('Servis lama yang ditunjuk sudah tidak ada. Buka lagi dari riwayat kendaraannya.');
        sv.ulang = { servis: f.ulang.servis, baris: f.ulang.baris };
      }
      const { sub } = totalBaris(baris);
      if (sv.potongan > sub) tolak(`Potongan nota ${rupiah(sv.potongan)} lebih besar dari jumlahnya (${rupiah(sub)}).`);
      for (const x of sukuBaru) await w.put('suku', x);
      if (!kosong(f.bayar)) {
        if (cara === 'riwayat') tolak('Catatan lama tanpa nota tidak memuat pembayaran, supaya laporan hari ini tidak berubah. Kosongkan isian uangnya.');
        const nilai = isiRupiah(f.bayar, 'Uang diterima', 1);
        if (cara === 'cepat' && nilai > sub - sv.potongan) tolak(`Uang diterima ${rupiah(nilai)} lebih besar dari totalnya (${rupiah(sub - sv.potongan)}). Tulis sebesar totalnya; uang kembalian tidak perlu dicatat.`);
        sv.bayar = [{ id: `${f.id}-b`, at, tgl: hariIni(), jenis: 'masuk', cara: pilih(f.caraBayar, S.CARA, 'Cara bayar'), nilai, untuk: '' }];
      }
      let nota = '';
      // suku cadang yang baru saja didaftarkan belum dihitung stoknya, jadi tidak memengaruhi pencatatan rak
      if (cara === 'cepat') { nota = `${f.id}-n`; sv = await terbit(w, s, sv, k, namaPemilik(s, k.pemilik) || (f.kendaraan ? '' : isiTeks(f.nama, P.orang, 'Nama pemilik')), { id: nota, tgl: hariIni(), serah: f.serah === 'ya', bekas: f.bekas, berikut: f.berikut }); }
      if (cara === 'riwayat') sv.berikut = berikutDari(f.berikut, sv);
      await w.put('servis', sv);
      return { hasil: { servis: f.id, nota } };
    }),
    simpanInfo: (f) => ubahServis(f.servis, (sv, s) => {
      if (capInfo(sv) !== f.v) tolak(BASI);
      const n = notaAktif(s, sv.id);
      const x = infoDari(f, servisKendaraan(s, sv.kendaraan), sv.at, sv.id);
      if (n && (x.tgl !== sv.tgl || x.km !== sv.km)) tolak(`Tanggal dan KM sudah tertulis di nota ${n.no}, jadi terkunci. Kalau memang salah, batalkan notanya dulu.`, ['Buka nota', `#/nota/${n.id}`]);
      if (sv.serah && sv.serah < x.tgl) tolak(`Tanggal servis sesudah tanggal diserahkan (${tulisHari(sv.serah)}). Betulkan tanggal diserahkannya dulu.`, ['Ganti keadaan', keServis(sv.id, '/keadaan')]);
      // yang diisi "sekian bulan lagi" dihitung dari tanggal servis, jadi ikut bergeser
      return { ...sv, ...x, berikut: sv.berikut.map((r) => (r.bulan ? { ...r, tgl: tambahBulan(x.tgl, r.bulan) } : r)) };
    }, ambilServis),
    // tgl: tanggal diserahkan, hanya untuk keadaan "serah"
    simpanKeadaan: (f) => ubahServis(f.servis, (sv, s) => {
      if (sv.keadaan !== f.lihat) tolak(BASI);
      const k = pilih(f.keadaan, S.KEADAAN, 'Keadaan');
      const n = notaAktif(s, sv.id);
      if (k === 'batal' && n) tolak(`Nota ${n.no} masih berlaku. Batalkan notanya dulu, baru servisnya.`, ['Buka nota', `#/nota/${n.id}`]);
      const sebab = sv.keadaan === 'batal' && k !== 'batal' && !sv.kmAlasan ? kmJanggal(servisKendaraan(s, sv.kendaraan), sv.km, sv.tgl, sv.at, sv.id) : '';
      if (sebab) tolak(`${sebab} Betulkan KM atau pilih alasannya dulu.`, ['Ubah data masuk', keServis(sv.id, '/ubah')]);
      if (k === 'serah') {
        const tgl = lalu(f.tgl, 'Tanggal diserahkan');
        if (tgl < sv.tgl) tolak(`Tanggal diserahkan sebelum tanggal servisnya (${tulisHari(sv.tgl)}).`);
        return { ...sv, keadaan: k, serah: tgl, sejak: tgl };
      }
      return k === sv.keadaan ? sv : { ...sv, keadaan: k, serah: '', lama: false, sejak: hariIni(), ditanya: sv.ditanya || k === 'tunggu' };
    }, ambilServis),
    hapusServis: (id, v) => tulis(async (w, s) => {
      const sv = versi(s.servis.get(id), v);
      if (indeks(s).nota.has(id) || sv.bayar.length) tolak('Servis ini sudah punya nota atau pembayaran, jadi tidak dihapus. Ganti keadaannya menjadi "Batal".', ['Ganti keadaan', keServis(id, '/keadaan')]);
      if (sv.baris.some((b) => b.ambil > 0)) tolak('Ada suku cadang yang sudah diambil dari rak. Kembalikan ke rak dulu.');
      await w.del('servis', id);
      return { hasil: { jenis: 'servis', zaman: zaman(s), r: sv } };
    }),

    // ---------- baris ----------
    simpanBaris: (f) => ubahServis(f.servis, async (sv, s, w) => {
      const lama = sv.baris.find((b) => b.id === f.id) || null;
      const baru = f.v === undefined || f.v === null;
      const sukuBaru = [];
      if (baru && lama) { harusSerupa(() => serupa(lama, { ...barisDari(s, { ...f, daftar: false, suku: f.daftar ? lama.suku : f.suku }, null, []) }, ['jawab', 'setuju', 'ambil', 'tutup'])); return sv; }
      if (!baru && (!lama || capBaris(lama) !== f.v)) tolak(BASI);
      if (baru && sv.baris.length >= MAKS.barisServis) tolak(`Satu servis paling banyak ${MAKS.barisServis} baris.`);
      const r = barisDari(s, f, lama, sukuBaru);
      for (const x of sukuBaru) await w.put('suku', x);
      return { ...sv, baris: lama ? sv.baris.map((b) => (b.id === r.id ? r : b)) : [...sv.baris, r] };
    }),
    // rak: 'ya' = barangnya kembali ke rak, 'tidak' = tidak kembali. Wajib dijawab kalau sudah diambil dan stoknya dihitung.
    hapusBaris: (id, baris, v, rak = '') => tulis(async (w, s) => {
      const sv = terbuka(s, id);
      const b = sv.baris.find((x) => x.id === baris);
      if (!b || capBaris(b) !== v) tolak(BASI);
      let r = b;
      if (b.ambil > 0 && s.suku.get(b.suku)?.stok) {
        if (rak !== 'ya' && rak !== 'tidak') tolak(`${b.nama} sudah diambil dari rak. Pilih dulu: barangnya kembali ke rak, atau tidak.`);
        if (rak === 'ya') r = (await pindahRak(w, s, sv, [b], () => 0, 'balik')).baris[0];
      }
      await w.put('servis', naik(sv, cekPotongan({ ...sv, baris: sv.baris.filter((x) => x.id !== baris) })));
      return { hasil: { jenis: 'baris', zaman: zaman(s), servis: id, r, di: sv.baris.indexOf(b) } };
    }),
    // lihat: nilai baris yang tampil waktu ditekan
    jawab: (id, baris, lihat, jawaban, lewat = '') => ubahServis(id, (sv) => {
      const b = sv.baris.find((x) => x.id === baris) || tolak(BASI);
      if (nilaiBaris(b) !== lihat) tolak(`Nilai ${b.nama} baru saja berubah menjadi ${rupiah(nilaiBaris(b))} (mungkin di tab lain), jadi jawabannya belum dicatat. Muat data terbaru, lalu ulangi.`);
      const x = jawaban === 'setuju' ? setujuKini(b, pilih(lewat, S.LEWAT, 'Lewat apa')) : jawaban === 'tidak' ? { jawab: 'tidak', tutup: '' } : { jawab: 'belum', setuju: null };
      return { ...sv, ditanya: true, baris: sv.baris.map((y) => (y.id === baris ? { ...y, ...x } : y)) };
    }),
    buatPerkiraan: (id) => ubahServis(id, (sv) => {
      const l = sv.baris.filter(ikut);
      if (!l.length) tolak('Isi jasa atau suku cadangnya dulu, baru dijadikan perkiraan.');
      if (sv.baris.some((b) => b.setuju)) tolak('Sudah ada jawaban pelanggan yang dicatat, jadi perkiraan awalnya tidak diganti.');
      return { ...sv, perkiraan: { at: now(), tgl: hariIni(), baris: l.map((b) => ({ id: b.id, nama: b.nama, nilai: nilaiBaris(b) })) } };
    }),
    simpanPotongan: (id, lihat, nilai) => ubahServis(id, (sv) => {
      if (sv.potongan !== lihat) tolak(BASI);
      const n = rpKosong(nilai, 'Potongan nota');
      const { sub } = totalBaris(sv.baris);
      if (n > sub) tolak(`Potongan nota ${rupiah(n)} lebih besar dari jumlahnya (${rupiah(sub)}).`);
      return { ...sv, potongan: n };
    }),
    ambilRak: (id, baris) => ubahServis(id, async (sv, s, w) => {
      const b = sv.baris.find((x) => x.id === baris) || tolak(BASI);
      if (b.asal !== 'rak' || !ikut(b)) tolak('Barang ini tidak diambil dari rak.');
      return { ...sv, baris: (await pindahRak(w, s, sv, sv.baris, (x) => (x.id === baris ? Math.max(x.ambil, x.jml) : undefined), 'pakai')).baris };
    }),
    // Yang dikembalikan: semua kalau barisnya tidak jadi, atau kelebihannya kalau jumlahnya dikecilkan. semua = juga yang masih dipakai.
    kembaliRak: (id, baris, semua = false) => ubahServis(id, async (sv, s, w) => {
      const b = sv.baris.find((x) => x.id === baris) || tolak(BASI);
      const n = notaAktif(s, id);
      if (semua && n) tolak(`Nota ${n.no} masih berlaku. Batalkan notanya dulu.`, ['Buka nota', `#/nota/${n.id}`]);
      const butuh = semua || !ikut(b) || sv.keadaan === 'batal' ? 0 : Math.min(b.jml, b.ambil);
      return { ...sv, baris: (await pindahRak(w, s, sv, sv.baris, (x) => (x.id === baris ? butuh : undefined), 'balik')).baris };
    }, ambilServis),
    simpanBerikut: (f) => ubahServis(f.servis, (sv) => {
      if (capBerikut(sv) !== f.v) tolak(BASI);
      if (sv.keadaan === 'batal') tolak('Servis ini batal, jadi tidak punya servis berikutnya.');
      return { ...sv, berikut: berikutDari(f.berikut, sv) };
    }, ambilServis),

    // ---------- nota ----------
    // v: capIsi waktu formulirnya dibuka, supaya total yang dilihat sama dengan yang terbit
    terbitkan: (f) => tulis(async (w, s) => {
      if (s.nota.has(f.id)) return { ...harusSerupa(() => s.nota.get(f.id).servis === f.servis), hasil: f.id };
      const sv = terbuka(s, f.servis);
      if (f.v !== undefined && f.v !== capIsi(sv)) tolak(BASI);
      const jadi = await terbit(w, s, sv, s.kendaraan.get(sv.kendaraan), namaPemilik(s, sv.pemilik), f);
      await w.put('servis', naik(sv, jadi));
      return { hasil: f.id };
    }),
    batalNota: (id, v, alasan) => tulis(async (w, s) => {
      const n = versi(s.nota.get(id), v);
      if (n.batal) tolak(`Nota ${n.no} sudah dibatalkan.`);
      const sv = s.servis.get(n.servis);
      await w.put('nota', naik(n, { batal: hariIni(), alasan: isiTeks(alasan, P.alasan, 'Alasan', true) }));
      await w.put('servis', naik(sv, {}));
      return { hasil: n.servis };
    }),
    isiNota: (id) => db.tx('readonly', async (t) => { const r = await t.get('isiNota', id); return S.berbentuk('isiNota', r) ? r.isi : tolak('Isi nota ini rusak di penyimpanan. Isi servisnya masih bisa dilihat.'); }),

    // ---------- pembayaran ----------
    // lihat: uang yang sudah tercatat waktu formulir dibuka
    bayar: (f) => ubahServis(f.servis, (sv, s) => {
      const jenis = pilih(f.jenis, { masuk: 1, kembali: 1 }, 'Jenis');
      const r = { id: f.id, at: now(), tgl: lalu(f.tgl, 'Tanggal'), jenis, cara: pilih(f.cara, S.CARA, 'Cara bayar'), nilai: isiRupiah(f.nilai, 'Jumlah uang', 1), untuk: '' };
      const ada = sv.bayar.find((x) => x.id === f.id);
      if (ada) { harusSerupa(() => serupa(ada, r, ['at'])); return sv; }
      if (dibayar(sv) !== f.lihat) tolak(`Uang yang tercatat baru saja berubah menjadi ${rupiah(dibayar(sv))} (mungkin di tab lain), jadi yang ini belum disimpan. Muat data terbaru, lalu periksa lagi.`);
      if (sv.lama) tolak('Servis ini dicatat sebagai riwayat tanpa nota, jadi tidak memuat pembayaran.');
      const u = uangServis(sv);
      if (jenis === 'kembali' && r.nilai > u.kembalikan) tolak(u.kembalikan ? `Yang perlu dikembalikan ${rupiah(u.kembalikan)}, tidak lebih.` : 'Tidak ada uang yang perlu dikembalikan.');
      if (jenis === 'masuk' && sv.keadaan === 'batal') tolak('Servis ini batal, jadi tidak menerima pembayaran.');
      if (jenis === 'masuk' && notaAktif(s, sv.id) && r.nilai > u.sisa) tolak(u.sisa ? `Sisa tagihannya ${rupiah(u.sisa)}. Tulis paling banyak sebesar itu; uang kembalian tidak perlu dicatat.` : 'Nota ini sudah lunas.');
      if (sv.bayar.length >= MAKS.bayarServis) tolak(`Satu servis paling banyak ${MAKS.bayarServis} catatan pembayaran.`);
      return { ...sv, bayar: [...sv.bayar, r] };
    }, ambilServis),
    // Salah catat hari ini dihapus. Yang sudah lewat hari dibetulkan dengan catatan baru hari ini, supaya laporan hari lama tetap.
    betulkanBayar: (servis, id) => tulis(async (w, s) => {
      const sv = ambilServis(s, servis);
      const x = sv.bayar.find((y) => y.id === id) || tolak(BASI);
      if (x.jenis === 'koreksi' || sv.bayar.some((y) => y.untuk === id)) tolak('Catatan ini sudah dibetulkan.');
      if (dibayar(sv) - pengaruh(x) < 0) tolak('Uang yang sudah dikembalikan jadi lebih besar dari yang masuk. Betulkan catatan pengembaliannya dulu.');
      if (hariDari(x.at) === hariIni()) {
        await w.put('servis', naik(sv, { bayar: sv.bayar.filter((y) => y.id !== id) }));
        return { hasil: { jenis: 'bayar', zaman: zaman(s), servis, r: x } };
      }
      if (sv.bayar.length >= MAKS.bayarServis) tolak(`Satu servis paling banyak ${MAKS.bayarServis} catatan pembayaran.`);
      await w.put('servis', naik(sv, { bayar: [...sv.bayar, { id: newId(), at: now(), tgl: hariIni(), jenis: 'koreksi', cara: x.cara, nilai: -pengaruh(x), untuk: id }] }));
      return { hasil: null };
    }),

    // ---------- kendaraan dan pemilik ----------
    simpanKendaraan: (f) => tulis((w, s) => simpan(w, s, 'kendaraan', f, (lama) => kendaraanDari(f, (lama || tolak(BASI)).pelat))),
    gantiPelat: (f) => tulis(async (w, s) => {
      const k = versi(s.kendaraan.get(f.id), f.v);
      const pelat = pelatDari(s, f.pelat, k.id);
      if (!pelat) tolak('Pelat baru belum diisi.');
      if (pelat === k.pelat) tolak('Pelatnya masih sama.');
      const sama = kunciPelat(pelat) === kunciPelat(k.pelat);
      if (k.pelat && !sama && k.pelatLama.length >= MAKS.gantian) tolak(`Pelat paling banyak diganti ${MAKS.gantian} kali.`);
      await w.put('kendaraan', naik(k, { pelat, pelatLama: k.pelat && !sama && !f.salah ? [...k.pelatLama, { pelat: k.pelat, tgl: hariIni() }] : k.pelatLama }));
      return { hasil: k.id };
    }),
    gantiPemilik: (f) => tulis(async (w, s) => {
      const k = versi(s.kendaraan.get(f.id), f.v);
      if (kosong(f.nama)) tolak('Nama pemilik belum diisi.');
      const baru = await pemilikDari(w, s, f, f.baru);
      if (baru === k.pemilik) tolak('Pemiliknya masih orang yang sama.');
      if (k.pemilikLama.length >= MAKS.gantian) tolak(`Pemilik paling banyak diganti ${MAKS.gantian} kali.`);
      // tanpa pelat, sebutannya ikut tertulis di nota dan pesan, jadi ditanyakan lagi waktu pemiliknya berganti
      const sebutan = k.pelat || f.sebutan === undefined ? k.sebutan : isiTeks(f.sebutan, P.sebutan, 'Nama sebutan', true);
      await w.put('kendaraan', naik(k, { sebutan, pemilik: baru, pemilikLama: k.pemilik ? [...k.pemilikLama, { pemilik: k.pemilik, tgl: hariIni() }] : k.pemilikLama }));
      // servis yang belum pernah bernota mengikuti pemilik baru. Yang pernah bernota tetap atas nama lama, juga kalau notanya dibatalkan untuk diganti
      // pemilik yang baru sekarang diisi melengkapi semua servis yang belum bernama; isi nota lama tetap beku
      for (const sv of servisKendaraan(s, k.id)) if (k.pemilik ? !indeks(s).nota.has(sv.id) && !['serah', 'batal'].includes(sv.keadaan) : !sv.pemilik) await w.put('servis', naik(sv, { pemilik: baru }));
      return { hasil: k.id };
    }),
    simpanPemilik: (f) => tulis((w, s) => simpan(w, s, 'pemilik', f, (lama) => {
      if (!lama) tolak(BASI);
      if (lama.hapus) tolak('Data pemilik ini sudah dihapus. Pakai "Ganti pemilik" untuk mencatat orang baru.');
      return { nama: isiTeks(f.nama, P.orang, 'Nama pemilik', true), wa: isiWa(f.wa), jangan: !!f.jangan };
    })),
    hapusPemilik: (id, v) => tulis(async (w, s) => {
      const p = versi(s.pemilik.get(id), v);
      await w.put('pemilik', naik(p, { nama: 'dihapus', wa: '', jangan: true, hapus: true }));
      for (const n of s.nota.values()) {
        if (n.pemilik !== id) continue;
        const r = await w.get('isiNota', n.id);
        if (S.berbentuk('isiNota', r)) await w.put('isiNota', { ...r, isi: { ...r.isi, pemilik: 'dihapus' } });
      }
      return { hasil: id };
    }),
    hapusKendaraan: (id, v) => tulis(async (w, s) => {
      const k = versi(s.kendaraan.get(id), v);
      if (servisKendaraan(s, id).length) tolak('Kendaraan ini punya riwayat servis, jadi tidak dihapus.');
      await w.del('kendaraan', id);
      // nama dan nomor yang tidak lagi terpakai di mana pun ikut dihapus, supaya tidak tertinggal tanpa bisa dilihat
      const pemilik = [];
      for (const i of new Set([k.pemilik, ...k.pemilikLama.map((x) => x.pemilik)])) {
        const p = s.pemilik.get(i);
        if (!p || [...s.kendaraan.values()].some((x) => x.id !== id && (x.pemilik === i || x.pemilikLama.some((y) => y.pemilik === i))) || [...s.servis.values(), ...s.nota.values()].some((x) => x.pemilik === i)) continue;
        pemilik.push(p);
        await w.del('pemilik', i);
      }
      return { hasil: { jenis: 'kendaraan', zaman: zaman(s), r: k, pemilik } };
    }),

    // ---------- pengingat dan saran ----------
    tandaiIngat: (l) => tandai(l, 'berikut', 'ingat', hariIni()),
    tutupIngat: (l) => tandai(l, 'berikut', 'tutup', hariIni()),
    tutupSaran: (servis, id) => tandai([{ servis, id }], 'baris', 'tutup', hariIni()),

    // ---------- suku cadang ----------
    simpanSuku: (f) => tulis(async (w, s) => {
      const lama = s.suku.get(f.id) || null;
      const stok = f.stok === 'ya' ? true : f.stok === 'tidak' ? false : tolak('Pilih dulu: hitung stoknya, atau tidak.');
      const nama = isiTeks(f.nama, P.nama, 'Nama suku cadang', true);
      if ([...s.suku.values()].some((x) => x.id !== f.id && samakan(x.nama) === samakan(nama))) tolak(`Sudah ada suku cadang bernama "${nama}".`);
      const mulai = stok && !lama?.stok;
      const kini = mulai ? isiJumlah(f.kini, 'Jumlah di rak sekarang', 0) : 0;
      const hasil = await simpan(w, s, 'suku', f, () => ({ nama, satuan: isiTeks(f.satuan, P.satuan, 'Satuan'), harga: isiRupiah(f.harga, 'Harga jual'), beli: kosong(f.beli) ? null : isiRupiah(f.beli, 'Harga beli'), min: kosong(f.min) ? null : isiJumlah(f.min, 'Batas minimum'), stok, arsip: !!f.arsip }));
      if (!hasil.tetap && mulai) await w.put('gerak', { id: newId(), v: 1, at: waktuGerak(s, f.id), suku: f.id, jenis: indeks(s).gerak.has(f.id) ? 'hitung' : 'awal', jml: kini, tgl: hariIni(), servis: '', ket: '' });
      return hasil;
    }),
    catatGerak: (f) => tulis(async (w, s) => {
      const x = s.suku.get(f.suku) || tolak('Suku cadang ini sudah dihapus (mungkin di tab lain).');
      const jenis = pilih(f.jenis, { masuk: 1, rusak: 1, hitung: 1 }, 'Jenis catatan');
      if (!x.stok) tolak(`Stok ${x.nama} tidak dihitung. Nyalakan dulu "hitung stoknya".`, ['Ubah suku cadang', `#/suku/${x.id}/ubah`]);
      const hasil = await simpan(w, s, 'gerak', { id: f.id }, () => ({ suku: x.id, jenis, jml: isiJumlah(f.jml, jenis === 'hitung' ? 'Jumlah di rak' : 'Jumlah', jenis === 'hitung' ? 0 : 1), ket: isiTeks(f.ket, P.ket, 'Keterangan') }), { at: waktuGerak(s, x.id), tgl: hariIni(), servis: '' });
      if (!hasil.tetap && jenis === 'masuk' && !kosong(f.beli)) await w.put('suku', naik(x, { beli: isiRupiah(f.beli, 'Harga beli') }));
      return hasil;
    }),
    hapusSuku: (id, v) => tulis(async (w, s) => {
      const x = versi(s.suku.get(id), v);
      if ([...s.servis.values()].some((sv) => sv.baris.some((b) => b.suku === id))) tolak('Suku cadang ini sudah dipakai di servis, jadi tidak dihapus. Tandai "tidak dipakai lagi" supaya tidak muncul di pilihan.', ['Ubah suku cadang', `#/suku/${id}/ubah`]);
      const gerak = indeks(s).gerak.get(id) || [];
      for (const g of gerak) await w.del('gerak', g.id);
      await w.del('suku', id);
      return { hasil: { jenis: 'suku', zaman: zaman(s), r: x, gerak } };
    }),

    // ---------- montir dan komisi ----------
    simpanMontir: (f) => tulis((w, s) => simpan(w, s, 'montir', f, () => {
      const nama = isiTeks(f.nama, P.orang, 'Nama montir', true);
      const l = [...s.montir.values()].filter((m) => m.id !== f.id);
      if (l.some((m) => samakan(m.nama) === samakan(nama))) tolak(`Sudah ada montir bernama "${nama}". Beri pembeda supaya komisinya tidak tertukar.`);
      if (!f.arsip && l.filter((m) => !m.arsip).length >= MAKS.montirAktif) tolak(`Montir yang masih bekerja paling banyak ${MAKS.montirAktif}. Tandai yang sudah berhenti.`);
      return { nama, persen: isiPersen(f.persen, 'Persen komisi'), arsip: !!f.arsip };
    })),
    hapusMontir: (id, v) => tulis(async (w, s) => {
      const m = versi(s.montir.get(id), v);
      if ([...s.servis.values()].some((sv) => sv.baris.some((b) => b.montir?.includes(id))) || [...s.nota.values()].some((n) => n.komisi.some((k) => k.montir === id)) || [...s.upah.values()].some((u) => u.montir === id)) tolak(`${m.nama} sudah punya catatan pekerjaan, jadi tidak dihapus. Tandai "sudah tidak bekerja di sini".`, ['Ubah montir', `#/montir/${id}/ubah`]);
      await w.del('montir', id);
      return { hasil: { jenis: 'montir', zaman: zaman(s), r: m } };
    }),
    // lihat: saldo yang tampil waktu formulir dibuka
    bayarKomisi: (f) => tulis(async (w, s) => {
      const m = s.montir.get(f.montir) || tolak('Montir ini sudah dihapus (mungkin di tab lain).');
      const susun = () => ({ montir: m.id, tgl: lalu(f.tgl, 'Tanggal'), nilai: isiRupiah(f.nilai, 'Jumlah dibayar', 1), cara: pilih(f.cara, S.CARA, 'Cara bayar'), ket: isiTeks(f.ket, P.ket, 'Keterangan') });
      if (!s.upah.has(f.id)) {
        const { saldo } = saldoKomisi(s).get(m.id);
        if (saldo !== f.lihat) tolak(`Saldo komisi ${m.nama} baru saja berubah menjadi ${rupiah(saldo)} (mungkin di tab lain), jadi pembayarannya belum dicatat. Muat data terbaru, lalu periksa lagi.`);
        const { nilai } = susun();
        if (nilai > saldo && !f.lebih) tolak(`${rupiah(nilai)} lebih besar dari saldonya (${rupiah(Math.max(0, saldo))}). Kalau memang sengaja, centang "bayar lebih dulu".`);
      }
      return simpan(w, s, 'upah', { id: f.id }, susun);
    }),
    hapusUpah: (id, v) => tulis(async (w, s) => {
      const u = versi(s.upah.get(id), v);
      await w.del('upah', id);
      return { hasil: { jenis: 'upah', zaman: zaman(s), r: u } };
    }),

    // ---------- pengaturan ----------
    simpanSetelan: (f) => tulis(async (w, s) => {
      const p = S.setelan(s);
      if (p.v !== f.v) tolak(BASI);
      const maks = Math.max(p.urut, ...[...s.nota.values()].map((n) => n.nomor));
      const urut = isiBulat(f.urut, 'Nomor nota terakhir', 0, MAKS.nomor);
      if (urut < maks) tolak(`Nomor nota terakhir tidak bisa lebih kecil dari ${maks}, supaya tidak ada nomor yang terpakai dua kali.`);
      const r = { ...p, nama: isiTeks(f.nama, P.nama, 'Nama bengkel'), alamat: isiTeks(f.alamat, P.alamat, 'Alamat'), telepon: isiTeks(f.telepon, 30, 'Telepon'), awalan: isiTeks(f.awalan, P.awalan, 'Awalan nomor nota'), urut, montirTampil: !!f.montirTampil, ...garansiDari(f) };
      if (serupa(p, r)) return { tetap: true };
      await w.put('setelan', { ...r, v: p.v + 1, at: p.at || now() });
      return {};
    }),

    // ---------- urungkan ----------
    // Kembalikan yang dihapus, diperiksa terhadap keadaan sekarang: hanya kalau artinya masih sama.
    urungkan: (x) => tulis(async (w, s) => {
      if (zaman(s) !== x.zaman) tolak('Data sudah diganti dari cadangan sesudah ini, jadi tidak bisa diurungkan. Tekan Tutup.');
      if (x.jenis === 'tanda') {
        const ubah = new Map();
        for (const j of x.jejak) {
          const sv = ubah.get(j.servis) || s.servis.get(j.servis);
          const y = sv?.[j.bagian].find((z) => z.id === j.id);
          if (y?.[j.kunci] !== j.ke) tolak('Catatan ini sudah diubah lagi sesudahnya, jadi tidak dikembalikan. Tekan Tutup.');
          ubah.set(j.servis, { ...sv, [j.bagian]: sv[j.bagian].map((z) => (z.id === j.id ? { ...z, [j.kunci]: j.dari } : z)) });
        }
        for (const sv of ubah.values()) await w.put('servis', naik(sv, {}));
        return {};
      }
      if (x.jenis === 'baris') {
        const sv = s.servis.get(x.servis) || tolak('Servisnya sudah dihapus, jadi baris ini tidak bisa dikembalikan. Tekan Tutup.');
        if (sv.baris.some((b) => b.id === x.r.id)) return { tetap: true };
        terbuka(s, x.servis);
        if (sv.baris.length >= MAKS.barisServis) tolak(`Servis ini sudah penuh ${MAKS.barisServis} baris. Tekan Tutup.`);
        for (const m of x.r.montir || []) if (!s.montir.has(m)) tolak('Montir di baris ini sudah dihapus. Tekan Tutup, lalu catat barisnya lagi.');
        if (x.r.suku && !s.suku.has(x.r.suku)) tolak('Suku cadang di baris ini sudah dihapus dari daftar. Tekan Tutup, lalu catat barisnya lagi.');
        await w.put('servis', naik(sv, { baris: sv.baris.toSpliced(x.di, 0, x.r) }));
        return {};
      }
      if (x.jenis === 'bayar') {
        const sv = s.servis.get(x.servis) || tolak('Servisnya sudah dihapus. Tekan Tutup.');
        if (sv.bayar.some((b) => b.id === x.r.id)) return { tetap: true };
        const u = uangServis(sv);
        if (x.r.jenis === 'kembali' ? x.r.nilai > u.kembalikan : (sv.keadaan === 'batal' || (notaAktif(s, sv.id) && x.r.nilai > u.sisa))) tolak('Tagihan atau pembayarannya sudah berubah sesudah catatan ini dihapus, jadi angkanya tidak lagi cocok. Tekan Tutup, lalu catat lagi kalau perlu.');
        if (sv.bayar.length >= MAKS.bayarServis) tolak('Catatan pembayaran servis ini sudah penuh. Tekan Tutup.');
        await w.put('servis', naik(sv, { bayar: [...sv.bayar, x.r].sort((a, b) => a.at - b.at) }));
        return {};
      }
      const store = x.jenis;
      const { r } = x;
      if (s[store].has(r.id)) return serupa(s[store].get(r.id), r, ['v']) ? { tetap: true } : tolak('Catatan ini sudah dibuat lagi dengan isi lain, jadi yang lama tidak dikembalikan. Tekan Tutup.');
      if (store === 'servis') {
        if (!s.kendaraan.has(r.kendaraan)) tolak('Kendaraannya sudah dihapus, jadi servis ini tidak bisa dikembalikan. Tekan Tutup.');
        const sebab = r.kmAlasan ? '' : kmJanggal(servisKendaraan(s, r.kendaraan), r.km, r.tgl, r.at, r.id);
        if (sebab) tolak(`${sebab} Servis ini tidak dikembalikan. Tekan Tutup, lalu catat lagi.`);
      }
      if (store === 'kendaraan' && pakaiPelat(s, r.pelat)) tolak(`Pelat ${r.pelat} sudah dipakai kendaraan lain. Tekan Tutup.`);
      if ((store === 'suku' || store === 'montir') && [...s[store].values()].some((y) => samakan(y.nama) === samakan(r.nama))) tolak(`Nama "${r.nama}" sudah dipakai lagi, jadi yang lama tidak dikembalikan. Tekan Tutup.`);
      if (store === 'upah' && !s.montir.has(r.montir)) tolak('Montirnya sudah dihapus. Tekan Tutup.');
      await w.put(store, r);
      for (const g of x.gerak || []) await w.put('gerak', g);
      for (const p of x.pemilik || []) if (!s.pemilik.has(p.id)) await w.put('pemilik', p);
      return {};
    }),

    // ---------- cadangan ----------
    // Dibaca lewat transaksi baca saja, jadi tetap keluar walau penyimpanan penuh.
    // Tanda waktu ditulis terpisah dan memakai saat DIBACA, supaya perubahan sesudahnya tidak dianggap ikut.
    cadangan: async () => {
      if (contoh) tolak('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.');
      const at = now();
      const potongan = await db.tx('readonly', async (t) => susunCadangan(await muat(t), await t.all('isiNota'), at));
      let tanda = true;
      try {
        await tulis(async (w) => { await w.put('kv', { k: 'backup', v: { at } }); return {}; });
      } catch { tanda = false; }
      return { potongan, tanda };
    },
    // p: hasil bacaCadangan. Semua diganti dalam satu transaksi, atau tidak sama sekali.
    pulihkan: (p) => tulis(async (w, s) => {
      if (contoh) tolak('Keluar dari contoh dulu untuk memulihkan cadangan.');
      for (const store of S.SEMUA_STORE) await w.clear(store);
      for (const store of STORES) {
        // versi dinaikkan, supaya isian lama di tab lain tidak dianggap isian terbaru
        await w.putMany(store, [...p.data[store].values()].map((r) => ({ ...r, v: Math.min(1e9, Math.max(r.v, (s[store].get(r.id)?.v || 0) + 1)) })));
      }
      await w.putMany('isiNota', [...p.isi.values()]);
      await w.put('kv', { k: 'zaman', v: zaman(s) + 1 });
      return {};
    }),
  };
}
