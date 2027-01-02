# MawiStat 0.3.9 untuk MawiSMP

[Deteksi rank Custom dari LuckPerms](README.md#deteksi-rank-custom) · [Panduan Top Donatur lewat config.yml](README.md#top-donatur)

## Cloudflare Workers untuk toko yang sudah online

Jika layar Cloudflare menampilkan **Deploy command**, gunakan Workers. Project API terpisah dari website toko. Langkah Pages di bawah hanya diperlukan jika ingin hosting toko dan API bersama.

1. Sambungkan repo `RashaRabu/mawi-stat`, branch `main`, nama project `mawi-stats`. Kosongkan Build command. Gunakan `npx wrangler deploy` di root repo. Matikan Preview builds supaya branch percobaan tidak memakai database produksi.
2. Wrangler 4 menghubungkan binding `DB` dengan D1 bernama `mawi-stats` atau membuatnya jika belum ada dan izin cukup. Kalau nama database lama berbeda, sesuaikan `database_name` sebelum deploy. Jika izin provisioning terbatas, periksa binding di dashboard dan tambahkan `database_id` ke entri D1 di wrangler.jsonc.
3. Pada Worker, buka Settings → Variables and Secrets. Tambah secret `SYNC_KEY` acak minimal 32 karakter dan variabel teks `STORE_ORIGIN` berisi origin HTTPS toko tanpa garis miring terakhir. Simpan dan deploy. Jangan taruh kunci dalam Git atau berkas frontend.
4. Buka alamat Worker. Status `database` dan `syncKeyConfigured` harus true. `tables` bisa false sampai sinkronisasi pertama. Worker membuat tabel yang belum ada saat menerima sinkronisasi dengan secret yang benar.
5. Lanjut ke bagian 2. Gunakan URL Worker diikuti `/api/stats` untuk endpoint plugin dan `statsUrl` di config.js repo toko. Tes `/api/stats?view=smp&by=overall` setelah sync. Status GET 503 sebelum ada tabel berarti Worker masih menunggu sync pertama.

## Alternatif Cloudflare Pages

Paket ini menyatukan toko, profil, dan leaderboard di Cloudflare Pages. Plugin mengirim data lewat HTTPS ke `/api/stats`. Website membaca data dari Cloudflare D1. MySQL opsional. Worker lama yang khusus cek rank tidak diperlukan.

## 1. Siapkan website dan database

1. Ekstrak ZIP di komputer. Gunakan isi folder `mawi-stat` sebagai root proyek. `public/` berisi website yang sudah siap, `functions/api/stats.js` menangani API. Folder `plugin/` berisi source Java.
2. Di Cloudflare, buat **D1 SQL Database** bernama `mawi-stats`. Buka Console database itu. Jalankan seluruh perintah dalam `schema.sql`. Tabel lama tetap dipertahankan.
3. Buat proyek **Pages** dari repo Git yang berisi isi paket ini. Pilih preset None, kosongkan build command, dan set direktori output ke `public`. Jika folder mawi-stat ada di dalam repo, atur root proyek ke folder itu. Upload drag-and-drop file statis di dashboard tidak menjalankan folder functions.
4. Di Settings proyek, tambahkan binding D1 bernama `DB` yang menunjuk ke `mawi-stats`. Buat secret terenkripsi `SYNC_KEY` dengan nilai acak minimal 32 karakter dari pengelola kata sandi. Deploy ulang. Jangan masukkan secret ke config.js, Git, atau chat.
5. Buka `https://DOMAIN-PAGES/api/stats?view=smp&by=overall`. Sebelum ada pemain, respons JSON berisi `players: []` itu normal. Jika muncul halaman HTML, cek root dan Functions. HTTP 503 berarti binding DB perlu dicek.

Alternatif tanpa Git setelah membuat proyek Pages dan binding yang sama, jalankan dari root paket dengan Wrangler yang sudah login.

```sh
npx wrangler pages deploy public --project-name NAMA-PROYEK
```

Jika toko ada di hosting terpisah, salin isi `public/` ke hosting toko. Di `config.js`, isi `statsUrl` dengan URL HTTPS lengkap yang berakhir di `/api/stats`. Di Pages isi variabel `STORE_ORIGIN` dengan origin toko, misalnya `https://shop.mawi.my.id` tanpa garis miring terakhir. Deploy ulang. Jika satu domain, biarkan `statsUrl: '/api/stats'`.

## 2. Pasang plugin di Pterodactyl

**Untuk First Join dan Kill Streak**, tunggu antrean API kosong, matikan server, cadangkan folder plugin dan ganti JAR lama dengan `plugins/MawiStat.jar` versi 0.3.9. Simpan config.yml yang lama. Nyalakan kembali lalu jalankan `mawistat sync` saat pemain online.

**Jika hanya mengatur interval di 0.3.3**, cukup ubah `interval-seconds` menjadi `60` di bagian `sync` dalam `plugins/MawiStat/config.yml`. Simpan lalu restart Minecraft saat aman. Versi 0.3.3 sudah mendukung pengaturan ini. Mengganti JAR saja tidak menimpa konfigurasi lama. Perintah `mawistat sync` memulai scan sekali tanpa membaca ulang konfigurasi. Biarkan endpoint, API key dan placeholder yang ada tetap sama.


1. Pastikan PlaceholderAPI dan DonutTeams aktif. Jika upgrading, kosongkan antrean lama dan backup folder plugin. Stop server. Upload **MawiStat.jar** ke folder `plugins/` Minecraft dan gunakan satu versi saja. Start server untuk membuat konfigurasi. Plugin dibangun memakai Paper API 1.20.4. Uji di versi server lu sebelum produksi.
2. Buka `plugins/MawiStat/config.yml` di panel. Ubah dua baris pertama. Ganti domain dengan alamat Pages dan isi api-key dengan nilai yang sama dengan SYNC_KEY.

```yaml
endpoint: 'https://DOMAIN-PAGES/api/stats'
api-key: 'ISI_DI_PANEL_SAJA'
```

3. Biarkan `mysql.enabled: false` jika hanya memakai Pages. Restart server. Minta satu pemain yang punya team untuk online. Dari Console jalankan satu per satu, ganti NamaPlayer dengan nickname lengkap.

```text
papi parse NamaPlayer %donutteams_name%
papi parse NamaPlayer %luckperms_primary_group_name%
papi parse NamaPlayer %vault_eco_balance%
papi parse NamaPlayer %excellenteconomy_balance_raw_shards%
mawistat check NamaPlayer
mawistat sync
mawistat status
```

4. Pastikan nama team sesuai. Kalau hasilnya persis `%donutteams_name%`, placeholder belum dikenali. Cek versi DonutTeams dan integrasi PlaceholderAPI lalu sesuaikan `team` di config.yml. Uji juga pemain tanpa team. String kosong membersihkan team lama. Teks umum seperti None, No Team, dan tanda minus disembunyikan di podium. Token yang gagal dibaca mempertahankan nilai terakhir.
5. Tunggu sampai status menunjukkan `API OK (0)` dan `scan 0`. HTTP 401 berarti secret tidak cocok. Cek `https://DOMAIN-PAGES/api/stats?view=smp&player=NamaPlayer`, lalu buka `/leaderboard.html` atau klik Leaderboard di toko. Cache API bisa tertinggal hingga 30 detik setelah sinkronisasi. Pemain lama perlu online setidaknya satu kali. Scan rutin tiap 60 detik secara bawaan. Waktu antrean, durasi scan dan TPS server juga memengaruhi jeda. Jika hanya playtime yang berubah, pembaruan bisa menunggu 15 menit.

## 3. Vote, Bedrock dan skin

- **Vote** dibiarkan kosong karena nama plugin belum diketahui. Jika pakai VotingPlugin, uji `papi parse NamaPlayer %VotingPlugin_Total_AllTime%` dan `papi parse NamaPlayer %VotingPlugin_Total_Monthly%`. Jika hasilnya angka mentah, isi `votes` dan `monthlyVotes` dengan placeholder masing-masing, restart dan sync. Total dan bulanan berbeda. Pilihan bulan memuat tiga bulan terakhir yang punya sampel. Bulan memakai WIB, sesuaikan waktu reset plugin vote. Data bulanan adalah nilai terakhir saat pemain terdeteksi, bukan riwayat yang diimpor.
- **Bedrock** terdeteksi melalui Floodgate API jika tersedia di backend. Jika tidak, isi `bedrock-prefix` dengan prefix sebenarnya di config.yml. Jika platform kosong, website mengenali UUID Floodgate dan memperkirakan Java untuk nama standar dengan UUID versi 3 atau 4. Untuk login tanpa mengetik prefix, isi `rankCheck.prefixBedrock` di public/config.js dengan prefix yang sama. Gunakan nickname lengkap sesuai server untuk tes awal.
- **Skin** MawiStat 0.3.3 membaca `%skinsrestorer_texture_id%` melalui PlaceholderAPI saat SkinsRestorer aktif di backend. Cek di console dengan `papi parse NamaPlayer %skinsrestorer_texture_id%` saat pemain online. Hasil normal berupa hash tekstur. Jika hasilnya kosong, Error, atau placeholder mentah, cek versi SkinsRestorer dan `papi list`. Jika placeholder tidak terbaca, MawiStat mencoba profil Paper. Jika kosong, pengirim API membaca skin tersimpan melalui PlayerStorage SkinsRestorer v15 di thread terpisah. Hanya ID tekstur dikirim, dan `mawistat check` menampilkan data sebelum langkah PlayerStorage.
- **Shards** MawiStat 0.3.3 otomatis mencoba `%excellenteconomy_balance_raw_shards%` saat konfigurasi memakai token bawaan lama. Jika versi plugin tidak mendukungnya, MawiStat juga membaca angka dengan pemisah ribuan dari `%excellenteconomy_balance_shards%`. Token kustom tetap dipakai sesuai konfigurasi.
- **Pembaruan dari 0.3.0 atau 0.3.1** Hentikan server, ganti JAR lama dengan satu `plugins/MawiStat.jar`, pertahankan config.yml dan mulai ulang. Jalankan `mawistat sync` saat pemain online. Cache statistik bisa tertinggal hingga 30 detik.
- **Tekstur cadangan** Ketika server tidak mengirim skin, halaman meminta `/api/stats?view=smp&skin=NamaPlayer` hanya untuk UUID Floodgate (XUID ke Geyser) atau UUID Java v4 (profil Mojang). Worker menyimpan hasil pencarian maksimal 30 menit dan kegagalan 2 menit. Browser memuat PNG dari textures.minecraft.net. Akun offline tidak dicocokkan berdasarkan nama saja. Jika skin tidak tersedia, avatar lokal memakai warna berdasarkan nickname. Website memakai model Slim atau Classic dari metadata Mojang dan Geyser bila tersedia. Untuk tekstur SkinsRestorer yang hanya punya hash, browser memeriksa area kosong pada kedua lengan skin 64×64. Skin 64×32 selalu memakai Classic.
- **Poin** dihitung di API sebelum dipotong ke Top 25. Kills, uang, shards, playtime, dan total vote masing-masing maksimal 20. Data kosong atau nol menyumbang 0. Selama vote belum aktif, maksimum 80. Peringkat yang sama mendapat poin sama, lalu nama mengurutkan tampilan. Top vote berisi maksimum 10 pemain.
- **Privasi** profil dan statistik bersifat publik. Tampilan `view=smp` tidak menyertakan UUID. Endpoint API lama tanpa view tetap tersedia termasuk UUID. Login toko menyimpan nickname dan edisi lokal, tidak memverifikasi kepemilikan. Pengecekan rank checkout dan upgrade berbayar tetap mengikuti konfigurasi toko, terpisah dari tampilan statistik. Jangan gunakan profil sebagai bukti pembayaran.

## 4. Source dan tes

Untuk memperbarui tampilan dalam paket ini edit file di `public/`. Jika mengembangkan dari dua repo berdampingan, jalankan `bash build-store.sh ../Mawi-store` untuk menyalin ulang website dari repo toko. Perintah itu mengganti file yang sama di public. Database MySQL lama tetap memakai kolom lama. Data tambahan platform, skin, dan vote pada paket ini dikirim ke D1.

```sh
node test.mjs
bash plugin/build.sh
bash tests/run.sh
```

Tes memakai Node 24 dan Java 21. Setelah membangun ulang JAR, perbarui checksum jika ingin membagikannya.

## Peringkat, profil dan upgrade toko

- Worker mandiri membuat tabel `rank_start` saat sinkronisasi sah pertama setelah rilis. Untuk Pages, jalankan kembali `schema.sql`. Plugin 0.3.3 tetap bisa dipakai. Panah menunjukkan perubahan peringkat pemain sejak sinkronisasi pertama hari itu (WIB). Posisi tetap, pemain baru dan vote bulanan tidak menampilkan panah.
- Pada `/api/stats?view=smp`, gunakan `by=teams` untuk total poin Overall anggota saat ini, atau `by=kd` untuk kill dibagi jumlah death (minimal pembagi 1). K/D ditampilkan terpisah dari lima kategori Overall. Badge mengikuti statistik terkini.
- Gunakan `q=nama` untuk mencari dalam seluruh kategori dan `page=2` untuk melanjutkan daftar. Satu halaman memuat 25 pemain atau team, khusus vote 10 pemain. Posisi dihitung sebelum pencarian. Akun Java offline-mode tetap masuk Overall meski skin kosong. Saat mencari, tambahkan `includeUnranked=1` agar profil dengan nilai kosong ikut terlihat dengan `position: null`. Profil ini tidak masuk podium.
- Toko menggunakan grup dari MawiStat untuk menghitung estimasi upgrade. Admin harus memastikan penerima, rank permanen, selisih harga dan riwayat bonus di server. API grup ini tidak mengirim masa berlaku.
- Lewat `/api/stats?view=rank&player=NamaPlayer`, toko membaca grup dari sinkronisasi terakhir di D1 tanpa cache leaderboard. Nama ganda mengembalikan HTTP 409. Pemain Bedrock menggunakan prefix server. Rank yang belum tersinkron di server tidak bisa terdeteksi. Data lebih dari 30 menit hanya untuk estimasi.

Podium Team memakai skin anggota dengan poin Overall tertinggi di tiap tim. Hasil seri mengikuti urutan nama di leaderboard Overall.
