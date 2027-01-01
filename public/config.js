// Edit file ini untuk memperbarui toko. Semua harga dalam rupiah, tanpa titik.
// File bersifat publik. Jangan simpan kata sandi atau token di sini.
// Satu daftar harga untuk Baldwin, Nemesis dan Primus.
const hargaKeyReguler = {
  harga: 5000,
  paket: [[2,10000],[4,15000],[10,30000],[30,80000]]
};

// Detail kit per rank. Level enchant ditulis seperti di Minecraft.
const enchantCrocs = { protection: 'II', blast: 'II', feather: 'II', sharpness: 'II', efficiency: 'III' };
const enchantNike = { protection: 'IV', blast: 'III', feather: 'III', sharpness: 'IV', efficiency: 'IV' };
const enchantDior = { protection: 'III', blast: 'IV', feather: 'IV', sharpness: 'IV', efficiency: 'V' };
const enchantMax = { protection: 'IV', blast: 'IV', feather: 'IV', sharpness: 'V', efficiency: 'V' };

const STORE = {
  whatsapp: '628892910155',
  ip: 'mawi.my.id',
  // Upgrade permanen memakai selisih harga dan bonus.
  upgradeRank: true,
  // Profil & leaderboard MawiStat. Bisa juga URL HTTPS Pages terpisah.
  statsUrl: '/api/stats',
  // URL publik API MawiStat, misalnya https://stats.example.org/api/stats.
  // Kosong = minta admin memeriksa rank di WhatsApp sebelum pembayaran.
  // Isi prefixBedrock sesuai Floodgate, misalnya '.'. null = belum diketahui.
  rankCheck: {
    get url(){return STORE.statsUrl}, prefixBedrock: '.', tanpaRank: ['default','casio'],
    // Alias nama grup LuckPerms ke id rank. Contoh { vip: 'nike' }.
    grup: {}, usiaMaksimalMenit: 30
  },
  discord: 'https://discord.gg/YqySJJdHNE',
  channel: 'https://whatsapp.com/channel/0029Vb8rqxECxoAzdPUHIM1Q',
  vote: 'https://minecraft-mp.com/server/363944/vote/',
  logo: 'assets/frog.jpg',
  background: 'galery/background.webp',
  footerLogo: 'galery/png/MawiSMP.png',
  // Ganti salah satu dengan lokasi foto 16:9. Kosong = ilustrasi bawaan.
  covers: {
    ranks: 'galery/ranks.webp',
    shards: 'galery/shards.webp',
    keys: 'galery/keys.webp',
    miscellaneous: 'galery/background.webp',
    leaderboard: 'galery/leaderboard.webp'
  },

  // Potongan terbesar yang berlaku menang. Contoh Nike 30, ranks 20, semua 10 = 30%.
  // Angka 0 mematikan diskon. Tanggal kosong berarti tidak ada batas waktu.
  diskon: { semua: 0, ranks: 0, shards: 0, keys: 0, miscellaneous: 0, mulai: '', selesai: '' },

  // Flash sale terpisah dari diskon di atas. Harga final, tanpa diskon tambahan.
  event: {
    aktif: true, judul: 'CHRISTMAS SALE!',
    mulai: '2026-12-01T00:00:00+07:00', selesai: '2027-01-07T00:00:00+07:00',
    promo: [
      { id: 'gucci30', rank: 'gucci', hari: 30, harga: 50000, terjual: 0 },
      { id: 'mawi30', rank: 'mawi', hari: 30, harga: 60000, terjual: 0 }
    ]
  },

  // Isi terjual sesuai transaksi lunas. Produk dengan angka tertinggi dapat label.
  // Urutkan dari tier terendah. Commands dan fitur ditambahkan ke tier sebelumnya.
  // Limit, cooldown, dan bonus pembelian adalah total per rank.
  // Foto di bawah /Kit <nama rank>. Kosongkan kit jika belum ada foto.
  // Satu foto: kit: 'galery/kit/crocs.webp'
  // Beberapa foto: kit: ['galery/kit/mawi-1.webp', 'galery/kit/mawi-2.png']
  ranks: [
    { id: 'crocs', nama: 'Crocs', harga: 20000, diskon: 20, terjual: 0, warna: '#b8ff00',
      limit: { auction: 12, order: 12, sethome: 5 },
      commands: ['/craft','/ec','/hat'],
      fitur: ['Exclusive Prefix','Exclusive Nickname Color','Exclusive Armor Trim','Purchase Broadcast'],
      gear: { material: 'Diamond', trim: 'Coast', trimMaterial: 'Emerald', enchant: enchantCrocs },
      foto: 'galery/webp/Crocs.webp', kit: 'galery/kit/crocs.webp', cooldownJam: 72,
      bonusBeli: { shards: 2000, money: 500000, common: 2 } },
    { id: 'nike', nama: 'Nike', harga: 50000, diskon: 20, terjual: 0, warna: '#ffe600',
      limit: { auction: 16, order: 16, sethome: 8 },
      commands: ['/feed','/loom','/stonecutter'], fitur: [],
      gear: { material: 'Diamond', trim: 'Sentry', trimMaterial: 'Lapis', enchant: enchantNike },
      foto: 'galery/webp/Nike.webp', kit: 'galery/kit/nike.webp', cooldownJam: 72,
      bonusBeli: { shards: 5000, money: 1000000, common: 4, primus: 1 } },
    { id: 'dior', nama: 'Dior', harga: 70000, diskon: 20, terjual: 0, warna: '#ff77b8',
      limit: { auction: 20, order: 20, sethome: 12 },
      commands: ['/anvil','/grindstone'], fitur: [],
      gear: { material: 'Netherite', trim: 'Spire', trimMaterial: 'Amethyst', enchant: enchantDior },
      foto: 'galery/webp/Dior.webp', kit: 'galery/kit/dior.webp', cooldownJam: 72,
      bonusBeli: { shards: 7500, money: 1500000, common: 6, primus: 2, nemesis: 1 } },
    { id: 'rolex', nama: 'Rolex', harga: 100000, diskon: 20, terjual: 0, warna: '#00ff95',
      limit: { auction: 25, order: 25, sethome: 16 },
      commands: ['/smithingtable'], fitur: [],
      gear: { material: 'Netherite', trim: 'Rib', trimMaterial: 'Gold', enchant: enchantMax },
      foto: 'galery/webp/Rolex.webp', kit: 'galery/kit/rolex.webp', cooldownJam: 48,
      bonusBeli: { shards: 12000, money: 2000000, common: 8, primus: 3, nemesis: 2, baldwin: 1 } },
    { id: 'gucci', nama: 'Gucci', harga: 150000, diskon: 20, terjual: 0, warna: '#ff872a',
      limit: { auction: 35, order: 35, sethome: 20 },
      commands: ['/repair'], fitur: ['Akses Colored Chat','Exclusive Particles'],
      gear: { material: 'Netherite', trim: 'Ward', trimMaterial: 'Redstone', enchant: enchantMax },
      foto: 'galery/webp/Gucci.webp', kit: 'galery/kit/gucci.webp', cooldownJam: 48,
      bonusBeli: { shards: 20000, money: 3000000, common: 10, primus: 4, nemesis: 3, baldwin: 2, spawner: 1 } },
    { id: 'mawi', nama: 'Mawi', harga: 200000, diskon: 20, terjual: 0, warna: '#00d9ff',
      limit: { auction: 50, order: 50, sethome: 30 },
      commands: ['/repair all','/back'], fitur: ['Exclusive Join Message','Exclusive Join Sound','Priority Join'],
      gear: { material: 'Netherite', trim: 'Silence', trimMaterial: 'Amethyst', enchant: enchantMax },
      foto: 'galery/webp/Mawi.webp', kit: 'galery/kit/mawi.webp', cooldownJam: 48,
      bonusBeli: { shards: 30000, money: 5000000, common: 15, primus: 5, nemesis: 5, baldwin: 3, spawner: 2 } },
    { id: 'custom', nama: 'Custom', harga: 300000, diskon: 20, terjual: 0, warna: '#c998ff',
      unlimited: ['/home','/ah','/order'],
      commands: ['/itemrename','/itemlore'],
      fitur: ['Custom Prefix','Bisa masuk saat server dalam maintenance'],
      shardPerMenit: 20, semuaKit: true, cooldownJam: 48,
      gear: { material: 'Netherite', trim: 'Eye', trimMaterial: 'Gold', enchant: enchantMax },
      foto: 'galery/webp/Custom.webp', kit: 'galery/kit/custom.webp',
      bonusBeli: { shards: 30000, money: 7500000, common: 20, primus: 8, nemesis: 7, baldwin: 5, spawner: 3 } }
  ],

  shards: [
    { id: 's400', jumlah: 400, bonus: 0, harga: 5000, diskon: 0, terjual: 0, foto: 'galery/webp/Shards-400.webp' },
    { id: 's2500', jumlah: 2500, bonus: 0, harga: 25000, diskon: 0, terjual: 0, foto: 'galery/webp/Shards-2500.webp' },
    { id: 's25k', jumlah: 20000, bonus: 5000, harga: 100000, diskon: 0, terjual: 0, foto: 'galery/webp/Shards-25000.webp' },
    { id: 's80k', jumlah: 40000, bonus: 40000, harga: 200000, diskon: 0, terjual: 0, foto: 'galery/webp/Shards-80000.webp' }
  ],
  // Duplikat baris untuk crate baru. Gunakan id unik. Paket = [jumlah, harga total].
  // Bonus = [minimal jumlah, key gratis]. Hanya ambang tertinggi yang berlaku.
  // Contoh bonus: [[5,1],[10,3]]. Biarkan [] jika belum ada bonus.
  // Harga berlaku untuk satu kelipatan. Spawner dijual per 2 key.
  miscellaneous: [
    {id:'map-art', nama:'Map Art', harga:10000, icon:'map', warna:'#9dde70', meta:'1 Map Art', detail:'Kirim gambar yang kamu inginkan ke admin lewat WhatsApp.'},
    {id:'schematic', nama:'Small Schematic', harga:30000, icon:'plan', warna:'#79caff', meta:'1 schematic kecil', detail:'Diskusikan ukuran dan detail bangunan dengan admin sebelum membayar.'},
    {id:'pickaxe-3', nama:'Pickaxe 3×3', harga:15000, icon:'pick', warna:'#60efe4', meta:'Sampai akhir season'},
    {id:'pickaxe-5', nama:'Pickaxe 5×5', harga:30000, icon:'pick', warna:'#ba86ff', meta:'Sampai akhir season'},
    {id:'pickaxe-8', nama:'Pickaxe 8×8', harga:50000, icon:'pick', warna:'#ffd65e', meta:'Sampai akhir season'},
    {id:'skely', nama:'64 Skely Spawner', harga:30000, icon:'cage', warna:'#77ceff', meta:'64 Skeleton Spawner per paket'},
    {id:'donasi-admin', nama:'Donasi Admin', harga:1, nominal:true, icon:'heart', warna:'#ffca55', meta:'Dukung tim MawiSMP', detail:'Isi nominal sendiri. Donasi tercatat setelah pembayaran dikonfirmasi admin.'}
  ],

  keys: [
    { id: 'baldwin', nama: 'Baldwin', ...hargaKeyReguler, warna: '#75d9ff',
      diskon: 0, terjual: 0, foto: 'galery/webp/Key-8.webp', bonus: [] },
    { id: 'nemesis', nama: 'Nemesis', ...hargaKeyReguler, warna: '#f46168',
      diskon: 0, terjual: 0, foto: 'galery/webp/Key-1.webp', bonus: [] },
    { id: 'primus', nama: 'Primus', ...hargaKeyReguler, warna: '#ffba47',
      diskon: 0, terjual: 0, foto: 'galery/webp/Key-3.webp', bonus: [] },
    { id: 'spawner', nama: 'Spawner', kelipatan: 2, harga: 5000, paket: [], warna: '#bd91ff',
      diskon: 0, terjual: 0, foto: 'galery/webp/Key-6.webp', bonus: [] }
  ]
};
