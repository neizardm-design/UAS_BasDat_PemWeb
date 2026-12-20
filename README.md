# Sistem Manajemen Coffee Shop — Kopi Nusantara

Aplikasi web terpadu untuk operasional kedai kopi yang menghubungkan **Landing Page** katalog pelanggan dengan **Dashboard Operasional** berbasis peran (**Owner**, **Admin**, dan **Kasir**) menggunakan **PHP 8+ (PDO)** dan **MySQL**.

---

## Fitur Utama

### 1. Halaman Publik (Landing Page)
- **Katalog 20 Menu (4 Kategori):** Kopi, Non Kopi, Makanan, dan **Paket Hemat** (menampilkan harga normal dicoret, persentase diskon, dan harga promo).
- **Status Ketersediaan Real-Time:** Dihitung otomatis dari status produk serta estimasi porsi berdasarkan stok bahan baku (`Tersedia`, `Terbatas`, `Habis`).
- **Peta Lokasi & Reservasi:** Peta interaktif Google Maps yang mengikuti alamat outlet dari database, formulir permintaan meja, serta tombol **Pesan via WhatsApp**.

### 2. Dashboard Berbasis Peran (RBAC)
- **Owner:** Ringkasan bisnis & grafik penjualan, laporan keuangan (pemasukan vs pengeluaran operasional + pembelian bahan), kelola akun Admin & Kasir, serta pengaturan identitas toko & tarif pajak.
- **Admin:** Kelola daftar menu & harga, toggle status tersedia/habis, pantau & perbarui stok bahan baku (13 bahan baku & 41 relasi resep), serta riwayat transaksi.
- **Kasir (POS 2 Tahap):**
  - *Tahap 1:* Daftar menu penuh dengan filter kategori dan *floating checkout bar*.
  - *Tahap 2:* Penyesuaian keranjang, kalkulator uang tunai & kembalian, *Live Preview Struk*, serta cetak struk lengkap dengan rincian potongan diskon (`%`) dan pajak.
  - *Antrean Pesanan:* Pembaruan status bertahap (`Diproses` → `Siap Diambil` → `Selesai`).

### 3. Keamanan & Otomatisasi
- Password di-hash menggunakan `bcrypt` (`password_hash` / `password_verify`).
- Seluruh query database menggunakan PDO *prepared statements* dan transaksi ACID saat checkout.
- Session cookie menggunakan atribut `HttpOnly`, `SameSite=Lax`, dan `Secure` otomatis saat HTTPS.
- Akses langsung ke `backend/config/`, `backend/includes/`, dan `backend/sql/` diblokir via `.htaccess` (`403 Forbidden`).
- Panel akun demo pada halaman login otomatis disembunyikan ketika diakses dari domain publik.

---

## Teknologi
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** PHP 8+ (REST-style JSON API)
- **Database:** MySQL (`coffeeshop_db` — 12 tabel relasional)

---

## Cara Menjalankan di Lokal (Laragon / XAMPP)

1. **Clone repository** ke folder web server (mis. `C:\laragon\www\Coffe_Shop` atau `htdocs\Coffe_Shop`).
2. **Import database:**
   - Buka phpMyAdmin / HeidiSQL / MySQL CLI.
   - Import file `backend/sql/coffeeshop_db.sql` (otomatis membuat database `coffeeshop_db`, 12 tabel, dan data awal).
3. **Konfigurasi koneksi (opsional):**
   - Pengaturan bawaan di `backend/config/database.php` menggunakan `127.0.0.1`, database `coffeeshop_db`, user `root`, password kosong (`""`), atau dapat diatur melalui environment variable `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS`.
4. **Buka di browser:**
   - `http://localhost/Coffe_Shop/`

---

## Akun Demo Lokal
- **Owner:** `owner` / `owner123`
- **Admin:** `admin` / `admin123`
- **Kasir:** `kasir` / `kasir123`

> **Catatan Produksi:** Segera ubah seluruh password bawaan melalui menu **Profil Saya** setelah melakukan deployment ke server publik.
