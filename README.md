# MawiStat

**Versi 0.3.9** — [Panduan pemasangan toko, profil dan leaderboard MawiSMP](PASANG.md). Website ada di `public/`. Gunakan `/api/stats?view=smp&by=overall` untuk skor lima kategori dan `/api/stats?view=smp&search=nama` untuk pencarian. Worker membuat tabel saat sinkronisasi pertama. Untuk Pages, jalankan schema.sql terbaru saat memasang atau memperbarui API. Penjelasan di bawah tentang skor 0–10000 hanya berlaku untuk API lama tanpa view.

[![Build MawiStat](https://github.com/RashaRabu/mawi-stat/actions/workflows/build.yml/badge.svg)](https://github.com/RashaRabu/mawi-stat/actions/workflows/build.yml)

Plugin statistik **MawiSMP** untuk menyimpan data pemain ke MySQL dan menyediakan API profil serta leaderboard lewat Cloudflare Pages. Kamu bisa mulai dengan MySQL saja.

**[Unduh MawiStat.jar](https://github.com/RashaRabu/mawi-stat/raw/refs/heads/main/MawiStat.jar)** · [Source plugin](plugin/) · [Contoh konfigurasi](plugin/config.yml) · [API ranking](functions/api/stats.js)

> **Versi uji 0.3.9** dikompilasi dengan Paper API 1.20.4. Kompatibilitas dengan Leaf 26.2 dan MySQL panel masih perlu diuji di server.

## Orang Have

Tab `/leaderboard#donors` memakai grup utama LuckPerms yang terakhir tersinkron. Custom, Mawi, Gucci, Rolex, Dior, Nike dan Crocs dikelompokkan per rank dengan nama A–Z. API `/api/stats?view=smp&by=donors` mendukung pencarian `q`, filter `tier` dan halaman `page`.

### Deteksi rank Custom

Sejak versi 0.3.9, grup utama yang mewarisi `custom` secara langsung atau bertingkat otomatis masuk kategori Custom. Contohnya, jika `StarKnight` mewarisi `Royal` dan `Royal` mewarisi `custom`, kartu dan profil menampilkan nama StarKnight dengan warna Custom. MawiStat membaca grup LuckPerms dalam konteks global dan server. Izin pemain tetap sama.

Gunakan `rank: '%luckperms_primary_group_name%'` di config.yml. Plugin memeriksa grup saat server menyala, setiap interval sinkronisasi (bawaan 60 detik), dan ketika admin menjalankan `mawistat sync`. Setelah pengiriman berhasil, `mawistat status` menampilkan `Custom OK (n)`. Angka itu menghitung grup turunan. Untuk pemain online, periksa `custom=true` lewat `mawistat check NamaPlayer`. Cache web bisa memerlukan hingga 30 detik untuk diperbarui.

Sebelum sinkronisasi grup pertama berhasil, website tetap mengenali `mawilodon` dan `dominus`. Setelah itu daftar mengikuti LuckPerms, termasuk ketika parent dilepas. Perubahan parent berlaku juga untuk pemain offline dengan grup utama yang sudah tersimpan. Jika grup utama pemain berubah saat offline, namanya diperbarui ketika data pemain itu disinkronkan lagi.

## Top Donatur

Buka `/leaderboard#donors`. Mulai MawiStat 0.3.8, admin dapat memilih pemain melalui `plugins/MawiStat/config.yml`. Nama Top Donatur tampil di atas daftar rank Orang Have dan tidak memerlukan data transaksi.

1. Setelah antrean sinkronisasi kosong, stop server dan ganti JAR lama dengan `MawiStat.jar` 0.3.9. Pertahankan config dan folder data lama.
2. Tambahkan blok berikut di paling kiri file config.yml atau ubah entri yang sudah ada. Ganti contoh dengan nama lengkap di MawiStat, termasuk awalan Bedrock.

```yaml
top-donatur:
  - "NamaJava"
  - ".NamaBedrock"
  - "NamaKetiga"
```

3. Nyalakan server. Daftar dikirim secara terpisah melalui endpoint dan api-key yang sudah ada. Worker mandiri membuat tabel D1 otomatis. Jika memakai Pages, jalankan schema.sql terbaru.
4. Untuk mengganti urutan, simpan config lalu jalankan `/mawistat topdonatur` dengan permission `mawistat.admin` atau dari konsol tanpa garis miring pertama. Tekan Perbarui di website. Gunakan `top-donatur: []` untuk mengosongkan daftar. Jika entri tidak ada, daftar sebelumnya dipertahankan.

Urutan mengikuti file. Tiga profil pertama yang cocok muncul di podium. Nama yang belum tersinkron atau ambigu dilewati. Pemain boleh offline. Daftar dengan nama duplikat ditolak. Posisi dapat berubah ketika nama yang sebelumnya belum tersedia berhasil tersinkron. Nickname tampil di website publik. Hanya isi nama pemain Minecraft.

## Aktivitas dan riwayat

Worker membuat tabel baru pada sinkronisasi resmi berikutnya. Jika memakai Pages, jalankan kembali seluruh `schema.sql` tanpa menghapus tabel. Data kalender disimpan di D1. Plugin lama tetap bisa mengirim statistik dasar.

- Pasang JAR 0.3.9 untuk First Join, streak aktif dan rekor streak. Pertahankan config.yml dan folder data. First Join berasal dari data pemain Paper. Streak mulai dihitung saat versi ini dipasang, tersimpan di data pemain, bertambah ketika membunuh pemain lain dan kembali nol setiap mati. Keluar dari server tidak memutus streak. Scan tambahan masuk antrean sekitar lima detik setelah join.
- Daftar SMP menyertakan waktu sinkronisasi terbaru di `updated`. `me=NamaPlayer` menampilkan posisi, nilai dan target untuk data publik, termasuk di luar halaman pertama. Uji lokal dengan `node test.mjs`.

## Cek TPS di Leaf

Gunakan console Pterodactyl saat jumlah pemain dan aktivitas relatif stabil. Catat TPS serta MSPT sebelum dan selama scan. Satu tick di 20 TPS punya waktu 50 ms.

1. Jalankan `mawistat perf reset`, lalu `mawistat sync` sekali. Periksa `mawistat status` sampai scan 0.
2. Baca `mawistat perf`. Tiap baris berisi jumlah pengukuran, rata-rata, dan durasi terlama dalam milidetik. Baris scan tick mencakup waktu placeholder. Jangan menjumlahkannya lagi. Angka ini hanya mengukur kerja MawiStat di thread utama, bukan MSPT seluruh server.
3. Bandingkan dengan `mawistat pause` selama 30–60 detik. Jeda menghentikan pengambilan data, termasuk saat pemain keluar. Antrean lama tetap terkirim. Jalankan `mawistat resume` untuk memulai pemindaian lagi. Jeda berakhir saat restart.
4. Ulangi saat kondisi serupa. Jika tersedia, jalankan `spark profiler start --timeout 60` sebelum resume untuk melihat jalur panggilan plugin. Hindari perintah check selama pengukuran karena perintah admin itu membaca semua token langsung.

## Upgrade dari 0.1.0 atau 0.2.0

Jalankan `mawistat sync` dan tunggu antrean kosong. Matikan server, cadangkan folder plugin, ganti JAR lama dengan satu `MawiStat.jar`, lalu nyalakan server. Konfigurasi dan tabel lama tetap bisa dipakai. Untuk upgrade dari 0.2.0 tidak perlu mengubah Pages atau database. Kunci lama players-per-tick diabaikan.

Pada instalasi lama, ubah hanya `sync.interval-seconds` menjadi `60` dan restart server. Pengaturan bawaan baru tidak menimpa nilai tersimpan.

Bagian berikut opsional di `plugins/MawiStat/config.yml`. Jika tidak ada, plugin memakai nilai ini.

```yaml
sync:
  interval-seconds: 60
  placeholders-per-tick: 1
  playtime-only-seconds: 900
  retry-seconds: 60
```

- Pemindaian pertama dimulai setelah 30 detik. Pemindaian rutin dan manual membaca satu placeholder per tick secara default (rentang 1–5), maksimal satu pemain per tick. Interval minimum 30 detik. Untuk 40 pemain dengan empat token, satu putaran normal butuh 160 tick atau sekitar 8 detik di 20 TPS.
- Setelah 1 ms, pembacaan token berikutnya ditunda ke tick lain. Jika satu langkah memakan setidaknya 5 ms, pemindaian jeda empat tick. Panggilan plugin yang sedang berjalan tidak bisa dipotong.
- Saat keluar, plugin mengambil statistik vanilla dan menyertakan token yang sudah dibaca dalam pemindaian aktif. Data lain memakai nilai terakhir yang tersimpan. Saldo yang berubah setelah scan terakhir bisa tertunda sampai scan berikutnya saat pemain online. Pemain yang belum pernah dipindai bisa memiliki data kosong.
- Selama plugin aktif, sampel identik dilewati. Jika hanya playtime bertambah, tunggu 900 detik waktu bermain sejak sampel terakhir yang diantrekan. Keluar atau sync manual mengabaikan ambang playtime. Perubahan lain mengirim satu baris pemain lengkap.
- Satu koneksi HikariCP bisa dipakai ulang. MySQL dan API berjalan terpisah, maksimal 40 baris per batch. Coba ulang setelah minimal 10 detik sesuai pengaturan retry.
- Antrean per UUID disimpan di `mysql-queue.json` dan `api-queue.json` sebelum dikirim. Simpan file ini bersama data server dan jangan unggah ke GitHub. Jika memindahkan tujuan, kosongkan antrean dulu. Crash sebelum penulisan berikutnya (normalnya sekitar satu detik) bisa menghilangkan sampel terbaru.
- Cek `mawistat status` sampai scan dan antrean tujuan aktif bernilai 0. Jika muncul disk error, periksa kapasitas disk, izin folder dan file antrean.

## Pasang di Pterodactyl

1. Pastikan **PlaceholderAPI** aktif. Unggah `MawiStat.jar` ke folder `plugins/`, lalu restart server. Saat pertama dijalankan, server perlu akses Maven Central untuk mengambil HikariCP 5.1.0 dan MySQL Connector/J 8.4.0.
2. Di menu **Databases**, buat database khusus untuk MawiStat. Catat host, port, nama lengkap database, username, dan password.
3. Buka **Files → plugins → MawiStat → config.yml**. Ubah bagian `mysql` sesuai data panel. Pisahkan host dan port. Biarkan `endpoint` dan `api-key` kosong untuk mode MySQL saja.

```yaml
mysql:
  enabled: true
  host: 'HOST_DARI_PANEL'
  port: 3306  # sesuaikan dengan panel
  database: 'NAMA_DATABASE'
  user: 'USERNAME'
  password: 'PASSWORD'
  ssl-mode: 'PREFERRED'
```

> Simpan kredensial hanya di panel. Repo ini publik. Jika password mengandung tanda petik tunggal, tulis dua kali di dalam string YAML. Mode PREFERRED dapat memakai koneksi tanpa TLS. Gunakan jaringan privat atau VERIFY_IDENTITY dengan sertifikat tepercaya.

4. Restart server. Saat ada pemain online, jalankan perintah berikut di **Console**. Ganti `NamaPlayer` dengan nama pemain tersebut.

```text
mawistat check NamaPlayer
mawistat sync
mawistat status
```

Tunggu beberapa detik lalu ulangi `mawistat status`. **MySQL OK (0)** berarti penulisan berhasil dan antrean MySQL kosong. Plugin membuat tabel `mawistat_players` otomatis. Dalam mode MySQL saja, status API tetap “off”.

| Kendala | Yang perlu dicek |
| --- | --- |
| MySQL 1045 | Username, password, dan izin koneksi dari host server |
| SQLState 08S01 | Host, port, dan koneksi ke database |
| Statistik bernilai `null` | Uji token dengan `papi parse NamaPlayer %vault_eco_balance%`. Ganti token sesuai tabel berikut. |

## Sumber statistik

| Data | Sumber |
| --- | --- |
| Nama, UUID, kill, death, waktu bermain | Bukkit dan statistik vanilla. Waktu disimpan dalam detik. |
| Money | `%vault_eco_balance%` melalui expansion Vault. Pastikan provider aktif adalah PayCore. |
| Rank | `%luckperms_primary_group_name%` melalui expansion LuckPerms |
| Team | `%donutteams_name%` |
| Shards | `%excellenteconomy_balance_raw_shards%` perlu diverifikasi pada versi ExcellentEconomy yang terpasang. |
| Spawner | Nonaktif sampai tersedia token jumlah unit milik pemain, termasuk isi stack. |

Gunakan angka mentah untuk saldo. Format singkat seperti `1.2K` diabaikan agar pembulatan tampilan scoreboard tidak memengaruhi ranking.

## Hubungkan website ke Cloudflare Pages (opsional)
MySQL dan D1 menerima data secara terpisah dari plugin. Pages membaca D1 saja. Perubahan manual di MySQL tidak disalin. Mode ini memerlukan D1 meskipun MySQL aktif. Tidak perlu membuka port MySQL publik.
1. Gunakan repo ini dengan direktori output `public`. Jangan unggah config dari server.
2. Buat D1 di Cloudflare. Jalankan isi schema.sql di Console D1. Hubungkan repo ke Pages melalui Git integration, preset None, tanpa build command, output public. Tambah binding D1 bernama DB di Settings → Bindings dan secret terenkripsi SYNC_KEY berupa nilai acak minimal 32 karakter dari password manager. Deploy ulang.
3. Isi endpoint di config plugin dengan https://DOMAIN-PAGES-LU/api/stats dan api-key dengan nilai SYNC_KEY. Restart lalu sync. Target `API OK (0)` setelah HTTP 204. API GET bersifat publik termasuk nama, UUID dan statistik. Jangan masukkan secret ke frontend.
4. Cek /api/stats atau /api/stats?player=NamaPlayer atau /api/stats?by=kills&page=1. Pilihan by adalah overall, kills, deaths, kd, seconds, money, shards dan spawners. Per halaman 25 pemain. places menunjukkan posisi global. Gunakan textContent untuk menampilkan teks dari pemain.

## Cara kerja dan batas versi uji
- Belum ada import offline, filter staff atau verifikasi status login LibreLogin. Uji dulu sebelum publikasi.
- Data kosong yang tidak terbaca mempertahankan nilai terakhir. Team kosong berupa string kosong menghapus nama sebelumnya. UUID mengikuti server, perubahan nama pada cracked dapat memisahkan profil.
- Skor sementara 0–10000 untuk minimal 5 jam dengan money dan shards valid. Posisi seri sama. Bobot kills 25, KD 20, money 20, shards 15 dan waktu 10 dinormalisasi dari 90. KD memakai pembagi minimal 1. Rank akun dan team hanya atribut. Belum ada mitigasi farming.
- Setiap lokasi Cloudflare menyimpan profil, posisi dan urutan delapan kategori selama 30 detik. Sync atau kunjungan pertama setelah cache kedaluwarsa memicu perhitungan ulang. Batch lanjutan dapat terlihat pada jendela berikutnya. Pantau kuota D1 dan CPU Workers sebelum rilis publik. Belum diuji beban. Uji lokal dengan `node test.mjs` (Node 24) dan `bash tests/run.sh` setelah build. GitHub Actions juga menjalankan uji MySQL pada database sementara. Node tidak diperlukan untuk pemasangan plugin.

## Build ulang
Dari root proyek jalankan `bash plugin/build.sh` di Linux dengan Java 21, curl, zip, unzip dan sha256sum. Script mengambil compiler Eclipse dan dependensi Paper lalu memeriksa SHA-256 sebelum kompilasi. Hasilnya MawiStat.jar. File plugin/config.yml adalah template publik. Ubah hanya salinan di panel server.
