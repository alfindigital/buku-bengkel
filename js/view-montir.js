// Montir dan catatan komisi. Hanya untuk pemilik bengkel.
import { h, button, link, hint, note, perhatian, actions, judul, section, radio, centang, bertahap, daftarBaris, kembali } from './ui.js';
import { app } from './ctx.js';
import { halamanIsian, tidakAda, berdampingan, isian, uang, angka, tgl, konfirmasi, hapusBerurung } from './form.js';
import { saldoKomisi, catatanKomisi } from './rahasia.js';
import { urutNama } from './view-isian.js';
import { CARA, PANJANG as P } from './skema.js';
import { rupiah, tulisPersen, isianJumlah, isianRupiah, tulisBulat } from './angka.js';
import { tulisHari } from './tanggal.js';

const GAJI = 'https://gaji-shift.pages.dev';
const tautanGaji = () => hint('Di sini hanya komisi jasa. Untuk absen dan gaji, pakai ', h('a', { href: GAJI, target: '_blank', rel: 'noopener noreferrer', class: 'tautan' }, 'Gaji dan Shift'), '.');
const kalimatSaldo = (n) => (n < 0 ? `Sudah lebih bayar ${rupiah(-n)}, dipotong dari berikutnya` : n ? `Belum dibayar ${rupiah(n)}` : 'Tidak ada yang belum dibayar');
export function viewMontir(s) {
  const l = urutNama([...s.montir.values()]).sort((a, b) => a.arsip - b.arsip);
  if (!l.length) return [kembali('Lainnya', '#/lain'), judul('Montir dan komisi'), h('p', {}, 'Belum ada montir. Isi nama dan persen komisinya, lalu pilih namanya di tiap jasa.'), actions(link('Tambah montir', '#/montir/baru', 'btn--primary', { id: 'montir-baru' })), tautanGaji()];
  const saldo = saldoKomisi(s);
  return [kembali('Lainnya', '#/lain'), judul('Montir dan komisi', link('Tambah', '#/montir/baru', '', { id: 'montir-baru' })), h('ul', { class: 'daftar' }, l.map((m) => { const x = saldo.get(m.id); return h('li', {}, h('a', { href: `#/montir/${m.id}`, class: 'baris-tautan' }, h('span', {}, h('b', {}, m.nama), h('small', {}, `${tulisPersen(m.persen)} dari jasa${m.arsip ? ', sudah tidak bekerja di sini' : ''}`)), h('span', {}, kalimatSaldo(x.saldo)))); })), tautanGaji()];
}
export function viewSatuMontir(s, id) {
  const m = s.montir.get(id);
  if (!m) return tidakAda('Montir', '#/montir');
  const x = saldoKomisi(s).get(id), l = catatanKomisi(s, id).reverse();
  const hapus = (u) => konfirmasi('Hapus pembayaran ini?', `${rupiah(u.nilai)}, ${tulisHari(u.tgl)}. Dipakai kalau salah catat. Bisa diurungkan.`, 'Hapus', () => hapusBerurung(() => app.repo.hapusUpah(u.id, u.v), 'Pembayaran komisi dihapus.'));
  return [kembali('daftar montir', '#/montir'), judul(m.nama), h('p', { class: 'angka-besar', id: 'saldo' }, rupiah(x.saldo)), x.saldo < 0 ? perhatian(`${kalimatSaldo(x.saldo)}.`) : h('p', {}, x.saldo ? 'Komisi yang belum dibayar.' : 'Tidak ada yang belum dibayar.'),
    x.belumLunas ? hint(`Dari situ, ${rupiah(x.belumLunas)} berasal dari nota yang belum dilunasi pelanggan.`) : null,
    actions(link('Bayar komisi', `#/montir/${id}/bayar`, x.saldo > 0 ? 'btn--primary' : '', { id: 'ke-bayar' }), link('Ubah', `#/montir/${id}/ubah`, '', { id: 'ke-ubah' })),
    daftarBaris([['Diperoleh dari nota', rupiah(x.diperoleh)], ['Dibatalkan', rupiah(-x.dibatalkan)], ['Sudah dibayar', rupiah(-x.dibayar)], ['Saldo', rupiah(x.saldo)]]),
    section(`Catatan komisi (${tulisBulat(l.length)})`, l.length ? bertahap('lagi-komisi', 'daftar', l, (y) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, `${y.nilai > 0 ? '+' : ''}${rupiah(y.nilai)}`), h('small', {}, `${tulisHari(y.tgl)}, ${y.jenis}${y.upah ? `, ${CARA[y.upah.cara]}${y.upah.ket ? `, ${y.upah.ket}` : ''}` : ' '}`, y.nota ? h('a', { href: `#/nota/${y.nota.id}`, class: 'tautan' }, `nota ${y.nota.no}`) : null)),
      y.upah ? button('Hapus', () => hapus(y.upah), 'btn--small', { id: `hapus-${y.upah.id}`, 'aria-label': `Hapus pembayaran ${rupiah(y.upah.nilai)}` }) : null)) : h('p', {}, 'Belum ada nota dengan namanya.'))];
}
export function viewIsiMontir(s, id) {
  const m = id === 'baru' ? null : s.montir.get(id);
  if (id !== 'baru' && !m) return tidakAda('Montir', '#/montir');
  const isi = halamanIsian({ kunci: `montir-${id}`, judul: m ? 'Ubah montir' : 'Tambah montir', rec: m, asal: m ? `#/montir/${id}` : '#/montir', pulang: (n) => `#/montir/${n}`, simpan: (f) => app.repo.simpanMontir(f), awal: () => ({ nama: m?.nama || '', persen: isianJumlah(m?.persen), arsip: m?.arsip || false }),
    bangun: (d) => [isian('Nama', 'nama', d, 'nama', { maxlength: P.orang }), angka('Komisi dari jasa (%)', 'persen', d, 'persen', 'Dari nilai jasa sesudah potongan baris, tidak pernah dari suku cadang. Tulis 0 kalau tanpa komisi.'), m ? [hint('Persen baru dipakai untuk nota berikutnya. Nota yang sudah terbit tidak berubah.'), centang('arsip', 'Sudah tidak bekerja di sini', d, 'arsip')] : null] });
  return [isi, m ? actions(button('Hapus montir', () => konfirmasi(`Hapus ${m.nama}?`, 'Hanya bisa kalau belum pernah dipakai di servis.', 'Hapus', () => hapusBerurung(() => app.repo.hapusMontir(id, m.v), `${m.nama} dihapus.`, '#/montir')), 'btn--bahaya', { id: 'hapus-montir' })) : null];
}
export function viewBayarKomisi(s, id) {
  const m = s.montir.get(id);
  if (!m) return tidakAda('Montir', '#/montir');
  const { saldo, belumLunas } = saldoKomisi(s).get(id), D = app.repo.hariIni();
  return halamanIsian({ kunci: `upah-${id}`, judul: `Bayar komisi ${m.nama}`, rec: { v: saldo }, lanjut: true, tglKini: 'tgl', asal: `#/montir/${id}`, pulang: () => `#/montir/${id}`, kabar: 'Pembayaran komisi dicatat.', awal: () => ({ nilai: '', cara: '', tgl: D, ket: '', lebih: false }),
    bangun: (d, gambar) => [note(`Saldo sekarang ${rupiah(saldo)}.${belumLunas ? ` ${rupiah(belumLunas)} di antaranya dari nota yang belum lunas.` : ''}`), berdampingan(uang('Dibayar (Rp)', 'nilai', d, 'nilai'), tgl('Tanggal', 'tgl', d, 'tgl', null, null, { max: D })), saldo > 0 ? actions(button(`Isi ${rupiah(saldo)}`, () => { d.nilai = isianRupiah(saldo); gambar('nilai'); }, 'btn--small', { id: 'isi-penuh' })) : null,
      radio('cara', 'Cara', d, 'cara', Object.entries(CARA)), isian('Keterangan (opsional)', 'ket', d, 'ket', { maxlength: P.ket }), centang('lebih', 'Sengaja bayar lebih dulu dari saldonya', d, 'lebih')],
    simpan: ({ v, ...f }) => app.repo.bayarKomisi({ ...f, montir: id, lihat: v }) });
}
