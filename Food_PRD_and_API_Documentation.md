# Product Requirements Document (PRD) & Dokumentasi API: Food App

Dokumen ini terbagi menjadi dua bagian utama:
1. **Bagian 1: Ringkasan Eksekutif & Alur Bisnis** — Ditujukan bagi *stakeholder*, tim produk, dan pembaca non-teknis untuk memahami gambaran besar sistem, peran pengguna, serta proses bisnis dari hulu ke hilir.
2. **Bagian 2: Dokumentasi Teknis API** — Ditujukan bagi tim *Frontend* dan *Backend Developer* sebagai panduan integrasi teknis berdasarkan spesifikasi *Postman Collection*.

---

## Bagian 1: Ringkasan Eksekutif & Alur Bisnis (Non-Teknis)

### 1.1 Gambaran Umum Produk
**Food App** adalah platform pemesanan makanan berbasis digital yang menghubungkan penyedia makanan (Admin/Resto) dengan pelanggan (General User). Platform ini memungkinkan pelanggan untuk menjelajahi katalog menu, menyimpan menu favorit, memberikan ulasan, mengelola keranjang belanja, melakukan pemesanan (*checkout*), hingga mengunggah bukti pembayaran secara mandiri.

### 1.2 Peran Pengguna (User Roles)
Sistem membagi hak akses menjadi dua peran utama:

| Peran | Deskripsi & Tanggung Jawab Utama |
| :--- | :--- |
| **Pelanggan (`general`)** | Pengguna akhir yang dapat mendaftar, melihat katalog menu, menyukai menu (*wishlist*), memberikan rating & ulasan, mengelola keranjang belanja, membuat transaksi, mengunggah bukti transfer, atau membatalkan pesanan yang belum dibayar. |
| **Administrator (`admin`)** | Pengelola platform yang memiliki akses penuh untuk menambah/mengubah/menghapus menu makanan, mengelola daftar pengguna (termasuk mengubah peran pengguna), memantau seluruh transaksi, serta memverifikasi status pembayaran (`success` atau `failed`). |

### 1.3 Alur Bisnis Utama (End-to-End Business Flow)

```text
[1. Registrasi & Login] 
        │
        ▼
[2. Eksplorasi Menu] ──► (Opsional: Like / Favoritkan Menu)
        │
        ▼
[3. Tambah ke Keranjang (Cart)] ──► (Atur Jumlah / Hapus Item)
        │
        ▼
[4. Checkout & Pilih Metode Pembayaran (Virtual Account)]
        │
        ▼
[5. Transaksi Terbuat (Status: Pending)]
        │
        ├──► Pelanggan Membatalkan ──► [Status: Cancelled]
        │
        ▼
[6. Pelanggan Upload Bukti Pembayaran (Transfer)]
        │
        ▼
[7. Admin Memverifikasi Pembayaran]
        │
        ├──► Valid ──────► [Status: Success] ──► Pelanggan Memberi Rating & Ulasan
        └──► Tidak Valid ► [Status: Failed]
```

#### Penjelasan Tahapan Bisnis:
1. **Manajemen Akun:** Pengguna baru wajib mendaftar dengan menyertakan informasi dasar (nama, email, nomor telepon, dan foto profil). Setelah masuk (*login*), pengguna mendapatkan sesi akses terenkripsi.
2. **Katalog & Interaksi Sosial:** Pelanggan dapat melihat seluruh daftar makanan beserta rincian harga normal, harga diskon, dan komposisi bahan (*ingredients*). Pelanggan juga dapat menyukai (*like*) menu agar tersimpan di daftar favorit pribadi.
3. **Keranjang Belanja (*Cart*):** Pelanggan dapat memasukkan satu atau beberapa menu ke dalam keranjang, mengubah kuantitas porsi, atau menghapus item sebelum memutuskan untuk membayar.
4. **Proses Pemesanan (*Checkout*):** Pelanggan memilih item dari keranjang beserta metode pembayaran yang tersedia (misalnya Virtual Account BCA, Mandiri, BRI). Sistem akan mengonversi item keranjang menjadi tagihan (*Invoice*) dengan status awal **Pending**.
5. **Pembayaran & Verifikasi:**
   * Pelanggan melakukan transfer sesuai nominal tagihan, lalu mengunggah foto bukti pembayaran.
   * Admin memeriksa bukti pembayaran melalui *dashboard* transaksi dan mengubah status pesanan menjadi **Success** (berhasil) atau **Failed** (gagal/ditolak).
   * Selama transaksi belum diproses, pelanggan juga memiliki opsi untuk membatalkan pesanan (**Cancel**).
6. **Ulasan Pasca-Transaksi:** Pelanggan dapat memberikan skor bintang (`1–5`) dan ulasan teks pada menu makanan sebagai referensi bagi pelanggan lainnya.

---

## Bagian 2: Dokumentasi Teknis API (Developer Guide)

### 2.1 Konfigurasi Dasar & Autentikasi

* **Base URL (Local):** `http://localhost:4000`
* **Base URL (Production):** `https://api-bootcamp.do.dibimbing.id`
* **Format Data:** `application/json` (kecuali *endpoint* unggah gambar menggunakan `multipart/form-data`).

#### Header Wajib (Global Headers)
Hampir seluruh *endpoint* membutuhkan *header* berikut:
```http
apiKey: <API_KEY>
Authorization: Bearer <JWT_TOKEN>
```
*(Catatan: Endpoint `Register`, `Login`, `Get Rating by Food Id`, dan `Get Payment Methods` hanya memerlukan `apiKey` tanpa `Authorization`).*

---

### 2.2 Modul 1: Authentication

#### 1. Register User
Mendaftarkan pengguna baru ke dalam sistem.
* **Endpoint:** `POST /api/v1/register`
* **Auth:** `apiKey`
* **Request Body (JSON):**
```json
{
  "name": "Miftah Farhan",
  "email": "miftahfarhan@gmail.com",
  "password": "qwerty123",
  "passwordRepeat": "qwerty123",
  "role": "admin",
  "profilePictureUrl": "https://example.com/avatar.jpg",
  "phoneNumber": "08976041232"
}
```
*(Nilai `role` yang valid: `"admin"` atau `"general"`).*

#### 2. Login User
Masuk ke sistem untuk mendapatkan `JWT_TOKEN`.
* **Endpoint:** `POST /api/v1/login`
* **Auth:** `apiKey`
* **Request Body (JSON):**
```json
{
  "email": "miftahfarhan@gmail.com",
  "password": "qwerty123"
}
```

#### 3. Logout User
Mengakhiri sesi pengguna yang sedang login.
* **Endpoint:** `GET /api/v1/logout`
* **Auth:** `apiKey` + `Bearer Token`

---

### 2.3 Modul 2: User Management

#### 1. Get Logged-in User Profile
Mengambil data profil pengguna yang sedang aktif berdasarkan token.
* **Endpoint:** `GET /api/v1/user`
* **Auth:** `apiKey` + `Bearer Token`

#### 2. Get All Users (Admin)
Mengambil seluruh daftar pengguna yang terdaftar.
* **Endpoint:** `GET /api/v1/all-user`
* **Auth:** `apiKey` + `Bearer Token`

#### 3. Update Profile
Memperbarui data profil pengguna yang sedang login.
* **Endpoint:** `POST /api/v1/update-profile`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "name": "Jon Doe",
  "email": "jon@gmail.com",
  "profilePictureUrl": "https://example.com/john-doe.png",
  "phoneNumber": "08653342432"
}
```

#### 4. Update User Role (Admin)
Mengubah hak akses (`role`) pengguna tertentu.
* **Endpoint:** `POST /api/v1/update-user-role/:userId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "role": "admin"
}
```

---

### 2.4 Modul 3: Food Management

#### 1. Get All Foods
Menampilkan seluruh katalog menu makanan.
* **Endpoint:** `GET /api/v1/foods`
* **Auth:** `apiKey` + `Bearer Token`

#### 2. Get Food By ID
Menampilkan detail satu menu makanan berdasarkan UUID.
* **Endpoint:** `GET /api/v1/foods/:foodId`
* **Auth:** `apiKey` + `Bearer Token`

#### 3. Get User Liked Foods
Menampilkan daftar menu makanan yang disukai oleh pengguna yang sedang login.
* **Endpoint:** `GET /api/v1/like-foods`
* **Auth:** `apiKey` + `Bearer Token`

#### 4. Create New Food (Admin)
Menambahkan menu makanan baru.
* **Endpoint:** `POST /api/v1/create-food`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "name": "Ayam geprek sambal matah",
  "description": "Ayam geprek paling enak se kampung raya",
  "imageUrl": "https://example.com/ayam-geprek.jpg",
  "ingredients": ["ayam", "sambal", "bawang"],
  "price": 50000,
  "priceDiscount": 45000
}
```

#### 5. Update Food By ID (Admin)
Memperbarui informasi menu makanan yang sudah ada.
* **Endpoint:** `POST /api/v1/update-food/:foodId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "name": "Ayam geprek sambal matah bali",
  "description": "Ayam geprek paling enak se kampung raya bali",
  "imageUrl": "https://example.com/ayam-geprek-bali.jpg",
  "ingredients": ["ayam", "sambal", "bawang"],
  "price": 55000,
  "priceDiscount": 50000
}
```

#### 6. Delete Food (Admin)
Menghapus menu makanan berdasarkan ID.
* **Endpoint:** `DELETE /api/v1/delete-food/:foodId`
* **Auth:** `apiKey` + `Bearer Token`

---

### 2.5 Modul 4: Like & Rating

#### 1. Like Food
Menambahkan menu makanan ke daftar favorit pengguna.
* **Endpoint:** `POST /api/v1/like`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "foodId": "dfe23063-5da4-4e72-8baa-4f44cfddad55"
}
```

#### 2. Unlike Food
Menghapus menu makanan dari daftar favorit pengguna.
* **Endpoint:** `POST /api/v1/unlike`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "foodId": "efdd307b-1d9c-4a47-9d40-d3720708711f"
}
```

#### 3. Create Food Rating
Memberikan skor bintang dan ulasan pada makanan tertentu.
* **Endpoint:** `POST /api/v1/rate-food/:foodId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "rating": 5,
  "review": "Suka makanannya"
}
```

#### 4. Get Rating by Food ID
Mengambil seluruh daftar ulasan dan rating untuk satu menu makanan.
* **Endpoint:** `GET /api/v1/food-rating/:foodId`
* **Auth:** `apiKey`

---

### 2.6 Modul 5: Cart (Keranjang Belanja)

#### 1. Get User Carts
Menampilkan seluruh item yang ada di dalam keranjang belanja pengguna.
* **Endpoint:** `GET /api/v1/carts`
* **Auth:** `apiKey` + `Bearer Token`

#### 2. Add to Cart
Menambahkan item makanan ke keranjang belanja.
* **Endpoint:** `POST /api/v1/add-cart`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "foodId": "9b301aa7-6ec4-41a3-a9ae-93f2e0bbb16c"
}
```

#### 3. Update Cart Quantity
Mengubah jumlah porsi (`quantity`) pada item keranjang tertentu.
* **Endpoint:** `POST /api/v1/update-cart/:cartId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "quantity": 4
}
```

#### 4. Delete Cart Item
Menghapus item dari keranjang belanja.
* **Endpoint:** `DELETE /api/v1/delete-cart/:cartId`
* **Auth:** `apiKey` + `Bearer Token`

---

### 2.7 Modul 6: Payment Method

#### 1. Get Payment Methods
Mengambil daftar metode pembayaran Virtual Account yang tersedia untuk *checkout*.
* **Endpoint:** `GET /api/v1/payment-methods`
* **Auth:** `apiKey`

#### 2. Generate Payment Methods (Admin/Seeder)
Menghasilkan data metode pembayaran default secara otomatis ke dalam database.
* **Endpoint:** `POST /api/v1/generate-payment-methods`
* **Auth:** `apiKey` + `Bearer Token`

---

### 2.8 Modul 7: Transaction

#### 1. Create Transaction (Checkout)
Membuat transaksi baru dari daftar `cartId` yang dipilih dan metode pembayaran yang digunakan.
* **Endpoint:** `POST /api/v1/create-transaction`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "cartIds": [
    "a247be14-a690-43af-bd5b-d0b0ddd506c5"
  ],
  "paymentMethodId": "2507b4ae-f9b5-44d8-934e-e5413c56ba24"
}
```

#### 2. Get My Transactions
Mengambil seluruh riwayat transaksi milik pengguna yang sedang login.
* **Endpoint:** `GET /api/v1/my-transactions`
* **Auth:** `apiKey` + `Bearer Token`

#### 3. Get All Transactions (Admin)
Mengambil seluruh transaksi dari semua pengguna untuk keperluan pemantauan dan verifikasi.
* **Endpoint:** `GET /api/v1/all-transactions`
* **Auth:** `apiKey` + `Bearer Token`

#### 4. Get Transaction By ID
Mengambil detail lengkap satu transaksi beserta rincian item (`transaction_items`).
* **Endpoint:** `GET /api/v1/transaction/:transactionId`
* **Auth:** `apiKey` + `Bearer Token`

#### 5. Update Transaction Proof Payment
Mengunggah tautan gambar bukti pembayaran pada transaksi terkait.
* **Endpoint:** `POST /api/v1/update-transaction-proof-payment/:transactionId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "proofPaymentUrl": "https://example.com/bukti-transfer.jpg"
}
```
*(Catatan: Nilai `proofPaymentUrl` harus berupa format URL valid yang diperoleh dari endpoint Upload Image).*

#### 6. Update Transaction Status (Admin)
Memverifikasi pembayaran dengan mengubah status transaksi menjadi berhasil atau gagal.
* **Endpoint:** `POST /api/v1/update-transaction-status/:transactionId`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (JSON):**
```json
{
  "status": "success"
}
```
*(Nilai `status` yang valid: `"success"` atau `"failed"`).*

#### 7. Cancel Transaction
Membatalkan transaksi yang masih berstatus `pending`.
* **Endpoint:** `POST /api/v1/cancel-transaction/:transactionId`
* **Auth:** `apiKey` + `Bearer Token`

---

### 2.9 Modul 8: Utility (Upload Image)

#### Upload Image
Mengunggah file gambar (foto profil, foto makanan, atau bukti pembayaran) untuk mendapatkan URL gambar publik.
* **Endpoint:** `POST /api/v1/upload-image`
* **Auth:** `apiKey` + `Bearer Token`
* **Request Body (`multipart/form-data`):**
  * Key: `image` (Type: `File`)

---

### 2.10 Catatan Implementasi untuk Frontend Developer
1. **Alur Upload Gambar:** Untuk setiap fitur yang membutuhkan URL gambar (`profilePictureUrl`, `imageUrl` makanan, dan `proofPaymentUrl`), *frontend* harus memanggil endpoint `POST /api/v1/upload-image` terlebih dahulu, mengambil URL dari *response*-nya, lalu mengirimkan URL tersebut ke *endpoint* tujuan.
2. **Perhitungan Harga:** Periksa properti `priceDiscount` pada objek makanan. Jika `priceDiscount` bernilai tidak kosong (`!= null`) dan lebih kecil dari `price`, gunakan `priceDiscount` sebagai harga jual efektif dan tampilkan `price` sebagai harga coret.
3. **Proteksi Rute (RBAC):** Gunakan data `role` dari *response* `GET /api/v1/user` untuk memisahkan tampilan antarmuka antara halaman Pelanggan (`general`) dan halaman Dashboard Manajemen (`admin`).