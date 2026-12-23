// Daftar kendaraan, riwayat satu kendaraan, ganti pelat dan pemilik, serta kartu riwayat.
import { h, button, link, hint, note, actions, judul, section, bertahap, daftarBaris, pelat, kembali, centang } from './ui.js';
import { app, draf, simpanIsian, hooks } from './ctx.js';
import { halamanIsian, tidakAda, berdampingan, isian, pilihan, konfirmasi, hapusBerurung } from './form.js';
import { kotakCari, tandaKeadaan, tulisKm, isiSingkat, kirimTeks, tombolTutupSaran } from './view-servis.js';
import { tautanBaru } from './view-baru.js';
import { JENIS_KENDARAAN, PANJANG as P, setelan } from './skema.js';
import { servisKendaraan, notaAktif, namaKendaraan, rincianKendaraan, saranTunda, garansiJalan, pengingat, dikerjakan } from './riwayat.js';
import { susunKartu } from './dokumen.js';
import { kePolos } from './dok.js';
import { dokDom, cetak } from './dok-dom.js';
import { totalServis, nilaiBaris } from './uang.js';
import { rupiah, tulisBulat } from './angka.js';
import { tulisHari } from './tanggal.js';

export const viewKendaraan = (s) => [judul('Kendaraan', link('Servis baru', '#/baru', '', { id: 'servis-baru' })), kotakCari(s, 'cari-kendaraan', () => {}, true)];
export const kalimatIngat = (r) => `${r.nama}: ${[r.tgl ? tulisHari(r.tgl) : '', r.km === null ? '' : `di KM ${tulisBulat(r.km)}`].filter(Boolean).join(' atau ')}`;

export function viewSatuKendaraan(s, id) {
  const k = s.kendaraan.get(id);
  if (!k) return tidakAda('Kendaraan', '#/kendaraan');
  const D = app.repo.hariIni(), p = s.pemilik.get(k.pemilik), dasar = `#/kendaraan/${id}`;
  const l = [...servisKendaraan(s, id)].reverse(), saran = saranTunda(s, id), g = garansiJalan(s, id, D), ingat = pengingat(s, id);
  return [
    kembali('daftar kendaraan', '#/kendaraan'),
    h('header', { class: 'kepala-pelat' }, h('h1', {}, h('span', { class: 'tersembunyi' }, 'Kendaraan '), pelat(k, 'pelat--besar')), h('div', {}, h('p', { class: 'lead' }, rincianKendaraan(k) || JENIS_KENDARAAN[k.jenis]), h('p', {}, p ? p.nama : 'Pemilik belum dicatat', p?.jangan && !p.hapus ? ' (jangan dihubungi)' : ''))),
    k.pelatLama.length ? h('p', { class: 'hint' }, `Pelat sebelumnya: ${k.pelatLama.map((x) => `${x.pelat} (sampai ${tulisHari(x.tgl)})`).join(', ')}.`) : null,
    actions(tautanBaru(k), l.length ? link('Kartu riwayat', `${dasar}/kartu`, '', { id: 'ke-kartu' }) : null),
    saran.length ? section('Disarankan, belum dikerjakan', h('ul', { class: 'daftar' }, saran.map((x) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, x.b.nama), h('small', {}, `Disarankan ${tulisHari(x.sv.tgl)}, waktu itu ${rupiah(nilaiBaris(x.b))}`)), tombolTutupSaran(x))))) : null,
    h('div', { class: 'dua-kolom' },
      section(`Riwayat servis (${tulisBulat(l.length)})`, l.length ? bertahap('lagi-riwayat', 'daftar', l, (sv) => { const n = notaAktif(s, sv.id); return h('li', {}, h('a', { href: `#/servis/${sv.id}`, class: 'riwayat' }, h('b', {}, `${tulisHari(sv.tgl)}, ${tulisKm(sv.km)}`), h('span', {}, isiSingkat(sv, 6)), h('span', { class: 'baris-ket' }, sv.lama ? h('small', {}, 'Catatan lama, tanpa nota') : tandaKeadaan(sv.keadaan), h('small', {}, [n ? `Nota ${n.no}` : '', sv.baris.length ? rupiah(totalServis(sv).total) : ''].filter(Boolean).join(', '))))); }, 30) : h('p', {}, 'Belum pernah servis di sini.')),
      h('div', {},
        section('Garansi yang masih berjalan', g.length ? h('ul', { class: 'daftar' }, g.map(({ sv, b, g: x }) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, b.nama), h('small', {}, `${x.syarat}: ${x.teks}. Servis ${tulisHari(sv.tgl)}.`)), link('Keluhan sama', `#/baru/u/${sv.id}/${b.id}`, 'btn--small', { 'aria-label': `Kembali karena keluhan yang sama: ${b.nama}` })))) : h('p', {}, 'Tidak ada menurut catatan.')),
        section('Servis berikutnya', ingat.length ? h('ul', {}, ingat.map(({ r }) => h('li', {}, kalimatIngat(r), r.ingat ? ` (diingatkan ${tulisHari(r.ingat)})` : ''))) : h('p', {}, 'Belum ada.')))),
    section('Data kendaraan dan pemilik', daftarBaris([['Jenis', JENIS_KENDARAAN[k.jenis]], ['Merek dan tipe', k.merek || 'belum diisi'], ['Tahun', k.tahun ? String(k.tahun) : 'belum diisi'], ...(k.sebutan ? [['Sebutan', k.sebutan]] : []), ['Pemilik', p ? p.nama : 'belum dicatat'], ...(p && !p.hapus ? [['WhatsApp', p.wa ? `+${p.wa}` : 'belum diisi']] : []),
      ...(k.pemilikLama.length ? [['Pemilik sebelumnya', h('ul', { class: 'daftar' }, k.pemilikLama.map((x, i) => pemilikLama(s.pemilik.get(x.pemilik), x.tgl, p, i)))]] : []), ...(k.catatan ? [['Catatan sendiri', h('span', { class: 'baris-teks' }, k.catatan)]] : [])], 'rinci'),
    actions(link('Ubah data kendaraan', `${dasar}/ubah`, '', { id: 'ke-ubah' }), link(k.pelat ? 'Ganti pelat' : 'Isi pelat', `${dasar}/pelat`, '', { id: 'ke-pelat' }), p && !p.hapus ? link('Ubah data pemilik', `${dasar}/data-pemilik`, '', { id: 'ke-data-pemilik' }) : null, link(p ? 'Ganti pemilik' : 'Isi pemilik', `${dasar}/pemilik`, '', { id: 'ke-pemilik' }),
      l.length ? null : button('Hapus kendaraan', () => konfirmasi(`Hapus ${namaKendaraan(k)}?`, 'Kendaraan ini belum punya riwayat servis.', 'Hapus', () => hapusBerurung(() => app.repo.hapusKendaraan(id, k.v), `${namaKendaraan(k)} dihapus.`, '#/kendaraan')), 'btn--bahaya', { id: 'hapus-kendaraan' }))),
  ];
}
// Pemilik lama yang sekarang memiliki kendaraan ini lagi dihapus lewat "Ubah data pemilik".
const pemilikLama = (o, sampai, kini, i) => h('li', {}, `${o?.nama || 'tidak ada'} (sampai ${tulisHari(sampai)})`, !o || o.hapus || o === kini ? null
  : [' ', button('Hapus nama dan nomornya', () => tanyaHapus(o), 'btn--small', { id: `hapus-lama-${i}`, 'aria-label': `Hapus nama dan nomor ${o.nama}` })]);
const tanyaHapus = (p, lalu = () => {}) => konfirmasi(`Hapus data ${p.nama}?`, 'Nama dan nomornya hilang dari semua kendaraan dan nota. Riwayat servis dan angka uangnya tetap. Tidak bisa diurungkan.', 'Hapus data', async () => { await app.repo.hapusPemilik(p.id, p.v); lalu(); }, 'Nama dan nomornya sudah dihapus.');
const isianWa = (d) => berdampingan(isian('Nama pemilik', 'nama', d, 'nama', { maxlength: P.orang }), isian('Nomor WhatsApp (opsional)', 'wa', d, 'wa', { type: 'tel', maxlength: '24' }));
export function viewUbahKendaraan(s, id, sub) {
  const k = s.kendaraan.get(id);
  if (!k) return tidakAda('Kendaraan', '#/kendaraan');
  const p = s.pemilik.get(k.pemilik), asal = `#/kendaraan/${id}`;
  const umum = { asal, pulang: () => asal, atas: h('p', { class: 'remah-pelat' }, pelat(k)), kunci: `kendaraan-${id}-${sub}`, rec: { id, v: k.v } };
  if (sub === 'ubah') {
    return halamanIsian({ ...umum, judul: 'Ubah data kendaraan', awal: () => ({ jenis: k.jenis, merek: k.merek, tahun: k.tahun ? String(k.tahun) : '', sebutan: k.sebutan, catatanKendaraan: k.catatan }), simpan: (f) => app.repo.simpanKendaraan(f),
      bangun: (d) => [pilihan('Jenis', 'jenis', d, 'jenis', JENIS_KENDARAAN), isian('Merek dan tipe', 'merek', d, 'merek', { maxlength: P.merek }), isian('Tahun', 'tahun', d, 'tahun', { inputmode: 'numeric', maxlength: '4' }), isian(k.pelat ? 'Nama sebutan (opsional)' : 'Nama sebutan', 'sebutan', d, 'sebutan', { maxlength: P.sebutan }), isian('Catatan sendiri, tidak ikut ke pelanggan', 'catatan', d, 'catatanKendaraan', { rows: 3, maxlength: P.teks })] });
  }
  if (sub === 'pelat') {
    return halamanIsian({ ...umum, judul: k.pelat ? 'Ganti pelat' : 'Isi pelat', awal: () => ({ pelat: '', salah: false }), simpan: (f) => app.repo.gantiPelat(f), kabar: 'Pelat diganti.',
      bangun: (d) => [isian('Pelat baru', 'pelat', d, 'pelat', { class: 'isian-pelat', maxlength: '20', autocapitalize: 'characters', spellcheck: 'false' }), k.pelat ? [hint(`${k.pelat} tetap disimpan dan tetap bisa dicari. Nota lama tidak berubah.`), centang('salah', 'Pelat yang lama salah ketik, jangan disimpan', d, 'salah')] : null] });
  }
  if (sub === 'pemilik') {
    return halamanIsian({ ...umum, judul: p ? 'Ganti pemilik' : 'Isi pemilik', awal: () => ({ baru: app.repo.newId(), nama: '', wa: '', jangan: false, ...(k.pelat ? {} : { sebutan: k.sebutan }) }), simpan: (f) => app.repo.gantiPemilik(f), kabar: 'Pemilik diganti.',
      bangun: (d) => [p ? hint(`Riwayat servisnya ikut kendaraan. Nota lama tetap atas nama ${p.nama}. Kalau hanya salah tulis nama atau nomor, pakai "Ubah data pemilik".`) : null, isianWa(d), k.pelat ? null : isian('Nama sebutan kendaraan', 'sebutan', d, 'sebutan', { maxlength: P.sebutan }, 'Ikut tertulis di nota dan pesan. Ganti kalau memuat nama pemilik lama.'), centang('jangan', 'Jangan dihubungi untuk pengingat', d, 'jangan')] });
  }
  if (sub === 'data-pemilik') {
    if (!p || p.hapus) return tidakAda('Pemilik', asal);
    const isi = halamanIsian({ ...umum, rec: { id: p.id, v: p.v }, kunci: `pemilik-${p.id}`, judul: 'Ubah data pemilik', awal: () => ({ nama: p.nama, wa: p.wa ? `+${p.wa}` : '', jangan: p.jangan }), simpan: (f) => app.repo.simpanPemilik(f), bangun: (d) => [isianWa(d), centang('jangan', 'Jangan dihubungi untuk pengingat', d, 'jangan')] });
    return [isi, section('Hapus data pemilik ini', h('p', {}, 'Nama dan nomornya diganti "dihapus" di semua kendaraan dan nota. Riwayat servis dan angka uangnya tetap.'),
      note('Tidak bisa diurungkan. Yang kamu ketik sendiri di keluhan, catatan, atau nama sebutan tidak ikut terhapus, begitu juga isi berkas cadangan lama.'),
      actions(button('Hapus nama dan nomornya', () => tanyaHapus(p, () => { location.hash = asal; }), 'btn--bahaya', { id: 'hapus-pemilik' })))];
  }
  return null;
}
export function viewKartu(s, id) {
  const k = s.kendaraan.get(id);
  if (!k) return tidakAda('Kendaraan', '#/kendaraan');
  const d = draf(`kartu-${id}`, () => ({ harga: false }));
  const l = servisKendaraan(s, id).filter((sv) => dikerjakan(s, sv)).reverse();
  if (!l.length) return [kembali(namaKendaraan(k), `#/kendaraan/${id}`), judul('Kartu riwayat'), h('p', {}, 'Belum ada servis yang selesai, jadi kartunya masih kosong.')];
  const dok = susunKartu(k, l, { harga: d.harga, tgl: app.repo.hariIni(), bengkel: setelan(s), contoh: app.contoh });
  return [kembali(namaKendaraan(k), `#/kendaraan/${id}`), judul('Kartu riwayat'), hint('Untuk pemilik, misalnya saat kendaraannya dijual. Tidak memuat nama atau nomor pemilik mana pun.'),
    centang('harga', 'Ikutkan harga', d, 'harga', () => { simpanIsian(); hooks.render(); }), actions(button('Cetak A4', () => cetak('a4'), '', { id: 'cetak-a4' })),
    dokDom(dok), kirimTeks(kePolos(dok), { p: s.pemilik.get(k.pemilik), namaTeks: 'Kartu riwayat' })];
}
