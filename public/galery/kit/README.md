# Foto kit

Unggah foto isi kit ke folder ini. Di `config.js`, cari rank yang sesuai di `ranks` lalu ubah nilai `kit`. Contoh untuk satu foto Mawi

```js
kit: 'galery/kit/mawi.webp',
```

Untuk beberapa foto, tulis nama file sesuai urutan tampilan.

```js
kit: ['galery/kit/mawi-1.png', 'galery/kit/mawi-2.webp'],
```

Nama file harus sama persis, termasuk huruf besar dan kecil. Biarkan `kit: ''` kalau belum ada foto. Kolom `foto` tetap dipakai untuk gambar produk. Promo 30 hari otomatis memakai foto dari rank asal. Publikasikan perubahan beserta file gambarnya agar terlihat di situs.

## Detail armor dan tools

Di setiap rank, ubah `cooldownJam` untuk jeda klaim dan `gear` untuk bahan armor dan tools, pola trim, material trim, dan level enchant. Gunakan angka Romawi untuk level enchant. Rolex, Gucci, Mawi, dan Custom memakai profil `enchantMax` yang sama. Untuk mengubah satu rank saja, salin profilnya atau timpa satu nilai, misalnya `enchant: { ...enchantMax, sharpness: 'IV' }`. Enchant Unbreaking III dan Mending berlaku untuk keenam item dan ditulis satu kali di bagian Detail armor & tools.
