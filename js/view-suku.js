// Suku cadang: daftar, stok menurut catatan, dan catatan keluar masuknya.
import { h, button, link, hint, perhatian, actions, judul, section, field, teks, radio, bertahap, daftarBaris, fill, kembali, centang } from './ui.js';
import { app } from './ctx.js';
import { halamanIsian, tidakAda, berdampingan, isian, uang, angka, konfirmasi, hapusBerurung } from './form.js';
import { indeks, namaKendaraan } from './riwayat.js';
import { jejakStok, angkaStok, tandaStok, kalimatStok } from './stok.js';
import { urutNama } from './view-isian.js';
import { GERAK, PANJANG as P } from './skema.js';
import { rupiah, tulisJumlah, tulisBulat, isianJumlah, isianRupiah } from './angka.js';
import { tulisHari } from './tanggal.js';
import { samakan } from './teks.js';

const cari = { q: '' };
const ATURAN = 'Urutan catatan stok mengikuti waktu dimasukkan, bukan tanggal servisnya. Jadi kalau barang dipakai sebelum hitung rak tetapi baru dicatat sesudahnya, angkanya tetap berkurang. Sebelum hitung rak, catat dulu servis yang sudah selesai.';
const stokKini = (s, x) => angkaStok(indeks(s).gerak.get(x.id) || []);
export function viewSuku(s) {
  const semua = [...s.suku.values()];
  if (!semua.length) return [judul('Suku cadang'), h('p', {}, 'Daftar ini supaya nama dan harganya tidak diketik ulang. Stoknya boleh dihitung, boleh tidak.'), actions(link('Tambah suku cadang', '#/suku/baru', 'btn--primary', { id: 'suku-baru' }))];
  const URUT = { minus: 0, min: 1, '': 2 };
  const l = urutNama(semua).map((x) => { const n = x.stok ? stokKini(s, x) : 0; return { x, n, t: x.arsip ? '' : tandaStok(x, n) }; }).sort((a, b) => a.x.arsip - b.x.arsip || URUT[a.t] - URUT[b.t]);
  const wadah = h('div', { 'aria-live': 'polite' });
  const gambar = () => { const q = samakan(cari.q), k = l.filter(({ x }) => samakan(x.nama).includes(q)); fill(wadah, h('p', { class: 'hint' }, q ? `${tulisBulat(k.length)} dari ${tulisBulat(l.length)} cocok` : `${tulisBulat(l.length)} suku cadang`), k.length ? bertahap('lagi-suku', 'daftar', k, ({ x, n, t }) => h('li', {}, h('a', { href: `#/suku/${x.id}`, class: 'baris-tautan' }, h('span', {}, h('b', {}, x.nama), h('small', { class: t ? 'alasan' : null }, x.arsip ? 'tidak dipakai lagi' : kalimatStok(x, n))), h('span', { class: 'angka' }, rupiah(x.harga))))) : h('p', {}, 'Tidak ada yang cocok.')); };
  const el = teks('cari-suku', cari, 'q', { type: 'search', maxlength: '60' });
  el.addEventListener('input', gambar);
  gambar();
  return [judul('Suku cadang', link('Tambah', '#/suku/baru', '', { id: 'suku-baru' })), field('Cari nama', el), wadah];
}
export function viewSatuSuku(s, id) {
  const x = s.suku.get(id);
  if (!x) return tidakAda('Suku cadang', '#/suku');
  const jejak = jejakStok(indeks(s).gerak.get(id) || []).reverse(), n = jejak[0]?.kini ?? 0, tanda = tandaStok(x, n);
  const mana = (g) => { const sv = s.servis.get(g.servis); return sv ? h('a', { href: `#/servis/${sv.id}`, class: 'tautan' }, namaKendaraan(s.kendaraan.get(sv.kendaraan))) : g.servis ? 'servis yang sudah dihapus' : g.ket; };
  return [kembali('suku cadang', '#/suku'), judul(x.nama), x.arsip ? hint('Ditandai tidak dipakai lagi, jadi tidak muncul di pilihan.') : null,
    x.stok ? h('p', { class: 'angka-besar', id: 'stok-kini' }, n < 0 ? `Catatan minus ${tulisJumlah(-n)}` : `${tulisJumlah(n)}${x.satuan ? ` ${x.satuan}` : ''}`) : hint('Stoknya tidak dihitung.'),
    tanda === 'minus' ? perhatian('Yang tercatat dipakai lebih banyak dari yang ada. Hitung rak, lalu tulis jumlah sebenarnya.') : tanda === 'min' ? perhatian(`Sudah di batas minimum (${tulisJumlah(x.min)}).`) : null,
    x.stok ? actions(link('Hitung rak', `#/suku/${id}/hitung`, tanda === 'minus' ? 'btn--primary' : '', { id: 'ke-hitung' }), link('Barang masuk', `#/suku/${id}/masuk`, '', { id: 'ke-masuk' }), link('Rusak atau hilang', `#/suku/${id}/rusak`, '', { id: 'ke-rusak' })) : null,
    daftarBaris([['Harga jual', rupiah(x.harga)], ['Harga beli terakhir', x.beli === null ? 'belum diisi' : rupiah(x.beli)], ['Batas minimum', x.min === null ? 'tidak diatur' : tulisJumlah(x.min)]], 'rinci'), actions(link('Ubah', `#/suku/${id}/ubah`, '', { id: 'ke-ubah' })),
    jejak.length ? section('Catatan stok, terbaru dulu', bertahap('lagi-jejak', 'daftar', jejak, ({ g, kini, selisih }) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, `${GERAK[g.jenis]}: ${g.jenis === 'hitung' || g.jenis === 'awal' ? '' : g.jenis === 'pakai' || g.jenis === 'rusak' ? '-' : '+'}${tulisJumlah(g.jml)}`), h('small', {}, tulisHari(g.tgl), g.jenis === 'hitung' ? `, selisih ${selisih > 0 ? '+' : ''}${tulisJumlah(selisih)} dari catatan` : '', mana(g) ? [', ', mana(g)] : null)), h('span', { class: 'angka' }, `jadi ${tulisJumlah(kini)}`))), hint(ATURAN)) : null];
}
export function viewIsiSuku(s, id) {
  const x = id === 'baru' ? null : s.suku.get(id);
  if (id !== 'baru' && !x) return tidakAda('Suku cadang', '#/suku');
  const asal = x ? `#/suku/${id}` : '#/suku';
  const isi = halamanIsian({ kunci: `suku-${id}`, judul: x ? 'Ubah suku cadang' : 'Tambah suku cadang', rec: x, asal, pulang: (n) => `#/suku/${n}`, simpan: (f) => app.repo.simpanSuku(f),
    awal: () => ({ nama: x?.nama || '', satuan: x?.satuan || '', harga: isianRupiah(x?.harga), beli: isianRupiah(x?.beli), min: isianJumlah(x?.min), stok: x ? (x.stok ? 'ya' : 'tidak') : '', kini: '', arsip: x?.arsip || false }),
    bangun: (d, gambar) => [berdampingan(isian('Nama', 'nama', d, 'nama', { maxlength: P.nama }), isian('Satuan', 'satuan', d, 'satuan', { maxlength: P.satuan, placeholder: 'pcs, liter, set' })), berdampingan(uang('Harga jual (Rp)', 'harga', d, 'harga'), uang('Harga beli terakhir (opsional)', 'beli', d, 'beli', 'Tidak pernah ikut ke pelanggan.')),
      x ? hint('Harga baru dipakai untuk baris berikutnya. Servis dan nota lama tidak berubah.') : null, radio('stok', 'Hitung stoknya?', d, 'stok', [['ya', 'Ya, catat jumlah di rak'], ['tidak', 'Tidak, cukup daftar harga']], () => gambar()),
      d.stok === 'ya' ? [x?.stok ? null : angka('Jumlah di rak sekarang', 'kini', d, 'kini', 'Hitung dulu barangnya. Tulis 0 kalau memang habis.'), angka('Batas minimum (opsional)', 'min', d, 'min', 'Diberi tanda kalau stoknya sampai di angka ini.')] : null, x ? centang('arsip', 'Tidak dipakai lagi, jangan muncul di pilihan', d, 'arsip') : null] });
  return [isi, x ? actions(button('Hapus suku cadang', () => konfirmasi(`Hapus ${x.nama}?`, 'Catatan stoknya ikut dihapus. Yang sudah dipakai di servis tidak bisa dihapus.', 'Hapus', () => hapusBerurung(() => app.repo.hapusSuku(id, x.v), `${x.nama} dihapus.`, '#/suku')), 'btn--bahaya', { id: 'hapus-suku' })) : null];
}
const FORM = { hitung: ['Hitung rak', 'Jumlah sebenarnya di rak', 'Angka ini menggantikan catatan mulai sekarang. Selisihnya tetap tercatat.'], masuk: ['Barang masuk', 'Jumlah yang masuk', null], rusak: ['Rusak atau hilang', 'Jumlah yang rusak atau hilang', null] };
export function viewGerak(s, id, jenis) {
  const x = s.suku.get(id);
  if (!x || !x.stok) return tidakAda('Catatan stok', x ? `#/suku/${id}` : '#/suku');
  const [judulnya, label, ket] = FORM[jenis];
  return halamanIsian({ kunci: `gerak-${id}-${jenis}`, judul: `${judulnya}: ${x.nama}`, rec: null, asal: `#/suku/${id}`, pulang: () => `#/suku/${id}`, awal: () => ({ jml: '', beli: '', ket: '' }),
    bangun: (d) => [hint(`Menurut catatan sekarang: ${kalimatStok(x, stokKini(s, x))}.`), angka(label, 'jml', d, 'jml', ket), jenis === 'masuk' ? uang('Harga beli satuan (opsional)', 'beli', d, 'beli', 'Jadi harga beli terakhir di daftar. Baris servis lama tidak berubah.') : null, isian('Keterangan (opsional)', 'ket', d, 'ket', { maxlength: P.ket }), jenis === 'hitung' ? hint(ATURAN) : null],
    simpan: (f) => app.repo.catatGerak({ ...f, suku: id, jenis }) });
}
