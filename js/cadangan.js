// Berkas cadangan: JSON biasa, satu catatan per baris, supaya yang besar bisa dibaca bertahap. Murni.
import { Ditolak, tolak } from './galat.js';
import { jumlahkan } from './angka.js';
import { APP, VERSI_CADANGAN, STORES, STORE_ISI, BATAS, MAKS, MAKS_BERKAS, berbentuk, lepaskanYatim } from './skema.js';

// s: isi dari repo. isi: larik isiNota. Hasilnya potongan teks untuk Blob.
export function susunCadangan(s, isi, at) {
  const out = [];
  for (const store of STORES) for (const row of s[store].values()) out.push(JSON.stringify([store, row]));
  // isi milik nota yang sudah dipisah sebagai rusak tetap ikut, tetapi sebagai rusak
  for (const row of isi) out.push(JSON.stringify(berbentuk('isiNota', row) && s.nota.has(row.id) ? ['isiNota', row] : ['rusak', { store: 'isiNota', row }]));
  for (const x of s.rusak) out.push(JSON.stringify(['rusak', x]));
  const bagian = [`{"app":"${APP}","versi":${VERSI_CADANGAN},"at":${at},"jumlah":${out.length},"baris":[\n`];
  out.forEach((x, i) => bagian.push(i < out.length - 1 ? `${x},\n` : `${x}\n`));
  bagian.push(']}\n');
  return bagian;
}

async function* baris(blob) {
  const pembaca = blob.stream().pipeThrough(new TextDecoderStream()).getReader();
  let sisa = [];
  for (;;) {
    // berkas bisa hilang atau berubah saat dibaca (dipindah, unduhan belum selesai)
    const { value, done } = await pembaca.read().catch(() => tolak('Berkas tidak bisa dibaca sampai selesai. Pastikan unduhannya sudah selesai, lalu pilih lagi.'));
    if (done) break;
    let mulai = 0;
    for (let i = value.indexOf('\n'); i >= 0; i = value.indexOf('\n', mulai)) {
      sisa.push(value.slice(mulai, i));
      yield sisa.join('');
      sisa = [];
      mulai = i + 1;
    }
    sisa.push(value.slice(mulai));
  }
  const ekor = sisa.join('');
  if (ekor) yield ekor;
}

const BUKAN = 'Ini bukan berkas cadangan Buku Bengkel.';
const TERPOTONG = 'Berkas cadangan terpotong atau rusak di bagian bingkainya. Tidak ada yang dipulihkan.';
export const banyakBaris = (servis) => jumlahkan(servis, (r) => r.baris.length);
export const banyakBayar = (servis) => jumlahkan(servis, (r) => r.bayar.length);

function penampung() {
  const data = Object.fromEntries([...STORES, ...STORE_ISI].map((k) => [k, new Map()]));
  const rusak = [];
  let lama = 0;
  return {
    masuk(pasang) {
      const [store, row] = Array.isArray(pasang) ? pasang : [];
      if (store === 'rusak') { lama += 1; return; }
      if (!Object.hasOwn(data, store) || !berbentuk(store, row) || data[store].has(row.id)) { rusak.push({ store: String(store), row }); return; }
      data[store].set(row.id, row);
    },
    cacat() { rusak.push({ store: 'baris', row: null }); },
    selesai() {
      const { isiNota, ...s } = data;
      // isi nota harus cocok dengan ringkasannya: angka yang berubah di salah satunya ketahuan
      for (const [id, r] of isiNota) {
        const n = s.nota.get(id);
        if (n && n.total === r.isi.total && n.no === r.isi.no && n.tgl === r.isi.tgl) continue;
        isiNota.delete(id);
        rusak.push({ store: 'isiNota', row: null });
      }
      rusak.push(...lepaskanYatim(s, isiNota));
      for (const id of [...isiNota.keys()]) if (!s.nota.has(id)) isiNota.delete(id);
      if (STORES.some((k) => s[k].size > BATAS[k]) || banyakBaris(s.servis.values()) > MAKS.baris || banyakBayar(s.servis.values()) > MAKS.bayar || jumlahkan(s.nota.values(), (n) => n.nBaris) > MAKS.barisNota) tolak('Isi cadangan melebihi batas aplikasi. Tidak dipulihkan.');
      return { data: s, isi: isiNota, rusak, rusakLama: lama, jumlah: Object.fromEntries(STORES.map((k) => [k, s[k].size])) };
    },
  };
}

export async function bacaCadangan(blob) {
  if (blob.size > MAKS_BERKAS) tolak('Berkas terlalu besar.');
  const p = penampung();
  let jumlah = null, n = 0, tutup = false, lain = false;
  for await (const mentah of baris(blob)) {
    const b = mentah.replace(/\r$/, '').replace(/^\uFEFF/, '');
    if (jumlah === null) {
      let kepala = null;
      if (b.endsWith('"baris":[')) { try { kepala = JSON.parse(`${b}]}`); } catch { /* diperiksa di bawah */ } }
      if (!kepala) { lain = true; break; }
      if (kepala.app !== APP) tolak(BUKAN);
      if (kepala.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
      jumlah = kepala.jumlah;
      continue;
    }
    if (tutup) { if (b.trim()) tolak(TERPOTONG); continue; }
    if (b === ']}') { tutup = true; continue; }
    n += 1;
    let pasang;
    try { pasang = JSON.parse(b.replace(/,$/, '')); } catch { p.cacat(); continue; }
    p.masuk(pasang);
  }
  if (lain || jumlah === null) return bacaUtuh(blob);
  if (!tutup || n !== jumlah) tolak(TERPOTONG);
  return p.selesai();
}

// Berkas yang susunan barisnya sudah diubah (misalnya dirapikan editor) dibaca sekaligus.
async function bacaUtuh(blob) {
  let obj;
  try { obj = JSON.parse((await blob.text()).replace(/^\uFEFF/, '')); } catch { throw new Ditolak('Isi berkas rusak, terpotong, atau bukan cadangan Buku Bengkel.'); }
  if (!obj || obj.app !== APP || !Array.isArray(obj.baris)) tolak(BUKAN);
  if (obj.versi !== VERSI_CADANGAN) tolak('Versi cadangan ini tidak dikenal.');
  if (obj.baris.length !== obj.jumlah) tolak(TERPOTONG);
  const p = penampung();
  for (const x of obj.baris) p.masuk(x);
  return p.selesai();
}
