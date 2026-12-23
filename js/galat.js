// Galat: isian yang ditolak dibedakan dari kegagalan penyimpanan. Murni.
// ke: jalan keluarnya, [label, alamat halaman], supaya layar yang menolak bisa langsung menampilkan tombolnya.
export class Ditolak extends Error { ke = null; }
export const tolak = (pesan, ke = null) => { const err = new Ditolak(pesan); err.ke = ke; throw err; };
// Tanda formulir sama tetapi isinya beda (tab digandakan): ditolak, lalu formulir diberi tanda baru.
export class Kembar extends Ditolak { kembar = true; }
export const GAGAL_SIMPAN = 'GAGAL DISIMPAN. Penyimpanan browser mungkin penuh atau diblokir. Langkah terakhir TIDAK masuk, isianmu tetap ada. Kosongkan ruang, unduh cadangan, lalu coba lagi.';
export const GALAT_LAIN = 'Ada galat di aplikasi, langkah terakhir mungkin tidak masuk. Muat ulang halaman, periksa datanya, lalu coba lagi. Jangan hapus data situs.';
// Nama galat yang datang dari IndexedDB atau penyimpanan browser.
const PENYIMPANAN = ['QuotaExceededError', 'AbortError', 'UnknownError', 'InvalidStateError', 'TransactionInactiveError', 'ReadOnlyError', 'DataCloneError', 'ConstraintError', 'NotFoundError', 'SecurityError', 'VersionError'];
export function jelaskan(err) {
  if (err instanceof Ditolak) return err.message;
  // tiruan penyimpanan di tes memakai Error biasa yang namanya ditulis di pesannya
  return PENYIMPANAN.some((n) => err?.name === n || String(err?.message).startsWith(n)) ? GAGAL_SIMPAN : GALAT_LAIN;
}
