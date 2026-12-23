// Satu nota: isi yang dibekukan, cetak, teks siap kirim, dan pembatalan. Yang tercetak hanya dokumennya.
import { h, button, link, hint, actions, judul, section, kembali, field, teks, dialog } from './ui.js';
import { app, dalamDialog } from './ctx.js';
import { tidakAda } from './form.js';
import { susunNota } from './dokumen.js';
import { kePolos } from './dok.js';
import { dokDom, cetak } from './dok-dom.js';
import { dibayar } from './uang.js';
import { notaAktif } from './riwayat.js';
import { kirimTeks } from './view-servis.js';
import { PANJANG as P, setelan } from './skema.js';
import { rupiah } from './angka.js';

function tanyaBatal(n, uangnya) {
  const d = { alasan: '' };
  dialog(`Batalkan nota ${n.no}?`, h('div', {}, h('p', {}, `Nomor ${n.no} tidak dipakai lagi dan servisnya terbuka untuk dibetulkan.${uangnya ? ` Pembayaran ${rupiah(uangnya)} tetap tercatat.` : ''} Suku cadang TIDAK otomatis kembali ke rak.`), field('Alasannya', teks('alasan-batal', d, 'alasan', { maxlength: P.alasan }), 'Hanya untuk catatanmu, tidak ikut ke pelanggan.')),
    [['Batalkan nota', () => dalamDialog(async () => { await app.repo.batalNota(n.id, n.v, d.alasan); location.hash = `#/servis/${n.servis}`; }, `Nota ${n.no} dibatalkan. Servisnya terbuka lagi.`), 'btn--bahaya']], 'Tidak jadi');
}
export async function viewNota(s, id) {
  const n = s.nota.get(id);
  if (!n) return tidakAda('Nota', '#/');
  const sv = s.servis.get(n.servis);
  const isi = await app.repo.isiNota(id);
  const dok = susunNota(isi, { batal: n.batal, kini: { dibayar: dibayar(sv), serah: sv.serah }, hari: app.repo.hariIni(), contoh: app.contoh });
  const ganti = n.batal && notaAktif(s, sv.id);
  return [kembali('servisnya', `#/servis/${sv.id}`), judul(`Nota ${n.no}`),
    setelan(s).nama || app.contoh ? null : hint('Nama bengkel belum diisi, jadi tidak tertulis di nota. ', h('a', { href: '#/setelan', class: 'tautan' }, 'Isi di Pengaturan')),
    ganti ? actions(link(`Buka nota pengganti ${ganti.no}`, `#/nota/${ganti.id}`, 'btn--primary', { id: 'pengganti' })) : null,
    h('div', { class: 'nota-tata' }, dokDom(dok), h('div', { class: 'nota-aksi' },
      section('Cetak', actions(button('Cetak 58 mm', () => cetak('struk'), '', { id: 'cetak-58' }), button('Cetak A4', () => cetak('a4'), '', { id: 'cetak-a4' }))),
      section('Kirim', kirimTeks(kePolos(dok), { p: s.pemilik.get(n.pemilik), namaTeks: 'Nota' })),
      n.batal ? null : section('Salah nota?', hint('Nota yang sudah terbit tidak diubah. Batalkan, betulkan servisnya, lalu terbitkan lagi dengan nomor baru.'), actions(button('Batalkan nota', () => tanyaBatal(n, dibayar(sv)), 'btn--bahaya', { id: 'batal-nota' })))))];
}
