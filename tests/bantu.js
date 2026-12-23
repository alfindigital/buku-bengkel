import assert from 'node:assert/strict';
import { memDb } from './memdb.js';
import { createRepo, capBaris, capInfo, capBerikut } from '../js/repo.js';
import { dibayar, nilaiBaris } from '../js/uang.js';
import { setelan } from '../js/skema.js';
import { saldoKomisi } from '../js/rahasia.js';
import { notaAktif, indeks } from '../js/riwayat.js';
import { angkaStok } from '../js/stok.js';

export const HARI = '2027-02-03';
export const jam = (hari, j = 9, m = 0) => { const [y, b, d] = hari.split('-').map(Number); return new Date(y, b - 1, d, j, m).getTime(); };
export const jasa = (nama, harga, x = {}) => ({ j: 'jasa', nama, harga: String(harga), potongan: '', montir: [], gHari: '', gKm: '', alasan: '', ...x });
export const barang = (nama, jml, harga, x = {}) => ({ j: 'suku', nama, jml: String(jml), satuan: '', harga: String(harga), potongan: '', asal: 'rak', suku: '', beli: '', daftar: false, gHari: '', gKm: '', alasan: '', ...x });
export const isianAwal = { cara: 'titip', kendaraan: '', pelat: '', sebutan: '', jenis: 'motor', merek: '', tahun: '', catatanKendaraan: '', nama: '', wa: '', jangan: false, km: '', kmAlasan: '', kmKet: '', keluhan: '', kondisi: '', janji: '', catatan: '', potonganNota: '', bayar: '', caraBayar: '', serah: '', bekas: '', berikut: [], ulang: null };

// Dunia uji: penyimpanan tiruan, jam yang bisa digeser, dan jalan pintas untuk tiap tindakan.
export function dunia(hari = HARI) {
  const db = memDb();
  let n = 0;
  const w = {
    db, t: jam(hari), contoh: false,
    ke(tgl, j = 9) { w.t = jam(tgl, j); },
    maju(menit) { w.t += menit * 60000; },
    id: () => `i${(n += 1)}`,
    s: () => w.repo.muat(),
    get hari() { return w.repo.hariIni(); },
    async get(store, id) { return (await w.s())[store].get(id); },
    isian: (f = {}) => ({ ...isianAwal, id: w.id(), tgl: w.hari, ...f, baris: (f.baris || []).map((b) => ({ id: w.id(), ...b })) }),
    async baru(f) { w.maju(1); return w.repo.baru(w.isian(f)); },
    // servis titipan, hasilnya tanda servis
    async titip(f = {}) { return (await w.baru({ pelat: 'B 1234 ABC', ...f })).servis; },
    async cepat(f = {}) { return w.baru({ pelat: 'B 1234 ABC', cara: 'cepat', ...f }); },
    async tambah(servis, b) { const id = w.id(); w.maju(1); await w.repo.simpanBaris({ servis, id, ...b }); return id; },
    async baris(servis, id) { return (await w.get('servis', servis)).baris.find((b) => b.id === id); },
    // mengubah satu baris lewat isian yang sama dengan layarnya
    async ubahBaris(servis, id, x) {
      const b = await w.baris(servis, id);
      const f = b.j === 'jasa' ? jasa(b.nama, b.harga, { montir: b.montir }) : barang(b.nama, String(b.jml / 1000).replace('.', ','), b.harga, { asal: b.asal, suku: b.suku, beli: b.beli ?? '', satuan: b.satuan });
      return w.repo.simpanBaris({ ...f, potongan: String(b.potongan), gHari: b.gHari ?? '', gKm: b.gKm ?? '', alasan: b.alasan, servis, id, v: capBaris(b), ...x });
    },
    async hapusBaris(servis, id, rak) { return w.repo.hapusBaris(servis, id, capBaris(await w.baris(servis, id)), rak); },
    async jawab(servis, id, jawaban, lewat = 'langsung') { return w.repo.jawab(servis, id, nilaiBaris(await w.baris(servis, id)), jawaban, lewat); },
    async keadaan(servis, keadaan, tgl = w.hari) { return w.repo.simpanKeadaan({ servis, keadaan, tgl, lihat: (await w.get('servis', servis)).keadaan }); },
    async bayar(servis, nilai, x = {}) { const id = w.id(); w.maju(1); await w.repo.bayar({ id, servis, jenis: 'masuk', nilai: String(nilai), cara: 'tunai', tgl: w.hari, lihat: dibayar(await w.get('servis', servis)), ...x }); return id; },
    async potongan(servis, nilai) { return w.repo.simpanPotongan(servis, (await w.get('servis', servis)).potongan, String(nilai)); },
    async terbit(servis, x = {}) { w.maju(1); return w.repo.terbitkan({ id: w.id(), servis, tgl: w.hari, tahu: false, serah: false, bekas: '', berikut: [], ...x }); },
    async batalNota(id, alasan = 'salah harga') { return w.repo.batalNota(id, (await w.get('nota', id)).v, alasan); },
    async nota(servis) { return notaAktif(await w.s(), servis); },
    async info(servis, x) { const sv = await w.get('servis', servis); return w.repo.simpanInfo({ ...sv, km: sv.km === null ? '' : String(sv.km), servis, v: capInfo(sv), ...x }); },
    async berikut(servis, l) { return w.repo.simpanBerikut({ servis, v: capBerikut(await w.get('servis', servis)), berikut: l.map((x) => ({ id: w.id(), cara: 'bulan', isi: '', km: '', ...x })) }); },
    async montir(nama, persen) { const id = w.id(); await w.repo.simpanMontir({ id, nama, persen: String(persen) }); return id; },
    async upah(montir, nilai, x = {}) { const id = w.id(); w.maju(1); await w.repo.bayarKomisi({ id, montir, nilai: String(nilai), tgl: w.hari, cara: 'tunai', ket: '', lihat: (await w.saldo(montir)).saldo, ...x }); return id; },
    async saldo(montir) { return saldoKomisi(await w.s()).get(montir); },
    async suku(nama, x = {}) { const id = w.id(); await w.repo.simpanSuku({ id, nama, satuan: 'pcs', harga: '50000', beli: '30000', min: '', stok: 'ya', kini: '10', ...x }); return id; },
    async gerak(suku, jenis, jml, x = {}) { const id = w.id(); w.maju(1); await w.repo.catatGerak({ id, suku, jenis, jml: String(jml), ket: '', ...x }); return id; },
    async stok(suku) { return angkaStok(indeks(await w.s()).gerak.get(suku) || []) / 1000; },
    async setelan(x) { const p = setelan(await w.s()); return w.repo.simpanSetelan({ ...p, urut: String(p.urut), gHari: p.gHari ?? '', gKm: p.gKm ?? '', ...x }); },
    async kendaraan(pelat) { return [...(await w.s()).kendaraan.values()].find((k) => k.pelat === pelat); },
    async gantiPelat(id, pelat) { return w.repo.gantiPelat({ id, v: (await w.get('kendaraan', id)).v, pelat }); },
    async gantiPemilik(id, nama, wa = '', jangan = false) { return w.repo.gantiPemilik({ id, v: (await w.get('kendaraan', id)).v, baru: w.id(), nama, wa, jangan }); },
  };
  w.lain = () => createRepo({ db, now: () => w.t, newId: w.id });
  w.repo = w.lain();
  return w;
}
// Ditolak dengan pesan yang tepat, dan tidak satu pun catatan berubah.
export async function tolakTetap(w, fn, pola) {
  const awal = w.db.snapshot();
  await assert.rejects(fn, pola);
  assert.equal(w.db.snapshot(), awal, `data ikut berubah padahal ditolak (${pola})`);
}
