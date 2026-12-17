# mawi-stat

# MawiStat 0.1 • Uji coba MawiSMP

## Mulai dengan MySQL saja
1. Buat database khusus di Pterodactyl → Databases. Catat host, port, nama database lengkap, username dan password. Gunakan host yang ditampilkan panel. Jangan menebak localhost.
2. Pasang MawiStat.jar di plugins/ dan restart penuh. Paper perlu akses Maven Central untuk mengambil Connector/J 8.4.0 saat pertama kali dijalankan. Jika gagal, periksa log library. Build memakai API Paper 1.20.4 untuk fungsi Bukkit dasar. Belum diuji langsung di Leaf 26.2.
3. Edit plugins/MawiStat/config.yml di panel. Set mysql.enabled ke true dan isi lima kolom dari panel. Pisahkan host dan port. Bungkus password dengan petik tunggal YAML dan gandakan petik tunggal di dalam password. PREFERRED bisa turun ke koneksi tanpa TLS, gunakan jaringan privat atau VERIFY_IDENTITY dengan sertifikat tepercaya. Biarkan endpoint dan api-key kosong untuk mode MySQL saja. Restart.
4. Saat ada pemain online, jalankan dari console tanpa garis miring.
   ```
   mawistat check NamaPlayer
   mawistat sync
   mawistat status
   ```
   Tunggu beberapa detik lalu ulangi status. Target MySQL OK dan antrean 0. Tabel mawistat_players dibuat otomatis. Jika muncul 1045 cek kredensial dan izin host. Jika 08S01 cek alamat dan port.
5. Cocokkan dengan scoreboard. Bila null, cek lewat console dengan papi parse NamaPlayer diikuti token yang ada di config. Untuk Vault dan LuckPerms cek expansion PlaceholderAPI. Pastikan Vault memakai provider ekonomi yang benar. Kandidat token shards perlu diverifikasi dengan versi ExcellentEconomy di server. Jangan pakai short atau formatted. Spawners kosong sampai ada token angka untuk jumlah unit milik UUID termasuk stack. Cek dengan dua pemilik berbeda. Jangan gunakan total global atau sekadar jumlah blok.

## Opsional • API publik Cloudflare Pages
MySQL dan D1 menerima data secara terpisah dari plugin. Pages membaca D1 saja. Perubahan manual di MySQL tidak disalin. Mode ini memerlukan D1 meskipun MySQL aktif. Tidak perlu membuka port MySQL publik.
1. Masukkan hanya functions/, public/ dan schema.sql ke root repo GitHub. Jangan unggah config dari server. Jika desain sudah siap, ganti isi public/ dengan hasil build desain sendiri.
2. Buat D1 di Cloudflare. Jalankan isi schema.sql di Console D1. Hubungkan repo ke Pages melalui Git integration, preset None, tanpa build command, output public. Tambah binding D1 bernama DB di Settings → Bindings dan secret terenkripsi SYNC_KEY berupa nilai acak minimal 32 karakter dari password manager. Deploy ulang.
3. Isi endpoint di config plugin dengan https://DOMAIN-PAGES-LU/api/stats dan api-key dengan nilai SYNC_KEY. Restart lalu sync. Target HTTP 204. API GET bersifat publik termasuk nama, UUID dan statistik. Jangan masukkan secret ke frontend.
4. Cek /api/stats atau /api/stats?player=NamaPlayer atau /api/stats?by=kills&page=1. Pilihan by adalah overall, kills, deaths, kd, seconds, money, shards dan spawners. Per halaman 25 pemain. places menunjukkan posisi global. Gunakan textContent untuk menampilkan teks dari pemain.

## Batas versi uji
- Snapshot pemain online 30 detik setelah plugin aktif lalu tiap 5 menit. Quit masuk antrean sampai siklus berikutnya. Antrean hanya di RAM dan bisa hilang saat restart. Sync sebelum shutdown dan cek status. Belum ada import offline, skin, filter staff atau verifikasi status login LibreLogin. Uji dulu sebelum publikasi.
- Data kosong yang tidak terbaca mempertahankan nilai terakhir. Team kosong berupa string kosong menghapus nama sebelumnya. UUID mengikuti server, perubahan nama pada cracked dapat memisahkan profil.
- Skor sementara 0–10000 untuk minimal 5 jam dengan money dan shards valid. Posisi seri sama. Bobot kills 25, KD 20, money 20, shards 15 dan waktu 10 dinormalisasi dari 90. KD memakai pembagi minimal 1. Rank akun dan team hanya atribut. Belum ada mitigasi farming.
- Cache daftar D1 5 menit per lokasi Cloudflare. Ranking dihitung di tiap request. Pantau kuota D1 dan CPU Workers sebelum rilis publik. Belum diuji beban. Jalankan node test.mjs dengan Node 24 jika ingin mengulang tes SQLite lokal. Node tidak diperlukan untuk pemasangan plugin.

## Build ulang
Dari root proyek jalankan `bash plugin/build.sh` di Linux dengan Java 21, curl, zip, unzip dan sha256sum. Script mengambil compiler Eclipse dan dependensi Paper lalu memeriksa SHA-256 sebelum kompilasi. Hasilnya MawiStat.jar. File plugin/config.yml adalah template publik. Ubah hanya salinan di panel server.
