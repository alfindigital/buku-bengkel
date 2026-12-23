// Pelat nomor: dirapikan, dibandingkan, dan dicari. Murni.
import { rapikan } from './teks.js';

const POLA = /^([A-Z]{1,2})(\d{1,4})([A-Z]{0,3})$/;
// Kunci pembanding: huruf dan angka saja, huruf besar.
export const kunciPelat = (s) => rapikan(s).normalize('NFKC').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');
// "b1234abc" menjadi "B 1234 ABC". Yang tidak mengikuti pola biasa dibiarkan seperti diketik.
export function rapikanPelat(s) {
  const m = POLA.exec(kunciPelat(s));
  return m ? m.slice(1).filter(Boolean).join(' ') : rapikan(s);
}
