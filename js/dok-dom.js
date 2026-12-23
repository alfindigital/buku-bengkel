// Menampilkan susunan dokumen (js/dok.js) di halaman. Yang berkelas "dok" itulah yang tercetak.
import { h, daftarBaris } from './ui.js';

export const dokDom = (dok, kelas = '') => h('article', { class: `dok ${kelas}`, 'aria-label': 'Isi dokumen' }, dok.map((b) => {
  // judul dokumen turun satu tingkat, karena h1 milik halaman
  if (b.j === 'h1') return h('h2', { class: 'dok-judul' }, b.t);
  if (b.j === 'h2') return h('h3', {}, b.t);
  if (b.j === 'ul') return h('ul', {}, b.l.map((x) => h('li', {}, x)));
  if (b.j === 'dl') return daftarBaris(b.l, 'dok-dl');
  if (b.j === 'baris') return h('ul', { class: 'dok-baris' }, b.l.map((x) => h('li', {}, h('div', {}, h('b', {}, x.nama), x.nilai ? h('span', { class: 'angka' }, x.nilai) : null), x.ket.map((y) => h('small', {}, y)))));
  return h('p', { class: { tegas: 'dok-tegas', kecil: 'hint', pelat: 'dok-pelat' }[b.j] || 'baris-teks' }, b.t);
}));
// Ukuran kertas dipilih lewat atribut di body (css, bagian print). Ctrl+P biasa memakai A4.
export function cetak(ukuran) {
  document.body.dataset.cetak = ukuran;
  const selesai = () => { delete document.body.dataset.cetak; window.removeEventListener('afterprint', selesai); };
  window.addEventListener('afterprint', selesai);
  window.print();
}
