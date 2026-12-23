// Potongan isian yang dipakai beberapa halaman: baris jasa, baris suku cadang, KM, garansi, dan servis berikutnya.
import { h, button, hint, field, teks, pilih, centang, actions } from './ui.js';
import { idBaru } from './ctx.js';
import { berdampingan, isian, uang, angka, tgl } from './form.js';
import { isiJumlah, isiRupiah, isiBulat, kosong, nilaiJumlah, rupiah, tulisBulat, isianJumlah, isianRupiah } from './angka.js';
import { samakan } from './teks.js';
import { hariBenar } from './tanggal.js';
import { PANJANG as P, MAKS, ASAL, ALASAN_KM, setelan } from './skema.js';
import { indeks, kmJanggal, isianTerakhir } from './riwayat.js';
import { angkaStok, kalimatStok } from './stok.js';

export const urutNama = (l) => l.sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
export const coba = (f, lain = null) => { try { return f(); } catch { return lain; } };

// ---------- baris ----------
export function barisAwal(s, j, x = {}) {
  const p = setelan(s);
  return { id: idBaru(), j, nama: '', jml: '1', satuan: '', harga: '', potongan: '', montir: [], asal: 'rak', suku: '', beli: '', daftar: false, otomatis: null, gHari: isianRupiah(p.gHari), gKm: isianRupiah(p.gKm), alasan: '', dari: null, ...x };
}
// Isian dari baris yang sudah tersimpan, untuk diubah.
export const isianBaris = (b) => ({ j: b.j, nama: b.nama, jml: isianJumlah(b.jml), satuan: b.satuan, harga: isianRupiah(b.harga), potongan: b.potongan ? isianRupiah(b.potongan) : '', montir: b.montir || [], asal: b.asal || 'rak', suku: b.suku || '', beli: isianRupiah(b.beli), daftar: false, otomatis: null, gHari: isianRupiah(b.gHari), gKm: isianRupiah(b.gKm), alasan: b.alasan });
// Nilai sementara sebuah isian, atau null kalau belum lengkap.
export const nilaiIsian = (x) => coba(() => {
  if (kosong(x.nama)) return null;
  if (x.j === 'suku' && x.asal === 'bawa') return 0;
  return nilaiJumlah(x.j === 'jasa' ? 1000 : isiJumlah(x.jml, ''), isiRupiah(x.harga, '')) - (kosong(x.potongan) ? 0 : isiRupiah(x.potongan, ''));
});

// Nama yang sudah pernah ditulis, untuk ditawarkan saat mengetik.
export function daftarNama(s) {
  const jasa = new Set(), ingat = new Set();
  for (const sv of [...s.servis.values()].slice(-600).reverse()) {
    for (const b of sv.baris) if (b.j === 'jasa' && jasa.size < 150) jasa.add(b.nama);
    for (const r of sv.berikut) if (ingat.size < 60) ingat.add(r.nama);
  }
  const dl = (id, l) => h('datalist', { id }, l.map((v) => h('option', { value: v })));
  return [dl('dl-jasa', [...jasa]), dl('dl-ingat', [...ingat]), dl('dl-suku', urutNama([...s.suku.values()].filter((x) => !x.arsip)).map((x) => x.nama))];
}

// Tiap montir satu pilihan, berurutan: rupiah ganjil jatuh ke yang pertama.
function pilihMontir(s, x, awalan, gambar) {
  const boleh = urutNama([...s.montir.values()].filter((m) => !m.arsip || x.montir.includes(m.id)));
  if (!boleh.length) return hint('Belum ada montir terdaftar, jadi komisinya tidak dihitung. Daftarkan di menu Lainnya kalau perlu.');
  const satu = (i) => {
    const d = { m: x.montir[i] || '' };
    const o = boleh.filter((m) => m.id === d.m || !x.montir.includes(m.id)).map((m) => [m.id, m.nama]);
    return field(i ? `Montir ${i + 1}` : 'Dikerjakan oleh', pilih(`${awalan}-m${i}`, d, 'm', [['', i ? '(tidak ada lagi)' : '(tidak dicatat)'], ...o], (v) => {
      x.montir = v ? [...x.montir.slice(0, i), v, ...x.montir.slice(i + 1)] : x.montir.filter((_, n) => n !== i);
      gambar();
    }));
  };
  const n = Math.min(x.montir.length + 1, MAKS.montirBaris, boleh.length);
  return berdampingan(Array.from({ length: n }, (_, i) => satu(i)));
}
const garansiIsian = (x, awalan) => berdampingan(isian('Garansi (hari)', `${awalan}-hari`, x, 'gHari', { inputmode: 'numeric', maxlength: '6' }), isian('Garansi (KM)', `${awalan}-gkm`, x, 'gKm', { inputmode: 'numeric', maxlength: '9' }));

// Satu baris jasa atau suku cadang. alasan: tampilkan isian alasan untuk pelanggan.
export function kotakBaris(s, x, awalan, gambar, { alasan = false } = {}) {
  const potongan = uang('Potongan baris (Rp)', `${awalan}-pot`, x, 'potongan', 'Ikut mengurangi dasar komisi montir.');
  const sebab = alasan ? isian('Alasannya, ditulis ke pelanggan saat ditanya', `${awalan}-alasan`, x, 'alasan', { maxlength: P.alasan }) : null;
  if (x.j === 'jasa') {
    return [berdampingan(isian('Nama jasa', `${awalan}-nama`, x, 'nama', { list: 'dl-jasa', maxlength: P.nama }), uang('Harga (Rp)', `${awalan}-harga`, x, 'harga')), pilihMontir(s, x, awalan, gambar), sebab,
      h('details', { id: `${awalan}-lagi`, open: !!(x.potongan || x.gHari || x.gKm) }, h('summary', {}, 'Potongan dan garansi'), potongan, garansiIsian(x, awalan))];
  }
  const nama = teks(`${awalan}-nama`, x, 'nama', { list: 'dl-suku', maxlength: P.nama });
  nama.addEventListener('input', () => {
    const y = [...s.suku.values()].find((z) => !z.arsip && samakan(z.nama) === samakan(x.nama));
    if ((y?.id || '') === x.suku) return;
    // yang diisikan dari daftar ikut berganti; yang diketik sendiri dibiarkan
    const isi = y ? { satuan: y.satuan, harga: isianRupiah(y.harga), beli: isianRupiah(y.beli) } : { satuan: '', harga: '', beli: '' };
    for (const k of Object.keys(isi)) if (kosong(x[k]) || x[k] === x.otomatis?.[k]) x[k] = isi[k];
    x.otomatis = y ? isi : null;
    x.suku = y?.id || '';
    if (y) x.daftar = false;
    gambar();
  });
  const terdaftar = x.suku && s.suku.get(x.suku);
  const ket = terdaftar ? `Dari daftar, ${terdaftar.stok ? `stok catatan ${kalimatStok(terdaftar, angkaStok(indeks(s).gerak.get(x.suku) || []))}` : 'stok tidak dihitung'}.` : x.suku ? 'Barang ini sudah tidak ada di daftar. Ketik lagi namanya.' : null;
  const bawa = x.asal === 'bawa';
  return [
    field('Nama suku cadang', nama, ket),
    berdampingan(angka('Jumlah', `${awalan}-jml`, x, 'jml'), isian('Satuan', `${awalan}-satuan`, x, 'satuan', { maxlength: P.satuan, placeholder: 'pcs, liter' }), bawa ? null : uang('Harga satuan (Rp)', `${awalan}-harga`, x, 'harga')),
    field('Asalnya', pilih(`${awalan}-asal`, x, 'asal', Object.entries(ASAL), () => gambar())), sebab,
    bawa ? hint('Harganya 0. Ongkos pasangnya ditulis sebagai baris jasa.') : null,
    x.suku || bawa ? null : centang(`${awalan}-daftar`, 'Masukkan ke daftar suku cadang', x, 'daftar'),
    h('details', { id: `${awalan}-lagi`, open: !!(x.potongan || x.gHari || x.gKm || (x.beli && !x.otomatis)) }, h('summary', {}, bawa ? 'Garansi' : 'Harga beli, potongan, garansi'),
      bawa ? null : berdampingan(uang('Harga beli satuan (Rp)', `${awalan}-beli`, x, 'beli', 'Hanya untuk bengkel. Kosong = laporan bertanda belum lengkap.'), potongan), garansiIsian(x, awalan)),
  ];
}

// Daftar isian berulang. satu(x, i, awalan) menggambar isinya; tambah: [[label, pembuat]].
export function berulang(l, { nama, kunci, gambar, satu, tambah, maks }) {
  return [l.map((x, i) => h('div', { class: 'satu', role: 'group', 'aria-label': `${nama(x)} ${i + 1}` },
    h('div', { class: 'satu-kepala' }, h('b', {}, `${nama(x)} ${i + 1}`), button('Hapus', () => { l.splice(i, 1); gambar(`tambah-${kunci}-0`); }, 'btn--small', { id: `hapus-${kunci}-${i}`, 'aria-label': `Hapus ${nama(x).toLowerCase()} ${i + 1}` })),
    satu(x, i, `${kunci}${i}`))),
  l.length >= maks ? hint(`Paling banyak ${maks}.`) : actions(tambah.map(([label, buat], n) => button(label, () => { l.push(buat()); gambar(`${kunci}${l.length - 1}-nama`); }, '', { id: `tambah-${kunci}-${n}` })))];
}

// ---------- KM ----------
// l: servis kendaraan itu. Alasan baru ditanyakan kalau angkanya tidak berurutan.
export function isianKm(d, l, at, id, gambar) {
  const cek = () => coba(() => (kosong(d.km) || !hariBenar(d.tgl) ? '' : kmJanggal(l, isiBulat(d.km, '', 0, MAKS.km), d.tgl, at, id)), '');
  const sebab = cek();
  const el = teks('km', d, 'km', { inputmode: 'numeric', maxlength: '10' });
  el.addEventListener('change', () => { if (cek() !== sebab) gambar(); });
  return [field('KM', el, 'Kosong = KM tidak dicatat.'), sebab ? h('div', { class: 'awas' }, h('p', {}, `${sebab} Betulkan angkanya, atau pilih alasannya.`),
    field('Alasannya', pilih('km-alasan', d, 'kmAlasan', Object.entries(ALASAN_KM), () => gambar())), d.kmAlasan ? isian(d.kmAlasan === 'lain' ? 'Keterangan' : 'Keterangan (opsional)', 'km-ket', d, 'kmKet', { maxlength: P.ket }) : null) : null];
}

// ---------- servis berikutnya ----------
export const berikutAwal = (x = {}) => ({ id: idBaru(), nama: '', cara: 'bulan', isi: '', km: '', ...x });
export const isianBerikut = (l) => l.map((r) => ({ id: r.id, nama: r.nama, cara: r.bulan ? 'bulan' : r.tgl ? 'tgl' : '', isi: r.bulan ? String(r.bulan) : r.tgl, km: isianRupiah(r.km) }));
export const daftarBerikut = (s, d, gambar) => berulang(d.berikut, {
  kunci: 'ingat', gambar, maks: MAKS.berikut, nama: () => 'Hal', tambah: [['Tambah hal yang diingatkan', () => berikutAwal()]],
  satu: (x, i, a) => {
    const nama = teks(`${a}-nama`, x, 'nama', { list: 'dl-ingat', maxlength: P.nama });
    nama.addEventListener('change', () => gambar());
    const lalu = kosong(x.isi) && kosong(x.km) ? isianTerakhir(s, x.nama) : null;
    const kmKini = coba(() => isiBulat(d.km, '', 0, MAKS.km));
    const kata = lalu && [lalu.bulan ? `${lalu.bulan} bulan` : '', lalu.km ? `${tulisBulat(lalu.km)} KM lagi` : ''].filter(Boolean).join(' atau ');
    return [field('Apa', nama), lalu ? actions(button(`Pakai isian terakhir: ${kata}`, () => { x.cara = lalu.bulan ? 'bulan' : ''; x.isi = lalu.bulan ? String(lalu.bulan) : ''; x.km = lalu.km && kmKini !== null ? isianRupiah(kmKini + lalu.km) : ''; gambar(`${a}-km`); }, 'btn--small', { id: `${a}-lalu` })) : null,
      berdampingan(field('Kapan', pilih(`${a}-cara`, x, 'cara', [['bulan', 'Sekian bulan lagi'], ['tgl', 'Pada tanggal'], ['', 'Hanya KM']], () => { x.isi = ''; gambar(); })),
        x.cara === 'bulan' ? isian('Berapa bulan', `${a}-isi`, x, 'isi', { inputmode: 'numeric', maxlength: '2' }) : x.cara === 'tgl' ? tgl('Tanggal', `${a}-isi`, x, 'isi') : null,
        isian('Atau di KM', `${a}-km`, x, 'km', { inputmode: 'numeric', maxlength: '10' }))];
  },
});
export const kalimatTotal = (l, potongan) => {
  const nilai = l.map(nilaiIsian);
  const kurang = nilai.filter((n) => n === null).length;
  const pot = kosong(potongan) ? 0 : coba(() => isiRupiah(potongan, ''), 0);
  return { total: nilai.reduce((a, n) => a + (n ?? 0), 0) - pot, kurang, teks: `${rupiah(nilai.reduce((a, n) => a + (n ?? 0), 0) - pot)}${kurang ? `, ${kurang} baris belum lengkap` : ''}` };
};
