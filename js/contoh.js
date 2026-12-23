// Data contoh. SEMUANYA KARANGAN. Dicatat lewat repo yang sama dengan data asli, dengan jam yang dimajukan.
import { createRepo } from './repo.js';
import { geser, hariDari } from './tanggal.js';
import { nilaiBaris, dibayar } from './uang.js';

export async function isiContoh(db, sekarang) {
  let jam = sekarang, n = 0;
  const id = () => `contoh-${(n += 1)}`;
  const repo = createRepo({ db, contoh: true, now: () => jam, newId: id });
  const ke = (hari, j, m = 0) => { const [y, b, d] = geser(hariDari(sekarang), hari).split('-').map(Number); jam = Math.min(new Date(y, b - 1, d, j, m).getTime(), sekarang); };
  const sv = async (i) => (await repo.muat()).servis.get(i);
  const jasa = (nama, harga, x = {}) => ({ id: id(), j: 'jasa', nama, harga: String(harga), potongan: '', montir: [], gHari: '', gKm: '', alasan: '', ...x });
  const barang = (nama, harga, x = {}) => ({ id: id(), j: 'suku', nama, jml: '1', satuan: 'pcs', harga: String(harga), potongan: '', asal: 'rak', suku: '', beli: '', gHari: '', gKm: '', alasan: '', ...x });
  const baru = (f) => repo.baru({ id: id(), cara: 'cepat', kendaraan: '', pelat: '', sebutan: '', jenis: 'motor', merek: '', tahun: '', catatanKendaraan: '', nama: '', wa: '', jangan: false, tgl: repo.hariIni(), km: '', kmAlasan: '', kmKet: '', keluhan: '', kondisi: '', janji: '', catatan: '', baris: [], potonganNota: '', bayar: '', caraBayar: '', serah: '', bekas: '', berikut: [], ulang: null, ...f });
  const ingat = (nama, bulan, km = '') => ({ id: id(), nama, cara: 'bulan', isi: String(bulan), km: String(km) });
  const jawab = async (i, nama, jawaban) => { const b = (await sv(i)).baris.find((x) => x.nama === nama); return repo.jawab(i, b.id, nilaiBaris(b), jawaban, 'wa'); };
  const keadaan = async (i, k) => repo.simpanKeadaan({ servis: i, keadaan: k, tgl: repo.hariIni(), lihat: (await sv(i)).keadaan });

  ke(-95, 8);
  await repo.simpanSetelan({ v: 0, nama: 'Bengkel Contoh', alamat: 'Jalan Karangan 1', telepon: '', awalan: 'BC-', urut: '0', montirTampil: false, gHari: '', gKm: '' });
  const [a, b] = [id(), id()];
  await repo.simpanMontir({ id: a, nama: 'Contoh Dedi', persen: '35' });
  await repo.simpanMontir({ id: b, nama: 'Contoh Eko', persen: '30' });
  const suku = async (nama, harga, beli, kini, satuan = 'pcs', min = '') => { const i = id(); await repo.simpanSuku({ id: i, nama, satuan, harga: String(harga), beli: String(beli), min, stok: 'ya', kini }); return { suku: i, beli: String(beli), satuan }; };
  const oli = await suku('Oli mesin 0,8 liter', 52000, 40000, '6', 'botol', '4');
  const kampas = await suku('Kampas rem depan', 65000, 42000, '3', 'set');
  const belt = await suku('V-belt matic', 180000, 135000, '2');

  // 1. ganti oli, pengingatnya sudah lewat
  await baru({ pelat: 'X 1001 AA', merek: 'Matic Contoh 110', tahun: '2021', nama: 'Contoh Rina', wa: '081200000001', km: '12000', baris: [jasa('Ganti oli', 20000, { montir: [a] }), barang('Oli mesin 0,8 liter', 52000, oli)], bayar: '72000', caraBayar: 'tunai', serah: 'ya', berikut: [ingat('Ganti oli', 3, 14000)] });
  // 2. ada saran yang ditunda
  ke(-40, 10);
  const c = await baru({ cara: 'titip', pelat: 'X 1002 BB', merek: 'Bebek Contoh 125', nama: 'Contoh Sari', wa: '081200000002', km: '23500', keluhan: 'Rem depan bunyi', baris: [jasa('Ganti kampas rem depan', 25000, { montir: [b] }), barang('Kampas rem depan', 65000, kampas), barang('Kampas rem belakang', 60000, { asal: 'beli', alasan: 'Sudah tipis' })] });
  await repo.buatPerkiraan(c.servis);
  jam = Math.min(jam + 3600000, sekarang);
  await jawab(c.servis, 'Ganti kampas rem depan', 'setuju');
  await jawab(c.servis, 'Kampas rem depan', 'setuju');
  await jawab(c.servis, 'Kampas rem belakang', 'tidak');
  await repo.terbitkan({ id: id(), servis: c.servis, tgl: repo.hariIni(), tahu: false, serah: true, bekas: 'tinggal', berikut: [ingat('Ganti oli', 2)] });
  await repo.bayar({ id: id(), servis: c.servis, jenis: 'masuk', nilai: '90000', cara: 'qris', tgl: repo.hariIni(), lihat: dibayar(await sv(c.servis)) });
  // 3. servis ulang yang masih dalam masa garansi
  ke(-5, 9);
  const d = await baru({ pelat: 'X 1003 CC', merek: 'Matic Contoh 150', tahun: '2020', nama: 'Contoh Tono', wa: '081200000003', km: '31200', baris: [jasa('Servis CVT', 75000, { montir: [a], gHari: '14' }), barang('V-belt matic', 180000, { ...belt, gHari: '30' })], bayar: '255000', caraBayar: 'transfer', serah: 'ya', bekas: 'pulang' });
  const lama = await sv(d.servis);
  ke(-1, 15);
  await baru({ cara: 'titip', kendaraan: lama.kendaraan, km: '31340', keluhan: 'Masih bergetar waktu jalan pelan', ulang: { servis: d.servis, baris: lama.baris[0].id }, baris: [jasa('Servis CVT', 0)] });
  // 4. selesai, belum diambil, uang muka sudah masuk
  ke(-2, 10);
  const e = await baru({ cara: 'titip', pelat: 'X 1004 DD', jenis: 'mobil', merek: 'Mobil Contoh 1.3', tahun: '2017', nama: 'Contoh Umar', wa: '081200000004', km: '88400', kondisi: 'Payung di bagasi', baris: [jasa('Servis rem empat roda', 250000, { montir: [a, b], gHari: '30' })], bayar: '100000', caraBayar: 'tunai' });
  jam = Math.min(jam + 5 * 3600000, sekarang);
  await repo.terbitkan({ id: id(), servis: e.servis, tgl: repo.hariIni(), tahu: false, serah: false, bekas: '', berikut: [ingat('Cek rem', 6, 98000)] });
  // 5. tambahan yang menunggu jawaban
  ke(0, 8);
  const g = await baru({ cara: 'titip', pelat: 'X 1005 EE', merek: 'Matic Contoh 125', nama: 'Contoh Vina', wa: '081200000005', km: '18900', keluhan: 'Tarikan berat, minta diservis', janji: repo.hariIni(), baris: [jasa('Servis CVT', 75000, { montir: [a] }), barang('V-belt matic', 180000, belt)] });
  await repo.buatPerkiraan(g.servis);
  await jawab(g.servis, 'Servis CVT', 'setuju');
  await jawab(g.servis, 'V-belt matic', 'setuju');
  await repo.simpanBaris({ servis: g.servis, ...barang('Roller', 85000, { asal: 'beli', alasan: 'Sudah aus, ketahuan setelah dibongkar' }) });
  await keadaan(g.servis, 'tunggu');
  // 6. belum berpelat, sedang dikerjakan
  const f = await baru({ cara: 'titip', sebutan: 'Motor contoh, belum berpelat', merek: 'Sport Contoh 150', nama: 'Contoh Wati', jangan: true, baris: [jasa('Pasang kaca film lampu', 40000)] });
  await keadaan(f.servis, 'kerja');
}
