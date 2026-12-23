// Siapa yang waktunya servis lagi. Satu pesan per kendaraan, dikirim sendiri oleh pemakai.
import { h, button, link, hint, actions, judul, bertahap, pelat } from './ui.js';
import { app, aksi, draf, simpanIsian, hooks } from './ctx.js';
import { tgl, konfirmasi, hapusBerurung } from './form.js';
import { daftarIngat, rincianKendaraan } from './riwayat.js';
import { teksIngat } from './dokumen.js';
import { kirimTeks } from './view-servis.js';
import { kalimatIngat } from './view-kendaraan.js';
import { setelan } from './skema.js';
import { tulisHari, selisih } from './tanggal.js';
import { tulisBulat } from './angka.js';

const jarak = (t, hari) => { const n = selisih(hari, t); return n < 0 ? `lewat ${tulisBulat(-n)} hari` : n === 0 ? 'hari ini' : `${tulisBulat(n)} hari lagi`; };
function satu(s, { k, l }, hari) {
  const p = s.pemilik.get(k.pemilik);
  const isi = teksIngat(l.map((x) => x.r), { k, pemilik: p && !p.hapus ? p.nama : '', bengkel: setelan(s) });
  const semua = l.map((x) => ({ servis: x.sv.id, id: x.r.id }));
  const ingat = l.every((x) => x.r.ingat) ? l.map((x) => x.r.ingat).sort()[0] : '';
  const tandai = async (fn, kabar) => { const x = await fn(semua); if (x) hooks.urung(kabar, () => app.repo.urungkan(x)); };
  return h('li', { class: 'ingat' }, h('a', { href: `#/kendaraan/${k.id}`, class: 'baris-pelat' }, pelat(k), h('span', { class: 'baris-pelat-isi' }, h('b', {}, [p?.nama, rincianKendaraan(k)].filter(Boolean).join(', ') || 'Pemilik belum dicatat'),
    l.map((x) => h('span', {}, kalimatIngat(x.r), x.r.tgl ? h('small', {}, jarak(x.r.tgl, hari)) : null)), ingat ? h('small', { class: 'sudah' }, `Sudah diingatkan ${tulisHari(ingat)}`) : null)),
  h('details', { id: `pesan-${k.id}` }, h('summary', {}, 'Pesan dan tindakan'), h('pre', { class: 'teks-kirim', tabindex: '0', 'aria-label': 'Isi pesan' }, isi), kirimTeks(isi, { p, idnya: `ingat-${k.id}`, namaTeks: 'Pesan' }),
    actions(button('Tandai sudah diingatkan', () => aksi(() => tandai(app.repo.tandaiIngat, `${k.pelat || k.sebutan} ditandai sudah diingatkan.`)), '', { id: `tandai-${k.id}` }),
      button('Tidak perlu lagi', () => konfirmasi('Tutup pengingat ini?', 'Dipakai kalau sudah dikerjakan di tempat lain atau tidak perlu lagi. Bisa diurungkan.', 'Tutup pengingat', () => hapusBerurung(() => app.repo.tutupIngat(semua), 'Pengingat ditutup.'), null, 'btn--primary'), '', { id: `tutup-${k.id}` }))));
}
export function viewIngat(s) {
  const D = app.repo.hariIni();
  const d = draf('ingat-sampai', () => ({ sampai: '' }));
  const semua = daftarIngat(s);
  if (!semua.length) return [judul('Ingatkan'), h('p', {}, 'Belum ada yang perlu diingatkan. Isi "servis berikutnya" saat menerbitkan nota, nanti namanya muncul di sini.'), actions(link('Ke halaman Servis', '#/', 'btn--primary'))];
  const sampai = d.sampai === '?' ? '' : d.sampai;
  const l = sampai ? daftarIngat(s, sampai) : semua;
  const ganti = () => { simpanIsian(); hooks.render(); };
  return [judul('Ingatkan'), h('div', { class: 'saring' }, tgl('Tampilkan sampai tanggal', 'sampai', d, 'sampai', ganti, 'Misalnya sampai beberapa hari sebelum mudik.'), sampai ? button('Tampilkan semua', () => { d.sampai = ''; ganti(); }, 'btn--small', { id: 'semua' }) : null),
    h('p', {}, sampai ? `${tulisBulat(l.length)} dari ${tulisBulat(semua.length)} kendaraan, sampai ${tulisHari(sampai)}.` : `${tulisBulat(l.length)} kendaraan, urut tanggal.`), hint('Aplikasi tidak tahu KM kendaraan sekarang. Yang hanya punya KM ada di paling bawah, dan tidak ikut saringan tanggal.'),
    l.length ? bertahap('lagi-ingat', 'daftar', l, (x) => satu(s, x, D), 30) : h('p', {}, 'Tidak ada yang jatuh sampai tanggal itu.')];
}
