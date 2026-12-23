// Stok suku cadang: catatan diputar ulang menurut waktu dimasukkan, bukan tanggal servisnya. Murni.
import { tulisJumlah } from './angka.js';

const TANDA = { awal: 1, masuk: 1, balik: 1, pakai: -1, rusak: -1 };
export const urutMasuk = (l) => l.sort((x, y) => x.at - y.at || (x.id < y.id ? -1 : 1));
// Tiap catatan dengan angka sesudahnya. Hitung rak mengganti angkanya; selisihnya disebut di situ.
export function jejakStok(l) {
  let n = 0;
  return urutMasuk([...l]).map((g) => {
    const dulu = n;
    n = g.jenis === 'hitung' ? g.jml : n + TANDA[g.jenis] * g.jml;
    return { g, dulu, kini: n, selisih: g.jenis === 'hitung' ? g.jml - dulu : 0 };
  });
}
export const angkaStok = (l) => jejakStok(l).at(-1)?.kini ?? 0;
// '' | 'minus' | 'min' (di batas minimum atau di bawahnya)
export const tandaStok = (suku, n) => (!suku.stok ? '' : n < 0 ? 'minus' : suku.min !== null && n <= suku.min ? 'min' : '');
export function kalimatStok(suku, n) {
  if (!suku.stok) return 'stok tidak dihitung';
  const satuan = suku.satuan ? ` ${suku.satuan}` : '';
  if (n < 0) return `catatan minus ${tulisJumlah(-n)}${satuan}, hitung rak`;
  return `${tulisJumlah(n)}${satuan}${tandaStok(suku, n) === 'min' ? `, batas minimum ${tulisJumlah(suku.min)}` : ''}`;
}
