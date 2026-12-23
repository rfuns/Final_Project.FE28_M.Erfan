# Food App — Sisi Pelanggan (general)

Website pemesanan makanan berbasis React + Vite, terhubung ke API `https://food-journal.do.dibimbing.id`.
Responsif (layout ponsel & desktop) dengan mode terang/gelap.

## Menjalankan

```powershell
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil produksi di folder dist/
npm run preview  # pratinjau hasil build
```

Konfigurasi API ada di `.env` (`VITE_BASE_URL`, `VITE_API_KEY`).

## Fitur

- Daftar, masuk, keluar (role otomatis `general`; akun admin melihat halaman "segera hadir")
- Katalog menu: pencarian, filter diskon, urutkan; harga diskon & harga coret
- Detail menu: bahan, rating & ulasan, beri ulasan, favorit
- Favorit, keranjang (pilih item, ubah jumlah, hapus), checkout dengan Virtual Account
- Pesanan: riwayat + filter status, detail tagihan, salin nomor VA, unggah bukti bayar, batalkan
- Profil: ubah data & foto, ganti tema

## Struktur

```
kode/
  lib/api.js            klien API (header apiKey + Bearer, retry saat server 502)
  lib/pricestrategy.js  format rupiah, harga efektif, parser ingredients
  lib/useFoodActions.js aksi like & tambah keranjang
  context/AppContext.jsx tema, toast, autentikasi + jumlah keranjang
  components/           Layout (navbar desktop + tab bar ponsel), komponen UI
  pages/                Login, Register, Home, FoodDetail, Favorites, Cart, Orders, OrderDetail, Profile
```

## Catatan perilaku backend

- Setelah setiap unggah gambar, server mengembalikan 502 selama ±12 detik. Klien API otomatis mencoba ulang hingga 25 detik.
- URL gambar hasil unggah (`api-bootcamp.do.dibimbing.id/images/...`) saat ini tidak dapat diakses. Pratinjau bukti pembayaran menampilkan gambar cadangan.
- Foto profil (halaman Daftar dan Profil, `kode/lib/image.js`): gambar dipotong persegi, diunggah ke `POST /upload-image` sesuai PRD, lalu URL-nya dicek. Jika URL tidak bisa ditampilkan, foto disimpan sebagai data URL JPEG 256 px (< 60 KB, karena batas body JSON server sekitar 100 KB). Begitu host gambar server berfungsi, URL dari server otomatis dipakai.
- `totalAmount` transaksi dihitung server dengan harga normal dan tanpa memperhitungkan jumlah. Halaman detail pesanan menampilkan subtotal item dan total tagihan dari server.
