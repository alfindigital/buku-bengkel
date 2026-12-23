// Halaman isian dengan draf per tab. Isian tidak hilang karena pindah menu, dan tidak menimpa data yang lebih baru.
import { h, fill, button, link, hint, actions, judul as judulHalaman, dialog, field, teks, pilih, waktu } from './ui.js';
import { app, draf, buangDraf, simpanIsian, idBaru, sebab, gantiKe, hooks, dalamDialog } from './ctx.js';

// Tombol jalan keluar dari sebuah penolakan: alamatnya dibawa galatnya sendiri. Isian tetap tersimpan selama pindah halaman.
export function jalanKeluar(err) {
  const out = [];
  // datanya berubah di tempat lain: isian tetap ada, tampilannya diambil ulang
  if (/data terbaru|di tab lain/i.test(err.message)) out.push(button('Muat tampilan terbaru', () => { document.getElementById('dlg').close(); return hooks.render(); }, 'btn--small', { id: 'muat-terbaru' }));
  if (err.ke && err.ke[1] !== (location.hash || '#/')) out.push(link(err.ke[0], err.ke[1], 'btn--small', { id: 'jalan-keluar' }));
  return out;
}
export function isiPesan(el, err) {
  const keluar = jalanKeluar(err);
  fill(el, h('span', {}, err.message), keluar.length ? actions(keluar) : null);
  el.hidden = false;
}

// rec: { id, v } catatan yang diubah (null = baru; tanpa id = catatan baru yang bergantung pada angka yang sedang tampil).
// tglKini: nama isian tanggal (id-nya "tgl") yang ikut berganti lewat tengah malam selama pemakai belum mengubahnya sendiri.
// label: teks tombol simpan, atau fungsi dari isiannya. lanjut: isian lama masih masuk akal sesudah datanya berubah, jadi boleh dipakai lagi. pulang(hasil): alamat sesudah simpan. asal: alamat kalau batal.
export function halamanIsian({ kunci, judul, rec, awal, bangun, simpan, pulang, asal, label = 'Simpan', kabar = 'Tersimpan.', atas = null, batalLabel = 'Batal', lanjut = false, tglKini = '' }) {
  const nama = `form:${kunci}`;
  const baru = () => { const nilai = awal(); return { ...nilai, id: rec?.id || idBaru(), v: rec ? rec.v : null, mula: JSON.stringify(nilai), hari: app.repo.hariIni(), pilihTgl: false }; };
  let d = draf(nama, baru);
  const tersentuh = () => { const { id, v, mula, hari, pilihTgl, ...nilai } = d; return JSON.stringify(nilai) !== mula; };
  // isian yang belum disentuh selalu mengambil data terbaru
  const dikembalikan = tersentuh();
  if (!dikembalikan) { buangDraf(nama); d = draf(nama, baru); }
  const ikutHari = () => {
    const D = app.repo.hariIni();
    if (!tglKini || d.hari === D) return false;
    const ubah = !d.pilihTgl && d[tglKini] === d.hari;
    if (ubah) d[tglKini] = D;
    d.hari = D;
    return ubah;
  };
  ikutHari();
  simpanIsian();
  const basi = rec && d.v !== rec.v;
  const wadah = h('div', {});
  const pesan = h('div', { class: 'problem', role: 'alert', id: 'pesan-isian', hidden: true });
  const tombol = h('button', { type: 'submit', class: 'btn btn--primary', id: 'simpan' });
  const gambar = (fokus) => {
    const lama = document.activeElement;
    const f = fokus || lama?.id;
    const kursor = !fokus && (lama?.type === 'text' || lama?.tagName === 'TEXTAREA') ? lama.selectionStart : null;
    // bagian yang sedang dibuka tetap terbuka
    const terbuka = [...wadah.querySelectorAll('details[id]')].map((x) => [x.id, x.open]);
    fill(wadah, bangun(d, gambar));
    for (const [id, buka] of terbuka) { const x = wadah.querySelector(`#${CSS.escape(id)}`); if (x) x.open = buka || x.open; }
    tombol.textContent = typeof label === 'function' ? label(d) : label;
    simpanIsian();
    const el = f ? document.getElementById(f) : null;
    el?.focus({ preventScroll: !fokus });
    if (kursor !== null) el?.setSelectionRange?.(kursor, kursor);
  };
  gambar();
  const buang = () => { buangDraf(nama); return hooks.render(); };
  let sibuk = false;
  const kirim = async () => {
    if (sibuk) return;
    sibuk = true;
    pesan.hidden = true;
    try {
      const tgl = [...form.querySelectorAll('input[type=date]')].find((x) => x.validity.badInput);
      if (tgl) { tgl.focus(); throw new Error(`${tgl.labels?.[0]?.textContent || 'Tanggal'} belum lengkap.`); }
      if (ikutHari()) gambar();
      let hasil;
      const { mula, hari, pilihTgl, ...isi } = d;
      try { hasil = await simpan({ ...isi, v: d.v ?? undefined }); } catch (err) {
        // tab digandakan: formulir ini diberi tanda baru, jadi Simpan berikutnya jadi catatan sendiri
        if (err.kembar) { d.id = idBaru(); simpanIsian(); }
        throw sebab(err);
      }
      buangDraf(nama);
      hooks.kabar(kabar);
      await gantiKe(pulang(hasil));
    } catch (err) {
      isiPesan(pesan, err);
      pesan.scrollIntoView({ block: 'center' });
    }
    sibuk = false;
  };
  const batal = () => {
    const keluar = async () => { buangDraf(nama); await gantiKe(asal); };
    if (!tersentuh()) keluar();
    else dialog('Buang isian ini?', h('p', {}, 'Isian yang belum disimpan di halaman ini akan hilang.'), [['Buang isian', keluar, 'btn--bahaya']], 'Lanjut mengisi');
  };
  const form = h('form', { novalidate: true, class: 'isian', onsubmit: (e) => { e.preventDefault(); kirim(); },
    // tolakan lama hilang begitu isiannya diubah, kecuali yang memuat jalan keluar
    onchange: (e) => { if (e.target.id === 'tgl' && e.target.type === 'date') { d.pilihTgl = true; simpanIsian(); } },
    oninput: () => { if (!pesan.querySelector('.btn')) pesan.hidden = true; } },
    basi ? h('div', { class: 'problem' }, h('p', {}, 'Data ini berubah sejak kamu mulai mengisi (mungkin di tab lain). Isianmu masih ada, tetapi tidak akan menimpa.'),
      actions(lanjut ? button('Pakai isianku dengan data terbaru', () => { d.v = rec.v; simpanIsian(); return hooks.render(); }, 'btn--small', { id: 'pakai-isian' }) : null, button('Buang isianku, ambil data terbaru', buang, 'btn--small', { id: 'ambil-baru' })))
      : dikembalikan ? hint('Isian yang belum disimpan tadi dikembalikan.') : null,
    wadah, pesan,
    actions(tombol, button(batalLabel, batal, '', { id: 'batal' })));
  return [atas, judul ? judulHalaman(judul) : null, form];
}

export function konfirmasi(judul, pesan, tombol, fn, kabar, kelas = 'btn--bahaya') {
  dialog(judul, h('p', {}, pesan), [[tombol, () => dalamDialog(fn, kabar), kelas]]);
}
export const tidakAda = (apa, href) => [judulHalaman(`${apa} tidak ada`), h('p', {}, 'Mungkin sudah dihapus.'), link('Kembali', href, 'btn--primary')];

// ---------- isian yang sering dipakai ----------
export const berdampingan = (...c) => h('div', { class: 'baris-isian' }, ...c);
export const isian = (label, id, d, k, attrs = {}, ket) => field(label, teks(id, d, k, attrs), ket);
export const pilihan = (label, id, d, k, o, onubah, ket) => field(label, pilih(id, d, k, Array.isArray(o) ? o : Object.entries(o), onubah), ket);
export const uang = (label, id, d, k, ket, attrs = {}) => isian(label, id, d, k, { inputmode: 'numeric', maxlength: '20', ...attrs }, ket);
export const angka = (label, id, d, k, ket, attrs = {}) => isian(label, id, d, k, { inputmode: 'decimal', maxlength: '20', ...attrs }, ket);
export const tgl = (label, id, d, k, onubah, ket, attrs = {}) => {
  const el = waktu(id, d, k, attrs);
  if (onubah) el.addEventListener('change', () => { if (!el.validity.badInput) onubah(); });
  return field(label, el, ket);
};
// Sesudah dihapus, tawarkan Urungkan. fn mengembalikan bahan untuk repo.urungkan.
export async function hapusBerurung(fn, teksnya, pulang) {
  const x = await fn();
  if (x) hooks.urung(teksnya, () => app.repo.urungkan(x));
  if (pulang) history.replaceState(null, '', pulang);
}
