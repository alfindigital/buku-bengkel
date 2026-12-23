// Pembantu DOM. Semua teks masuk lewat textContent atau text node, tidak pernah lewat HTML.

const isi = (c) => c.flat(9).filter((x) => x !== null && x !== undefined && x !== false && x !== '');
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...isi(children));
  return el;
}
export const fill = (el, ...children) => el.replaceChildren(...isi(children));
export const button = (label, onclick, cls = '', attrs = {}) => h('button', { type: 'button', class: `btn ${cls}`, onclick, ...attrs }, label);
export const link = (label, href, cls = '', attrs = {}) => h('a', { href, class: `btn ${cls}`, ...attrs }, label);
export const hint = (...c) => h('p', { class: 'hint' }, ...c);
export const note = (...c) => h('p', { class: 'note' }, ...c);
export const peringatan = (...c) => h('p', { class: 'problem' }, ...c);
export const perhatian = (...c) => h('p', { class: 'awas' }, ...c);
export const actions = (...c) => h('div', { class: 'actions' }, ...c);
export const section = (title, ...c) => h('section', { class: 'block' }, title ? h('h2', {}, title) : null, ...c);
export const judul = (teks, ...c) => h('header', { class: 'kepala' }, h('h1', {}, teks), ...c);
export const kembali = (label, href) => h('p', { class: 'remah' }, h('a', { href, id: 'kembali', class: 'tautan' }, `Kembali ke ${label}`));
export const daftarBaris = (l, kelas = 'hitungan') => h('dl', { class: kelas }, l.map(([a, x], i) => h('div', { class: i === l.length - 1 ? 'akhir' : null }, h('dt', {}, a), h('dd', {}, x))));

export function field(label, input, ket) {
  if (ket) input.setAttribute('aria-describedby', `${input.id}-ket`);
  return h('div', { class: 'field' }, h('label', { for: input.id }, label), input, ket ? h('p', { class: 'hint', id: `${input.id}-ket` }, ket) : null);
}
// Kotak isian yang menulis langsung ke draf, jadi gambar ulang tidak menghapus ketikan.
export function teks(id, draf, kunci, attrs = {}) {
  const el = h(attrs.rows ? 'textarea' : 'input', { id, type: attrs.rows ? null : attrs.type || 'text', autocomplete: 'off', ...attrs, value: draf[kunci] ?? '' });
  el.addEventListener('input', () => { draf[kunci] = el.value; });
  return el;
}
// Pilihan yang sudah hilang tidak diganti diam-diam dengan pilihan pertama: kosong dan diberi tahu.
export function pilih(id, draf, kunci, options, onubah, attrs = {}) {
  const ada = options.some(([v]) => v === draf[kunci]);
  const hilang = !ada && !!draf[kunci];
  const semua = !hilang && options.some(([v]) => v === '') ? options : [['', hilang ? '(pilihan tadi sudah tidak ada, pilih lagi)' : '(pilih)'], ...options];
  const el = h('select', { id, ...attrs }, semua.map(([v, label]) => h('option', { value: v }, label)));
  el.value = ada ? draf[kunci] : '';
  el.addEventListener('change', () => { draf[kunci] = el.value; onubah?.(el.value); });
  return el;
}
export function radio(id, label, draf, kunci, options, onubah, ket) {
  return h('fieldset', { class: 'radios' }, h('legend', {}, label), ket ? hint(ket) : null, options.map(([v, t]) => {
    const input = h('input', { type: 'radio', name: id, value: v, id: `${id}-${v || 'kosong'}`, checked: draf[kunci] === v });
    input.addEventListener('change', () => { draf[kunci] = v; onubah?.(v); });
    return h('label', { class: 'centang' }, input, h('span', {}, t));
  }));
}

// Beri browser kesempatan menggambar tanda "sedang bekerja" sebelum pekerjaan berat menahan layar.
export const gambarDulu = () => new Promise((ok) => { setTimeout(ok, 30); });
export function tandaSibuk(on) {
  const el = document.getElementById('sibuk');
  if (el) el.hidden = !on;
}
// Daftar panjang digambar bertahap. Jumlah seluruhnya selalu disebut di judul bagiannya.
export function bertahap(id, kelas, l, satu, awal = 60) {
  const wadah = h('div', {});
  const gambar = (n, fokus) => {
    fill(wadah, h('ul', { class: kelas }, l.slice(0, n).map(satu)), l.length > n ? button(`Tampilkan ${Math.min(200, l.length - n)} lagi dari ${l.length}`, () => gambar(n + 200, n), '', { id }) : null);
    if (fokus !== undefined) wadah.querySelector('ul').children[fokus]?.querySelector('a')?.focus();
  };
  gambar(awal);
  return wadah;
}
// Diisi js/app.js: tautan ke tempat menyelesaikan sebuah penolakan.
export const jalan = { keluar: () => [] };
// Dialog. tombol: [label, aksi, kelas]. Aksi boleh async; galat tampil di dalam dialog yang tetap terbuka.
export function dialog(title, content, tombol = [], batal = 'Batal') {
  const dlg = document.getElementById('dlg');
  if (dlg.open) dlg.close();
  const asal = document.activeElement?.id;
  const pesan = h('div', { class: 'problem', role: 'alert', hidden: true });
  let sibuk = false;
  const kerja = h('p', { class: 'note', role: 'status', hidden: true }, 'Sedang bekerja...');
  fill(dlg, h('h2', { id: 'dlg-judul' }, title), content, pesan, kerja, actions(
    button(batal, () => dlg.close(), '', { id: 'dlg-batal' }),
    tombol.map(([label, fn, cls]) => button(label, async () => {
      if (sibuk) return;
      sibuk = true;
      pesan.hidden = true;
      kerja.hidden = false;
      try {
        if (await fn() !== false) dlg.close();
      } catch (err) {
        fill(pesan, h('span', {}, err.message), actions(jalan.keluar(err)));
        pesan.hidden = false;
        pesan.scrollIntoView({ block: 'nearest' });
      }
      sibuk = false;
      kerja.hidden = true;
    }, cls ?? 'btn--primary', { id: 'dlg-ok' }))));
  dlg.onclose = () => {
    if (dlg.open) return;
    const el = (asal && document.getElementById(asal)) || document.getElementById('main');
    el.focus({ preventScroll: true });
  };
  dlg.showModal();
}
// err: { message, ke }
export const beriTahu = (title, err) => dialog(title, h('div', {}, h('p', {}, err.message), actions(jalan.keluar(err))), [], 'Mengerti');

export function unduh(nama, potongan, type) {
  const url = URL.createObjectURL(new Blob(Array.isArray(potongan) ? potongan : [potongan], { type }));
  const a = h('a', { href: url, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
// Salin ke papan klip. Kalau browser menolak, teksnya ditampilkan untuk disalin sendiri.
export async function salin(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const el = h('textarea', { id: 'salin-manual', rows: '10', readonly: true, value: t });
    dialog('Salin sendiri', h('div', {}, h('p', {}, 'Browser tidak mengizinkan penyalinan otomatis. Pilih semua teks ini, lalu salin.'), h('label', { for: 'salin-manual' }, 'Teksnya'), el), [], 'Tutup');
    el.select();
    return false;
  }
}

// Nilai rupiah tidak boleh terpotong di tengah angka.
const rupiahSaja = (x) => typeof x === 'string' && /^-?Rp[\d.]+$/.test(x);
// Di layar sempit tiap baris jadi satu kotak berlabel, supaya tidak perlu geser samping.
export const table = (caption, head, rows, kelasKolom = []) => h('div', { class: 'tablewrap', role: 'region', 'aria-label': caption },
  h('table', {}, h('caption', {}, caption), h('thead', {}, h('tr', {}, head.map((x, i) => h('th', { scope: 'col', class: kelasKolom[i] }, x)))),
    h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => h('td', { class: kelasKolom[i] || (rupiahSaja(c) ? 'utuh' : null), 'data-label': head[i] }, c)))))));

// Tanggal yang baru terisi sebagian ditandai '?', supaya tidak dianggap kosong.
export function waktu(id, draf, kunci, attrs = {}) {
  const el = h('input', { id, type: 'date', ...attrs, value: draf[kunci] === '?' ? '' : draf[kunci] ?? '' });
  const catat = () => { draf[kunci] = el.validity.badInput ? '?' : el.value; };
  el.addEventListener('input', catat);
  el.addEventListener('change', catat);
  el.addEventListener('blur', catat);
  return el;
}
// Pelat nomor: unsur utama tampilannya. Yang belum berpelat memakai nama sebutannya di bingkai putus-putus.
export const pelat = (k, kelas = '') => h('span', { class: `pelat ${kelas} ${k.pelat ? '' : 'pelat--tanpa'}` }, k.pelat || k.sebutan);
export const centang = (id, label, d, k, onubah) => {
  const el = h('input', { type: 'checkbox', id, checked: !!d[k] });
  el.addEventListener('change', () => { d[k] = el.checked; onubah?.(); });
  return h('label', { class: 'centang' }, el, h('span', {}, label));
};
