// Lainnya: laporan, pengaturan, cadangan, tema, dan data contoh.
import { h, button, hint, note, peringatan, perhatian, actions, judul, section, field, pilih, dialog, beriTahu, unduh, tandaSibuk, gambarDulu, daftarBaris, centang, kembali } from './ui.js';
import { app, aksi, dalamDialog, sebab, buangSemuaIsian, tutupContoh, tema, hooks, draf, simpanIsian } from './ctx.js';
import { halamanIsian, berdampingan, isian, tgl } from './form.js';
import { laporan, rentangBulan, geserBulan } from './rahasia.js';
import { csvServis, csvBayar, csvKomisi } from './ekspor.js';
import { bacaCadangan, banyakBaris } from './cadangan.js';
import { namaBerkas } from './teks.js';
import { BATAS, MAKS, CARA, PANJANG as P, setelan } from './skema.js';
import { rupiah, tulisBulat, isianRupiah } from './angka.js';
import { hariBenar, tulisHari, tulisBulan, geser } from './tanggal.js';
import { tombolContoh } from './view-servis.js';

const MENU = [['#/laporan', 'Laporan', 'Uang masuk, jasa, suku cadang, dan sisa sesudah komisi'], ['#/montir', 'Montir dan komisi', 'Persen, saldo, dan pembayaran komisi'], ['#/setelan', 'Pengaturan bengkel', 'Nama di nota, nomor nota, garansi bawaan'], ['#/data', 'Data dan cadangan', 'Unduh, pulihkan, tema, data contoh']];
export const viewLain = () => [judul('Lainnya'), h('ul', { class: 'daftar' }, MENU.map(([href, a, b]) => h('li', {}, h('a', { href, class: 'baris-tautan' }, h('span', {}, h('b', {}, a), h('small', {}, b))))))];

// ---------- laporan ----------
export function viewLaporan(s) {
  const D = app.repo.hariIni();
  const d = draf('laporan', () => ({ cara: 'hari', tgl: '' }));
  const hari = hariBenar(d.tgl) ? d.tgl : D, bulan = d.cara === 'bulan';
  const [a, z] = bulan ? rentangBulan(hari) : [hari, hari];
  const x = laporan(s, a, z);
  const ganti = (t) => { d.tgl = t; simpanIsian(); hooks.render(); };
  const geserKe = (n) => ganti(bulan ? geserBulan(hari, n) : geser(hari, n));
  const nama = bulan ? tulisBulan(hari) : tulisHari(hari);
  const csv = (jenis, fn) => button(`CSV ${jenis}`, () => aksi(async () => { unduh(namaBerkas(jenis, D, 'csv'), fn(s, D, app.contoh), 'text/csv'); hooks.kabar(`CSV ${jenis} diunduh.`); }), 'btn--small', { id: `csv-${jenis}` });
  return [kembali('Lainnya', '#/lain'), judul('Laporan'),
    h('div', { class: 'saring' }, field('Per', pilih('per', d, 'cara', [['hari', 'Hari'], ['bulan', 'Bulan']], () => { simpanIsian(); hooks.render(); })), tgl(bulan ? 'Tanggal di bulan itu' : 'Tanggal', 'tgl', { get tgl() { return hari; }, set tgl(t) { d.tgl = t; } }, 'tgl', () => ganti(d.tgl))),
    actions(button(bulan ? 'Bulan sebelumnya' : 'Hari sebelumnya', () => geserKe(-1), 'btn--small', { id: 'mundur' }), button(bulan ? 'Bulan berikutnya' : 'Hari berikutnya', () => geserKe(1), 'btn--small', { id: 'maju', disabled: z >= D })),
    x.terbit || x.batal || Object.values(x.uang).some(Boolean) || x.masuk ? section(nama,
      h('div', { class: 'dua-kolom' }, h('div', {}, h('h3', {}, 'Nota yang terbit'), daftarBaris([['Kendaraan', tulisBulat(x.kendaraan)], ['Nota', `${tulisBulat(x.terbit)}${x.batal ? `, dikurangi ${tulisBulat(x.batal)} nota batal` : ''}`], ['Jasa', rupiah(x.jasa)], ['Suku cadang', rupiah(x.suku)], ['Potongan nota', rupiah(-x.potongan)], ['Total', rupiah(x.total)]]), x.belumDibayar ? hint(`Belum dibayar pelanggan sampai sekarang: ${rupiah(x.belumDibayar)}.`) : null),
        h('div', {}, h('h3', {}, 'Uang masuk'), daftarBaris([...Object.entries(CARA).map(([k, v]) => [v, rupiah(x.uang[k])]), ['Uang masuk', rupiah(x.masuk)]]), hint('Menurut tanggal bayar, termasuk uang muka, dikurangi yang dikembalikan.'))),
      h('h3', {}, 'Sesudah harga beli dan komisi'), x.lengkap ? daftarBaris([['Total nota', rupiah(x.total)], ['Harga beli suku cadang', rupiah(-x.beli)], ['Komisi montir', rupiah(-x.komisi)], ['Sisa', rupiah(x.sisa)]])
        : [perhatian(h('b', {}, 'BELUM LENGKAP. '), `${tulisBulat(Math.abs(x.nTanpaBeli))} baris suku cadang senilai ${rupiah(Math.abs(x.tanpaBeli))} belum ada harga belinya, jadi sisanya tidak dihitung.`), daftarBaris([['Total nota', rupiah(x.total)], ['Harga beli yang tercatat', rupiah(-x.beli)], ['Komisi montir', rupiah(-x.komisi)], ['Sisa', 'BELUM LENGKAP']])],
      hint('Sewa, listrik, dan gaji belum dihitung. Nota batal dikurangkan pada hari dibatalkan, jadi laporan hari lama tidak berubah.')) : section(nama, h('p', {}, 'Tidak ada nota atau uang masuk.')),
    section('Unduh semua catatan', hint('Untuk dibuka di spreadsheet. Isinya memuat harga beli dan komisi, jangan diberikan ke pelanggan.'), actions(csv('servis', csvServis), csv('pembayaran', csvBayar), csv('komisi', csvKomisi)))];
}

// ---------- pengaturan ----------
export function viewSetelan(s) {
  const p = setelan(s);
  return halamanIsian({ kunci: 'setelan', judul: 'Pengaturan bengkel', atas: kembali('Lainnya', '#/lain'), rec: { v: p.v }, asal: '#/lain', pulang: () => '#/lain', kabar: 'Pengaturan tersimpan.', simpan: (f) => app.repo.simpanSetelan(f),
    awal: () => ({ nama: p.nama, alamat: p.alamat, telepon: p.telepon, awalan: p.awalan, urut: String(p.urut), montirTampil: p.montirTampil, gHari: isianRupiah(p.gHari), gKm: isianRupiah(p.gKm) }),
    bangun: (d) => [h('h2', {}, 'Yang tertulis di nota'), isian('Nama bengkel', 'nama', d, 'nama', { maxlength: P.nama }), isian('Alamat', 'alamat', d, 'alamat', { maxlength: P.alamat }), isian('Telepon', 'telepon', d, 'telepon', { maxlength: '30' }), centang('montir-tampil', 'Tulis nama montir di nota', d, 'montirTampil'),
      h('h2', {}, 'Nomor nota'), berdampingan(isian('Awalan', 'awalan', d, 'awalan', { maxlength: P.awalan, placeholder: 'BB-' }), isian('Nomor terakhir yang sudah dipakai', 'urut', d, 'urut', { inputmode: 'numeric', maxlength: '9' }, 'Nota berikutnya memakai nomor sesudah ini. Tidak bisa dimundurkan.')),
      h('h2', {}, 'Garansi bawaan'), hint('Terisi otomatis di tiap baris baru, dan bisa diubah per baris. Kosong = tanpa garansi.'), berdampingan(isian('Hari', 'g-hari', d, 'gHari', { inputmode: 'numeric', maxlength: '6' }), isian('KM', 'g-km', d, 'gKm', { inputmode: 'numeric', maxlength: '9' })), hint('Perubahan di sini tidak mengubah nota yang sudah terbit.')] });
}

// ---------- data ----------
export async function unduhCadangan() {
  tandaSibuk(true);
  await gambarDulu();
  let hasil;
  try { hasil = await app.repo.cadangan(); } finally { tandaSibuk(false); }
  unduh(namaBerkas('cadangan', app.repo.hariIni(), 'json'), hasil.potongan, 'application/json');
  if (hasil.tanda) hooks.kabar('Cadangan diunduh. Simpan juga di luar perangkat ini.');
  else beriTahu('Cadangan diunduh, tandanya tidak tersimpan', { message: 'Berkas cadangan sudah keluar. Waktu cadangannya tidak bisa dicatat (penyimpanan penuh atau diblokir), jadi pengingat cadangan akan tetap muncul.' });
}
const hitungan = (s) => (s.servis.size || s.kendaraan.size ? `${tulisBulat(s.kendaraan.size)} kendaraan, ${tulisBulat(s.servis.size)} servis, ${tulisBulat(s.nota.size)} nota` : 'belum ada isinya');
async function pilihBerkas(input) {
  const f = input.files?.[0];
  if (!f) return;
  let p, ada;
  tandaSibuk(true);
  await gambarDulu();
  try {
    p = await bacaCadangan(f);
    ada = await app.repo.muat();
  } catch (err) {
    beriTahu('Berkas tidak bisa dipakai', sebab(err));
    return;
  } finally { input.value = ''; tandaSibuk(false); }
  dialog('Pulihkan cadangan?', h('div', {},
    h('p', {}, `Berkas berisi: ${hitungan(p.data)}.`), h('p', {}, `Di perangkat ini sekarang: ${hitungan(ada)}.`),
    p.rusak.length ? peringatan(`${tulisBulat(p.rusak.length)} catatan di berkas rusak dan TIDAK ikut dipulihkan. Periksa lagi datamu sesudah ini.`) : null,
    p.rusakLama ? peringatan(`Waktu cadangan dibuat, sudah ada ${tulisBulat(p.rusakLama)} catatan rusak yang dipisah. Catatan itu tidak ikut.`) : null,
    peringatan('Semua data di perangkat ini diganti dengan isi berkas.')),
  [['Ganti data saya', () => dalamDialog(async () => { await app.repo.pulihkan(p); hooks.buangUrung(); buangSemuaIsian(); }, 'Cadangan dipulihkan.'), 'btn--bahaya']]);
}
export function viewData(s) {
  const t = { tema: tema.get() };
  const berkas = h('input', { type: 'file', id: 'berkas', accept: '.json,application/json' });
  berkas.addEventListener('change', () => pilihBerkas(berkas));
  const keluar = (id, ke, cls = '') => button('Keluar dari contoh', () => aksi(async () => { hooks.buangUrung(); await tutupContoh(); location.hash = ke; }), cls, { id });
  const isi = (n, maks) => `${tulisBulat(n)} dari ${tulisBulat(maks)}`;
  return [kembali('Lainnya', '#/lain'), judul('Data dan cadangan'),
    section('Di mana datanya', h('p', {}, 'Semua catatan hanya ada di browser di perangkat ini. Tidak ada akun, dan tidak ada yang dikirim ke mana pun.'),
      note('Berkas cadangan tidak dikunci sandi. Isinya memuat nama dan nomor pelanggan, harga beli, dan komisi. Simpan di tempat yang hanya bisa dibuka kamu.')),
    section('Cadangan', app.contoh ? [note('Keluar dari contoh dulu untuk mengunduh atau memulihkan cadangan.'), actions(keluar('keluar-cadangan', '#/data', 'btn--primary'))] : [
      hint(s.kv.backup ? `Cadangan terakhir: ${new Date(s.kv.backup.at).toLocaleString('id')}.` : 'Belum pernah dicadangkan.'), actions(button('Unduh cadangan', () => aksi(unduhCadangan), 'btn--primary', { id: 'cadang' })),
      field('Pulihkan dari berkas cadangan', berkas, 'Semua data di perangkat ini diganti. Kamu ditanya dulu sebelum itu terjadi.'),
      hint(app.persisted ? 'Browser setuju tidak menghapus catatan ini sendiri. Tetap cadangkan: perangkat bisa rusak atau hilang.' : 'Browser masih bisa menghapus catatan ini sendiri saat ruang penuh. Cadangkan secara rutin.')],
    s.rusak.length ? peringatan(`${tulisBulat(s.rusak.length)} catatan rusak di penyimpanan dipisah dan tidak ikut dihitung. Isinya ikut tersimpan di berkas cadangan.`) : null),
    section('Tampilan', field('Tema', pilih('tema', t, 'tema', [['', 'Ikut perangkat'], ['terang', 'Terang'], ['gelap', 'Gelap']], (v) => tema.set(v)))),
    section('Data contoh', app.contoh ? actions(keluar('keluar-contoh2', '#/')) : [hint('Bengkel karangan untuk melihat-lihat. Disimpan terpisah, catatanmu tidak disentuh.'), actions(tombolContoh())]),
    h('details', { id: 'isi-penyimpanan' }, h('summary', {}, 'Isi penyimpanan dan batasnya'), daftarBaris([['Kendaraan', isi(s.kendaraan.size, BATAS.kendaraan)], ['Servis', isi(s.servis.size, BATAS.servis)], ['Baris jasa dan suku cadang', isi(banyakBaris(s.servis.values()), MAKS.baris)], ['Suku cadang di daftar', isi(s.suku.size, BATAS.suku)], ['Montir yang masih bekerja', isi([...s.montir.values()].filter((m) => !m.arsip).length, MAKS.montirAktif)]], 'rinci'))];
}
