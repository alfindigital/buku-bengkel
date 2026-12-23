# Buku Bengkel

Buku servis untuk bengkel motor atau mobil kecil: riwayat per pelat nomor, perkiraan biaya yang disetujui pelanggan, nota, suku cadang, komisi montir, dan daftar yang waktunya diingatkan. Satu perangkat, tanpa server, tanpa akun, tanpa AI.

**Coba langsung:** https://buku-bengkel.toolsbisnis.tech

Tiga pertanyaan yang dijawab:

- Motor ini terakhir diapakan, kapan, di KM berapa?
- Kenapa tagihannya jadi segini?
- Siapa yang sudah waktunya servis lagi?

Aplikasi ini **hanya mencatat dan menghitung**. Ia tidak mendiagnosis, tidak menyarankan jadwal servis atau harga, dan tidak menilai kondisi kendaraan.

## Cara memakai

Ketik sebagian pelat di halaman pertama. Kalau sudah pernah datang, riwayatnya langsung terlihat. Kalau belum, tekan "Servis baru".

- **Servis cepat**: pelat, KM, jasa, suku cadang, bayar, dan nota dalam satu layar.
- **Titip dulu**: kendaraan masuk daftar servis. Jadikan isinya perkiraan awal, kirim pertanyaannya, lalu catat jawabannya per baris.
- **Catat servis lama**: untuk memindahkan catatan lama. Tanpa nota dan tidak masuk laporan.

## Aturan hitungnya

| Hal | Aturan |
|---|---|
| Uang | Rupiah bulat. Nilai suku cadang dibulatkan setengah ke atas |
| Persetujuan | Pekerjaan atau barangnya diganti, atau nilainya naik melebihi yang disetujui: pelanggan perlu ditanya lagi. Turun atau sama: tetap setuju. Servis tanpa perkiraan awal dan tanpa pertanyaan atau jawaban yang dicatat tidak menagih persetujuan |
| Tidak dulu | Tidak masuk nota, menjadi saran di servis berikutnya sampai dikerjakan atau ditutup |
| Potongan baris | Mengurangi dasar komisi montir |
| Potongan nota | Ditanggung bengkel, tidak mengurangi komisi |
| Komisi | Hanya dari jasa. Beberapa montir dibagi rata, rupiah ganjil ke yang pertama, komisi dibulatkan ke bawah. Persen dikunci saat nota terbit |
| Garansi | Dihitung dari tanggal diserahkan. 7 hari dari 3 Feb berarti terakhir 10 Feb |
| Bulan | 31 Jan ditambah 1 bulan menjadi akhir Februari |
| Stok | Diputar menurut waktu dimasukkan, bukan tanggal servis. Boleh minus sampai rak dihitung |
| Salah nota | Dibatalkan dengan alasan, nomornya tidak dipakai lagi. Suku cadang tidak otomatis kembali ke rak |
| Tanggal mundur | Nota dan pembayaran boleh bertanggal hari yang sudah lewat, dan laporan hari itu ikut berubah |
| Salah catat uang | Hari yang sama dihapus. Sesudahnya dibuat catatan pembetulan, supaya laporan hari lama tetap |

Harga beli, untung, komisi, stok, dan catatan sendiri tidak pernah ikut ke nota, pertanyaan, pengingat, atau kartu riwayat. Nama montir hanya ikut kalau dinyalakan di pengaturan.

## Datamu

- Disimpan di browser ini saja (IndexedDB). Tidak ada permintaan ke server lain. WhatsApp baru terbuka saat tombolnya kamu tekan.
- Berkas cadangan berbentuk JSON dan **tidak dikunci sandi**. Isinya memuat nama dan nomor pelanggan, harga beli, dan komisi.
- Menghapus data situs atau memakai mode samaran menghilangkan catatan. Unduh cadangan secara rutin.
- Memulihkan cadangan mengganti semua catatan di perangkat itu, tidak menggabungkan. Catatan yang rusak dipisah dan disebut jumlahnya.
- Data satu pemilik bisa dihapus: nama dan nomornya menjadi "dihapus". Yang kamu ketik sendiri di keluhan atau catatan, dan berkas cadangan lama, tidak ikut terhapus.

| Batas | Jumlah |
|---|---|
| Kendaraan | 5.000 |
| Servis | 20.000 |
| Baris jasa dan suku cadang | 100.000 |
| Suku cadang di daftar | 2.000 |
| Montir yang masih bekerja | 30 |

Aplikasi memberi tahu mulai 90 persen.

## Keterbatasan

- Aplikasi tidak tahu KM kendaraan sekarang, dan tidak mengecek QRIS atau transfer.
- Pengingat tidak dikirim otomatis. Kamu yang membuka daftarnya dan mengirim satu per satu.
- Laporan belum menghitung sewa, listrik, dan gaji. Untuk absen dan gaji ada [Gaji dan Shift](https://gaji-shift.pages.dev).
- Cetak 58 mm memakai dialog cetak browser: pilih kertas 58 mm di situ. Printer Bluetooth langsung belum didukung.
- Data tidak disamakan antar perangkat.

## Menjalankan sendiri

Perlu Node 22 atau lebih baru. Tanpa dependensi dan tanpa build.

```
npm start   # http://localhost:8181
npm test    # semua tes, dua zona waktu
```

Untuk di-host, unggah berkas statisnya (`index.html`, `css/`, `js/`, `icons/`, `sw.js`, `manifest.webmanifest`, `_headers`). Setiap kali berkas aplikasi berubah, naikkan `VERSI` di `sw.js`.

## Lisensi

MIT
