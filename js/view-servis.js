// Halaman pertama (cari pelat, yang butuh tindakan, yang dikerjakan) dan halaman satu servis.
import { h, fill, button, link, hint, note, perhatian, actions, judul, section, field, teks, radio, centang, dialog, bertahap, daftarBaris, pelat, kembali, salin } from './ui.js';
import { app, aksi, dalamDialog, hooks, mulaiContoh } from './ctx.js';
import { halamanIsian, tidakAda, isian, pilihan, uang, tgl, konfirmasi, hapusBerurung } from './form.js';
import { barisAwal, isianBaris, kotakBaris, isianKm, daftarNama, daftarBerikut, isianBerikut } from './view-isian.js';
import { dariSaran, kotakUlang } from './view-baru.js';
import { capBaris, capInfo, capBerikut, capIsi } from './repo.js';
import { KEADAAN, LEWAT, ASAL, CARA, BEKAS, PANJANG as P, setelan } from './skema.js';
import { halamanServis, alasanTindakan } from './antrean.js';
import { cariKendaraan, servisKendaraan, notaAktif, indeks, namaKendaraan, rincianKendaraan, saranTunda, garansiServis } from './riwayat.js';
import { nilaiBaris, jawaban, ikut, perluTanya, totalServis, totalKalauSetuju, uangServis, belumDijawab, pakaiPerkiraan, telusur, dibayar, dulunya } from './uang.js';
import { untukPelanggan, teksTanya, tautanWa } from './dokumen.js';
import { kunciPelat, rapikanPelat } from './pelat.js';
import { rupiah, tulisBulat, tulisJumlah, isianRupiah, jumlahkan } from './angka.js';
import { tulisHari } from './tanggal.js';
import { besar, daftarKata } from './teks.js';

export const tandaKeadaan = (k) => h('span', { class: `keadaan keadaan--${k}` }, KEADAAN[k]);
export const tulisKm = (km) => (km === null ? 'KM tidak dicatat' : `KM ${tulisBulat(km)}`);
export const tombolContoh = () => button('Lihat data contoh', () => aksi(async () => { hooks.buangUrung(); await mulaiContoh(); location.hash = '#/'; }), '', { id: 'lihat-contoh' });
export const isiSingkat = (sv, n = 3) => { const l = sv.baris.filter(ikut).map((b) => b.nama); return l.length ? `${l.slice(0, n).join(', ')}${l.length > n ? `, dan ${l.length - n} lagi` : ''}` : 'isinya belum dicatat'; };

// ---------- cari pelat ----------
const cari = { q: '' };
export const hasilCari = ({ k, akhir, lama }) => h('li', {}, h('a', { href: `#/kendaraan/${k.id}`, class: 'baris-pelat' }, pelat(k), h('span', { class: 'baris-pelat-isi' }, h('b', {}, rincianKendaraan(k) || 'Merek belum diisi'), lama ? h('small', {}, `Dulu ${lama}`) : null,
  h('small', {}, akhir ? `${tulisHari(akhir.tgl)}, ${tulisKm(akhir.km)}: ${isiSingkat(akhir)}` : 'Belum pernah servis'))));
export function kotakCari(s, id, sesudah, semua = false) {
  const wadah = h('div', { 'aria-live': 'polite' });
  const el = teks(id, cari, 'q', { type: 'search', class: 'isian-pelat', placeholder: 'B 1234 ABC', maxlength: '40', autocapitalize: 'characters', spellcheck: 'false', enterkeyhint: 'search' });
  const gambar = () => {
    const q = cari.q.trim();
    if (!q && !semua) { fill(wadah); sesudah(false); return; }
    const l = cariKendaraan(s, q);
    const tepat = l.some((x) => kunciPelat(x.k.pelat) === kunciPelat(q));
    const baru = kunciPelat(q) && !tepat ? link(`Servis baru untuk ${rapikanPelat(q).toUpperCase()}`, `#/baru/p/${encodeURIComponent(rapikanPelat(q))}`, l.length ? '' : 'btn--primary', { id: 'baru-pelat' }) : null;
    fill(wadah, l.length ? [q ? h('p', { class: 'hint' }, `${tulisBulat(l.length)} kendaraan cocok`) : null, bertahap('lagi-cari', 'daftar', l, hasilCari, 20)] : h('p', {}, q ? `"${q}" belum pernah tercatat.` : 'Belum ada kendaraan.'), baru ? actions(baru) : null);
    sesudah(!!q);
  };
  el.addEventListener('input', gambar);
  gambar();
  return [h('div', { class: 'cari' }, field('Cari pelat nomor', el), h('p', { class: 'hint' }, 'Cukup sebagian, misalnya 1234. Nama pemilik juga bisa.')), wadah];
}

// ---------- halaman pertama ----------
const kartuServis = (s, { sv, alasan }) => h('li', {}, h('a', { href: `#/servis/${sv.id}`, class: 'baris-pelat' }, pelat(s.kendaraan.get(sv.kendaraan)), h('span', { class: 'baris-pelat-isi' },
  alasan.length ? alasan.map((x) => h('b', { class: 'alasan' }, x.teks)) : h('b', {}, isiSingkat(sv)), h('span', { class: 'baris-ket' }, alasan.some((x) => x.teks.startsWith(KEADAAN[sv.keadaan])) ? null : tandaKeadaan(sv.keadaan), alasan.length || !sv.janji ? null : h('small', {}, `Janji ${tulisHari(sv.janji)}`)))));
export function viewAwal(s) {
  if (!s.servis.size && !s.kendaraan.size) {
    return [judul('Motor ini terakhir diapakan?'), h('p', { class: 'lead' }, 'Catat servis per pelat nomor, tanyakan tambahan biaya sebelum dikerjakan, dan cetak notanya.'),
      actions(link('Servis pertama', '#/baru', 'btn--primary btn--besar', { id: 'servis-pertama' }), tombolContoh()), hint('Semua catatan hanya ada di browser di perangkat ini.')];
  }
  const { butuh, jalan } = halamanServis(s, app.repo.hariIni());
  const antre = h('div', { class: 'dua-kolom' },
    section(`Butuh tindakan (${tulisBulat(butuh.length)})`, butuh.length ? bertahap('lagi-butuh', 'daftar', butuh, (x) => kartuServis(s, x)) : h('p', {}, 'Tidak ada yang menunggu.')),
    section(`Sedang berjalan (${tulisBulat(jalan.length)})`, jalan.length ? bertahap('lagi-jalan', 'daftar', jalan, (x) => kartuServis(s, x)) : h('p', {}, 'Tidak ada servis lain yang berjalan.')));
  return [judul('Servis', link('Servis baru', '#/baru', '', { id: 'servis-baru' })), kotakCari(s, 'cari', (sedang) => { antre.hidden = sedang; }), antre];
}

// ---------- satu servis ----------
const JAWAB = { belum: 'Belum ditanya', setuju: 'Setuju', tidak: 'Tidak dulu' };
const ketBaris = (s, b) => [
  b.j === 'suku' ? `${tulisJumlah(b.jml)}${b.satuan ? ` ${b.satuan}` : ''}${b.asal === 'bawa' ? '' : ` x ${rupiah(b.harga)}`}` : '', b.potongan ? `potongan ${rupiah(b.potongan)}` : '',
  b.j === 'suku' ? ASAL[b.asal].toLowerCase() : '', b.j === 'suku' && b.beli !== null ? `beli ${rupiah(b.beli)}` : '', b.montir?.length ? `montir ${daftarKata(b.montir.map((m) => s.montir.get(m)?.nama || 'sudah dihapus'))}` : '',
].filter(Boolean).join(', ');
const lewatApa = { langsung: 'langsung', telepon: 'lewat telepon', wa: 'lewat WhatsApp', tahu: 'dicentang saat nota terbit' };
function setujuDialog(sv, b) {
  const d = { lewat: '' };
  dialog(`${b.nama} disetujui`, h('div', {}, h('p', {}, `Nilainya ${rupiah(nilaiBaris(b))}. Pelanggan menjawab lewat apa?`), radio('lewat', 'Lewat', d, 'lewat', Object.entries(LEWAT))), [['Catat setuju', () => dalamDialog(() => app.repo.jawab(sv.id, b.id, nilaiBaris(b), 'setuju', d.lewat), `${b.nama} disetujui.`)]]);
}
// Yang sering dipakai langsung terlihat; sisanya di balik "Lainnya", supaya barisnya tetap pendek di HP.
function tombolBaris(s, sv, b, pakai, stok) {
  const kini = jawaban(b), tanya = pakai && kini === 'belum' && nilaiBaris(b) > 0;
  const catat = (jawab, kabar) => () => aksi(() => app.repo.jawab(sv.id, b.id, nilaiBaris(b), jawab), kabar);
  const kecil = (label, fn, id, cls = '') => button(label, fn, `btn--small ${cls}`, { id: `${id}-${b.id}`, 'aria-label': `${label}: ${b.nama}` });
  const tidak = kini === 'tidak' ? null : kecil('Tidak dulu', catat('tidak', `${b.nama} tidak dikerjakan dulu, jadi saran untuk servis berikutnya.`), 'tidak');
  return [actions(tanya ? [kecil('Setuju', () => setujuDialog(sv, b), 'setuju'), tidak] : null, kini === 'tidak' ? kecil('Jadi dikerjakan', catat('belum', `${b.nama} masuk lagi ke servis ini.`), 'belum') : null,
    link('Ubah', `#/servis/${sv.id}/baris/${b.id}`, 'btn--small', { id: `ubah-${b.id}`, 'aria-label': `Ubah ${b.nama}` })),
  h('details', { id: `lagi-${b.id}`, class: 'lagi' }, h('summary', { 'aria-label': `Tindakan lain: ${b.nama}` }, 'Lainnya'), actions(
    stok && ikut(b) && b.ambil < b.jml ? kecil('Sudah diambil dari rak', () => aksi(() => app.repo.ambilRak(sv.id, b.id), `${b.nama} tercatat diambil dari rak.`), 'ambil') : null, tanya ? null : tidak,
    kini === 'setuju' || (kini === 'belum' && b.setuju) ? kecil('Hapus jawaban', catat('belum', 'Jawaban dihapus.'), 'belum') : null, kecil('Hapus baris', () => hapusBarisDialog(s, sv, b), 'hapus')))];
}
function hapusBarisDialog(s, sv, b) {
  const d = { rak: '' };
  const tanya = b.ambil > 0 && s.suku.get(b.suku)?.stok;
  dialog(`Hapus ${b.nama}?`, h('div', {}, h('p', {}, 'Barisnya hilang dari servis ini.'), tanya ? radio('rak', 'Barangnya sudah diambil dari rak. Sekarang di mana?', d, 'rak', [['ya', 'Kembali ke rak'], ['tidak', 'Tidak kembali (terpakai atau rusak)']]) : null),
    [['Hapus baris', () => dalamDialog(() => hapusBerurung(() => app.repo.hapusBaris(sv.id, b.id, capBaris(b), d.rak), `${b.nama} dihapus.${d.rak === 'ya' ? ' Barangnya kembali ke rak.' : ''}`)), 'btn--bahaya']]);
}
function satuBaris(s, sv, b, { terkunci, pakai, garansi, nota }) {
  const k = jawaban(b);
  const stok = b.j === 'suku' && b.asal === 'rak' && b.suku;
  const sisaRak = b.ambil - (ikut(b) && sv.keadaan !== 'batal' ? b.jml : 0);
  const g = garansi.get(b.id);
  return h('li', { class: `isi-servis ${ikut(b) ? '' : 'isi-servis--tidak'}` },
    h('div', { class: 'isi-kepala' }, h('b', {}, b.nama), h('span', { class: 'angka' }, rupiah(nilaiBaris(b)))), h('small', {}, ketBaris(s, b)),
    b.alasan ? h('small', {}, `Alasan: ${b.alasan}`) : null,
    pakai || b.jawab === 'tidak' ? h('p', { class: `jawab jawab--${k}` }, h('b', {}, nilaiBaris(b) === 0 && k === 'belum' ? 'Tanpa biaya, tidak perlu ditanya' : JAWAB[k]), k === 'setuju' ? ` ${rupiah(b.setuju.nilai)}, ${tulisHari(b.setuju.tgl)}, ${lewatApa[b.setuju.lewat]}` : '',
      k === 'belum' && b.setuju ? `, ${dulunya(b)} (${tulisHari(b.setuju.tgl)})` : '') : null,
    g ? h('small', {}, `Garansi ${g.syarat}: ${g.teks}`) : null,
    stok && b.ambil > 0 ? h('small', {}, `Sudah diambil dari rak: ${tulisJumlah(b.ambil)}`) : null,
    sisaRak > 0 && b.asal === 'rak' ? h('div', { class: 'awas' }, h('p', {}, `${tulisJumlah(sisaRak)} sudah diambil tetapi tidak dipakai.`), button('Kembalikan ke rak', () => aksi(() => app.repo.kembaliRak(sv.id, b.id), `${b.nama} kembali ke rak.`), 'btn--small', { id: `balik-${b.id}` })) : null,
    !terkunci ? tombolBaris(s, sv, b, pakai, stok)
      : nota && sv.keadaan === 'serah' && ikut(b) ? actions(link('Kembali karena keluhan yang sama', `#/baru/u/${sv.id}/${b.id}`, 'btn--small', { 'aria-label': `Kembali karena keluhan yang sama: ${b.nama}` })) : null);
}
// Dari perkiraan awal ke total akhir, bisa ditelusuri per baris.
function kotakPerkiraan(sv) {
  const x = telusur(sv);
  if (!x) return null;
  const belum = jumlahkan(x.beda, (b) => (b.kini > b.awal ? b.kini - b.awal : 0)) - x.tambahan, kurang = jumlahkan(x.beda, (b) => (b.kini < b.awal ? b.awal - b.kini : 0));
  return h('div', {}, daftarBaris([['Perkiraan awal', rupiah(x.awal)], ['Tambahan yang disetujui', rupiah(x.tambahan)], ...(belum ? [['Tambahan yang belum dijawab', rupiah(belum)]] : []), ...(kurang ? [['Turun atau tidak jadi', `-${rupiah(kurang)}`]] : []), ...(x.potongan ? [['Potongan nota', `-${rupiah(x.potongan)}`]] : []), ['Total sekarang', rupiah(x.total)]]),
    x.beda.length ? h('details', { id: 'd-beda' }, h('summary', {}, `Yang berbeda dari perkiraan awal (${x.beda.length})`), h('ul', {}, x.beda.map((b) => h('li', {}, `${b.nama}: ${rupiah(b.awal)} menjadi ${rupiah(b.kini)} (${b.ket})`)))) : hint('Isinya sama dengan perkiraan awal.'));
}
const JENIS_BAYAR = { masuk: 'Diterima', kembali: 'Dikembalikan ke pelanggan', koreksi: 'Pembetulan salah catat' };
function kotakUang(s, sv, nota) {
  const t = totalServis(sv), u = uangServis(sv);
  if (sv.lama) return [daftarBaris([['Total', rupiah(t.total)]]), hint('Dicatat sebagai riwayat tanpa nota. Pembayarannya tidak dicatat dan tidak masuk laporan.')];
  // uang muka diterima sebelum isinya dicatat: belum ada yang bisa dihitung sisa atau kembaliannya
  const muka = sv.keadaan !== 'batal' && sv.keadaan !== 'serah' && !sv.baris.length && u.dibayar > 0;
  const dibetulkan = new Set(sv.bayar.map((x) => x.untuk));
  const betulkan = (x) => konfirmasi('Betulkan catatan ini?', `${JENIS_BAYAR[x.jenis]} ${rupiah(x.nilai)}, ${tulisHari(x.tgl)}. Kalau dicatat hari ini, catatannya dihapus. Kalau sudah lewat hari, dibuat catatan pembetulan bertanggal hari ini, supaya laporan hari lama tetap.`, 'Salah catat', () => hapusBerurung(() => app.repo.betulkanBayar(sv.id, x.id), 'Catatan pembayaran dihapus.'), 'Pembayaran dibetulkan.');
  return [
    daftarBaris([...(t.jasa && t.suku ? [['Jasa', rupiah(t.jasa)], ['Suku cadang', rupiah(t.suku)]] : []), ...(t.potongan ? [['Potongan nota', `-${rupiah(t.potongan)}`]] : []), ['Total', rupiah(t.total)]]),
    muka ? daftarBaris([['Uang muka', rupiah(u.dibayar)]]) : daftarBaris([['Sudah dibayar', rupiah(u.dibayar)], u.kembalikan ? [sv.keadaan === 'batal' ? 'Belum dikembalikan' : 'Kembalikan', rupiah(u.kembalikan)] : ['Sisa', rupiah(u.sisa)]]),
    actions(sv.keadaan !== 'batal' && (u.sisa || !nota) ? link('Terima uang', `#/servis/${sv.id}/bayar`, nota && u.sisa ? 'btn--primary' : '', { id: 'terima' }) : null, u.kembalikan && !muka ? link('Catat uang dikembalikan', `#/servis/${sv.id}/kembali`, 'btn--primary', { id: 'kembalikan' }) : null,
      nota || sv.keadaan === 'batal' ? null : link('Potongan nota', `#/servis/${sv.id}/potongan`, '', { id: 'ke-potongan' })),
    muka ? hint('Isi jasa atau suku cadangnya, baru sisanya bisa dihitung. Kalau servisnya tidak jadi, ganti keadaannya menjadi "Batal" untuk mencatat pengembaliannya.') : null,
    sv.bayar.length ? h('ul', { class: 'daftar' }, sv.bayar.map((x) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, `${x.jenis === 'koreksi' && x.nilai < 0 ? '-' : ''}${rupiah(Math.abs(x.nilai))}`), h('small', {}, `${JENIS_BAYAR[x.jenis]}, ${CARA[x.cara]}, ${tulisHari(x.tgl)}${dibetulkan.has(x.id) ? ', sudah dibetulkan' : ''}`)),
      x.jenis === 'koreksi' || dibetulkan.has(x.id) ? null : button('Salah catat', () => betulkan(x), 'btn--small', { id: `salah-${x.id}`, 'aria-label': `Salah catat ${rupiah(x.nilai)}` })))) : null];
}
// Langkah yang paling masuk akal sekarang; yang lain tetap ada di bagiannya.
function langkah(sv, nota) {
  if (sv.keadaan === 'batal' || sv.lama) return null;
  const belum = belumDijawab(sv);
  if (!nota && belum.length) return link(`Tanya pelanggan (${belum.length})`, `#/servis/${sv.id}/tanya`, 'btn--primary', { id: 'ke-tanya' });
  if (!nota && sv.baris.some(ikut)) return link('Terbitkan nota', `#/servis/${sv.id}/nota`, 'btn--primary', { id: 'ke-nota' });
  return nota ? link(`Lihat nota ${nota.no}`, `#/nota/${nota.id}`, sv.keadaan === 'serah' ? '' : 'btn--primary', { id: 'lihat-nota' }) : null;
}
const ambilServis = (s, id) => s.servis.get(id) || null;
export function viewServis(s, id) {
  const sv = ambilServis(s, id);
  if (!sv) return tidakAda('Servis', '#/');
  const D = app.repo.hariIni();
  const k = s.kendaraan.get(sv.kendaraan), p = s.pemilik.get(sv.pemilik), nota = notaAktif(s, id);
  const pakai = pakaiPerkiraan(sv), terkunci = !!nota || sv.keadaan === 'batal';
  const alasan = alasanTindakan(sv, nota, D);
  const garansi = new Map(garansiServis(s, sv, D).map((x) => [x.b.id, x.g]));
  const semua = indeks(s).nota.get(id) || [];
  const dasar = `#/servis/${id}`;
  const saran = terkunci ? [] : saranTunda(s, k.id).filter((x) => x.sv.id !== id && !sv.baris.some((b) => b.dari?.baris === x.b.id));
  const boleh = !semua.length && !sv.bayar.length;
  return [
    kembali(namaKendaraan(k), `#/kendaraan/${k.id}`),
    h('header', { class: 'kepala-pelat' }, h('h1', {}, h('span', { class: 'tersembunyi' }, 'Servis '), pelat(k, 'pelat--besar')), h('div', {}, h('p', { class: 'lead' }, [rincianKendaraan(k), p?.nama].filter(Boolean).join(', ') || 'Merek dan pemilik belum diisi'), h('p', {}, tandaKeadaan(sv.keadaan), ' ', h('span', { class: 'utuh' }, `${tulisHari(sv.tgl)}, ${tulisKm(sv.km)}`)))),
    alasan.length ? perhatian(alasan.map((x) => `${x.teks}.`).join(' ')) : null,
    actions(langkah(sv, nota), link('Ganti keadaan', `${dasar}/keadaan`, '', { id: 'ke-keadaan' })),
    sv.ulang ? section('Servis ulang', kotakUlang(s, sv.ulang, D)) : null,
    saran.length ? section('Pernah disarankan, belum dikerjakan', h('ul', { class: 'daftar' }, saran.map((x) => h('li', { class: 'baris-aksi' }, h('div', {}, h('b', {}, x.b.nama), h('small', {}, `Disarankan ${tulisHari(x.sv.tgl)}, waktu itu ${rupiah(nilaiBaris(x.b))}`)),
      h('div', { class: 'tombol' }, link('Masukkan', `${dasar}/saran/${x.sv.id}/${x.b.id}`, 'btn--small', { 'aria-label': `Masukkan ${x.b.nama}` }), tombolTutupSaran(x)))))) : null,
    h('div', { class: 'dua-kolom' }, h('div', {},
      section('Jasa dan suku cadang', sv.baris.length ? h('ul', { class: 'daftar' }, sv.baris.map((b) => satuBaris(s, sv, b, { terkunci, pakai, garansi, nota }))) : h('p', {}, 'Belum ada isinya.'),
        nota ? hint(`Terkunci karena nota ${nota.no} sudah terbit.`) : null,
        terkunci ? null : actions(link('Tambah jasa', `${dasar}/baris/jasa`, '', { id: 'tambah-jasa' }), link('Tambah suku cadang', `${dasar}/baris/suku`, '', { id: 'tambah-suku' })),
        terkunci ? null : kotakTanya(sv, pakai, dasar))),
    h('div', {}, sv.perkiraan ? section('Perkiraan dan hasilnya', kotakPerkiraan(sv)) : null, section('Uang', kotakUang(s, sv, nota)),
      semua.length ? section('Nota', h('ul', { class: 'daftar' }, semua.map((n) => h('li', {}, h('a', { href: `#/nota/${n.id}`, class: 'baris-tautan' }, h('b', {}, n.no), h('span', {}, `${tulisHari(n.tgl)}, ${rupiah(n.total)}${n.batal ? `, BATAL ${tulisHari(n.batal)}: ${n.alasan}` : ''}`)))))) : null)),
    section('Data masuk', daftarBaris([['Tanggal servis', tulisHari(sv.tgl)], ['KM', sv.km === null ? 'tidak dicatat' : tulisBulat(sv.km) + (sv.kmAlasan ? ` (tidak berurutan: ${sv.kmKet || 'alasannya dicatat'})` : '')], ...(sv.keluhan ? [['Keluhan', h('span', { class: 'baris-teks' }, sv.keluhan)]] : []), ...(sv.kondisi ? [['Kondisi dan barang', h('span', { class: 'baris-teks' }, sv.kondisi)]] : []),
      ...(sv.janji ? [['Janji selesai', tulisHari(sv.janji)]] : []), ...(sv.serah ? [['Diserahkan', tulisHari(sv.serah)]] : []), ...(sv.bekas ? [['Suku cadang lama', BEKAS[sv.bekas]]] : []), ...(sv.catatan ? [['Catatan sendiri', h('span', { class: 'baris-teks' }, sv.catatan)]] : [])], 'rinci'),
    actions(link('Ubah data masuk', `${dasar}/ubah`, '', { id: 'ke-ubah' }), boleh ? button('Hapus servis', () => konfirmasi('Hapus servis ini?', 'Dipakai kalau salah catat. Kalau pelanggan membatalkan, ganti keadaannya menjadi "Batal".', 'Hapus servis', () => hapusBerurung(() => app.repo.hapusServis(id, sv.v), `Servis ${namaKendaraan(k)} dihapus.`, `#/kendaraan/${k.id}`)), 'btn--bahaya', { id: 'hapus-servis' }) : null)),
    sv.keadaan === 'batal' ? null : section('Servis berikutnya', sv.berikut.length ? h('ul', {}, sv.berikut.map((r) => h('li', {}, `${r.nama}: ${[r.tgl ? tulisHari(r.tgl) : '', r.km === null ? '' : `di KM ${tulisBulat(r.km)}`].filter(Boolean).join(' atau ')}${r.tutup ? ' (ditutup)' : r.ingat ? ` (diingatkan ${tulisHari(r.ingat)})` : ''}`))) : hint('Belum diisi.'), actions(link(sv.berikut.length ? 'Ubah' : 'Isi servis berikutnya', `${dasar}/berikut`, '', { id: 'ke-berikut' }))),
  ];
}
export const tombolTutupSaran = ({ sv, b }) => button('Tutup', () => konfirmasi(`Tutup saran ${b.nama}?`, 'Dipakai kalau sudah dikerjakan di tempat lain atau tidak perlu lagi. Bisa diurungkan.', 'Tutup saran', () => hapusBerurung(() => app.repo.tutupSaran(sv.id, b.id), `Saran ${b.nama} ditutup.`), null, 'btn--primary'), 'btn--small', { id: `tutup-saran-${b.id}`, 'aria-label': `Tutup saran ${b.nama}` });
function kotakTanya(sv, pakai, dasar) {
  if (!sv.baris.some(ikut)) return null;
  const adaJawab = sv.baris.some((b) => b.setuju);
  return h('div', { class: 'note' }, h('p', {}, pakai ? (sv.perkiraan ? `Perkiraan awal dicatat ${tulisHari(sv.perkiraan.tgl)}. Tambahan sesudahnya ditandai belum ditanya sampai pelanggan menjawab.` : 'Jawaban pelanggan dicatat per baris.') : 'Perlu persetujuan pelanggan dulu? Jadikan isi ini perkiraan awal, lalu kirim pertanyaannya.'),
    actions(adaJawab ? null : button(sv.perkiraan ? 'Perbarui perkiraan awal' : 'Jadikan perkiraan awal', () => aksi(() => app.repo.buatPerkiraan(sv.id), 'Perkiraan awal dicatat.'), 'btn--small', { id: 'buat-perkiraan' }), pakai ? null : link('Tanya pelanggan', `${dasar}/tanya`, 'btn--small', { id: 'tanya' })));
}

// ---------- isian satu servis ----------
const isianServis = (sv, k, judulnya, x) => halamanIsian({ kunci: `servis-${sv.id}-${x.sub}`, judul: judulnya, asal: `#/servis/${sv.id}`, pulang: () => `#/servis/${sv.id}`, atas: h('p', { class: 'remah-pelat' }, pelat(k)), rec: null, ...x });
export function viewUbahServis(s, id, sub, a = '', b = '') {
  const sv = ambilServis(s, id);
  if (!sv) return tidakAda('Servis', '#/');
  const k = s.kendaraan.get(sv.kendaraan), D = app.repo.hariIni(), nota = notaAktif(s, id);
  if (sub === 'ubah') {
    return isianServis(sv, k, 'Ubah data masuk', { sub, rec: { id, v: capInfo(sv) }, awal: () => ({ tgl: sv.tgl, km: isianRupiah(sv.km), kmAlasan: sv.kmAlasan, kmKet: sv.kmKet, keluhan: sv.keluhan, kondisi: sv.kondisi, janji: sv.janji, catatan: sv.catatan }),
      bangun: (d, gambar) => [nota ? hint(`Tanggal dan KM terkunci karena sudah tertulis di nota ${nota.no}.`) : null, tgl('Tanggal servis', 'tgl', d, 'tgl', () => gambar(), null, { max: D, disabled: !!nota }), nota ? null : isianKm(d, servisKendaraan(s, k.id), sv.at, id, gambar),
        isian('Keluhan, pakai kata-kata pelanggan', 'keluhan', d, 'keluhan', { rows: 3, maxlength: P.teks }), isian('Kondisi saat masuk dan barang yang ditinggal', 'kondisi', d, 'kondisi', { rows: 3, maxlength: P.teks }), tgl('Janji selesai (opsional)', 'janji', d, 'janji'), isian('Catatan sendiri, tidak ikut ke pelanggan', 'catatan', d, 'catatan', { rows: 3, maxlength: P.teks })],
      simpan: (f) => app.repo.simpanInfo({ ...f, servis: id }) });
  }
  if (sub === 'keadaan') {
    return isianServis(sv, k, 'Ganti keadaan', { sub, rec: { v: sv.keadaan }, tglKini: sv.serah ? '' : 'tgl', awal: () => ({ keadaan: sv.keadaan, tgl: sv.serah || D }), kabar: 'Keadaan diganti.',
      bangun: (d, gambar) => [radio('keadaan', 'Keadaan sekarang', d, 'keadaan', Object.entries(KEADAAN), () => gambar()), d.keadaan === 'serah' ? tgl('Tanggal diserahkan', 'tgl', d, 'tgl', null, 'Garansi dihitung dari tanggal ini.', { max: D }) : null,
        d.keadaan === 'batal' ? note(dibayar(sv) > 0 ? `Uang yang sudah masuk ${rupiah(dibayar(sv))} akan tampil sebagai "belum dikembalikan" sampai dicatat kembali.` : 'Servisnya tetap tersimpan di riwayat dan tidak ditagih.') : null],
      simpan: (f) => app.repo.simpanKeadaan({ servis: id, keadaan: f.keadaan, tgl: f.tgl, lihat: f.v }) });
  }
  if (sub === 'baris' || sub === 'saran') {
    const lama = sub === 'baris' && !['jasa', 'suku'].includes(a) ? sv.baris.find((x) => x.id === a) : null;
    const saran = sub === 'saran' ? s.servis.get(a)?.baris.find((x) => x.id === b) : null;
    if (sub === 'saran' ? !saran : !lama && !['jasa', 'suku'].includes(a)) return tidakAda(sub === 'saran' ? 'Saran' : 'Baris', `#/servis/${id}`);
    const j = lama?.j || saran?.j || a;
    return isianServis(sv, k, `${lama ? 'Ubah' : 'Tambah'} ${j === 'jasa' ? 'jasa' : 'suku cadang'}`, { sub: `${sub}-${a}${b}`, rec: lama ? { id: lama.id, v: capBaris(lama) } : null, kabar: `${j === 'jasa' ? 'Jasa' : 'Suku cadang'} tersimpan.`,
      awal: () => { const { id: _, ...x } = lama ? { ...barisAwal(s, j), ...isianBaris(lama) } : saran ? dariSaran(s, s.servis.get(a), saran) : barisAwal(s, j); return x; },
      bangun: (d, gambar) => [lama?.setuju ? note(`Yang disetujui ${tulisHari(lama.setuju.tgl)}: ${lama.setuju.nama}, ${rupiah(lama.setuju.nilai)}. Kalau namanya diganti atau nilainya naik di atas itu, pelanggan perlu ditanya lagi.`) : null, kotakBaris(s, d, 'b', gambar, { alasan: true }), daftarNama(s)],
      simpan: (f) => app.repo.simpanBaris({ ...f, servis: id }) });
  }
  if (sub === 'potongan') {
    return isianServis(sv, k, 'Potongan nota', { sub, rec: { v: sv.potongan }, awal: () => ({ nilai: sv.potongan ? isianRupiah(sv.potongan) : '' }), bangun: (d) => uang('Potongan nota (Rp)', 'potongan', d, 'nilai', 'Ditanggung bengkel, tidak mengurangi komisi montir. Potongan yang ikut mengurangi komisi ditulis di baris jasanya.'),
      simpan: (f) => app.repo.simpanPotongan(id, f.v, f.nilai) });
  }
  if (sub === 'bayar' || sub === 'kembali') return isianBayar(sv, k, nota, sub, D);
  if (sub === 'berikut') {
    return isianServis(sv, k, 'Servis berikutnya', { sub, rec: { v: capBerikut(sv) }, awal: () => ({ berikut: isianBerikut(sv.berikut) }), bangun: (d, gambar) => { const x = { berikut: d.berikut, km: isianRupiah(sv.km) }; return [hint(`Bulan dihitung dari tanggal servis, ${tulisHari(sv.tgl)}.`), nota ? hint(`Yang sudah tertulis di nota ${nota.no} tidak ikut berubah.`) : null, daftarBerikut(s, x, gambar), daftarNama(s)]; },
      simpan: (f) => app.repo.simpanBerikut({ servis: id, v: f.v, berikut: f.berikut }) });
  }
  if (sub === 'nota') return isianNota(s, sv, k, nota, D);
  return null;
}
function isianBayar(sv, k, nota, sub, D) {
  const u = uangServis(sv), balik = sub === 'kembali';
  const n = balik ? u.kembalikan : u.sisa;
  return isianServis(sv, k, balik ? 'Uang dikembalikan' : 'Terima uang', { sub, rec: { v: dibayar(sv) }, lanjut: true, tglKini: 'tgl', kabar: balik ? 'Pengembalian dicatat.' : 'Pembayaran dicatat.',
    awal: () => ({ nilai: '', cara: '', tgl: D }),
    bangun: (d, gambar) => [daftarBaris([['Total', rupiah(u.total)], ['Sudah dibayar', rupiah(u.dibayar)], [balik ? 'Perlu dikembalikan' : 'Sisa', rupiah(n)]]), uang('Jumlah uang (Rp)', 'nilai', d, 'nilai'), n ? actions(button(`Isi ${rupiah(n)}`, () => { d.nilai = isianRupiah(n); gambar('nilai'); }, 'btn--small', { id: 'isi-penuh' })) : null,
      radio('cara', 'Cara', d, 'cara', Object.entries(CARA)), tgl('Tanggal', 'tgl', d, 'tgl', null, 'Kalau diisi hari sebelumnya, laporan hari itu ikut berubah.', { max: D }), hint('Aplikasi tidak mengecek QRIS atau transfer. Pastikan sendiri uangnya sampai.'), nota || balik ? null : hint('Belum bernota, jadi dicatat sebagai uang muka.')],
    simpan: (f) => app.repo.bayar({ id: f.id, servis: sv.id, jenis: balik ? 'kembali' : 'masuk', nilai: f.nilai, cara: f.cara, tgl: f.tgl, lihat: f.v }) });
}
function isianNota(s, sv, k, nota, D) {
  if (nota) return [judul('Notanya sudah terbit'), h('p', {}, `Servis ini sudah punya nota ${nota.no}.`), actions(link('Buka nota', `#/nota/${nota.id}`, 'btn--primary'))];
  const belum = belumDijawab(sv), t = totalServis(sv), u = uangServis(sv);
  return isianServis(sv, k, 'Terbitkan nota', { sub: 'nota', rec: { v: capIsi(sv) }, tglKini: 'tgl', label: 'Terbitkan nota', kabar: 'Nota terbit.', pulang: (x) => `#/nota/${x}`,
    awal: () => ({ tgl: D, tahu: false, serah: false, bekas: '', berikut: isianBerikut(sv.berikut) }),
    bangun: (d, gambar) => {
      const x = { berikut: d.berikut, km: isianRupiah(sv.km) };
      return [h('p', { class: 'baris-total' }, 'Total ', h('b', { class: 'angka-besar' }, rupiah(t.total))), u.kembalikan ? perhatian(`Uang muka lebih besar dari total: kembalikan ${rupiah(u.kembalikan)}.`) : u.dibayar ? hint(`Sudah dibayar ${rupiah(u.dibayar)}, sisa ${rupiah(u.sisa)}.`) : null,
        belum.length ? h('div', { class: 'awas' }, h('p', {}, 'Belum dijawab pelanggan:'), h('ul', {}, belum.map((b) => h('li', {}, `${b.nama}, ${rupiah(nilaiBaris(b))}`))), centang('tahu', 'Pelanggan sudah tahu dan setuju', d, 'tahu'), actions(link('Tanya pelanggan dulu', `#/servis/${sv.id}/tanya`, 'btn--small'))) : null,
        tgl('Tanggal nota', 'tgl', d, 'tgl', null, 'Kalau diisi hari sebelumnya, laporan hari itu ikut berubah.', { max: D }), sv.serah ? null : centang('serah', 'Kendaraannya sekalian diserahkan', d, 'serah'), pilihan('Suku cadang lama', 'bekas', d, 'bekas', Object.entries(BEKAS)),
        h('details', { id: 'd-ingat', open: d.berikut.length > 0 }, h('summary', {}, 'Servis berikutnya (opsional)'), hint(`Bulan dihitung dari tanggal servis, ${tulisHari(sv.tgl)}.`), daftarBerikut(s, x, gambar)), daftarNama(s), hint('Sesudah terbit, isinya terkunci. Kalau salah, notanya dibatalkan dan dibuat nota baru.')];
    },
    simpan: (f) => app.repo.terbitkan({ ...f, servis: sv.id }) });
}
// Teks siap kirim. WhatsApp baru terbuka saat ditekan.
export function kirimTeks(isi, { p, idnya = 'kirim', namaTeks = 'Teks' }) {
  const alasan = !p ? 'Pemiliknya belum dicatat, jadi tidak ada tombol WhatsApp.' : p.hapus ? 'Data pemiliknya sudah dihapus, jadi tidak ada tombol WhatsApp.' : p.jangan ? `${p.nama} ditandai jangan dihubungi, jadi tidak ada tombol WhatsApp.` : !p.wa ? `Nomor WhatsApp ${p.nama} belum dicatat, jadi tidak ada tombolnya.` : '';
  return [actions(alasan ? null : h('a', { href: tautanWa(p.wa, isi), target: '_blank', rel: 'noopener noreferrer', class: 'btn btn--primary', id: `${idnya}-wa` }, 'Buka WhatsApp'), button('Salin teks', async () => { if (await salin(isi)) hooks.kabar(`${namaTeks} disalin.`); }, '', { id: `${idnya}-salin` })), alasan ? hint(alasan) : null];
}
export function viewTanya(s, id) {
  const sv = ambilServis(s, id);
  if (!sv) return tidakAda('Servis', '#/');
  const k = s.kendaraan.get(sv.kendaraan), p = s.pemilik.get(sv.pemilik);
  const isi = notaAktif(s, id) || sv.keadaan === 'batal' ? '' : teksTanya(untukPelanggan(sv), { k, pemilik: p && !p.hapus ? p.nama : '', bengkel: setelan(s) });
  if (!isi) return [kembali('servis', `#/servis/${id}`), judul('Tanya pelanggan'), h('p', {}, 'Tidak ada yang perlu ditanyakan sekarang.')];
  const l = pakaiPerkiraan(sv) ? belumDijawab(sv) : sv.baris.filter(perluTanya);
  return [kembali('servis', `#/servis/${id}`), judul('Tanya pelanggan'),
    pakaiPerkiraan(sv) ? null : note('Isinya belum dijadikan perkiraan awal. Tekan "Jadikan perkiraan awal" di halaman servis kalau jawabannya mau dicatat per baris.'),
    h('p', {}, `${tulisBulat(l.length)} hal belum dijawab. Total kalau semuanya disetujui ${rupiah(totalKalauSetuju(sv))}.`),
    h('pre', { class: 'teks-kirim', tabindex: '0', 'aria-label': 'Teks untuk pelanggan' }, isi), kirimTeks(isi, { p, namaTeks: 'Pertanyaan' }), h('p', { class: 'hint' }, 'Sesudah dibalas, catat jawabannya per baris di halaman servis.'),
    sv.keadaan === 'tunggu' ? null : actions(button(`Tandai "${besar(KEADAAN.tunggu.toLowerCase())}"`, () => aksi(async () => { await app.repo.simpanKeadaan({ servis: id, keadaan: 'tunggu', tgl: '', lihat: sv.keadaan }); location.hash = `#/servis/${id}`; }, 'Keadaan diganti.'), '', { id: 'tandai-tunggu' }))];
}
