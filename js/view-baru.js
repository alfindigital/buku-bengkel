// Servis baru dalam satu layar: servis cepat sampai nota, titip dulu, atau mencatat servis lama.
import { h, button, link, hint, note, field, teks, radio, centang, pelat, daftarBaris } from './ui.js';
import { app } from './ctx.js';
import { halamanIsian, tidakAda, berdampingan, isian, pilihan, uang, tgl } from './form.js';
import { barisAwal, kotakBaris, berulang, isianKm, daftarNama, daftarBerikut, kalimatTotal } from './view-isian.js';
import { JENIS_KENDARAAN, CARA, BEKAS, PANJANG as P, MAKS } from './skema.js';
import { servisKendaraan, saranTunda, pakaiPelat, namaKendaraan, rincianKendaraan, garansiServis } from './riwayat.js';
import { kunciPelat } from './pelat.js';
import { tulisHari } from './tanggal.js';
import { tulisBulat, isianRupiah, kosong, rupiah } from './angka.js';
import { nilaiBaris } from './uang.js';

const MODE = [['cepat', 'Servis cepat, langsung nota'], ['titip', 'Titip dulu, nota menyusul'], ['riwayat', 'Catat servis lama, tanpa nota']];
const kalimatAkhir = (sv) => (sv ? `Terakhir ${tulisHari(sv.tgl)}, KM ${sv.km === null ? 'tidak dicatat' : tulisBulat(sv.km)}` : 'Belum pernah servis di sini');

// asal: '' | 'k' kendaraan | 'p' pelat yang diketik | 'u' servis ulang untuk satu baris
export function viewBaru(s, asal = '', a = '', b = '') {
  const D = app.repo.hariIni();
  let awalK = '', ulang = null, barisUlang = null;
  if (asal === 'k') { if (!s.kendaraan.has(a)) return tidakAda('Kendaraan', '#/'); awalK = a; }
  if (asal === 'u') {
    const sv = s.servis.get(a);
    const x = sv?.baris.find((y) => y.id === b);
    if (!x) return tidakAda('Servis lama', '#/');
    awalK = sv.kendaraan;
    ulang = { servis: a, baris: b };
    barisUlang = barisAwal(s, x.j, { nama: x.nama, harga: '0', gHari: '', gKm: '', ...(x.j === 'suku' ? { jml: '1', satuan: x.satuan, suku: s.suku.has(x.suku) ? x.suku : '', beli: isianRupiah(x.beli) } : {}) });
  }
  return halamanIsian({
    kunci: `baru-${[asal, a, b].filter(Boolean).join('-') || 'kosong'}`, judul: ulang ? 'Kembali karena keluhan yang sama' : 'Servis baru', rec: null, tglKini: 'tgl', asal: ulang ? `#/servis/${a}` : awalK ? `#/kendaraan/${awalK}` : '#/', kabar: 'Servis tersimpan.', label: (d) => ({ cepat: 'Simpan dan terbitkan nota', titip: 'Simpan, masuk daftar servis', riwayat: 'Simpan ke riwayat' })[d.cara],
    awal: () => ({ cara: ulang ? 'titip' : 'cepat', kendaraan: awalK, pelat: asal === 'p' ? a.toUpperCase() : '', sebutan: '', jenis: 'motor', merek: '', tahun: '', catatanKendaraan: '', nama: '', wa: '', jangan: false, tgl: D, km: '', kmAlasan: '', kmKet: '', keluhan: '', kondisi: '', janji: '', catatan: '',
      baris: barisUlang ? [barisUlang] : [], potonganNota: '', bayar: '', caraBayar: '', serah: 'ya', bekas: '', berikut: [], ulang }),
    bangun: (d, gambar) => {
      const k = d.kendaraan && s.kendaraan.get(d.kendaraan);
      const l = k ? servisKendaraan(s, k.id) : [];
      const cepat = d.cara === 'cepat', lama = d.cara === 'riwayat';
      const total = h('output', { class: 'angka-besar', id: 'total' });
      const lunas = h('span', {});
      const hitung = () => { const x = kalimatTotal(d.baris, d.potonganNota); total.textContent = x.teks; lunas.replaceChildren(x.total > 0 && !x.kurang ? button(`Isi ${rupiah(x.total)}`, () => { d.bayar = isianRupiah(x.total); gambar('bayar'); }, 'btn--small', { id: 'isi-lunas' }) : ''); };
      const kotak = h('div', { oninput: () => queueMicrotask(hitung) },
        ulang ? kotakUlang(s, ulang, D) : null,
        radio('cara', 'Cara mencatat', d, 'cara', MODE, () => gambar()),
        h('section', { class: 'block' }, h('h2', {}, 'Kendaraan'), k ? kotakKendaraan(k, l, d, gambar, !awalK) : kotakBaru(s, d, gambar),
          lama ? tgl('Tanggal servisnya', 'tgl', d, 'tgl', () => gambar(), null, { max: D }) : null, isianKm(d, l, app.repo.now(), '', gambar)),
        k ? kotakSaran(s, k, d, gambar) : null,
        h('section', { class: 'block' }, h('h2', {}, 'Jasa dan suku cadang'), d.baris.length ? null : hint(d.cara === 'titip' ? 'Boleh diisi nanti sesudah diperiksa.' : 'Tambah yang dikerjakan dan yang dipasang.'),
          berulang(d.baris, { kunci: 'b', gambar, maks: MAKS.barisServis, nama: (x) => (x.j === 'jasa' ? 'Jasa' : 'Suku cadang'), satu: (x, i, awalan) => kotakBaris(s, x, awalan, gambar), tambah: [['Tambah jasa', () => barisAwal(s, 'jasa')], ['Tambah suku cadang', () => barisAwal(s, 'suku')]] })),
        h('section', { class: 'block' }, h('h2', {}, lama ? 'Jumlah' : 'Uang'), h('p', { class: 'baris-total' }, h('span', {}, 'Total '), total),
          uang('Potongan nota (Rp)', 'potongan-nota', d, 'potonganNota', 'Ditanggung bengkel, tidak mengurangi komisi montir.'),
          lama ? hint('Catatan lama tidak memuat pembayaran dan tidak masuk laporan.') : [
            berdampingan(uang(cepat ? 'Uang diterima (Rp)' : 'Uang muka (Rp)', 'bayar', d, 'bayar', cepat ? 'Kosong = belum dibayar. Uang kembalian tidak perlu ditulis.' : null), pilihan('Cara bayar', 'cara-bayar', d, 'caraBayar', [['', '(belum dipilih)'], ...Object.entries(CARA)])),
            cepat ? lunas : null, hint('Aplikasi tidak mengecek QRIS atau transfer. Pastikan sendiri uangnya masuk.')]),
        cepat ? h('section', { class: 'block' }, h('h2', {}, 'Penyerahan'), radio('serah', 'Kendaraannya', d, 'serah', [['ya', 'Langsung dibawa pulang'], ['', 'Masih di bengkel']]), pilihan('Suku cadang lama', 'bekas', d, 'bekas', Object.entries(BEKAS))) : null,
        d.cara === 'titip' ? null : h('details', { id: 'd-ingat', open: d.berikut.length > 0 }, h('summary', {}, 'Servis berikutnya (opsional)'), daftarBerikut(s, d, gambar)),
        h('details', { id: 'd-masuk', open: d.cara === 'titip' }, h('summary', {}, 'Keluhan dan kondisi masuk (opsional)'),
          isian('Keluhan, pakai kata-kata pelanggan', 'keluhan', d, 'keluhan', { rows: 2, maxlength: P.teks }), isian('Kondisi saat masuk dan barang yang ditinggal', 'kondisi', d, 'kondisi', { rows: 2, maxlength: P.teks }),
          d.cara === 'titip' ? tgl('Janji selesai (opsional)', 'janji', d, 'janji') : null, lama ? null : tgl('Tanggal servis', 'tgl', d, 'tgl', () => gambar(), null, { max: D }), isian('Catatan sendiri, tidak ikut ke pelanggan', 'catatan', d, 'catatan', { rows: 2, maxlength: P.teks })),
        daftarNama(s));
      hitung();
      return kotak;
    },
    simpan: ({ v, ...f }) => app.repo.baru({ ...f, bayar: f.cara === 'riwayat' ? '' : f.bayar, serah: f.cara === 'cepat' ? f.serah : '', berikut: f.cara === 'titip' ? [] : f.berikut, janji: f.cara === 'titip' ? f.janji : '' }),
    pulang: (x) => (x.nota ? `#/nota/${x.nota}` : `#/servis/${x.servis}`),
  });
}

const kotakKendaraan = (k, l, d, gambar, bisaGanti) => h('div', { class: 'kendaraan-dipilih' }, pelat(k), h('p', {}, [rincianKendaraan(k), kalimatAkhir(l.at(-1))].filter(Boolean).join('. ')),
  bisaGanti ? button('Bukan kendaraan ini', () => { d.kendaraan = ''; d.pelat = ''; gambar('pelat'); }, 'btn--small', { id: 'bukan-ini' }) : null);
function kotakBaru(s, d, gambar) {
  const ada = pakaiPelat(s, d.pelat), berpelat = !!kunciPelat(d.pelat);
  const el = teks('pelat', d, 'pelat', { class: 'isian-pelat', maxlength: '20', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'B 1234 ABC' });
  el.addEventListener('input', () => { if ((pakaiPelat(s, d.pelat)?.id || '') !== (ada?.id || '') || !!kunciPelat(d.pelat) !== berpelat) gambar(); });
  return [field('Pelat nomor', el),
    ada ? h('div', { class: 'awas' }, h('p', {}, `Pelat ini sudah tercatat: ${[rincianKendaraan(ada) || JENIS_KENDARAAN[ada.jenis], s.pemilik.get(ada.pemilik)?.nama].filter(Boolean).join(', ')}. ${kalimatAkhir(servisKendaraan(s, ada.id).at(-1))}.`), button('Pakai kendaraan ini', () => { d.kendaraan = ada.id; gambar('km'); }, 'btn--primary', { id: 'pakai-ini' })) : null,
    berpelat ? null : isian('Belum berpelat? Isi nama sebutannya', 'sebutan', d, 'sebutan', { maxlength: P.sebutan, placeholder: 'Vario merah baru' }),
    pilihan('Jenis', 'jenis', d, 'jenis', JENIS_KENDARAAN),
    h('details', { id: 'd-pemilik', open: !!(d.merek || d.nama || d.wa) }, h('summary', {}, 'Merek dan pemilik (opsional)'), berdampingan(isian('Merek dan tipe', 'merek', d, 'merek', { maxlength: P.merek }), isian('Tahun', 'tahun', d, 'tahun', { inputmode: 'numeric', maxlength: '4' })),
      berdampingan(isian('Nama pemilik', 'nama', d, 'nama', { maxlength: P.orang }), isian('Nomor WhatsApp', 'wa', d, 'wa', { type: 'tel', maxlength: '24' })), centang('jangan', 'Jangan dihubungi untuk pengingat', d, 'jangan'),
      isian('Catatan kendaraan, tidak ikut ke pelanggan', 'catatan-kendaraan', d, 'catatanKendaraan', { rows: 2, maxlength: P.teks }))];
}
// Saran yang dulu ditunda, supaya tidak lupa ditawarkan lagi.
function kotakSaran(s, k, d, gambar) {
  const l = saranTunda(s, k.id).filter((x) => !d.baris.some((y) => y.dari?.baris === x.b.id));
  return l.length ? h('section', { class: 'block' }, h('h2', {}, 'Pernah disarankan, belum dikerjakan'), h('ul', { class: 'daftar' }, l.map(({ sv, b }) => h('li', { class: 'baris-aksi' },
    h('div', {}, h('b', {}, b.nama), h('small', {}, `Disarankan ${tulisHari(sv.tgl)}, waktu itu ${rupiah(nilaiBaris(b))}`)),
    button('Masukkan', () => { d.baris.push(dariSaran(s, sv, b)); gambar(`b${d.baris.length - 1}-harga`); }, 'btn--small', { id: `saran-${b.id}`, 'aria-label': `Masukkan ${b.nama}` }))))) : null;
}
export const dariSaran = (s, sv, b) => barisAwal(s, b.j, { nama: b.nama, harga: isianRupiah(b.harga), dari: { servis: sv.id, baris: b.id }, ...(b.j === 'suku' ? { jml: String(b.jml / 1000).replace('.', ','), satuan: b.satuan, asal: b.asal, suku: s.suku.has(b.suku) ? b.suku : '', beli: isianRupiah(b.beli) } : {}) });
// Servis lama yang ditunjuk dan masa garansinya menurut catatan. Berlaku tidaknya diputuskan pemakai.
export function kotakUlang(s, ulang, hari) {
  const sv = s.servis.get(ulang.servis);
  const b = sv?.baris.find((x) => x.id === ulang.baris);
  if (!b) return note('Servis lama yang ditunjuk sudah tidak ada.');
  const g = garansiServis(s, sv, hari).find((x) => x.b.id === b.id)?.g;
  return h('div', { class: 'note' }, daftarBaris([['Servis lama', h('a', { href: `#/servis/${sv.id}`, class: 'tautan' }, `${tulisHari(sv.tgl)}, KM ${sv.km === null ? 'tidak dicatat' : tulisBulat(sv.km)}`)], ['Yang dikeluhkan', b.nama], ['Garansi menurut catatan', g ? `${g.syarat}: ${g.teks}` : 'tidak ada garansi yang dicatat']], 'rinci'),
    hint('Ditanggung atau tidak, kamu yang memutuskan.'));
}
export const tautanBaru = (k, label = 'Servis baru', cls = 'btn--primary') => link(label, `#/baru/k/${k.id}`, cls, { id: 'servis-baru', 'aria-label': `${label} untuk ${namaKendaraan(k)}` });
