# Top Donatur MawiSMP

## Pasang sekali

1. Deploy Worker terbaru dari repo mawi-stat. Worker membuat tabel D1 saat sinkronisasi resmi pertama. Kalau memakai Cloudflare Pages terpisah, jalankan schema.sql terbaru di D1.
2. Tunggu antrean API kosong, stop server, cadangkan folder MawiStat, lalu ganti plugins/MawiStat.jar dengan versi 0.3.6. Simpan config.yml lama dengan endpoint HTTPS yang berakhir /api/stats dan api-key yang sama.
3. Nyalakan server dan jalankan `mawistat sync` di console saat ada pemain online. Gunakan `mawidonate check NamaPlayer` untuk cek koneksi tanpa mencatat pembayaran.
4. Command hanya untuk console, OP atau admin tepercaya dengan permission `mawistat.donate`. Jangan bagikan api-key ke pemain atau taruh di website.

## Setelah pembayaran WhatsApp

Cocokkan uang yang benar-benar masuk di mutasi dengan pesanan, harga, potongan dan nama pembeli. Pesan WA bisa diedit pengirim. Pastikan satu ID pesanan hanya dipakai untuk satu pembayaran. Masukkan total akhir dalam rupiah bulat tanpa titik dari 1 sampai 999.999.999. Contoh berikut memakai ID fiktif.

```text
/mawidonate RabuSoore 160000 WA-1234567890ABCDEF
```

Ganti nama, nominal dan ID sesuai pesanan. Untuk gift, gunakan nama **pembeli**. Salin nama Bedrock lengkap termasuk awalan. Pemain boleh offline asal pernah tersinkron dan namanya unik. Bila nama pemain sama dengan nama subcommand, gunakan bentuk `/mawidonate add NamaPlayer 160000 ID`.

Satu checkout berisi beberapa produk cukup dicatat satu kali. Command ini hanya mencatat dukungan. Berikan item, rank dan bonus lewat prosedur biasa. Tidak ada pembayaran otomatis, impor transaksi lama atau pembacaan chat WhatsApp.

## Perintah admin

| Contoh | Fungsi |
| --- | --- |
| `/mawidonate check RabuSoore` | Cek total sepanjang waktu |
| `/mawidonate history RabuSoore 1` | Lima transaksi terakhir beserta jam WIB, ID dan admin. Ganti 1 dengan 2 untuk halaman berikutnya |
| `/mawidonate remove RabuSoore 50000 FIX-001` | Kurangi Rp50.000 dengan ID koreksi baru. Riwayat awal tetap tersimpan |
| `/mawidonate show RabuSoore` | Tampilkan nominal semua periode dan badge sesuai total setelah mendapat izin pemain |
| `/mawidonate hide RabuSoore` | Sembunyikan nominal semua periode dan gunakan badge Supporter |

Jika koneksi putus, cek history dan gunakan ID yang sama untuk mencoba ulang. ID yang sudah terpakai tidak dihitung dua kali. ID boleh dihilangkan untuk pencatatan manual, misalnya `/mawidonate RabuSoore 50000`. Dalam mode ini transaksi serupa dalam lima menit ditolak. Tetap gunakan ID unik untuk pembayaran WA.

## Tampilan

Lihat `/leaderboard#donors` dan tekan Perbarui setelah sekitar 30 detik. Bulan mengikuti waktu pencatatan WIB, termasuk koreksi. Total sepanjang waktu tidak bisa negatif. Posisi ditentukan oleh total positif, lalu urutan nama A–Z jika seri. Donasi tidak memengaruhi skor Overall. Nama, skin dan posisi tampil publik. Nominal tersembunyi secara default. Perubahan privasi juga mengikuti cache 30 detik.

Badge profil memakai total sepanjang waktu. Jika nominal ditampilkan, batasnya Rp20.000 Bronze Supporter, Rp100.000 Silver Sponsor, Rp250.000 Gold Patron, Rp500.000 Diamond Elite Supporter dan Rp1.000.000 Legend. Di bawah Rp20.000 mendapat Supporter.
