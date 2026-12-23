// Service worker: simpan berkas aplikasi supaya bisa dibuka tanpa internet.
// Ambil dari simpanan dulu. Naikkan VERSI setiap kali berkas aplikasi berubah.
const VERSI = 'buku-bengkel-v1';
// Halaman disimpan sebagai './' (bukan index.html): Cloudflare Pages mengalihkan alamat index.html,
// dan jawaban yang dialihkan tidak boleh dipakai untuk membuka halaman.
const BERKAS = [
  './', 'css/style.css', 'manifest.webmanifest',
  'js/angka.js', 'js/antrean.js', 'js/app.js', 'js/cadangan.js', 'js/contoh.js', 'js/ctx.js', 'js/db.js', 'js/dok-dom.js', 'js/dok.js', 'js/dokumen.js', 'js/ekspor.js', 'js/form.js', 'js/galat.js', 'js/pelat.js', 'js/rahasia.js', 'js/repo.js', 'js/riwayat.js', 'js/skema.js', 'js/stok.js', 'js/tanggal.js', 'js/teks.js', 'js/uang.js', 'js/ui.js', 'js/view-baru.js', 'js/view-data.js', 'js/view-ingat.js', 'js/view-isian.js', 'js/view-kendaraan.js', 'js/view-montir.js', 'js/view-nota.js', 'js/view-servis.js', 'js/view-suku.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSI)
      .then((c) => c.addAll(BERKAS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('buku-bengkel-') && k !== VERSI).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSI)
      .then((c) => c.match(req, { ignoreSearch: true })
        .then((hit) => hit || fetch(req).catch(() => (req.mode === 'navigate' ? c.match('./') : Response.error()))))
  );
});
