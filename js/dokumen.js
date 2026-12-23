// Yang boleh dilihat pelanggan: nota, pertanyaan persetujuan, pesan pengingat, dan kartu riwayat. Murni.
// Semua disusun dari untukPelanggan(), salinan yang tidak memuat harga beli, montir, komisi, stok, atau catatan sendiri,
// jadi rahasia bengkel tidak bisa ikut walau susunannya nanti diubah. Diikat di tests/bocor.test.js.
import { rupiah, tulisJumlah, tulisBulat, jumlahkan } from './angka.js';
import { tulisHari, geser } from './tanggal.js';
import { titik } from './teks.js';
import { BEKAS, JENIS_KENDARAAN } from './skema.js';
import { nilaiBaris, ikut, jawaban, totalBaris, totalKalauSetuju, belumDijawab, telusur, pakaiPerkiraan, dibayar, dulunya } from './uang.js';

const ambil = (r, kunci) => Object.fromEntries(kunci.map((k) => [k, r[k]]));
export const untukPelanggan = (sv) => ({
  ...ambil(sv, ['id', 'tgl', 'km', 'keadaan', 'serah', 'bekas', 'potongan', 'perkiraan', 'ditanya']),
  baris: sv.baris.map((b) => ({ ...ambil(b, ['id', 'j', 'nama', 'jml', 'satuan', 'harga', 'potongan', 'gHari', 'gKm', 'jawab', 'setuju', 'alasan']), bawa: b.asal === 'bawa' })),
  bayar: sv.bayar.map((x) => ambil(x, ['jenis', 'nilai'])),
  berikut: sv.berikut.map((x) => ambil(x, ['nama', 'tgl', 'km'])),
});
const CONTOH = 'DATA CONTOH, semuanya karangan.';
const tulisKm = (km) => (km === null ? 'tidak dicatat' : tulisBulat(km));
export const sebutKendaraan = (k) => [k.merek || JENIS_KENDARAAN[k.jenis], k.tahun].filter(Boolean).join(' ');
const panggil = (nama, bengkel) => `Halo${nama ? ` ${nama}` : ''}${bengkel ? `, dari ${bengkel}` : ''}.`;
const hitungan = (b) => (b.j === 'jasa' ? (b.potongan ? [`${rupiah(b.harga)} dikurangi potongan ${rupiah(b.potongan)}`] : [])
  : [`${tulisJumlah(b.jml)}${b.satuan ? ` ${b.satuan}` : ''} x ${rupiah(b.harga)}${b.potongan ? `, potongan ${rupiah(b.potongan)}` : ''}`]);
const syaratGaransi = (b) => [b.gHari === null ? '' : `${tulisBulat(b.gHari)} hari`, b.gKm === null ? '' : `${tulisBulat(b.gKm)} KM`].filter(Boolean).join(' atau ');
function kalimatGaransi(b, serah, km) {
  if (b.gHari === null && b.gKm === null) return '';
  if (!serah) return `Garansi ${syaratGaransi(b)} sejak diserahkan`;
  const batas = [b.gHari === null ? '' : tulisHari(geser(serah, b.gHari)), b.gKm === null ? '' : km === null ? 'bagian KM tidak bisa dihitung, KM tidak dicatat' : `KM ${tulisBulat(km + b.gKm)}`].filter(Boolean);
  return `Garansi ${syaratGaransi(b)}, sampai ${batas.join(' atau ')}${b.gHari !== null && b.gKm !== null && km !== null ? ', mana yang lebih dulu' : ''}`;
}
const tulisBerikut = (r) => `${r.nama}: ${[r.tgl ? tulisHari(r.tgl) : '', r.km === null ? '' : `di KM ${tulisBulat(r.km)}`].filter(Boolean).join(' atau ')}`;

// ---------- nota ----------
// Isi nota yang dibekukan. p: untukPelanggan(servis). namaMontir: Map baris -> [nama], hanya diisi kalau diaktifkan di pengaturan.
export function isiNota(p, { no, tgl, bengkel, k, pemilik, namaMontir = new Map() }) {
  const baris = p.baris.filter(ikut);
  const t = totalBaris(p.baris, p.potongan);
  const x = telusur(p);
  return {
    bengkel: ambil(bengkel, ['nama', 'alamat', 'telepon']), no, tgl, tglServis: p.tgl, pelat: k.pelat, kendaraan: k.pelat ? sebutKendaraan(k) : `${k.sebutan}, ${sebutKendaraan(k)}`, km: p.km, pemilik,
    baris: baris.map((b) => ({ ...ambil(b, ['j', 'nama', 'jml', 'satuan', 'harga', 'potongan', 'bawa', 'gHari', 'gKm']), montir: namaMontir.get(b.id) || [] })),
    jasa: t.jasa, suku: t.suku, potongan: p.potongan, total: t.total, dibayar: dibayar(p), serah: p.serah, bekas: p.bekas, berikut: p.berikut.map((r) => ({ ...r })),
    perkiraan: x && { awal: x.awal, tambahan: x.tambahan, beda: x.beda.filter((y) => y.awal !== y.kini || y.kini > 0) },
  };
}
// Nota tidak pernah menyatakan uangnya sudah dikembalikan: yang diketahui hanya masih ada kelebihannya atau tidak.
const bayarBaris = (total, masuk) => [['Sudah dibayar', rupiah(masuk)], masuk > total ? ['Belum dikembalikan ke pelanggan', rupiah(masuk - total)] : ['Sisa', rupiah(total - masuk)]];
// kini: { dibayar, serah } keadaan sekarang. Kalau sudah lain dari saat terbit, disebut terpisah; isi notanya sendiri tidak berubah.
export function susunNota(x, { batal = '', kini = null, hari = '', contoh = false } = {}) {
  const grup = (j, judul) => { const l = x.baris.filter((b) => b.j === j); return l.length ? [{ j: 'h2', t: judul }, { j: 'baris', l: l.map((b) => ({ nama: b.nama, nilai: b.bawa ? 'dibawa pelanggan' : rupiah(nilaiBaris(b)), ket: [...(b.bawa ? [`${tulisJumlah(b.jml)} ${b.satuan}`.trim()] : hitungan(b)), kalimatGaransi(b, x.serah, x.km), b.montir.length ? `Dikerjakan ${b.montir.join(', ')}` : ''].filter(Boolean) })) }] : []; };
  const dok = [
    ...(x.bengkel.nama ? [{ j: 'h1', t: x.bengkel.nama }] : []), ...(x.bengkel.alamat || x.bengkel.telepon ? [{ j: 'kecil', t: [x.bengkel.alamat, x.bengkel.telepon].filter(Boolean).join(', ') }] : []),
    ...(contoh ? [{ j: 'tegas', t: CONTOH }] : []),
    ...(batal ? [{ j: 'tegas', t: `BATAL. Nota ini dibatalkan ${tulisHari(batal)} dan tidak berlaku.` }] : []),
    { j: 'tegas', t: `Nota ${x.no}` }, ...(x.pelat ? [{ j: 'pelat', t: x.pelat }] : []),
    { j: 'dl', l: [['Tanggal nota', tulisHari(x.tgl)], ...(x.tglServis === x.tgl ? [] : [['Tanggal servis', tulisHari(x.tglServis)]]), ['Kendaraan', x.kendaraan], ['KM', tulisKm(x.km)], ...(x.pemilik ? [['Pelanggan', x.pemilik]] : []), ...(x.serah ? [['Diserahkan', tulisHari(x.serah)]] : [])] },
    ...grup('jasa', 'Jasa'), ...grup('suku', 'Suku cadang'),
    { j: 'h2', t: 'Jumlah' },
    { j: 'dl', l: [...(x.jasa && x.suku ? [['Jasa', rupiah(x.jasa)], ['Suku cadang', rupiah(x.suku)]] : []), ...(x.potongan ? [['Potongan nota', `-${rupiah(x.potongan)}`]] : []), ['Total', rupiah(x.total)]] },
    { j: 'dl', l: bayarBaris(x.total, x.dibayar) },
  ];
  if (x.perkiraan) {
    dok.push({ j: 'h2', t: 'Dari perkiraan awal' }, { j: 'dl', l: [['Perkiraan awal', rupiah(x.perkiraan.awal)], ['Tambahan yang disetujui', rupiah(x.perkiraan.tambahan)], ...(x.potongan ? [['Potongan nota', `-${rupiah(x.potongan)}`]] : []), ['Total akhir', rupiah(x.total)]] });
    if (x.perkiraan.beda.length) dok.push({ j: 'ul', l: x.perkiraan.beda.map((b) => `${b.nama}: ${rupiah(b.awal)} menjadi ${rupiah(b.kini)} (${b.ket})`) });
  }
  if (x.berikut.length) dok.push({ j: 'h2', t: 'Servis berikutnya' }, { j: 'ul', l: x.berikut.map(tulisBerikut) });
  dok.push({ j: 'kecil', t: `Suku cadang lama: ${BEKAS[x.bekas].toLowerCase()}.` });
  if (kini && !batal && (kini.dibayar !== x.dibayar || kini.serah !== x.serah)) {
    const g = kini.serah !== x.serah && kini.serah ? x.baris.map((b) => [b.nama, kalimatGaransi(b, kini.serah, x.km)]).filter(([, t]) => t) : [];
    dok.push({ j: 'h2', t: `Sesudah nota terbit, keadaan ${tulisHari(hari)}` }, { j: 'dl', l: [...(kini.dibayar !== x.dibayar ? bayarBaris(x.total, kini.dibayar) : []), ...(kini.serah !== x.serah ? [['Diserahkan', kini.serah ? tulisHari(kini.serah) : 'belum']] : [])] });
    if (g.length) dok.push({ j: 'ul', l: g.map(([a, b]) => `${a}: ${b}`) });
  }
  return dok;
}

// ---------- pertanyaan ke pelanggan ----------
export function teksTanya(p, { k, pemilik, bengkel }) {
  const l = pakaiPerkiraan(p) ? belumDijawab(p) : p.baris.filter((b) => jawaban(b) === 'belum' && nilaiBaris(b) > 0);
  if (!l.length) return '';
  const setuju = jumlahkan(p.baris.filter((b) => jawaban(b) === 'setuju'), nilaiBaris);
  return [
    panggil(pemilik, bengkel.nama), `Untuk ${k.pelat || k.sebutan} (${sebutKendaraan(k)}), mohon jawabannya:`, '',
    ...l.map((b, i) => `${i + 1}. ${b.nama}: ${rupiah(nilaiBaris(b))}${b.j === 'suku' && b.jml !== 1000 ? ` (${tulisJumlah(b.jml)}${b.satuan ? ` ${b.satuan}` : ''})` : ''}${b.setuju ? `, ${dulunya(b)}` : ''}${b.alasan ? `\n   Alasannya: ${titik(b.alasan)}` : ''}`), '',
    ...(setuju ? [`Yang sudah disetujui: ${rupiah(setuju)}.`] : []), `Total kalau semuanya disetujui: ${rupiah(totalKalauSetuju(p))}.`, 'Mohon dibalas "setuju" atau "tidak dulu" untuk tiap nomor. Terima kasih.',
  ].join('\n');
}

// ---------- pengingat ----------
export const teksIngat = (l, { k, pemilik, bengkel }) => [
  panggil(pemilik, bengkel.nama), `Menurut catatan servis ${k.pelat || k.sebutan} (${sebutKendaraan(k)}), berikutnya:`, '', ...l.map((r) => `- ${tulisBerikut(r)}`), '',
  'Silakan kabari kalau mau datang. Terima kasih.'].join('\n');

// ---------- kartu riwayat ----------
// Tanpa nama dan nomor pemilik mana pun. Kendaraan tanpa pelat tidak memakai nama sebutannya, karena bisa memuat nama orang.
export function susunKartu(k, daftar, { harga, tgl, bengkel, contoh = false }) {
  const p = daftar.map(untukPelanggan);
  return [
    { j: 'h1', t: 'Kartu riwayat servis' }, ...(contoh ? [{ j: 'tegas', t: CONTOH }] : []), { j: 'pelat', t: k.pelat || 'Belum berpelat' },
    { j: 'dl', l: [['Kendaraan', sebutKendaraan(k)], ...(k.pelatLama.length ? [['Pelat sebelumnya', k.pelatLama.map((x) => x.pelat).join(', ')]] : []), ['Dibuat', tulisHari(tgl)], ...(bengkel.nama ? [['Bengkel', bengkel.nama]] : [])] },
    { j: 'p', t: `Catatan dari bengkel ini saja: ${tulisBulat(p.length)} servis. Pekerjaan di tempat lain tidak tercatat di sini.` },
    ...p.flatMap((sv) => {
      const t = totalBaris(sv.baris, sv.potongan);
      return [{ j: 'h2', t: `${tulisHari(sv.tgl)}, KM ${tulisKm(sv.km)}` },
        { j: 'baris', l: sv.baris.filter(ikut).map((b) => ({ nama: `${b.nama}${b.j === 'suku' && b.jml !== 1000 ? ` (${tulisJumlah(b.jml)}${b.satuan ? ` ${b.satuan}` : ''})` : ''}`, nilai: harga ? rupiah(nilaiBaris(b)) : '', ket: b.bawa ? ['suku cadang dibawa pemilik'] : [] })) },
        ...(harga ? [{ j: 'dl', l: [...(sv.potongan ? [['Potongan nota', `-${rupiah(sv.potongan)}`]] : []), ['Total', rupiah(t.total)]] }] : [])];
    }),
  ];
}
// Nomor tujuan wa.me dari isian. '' = tidak diisi.
export const tautanWa = (wa, teks) => `https://wa.me/${wa}?text=${encodeURIComponent(teks)}`;
