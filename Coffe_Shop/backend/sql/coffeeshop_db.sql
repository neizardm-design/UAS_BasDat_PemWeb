-- ============================================================================
-- Skema Database & Data Awal Aplikasi Coffee Shop (Kopi Nusantara)
-- Import file ini sekali melalui phpMyAdmin / HeidiSQL / MySQL CLI.
-- CATATAN DEPLOY:
--   1. Ganti password akun bawaan setelah login pertama di server produksi.
--   2. Jangan ekspos folder backend/sql/ ke publik (sudah diblokir via .htaccess).
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `coffeeshop_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `coffeeshop_db`;

-- 1. Tabel karyawan (akun owner, admin, kasir)
CREATE TABLE IF NOT EXISTS `karyawan` (
  `id_karyawan` int NOT NULL AUTO_INCREMENT,
  `nama` varchar(100) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `peran` enum('owner','admin','kasir') NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `no_hp` varchar(20) DEFAULT NULL,
  `outlet` varchar(100) NOT NULL DEFAULT 'Kopi Nusantara',
  `status` enum('Aktif','Nonaktif') NOT NULL DEFAULT 'Aktif',
  PRIMARY KEY (`id_karyawan`),
  UNIQUE KEY `username` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabel pelanggan
CREATE TABLE IF NOT EXISTS `pelanggan` (
  `id_pelanggan` int NOT NULL AUTO_INCREMENT,
  `nama` varchar(100) NOT NULL,
  `no_hp` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id_pelanggan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabel kategori menu
CREATE TABLE IF NOT EXISTS `kategori` (
  `id_kategori` int NOT NULL AUTO_INCREMENT,
  `nama_kategori` varchar(100) NOT NULL,
  PRIMARY KEY (`id_kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Tabel produk / menu
CREATE TABLE IF NOT EXISTS `produk` (
  `id_produk` int NOT NULL AUTO_INCREMENT,
  `id_kategori` int NOT NULL,
  `nama_produk` varchar(100) NOT NULL,
  `harga` int NOT NULL,
  `harga_asli` int DEFAULT NULL,
  `status` enum('tersedia','habis') NOT NULL DEFAULT 'tersedia',
  `catatan` varchar(255) DEFAULT NULL,
  `gambar` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id_produk`),
  KEY `id_kategori` (`id_kategori`),
  CONSTRAINT `produk_ibfk_1` FOREIGN KEY (`id_kategori`) REFERENCES `kategori` (`id_kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Tabel pesanan
CREATE TABLE IF NOT EXISTS `pesanan` (
  `id_pesanan` int NOT NULL AUTO_INCREMENT,
  `id_karyawan` int NOT NULL,
  `id_pelanggan` int DEFAULT NULL,
  `tanggal` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `metode_pembayaran` enum('tunai','qris','transfer') NOT NULL DEFAULT 'qris',
  `tipe_pesanan` enum('Dine-in','Takeaway') NOT NULL DEFAULT 'Dine-in',
  `total` int NOT NULL DEFAULT 0,
  `status_pesanan` enum('Diproses','Siap Diambil','Selesai') NOT NULL DEFAULT 'Selesai',
  PRIMARY KEY (`id_pesanan`),
  KEY `id_karyawan` (`id_karyawan`),
  KEY `id_pelanggan` (`id_pelanggan`),
  CONSTRAINT `pesanan_ibfk_1` FOREIGN KEY (`id_karyawan`) REFERENCES `karyawan` (`id_karyawan`),
  CONSTRAINT `pesanan_ibfk_2` FOREIGN KEY (`id_pelanggan`) REFERENCES `pelanggan` (`id_pelanggan`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Tabel detail pesanan
CREATE TABLE IF NOT EXISTS `detail_pesanan` (
  `id_detail` int NOT NULL AUTO_INCREMENT,
  `id_pesanan` int NOT NULL,
  `id_produk` int NOT NULL,
  `jumlah` int NOT NULL,
  `harga_satuan` int NOT NULL,
  `subtotal` int NOT NULL,
  PRIMARY KEY (`id_detail`),
  KEY `id_pesanan` (`id_pesanan`),
  KEY `id_produk` (`id_produk`),
  CONSTRAINT `detail_pesanan_ibfk_1` FOREIGN KEY (`id_pesanan`) REFERENCES `pesanan` (`id_pesanan`) ON DELETE CASCADE,
  CONSTRAINT `detail_pesanan_ibfk_2` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Tabel pengaturan toko
CREATE TABLE IF NOT EXISTS `pengaturan_toko` (
  `id` int NOT NULL,
  `nama_kedai` varchar(100) NOT NULL DEFAULT 'Kopi Nusantara',
  `alamat` varchar(255) NOT NULL DEFAULT 'Jl. Senopati No. 45, Jakarta Selatan',
  `tarif_pajak` int NOT NULL DEFAULT 10,
  `jam_operasional` varchar(100) NOT NULL DEFAULT '08:00 - 22:00 WIB',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Tabel bahan baku
CREATE TABLE IF NOT EXISTS `bahan_baku` (
  `id_bahan` int NOT NULL AUTO_INCREMENT,
  `nama_bahan` varchar(100) NOT NULL,
  `satuan` varchar(30) NOT NULL DEFAULT 'pcs',
  `stok` decimal(10,2) NOT NULL DEFAULT 0.00,
  `stok_minimum` decimal(10,2) NOT NULL DEFAULT 0.00,
  PRIMARY KEY (`id_bahan`),
  UNIQUE KEY `nama_bahan` (`nama_bahan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Tabel resep (relasi produk & bahan baku)
CREATE TABLE IF NOT EXISTS `resep` (
  `id_produk` int NOT NULL,
  `id_bahan` int NOT NULL,
  `jumlah_pakai` decimal(10,2) NOT NULL,
  PRIMARY KEY (`id_produk`, `id_bahan`),
  KEY `id_bahan` (`id_bahan`),
  CONSTRAINT `resep_ibfk_1` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE,
  CONSTRAINT `resep_ibfk_2` FOREIGN KEY (`id_bahan`) REFERENCES `bahan_baku` (`id_bahan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Tabel pengeluaran operasional
CREATE TABLE IF NOT EXISTS `pengeluaran_operasional` (
  `id_pengeluaran` int NOT NULL AUTO_INCREMENT,
  `id_karyawan` int NOT NULL,
  `tanggal` date NOT NULL,
  `jenis_beban` varchar(100) NOT NULL,
  `jumlah` int NOT NULL,
  PRIMARY KEY (`id_pengeluaran`),
  KEY `id_karyawan` (`id_karyawan`),
  CONSTRAINT `pengeluaran_operasional_ibfk_1` FOREIGN KEY (`id_karyawan`) REFERENCES `karyawan` (`id_karyawan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Tabel pembelian bahan
CREATE TABLE IF NOT EXISTS `pembelian_bahan` (
  `id_pembelian` int NOT NULL AUTO_INCREMENT,
  `id_karyawan` int NOT NULL,
  `tanggal` date NOT NULL,
  `keterangan` varchar(255) DEFAULT NULL,
  `total` int NOT NULL DEFAULT 0,
  PRIMARY KEY (`id_pembelian`),
  KEY `id_karyawan` (`id_karyawan`),
  CONSTRAINT `pembelian_bahan_ibfk_1` FOREIGN KEY (`id_karyawan`) REFERENCES `karyawan` (`id_karyawan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Tabel detail pembelian bahan
CREATE TABLE IF NOT EXISTS `detail_pembelian` (
  `id_detail_beli` int NOT NULL AUTO_INCREMENT,
  `id_pembelian` int NOT NULL,
  `id_bahan` int NOT NULL,
  `jumlah` decimal(10,2) NOT NULL,
  `harga_satuan` int NOT NULL,
  `subtotal` int NOT NULL,
  PRIMARY KEY (`id_detail_beli`),
  KEY `id_pembelian` (`id_pembelian`),
  KEY `id_bahan` (`id_bahan`),
  CONSTRAINT `detail_pembelian_ibfk_1` FOREIGN KEY (`id_pembelian`) REFERENCES `pembelian_bahan` (`id_pembelian`) ON DELETE CASCADE,
  CONSTRAINT `detail_pembelian_ibfk_2` FOREIGN KEY (`id_bahan`) REFERENCES `bahan_baku` (`id_bahan`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DATA AWAL (SEED)
-- Password akun bawaan (sudah di-hash bcrypt):
--   owner -> owner123
--   admin -> admin123
--   kasir -> kasir123
-- ============================================================================

INSERT IGNORE INTO `pengaturan_toko` (`id`, `nama_kedai`, `alamat`, `tarif_pajak`, `jam_operasional`)
VALUES (1, 'Kopi Nusantara', 'Jl. Senopati No. 45, Jakarta Selatan', 10, '08:00 - 22:00 WIB');

INSERT IGNORE INTO `karyawan` (`id_karyawan`, `nama`, `username`, `password`, `peran`, `email`, `no_hp`, `outlet`, `status`) VALUES
  (1, 'Budi Santoso', 'owner', '$2y$10$zGN8Q8Yzcm0Nl4ZQfdtkZOEIeBMEeIXMGCKa6mO1mHtwrF.JFbsTK', 'owner', 'budi.owner@kopinusantara.id', '0812-3456-7890', 'Kopi Nusantara', 'Aktif'),
  (2, 'Siti Rahmawati', 'admin', '$2y$10$phHv9Z6r05GQdKv2xLO.suHG1SWnt4h47SlKaRh1pYhWxA1yNDwL2', 'admin', 'siti.admin@kopinusantara.id', '0813-9876-5432', 'Kopi Nusantara', 'Aktif'),
  (3, 'Andi Pratama', 'kasir', '$2y$10$4mhssjevVyOMkUN36T1zeuv7tvX/D5WrTSnfZpX77DuAmhPgDU6em', 'kasir', 'andi.kasir@kopinusantara.id', '0856-1122-3344', 'Kopi Nusantara', 'Aktif');

INSERT IGNORE INTO `kategori` (`id_kategori`, `nama_kategori`) VALUES
  (1, 'Kopi'),
  (2, 'Non Kopi'),
  (3, 'Makanan'),
  (4, 'Paket Hemat');

INSERT IGNORE INTO `produk` (`id_produk`, `id_kategori`, `nama_produk`, `harga`, `harga_asli`, `status`, `catatan`, `gambar`) VALUES
  -- Kopi
  (1, 1, 'Kopi Susu Gula Aren', 24000, NULL, 'tersedia', 'Espresso house blend dengan susu segar dan gula aren organik.', 'assets/menu-kopi-susu.jpg'),
  (2, 1, 'Americano', 20000, NULL, 'tersedia', 'Double shot espresso disajikan panas atau dingin dengan aroma tajam.', 'assets/menu-americano.jpg'),
  (3, 1, 'Caffe Latte', 26000, NULL, 'tersedia', 'Perpaduan espresso lembut dengan steamed milk creamy.', 'assets/menu-caffe-latte.jpg'),
  (4, 1, 'V60 Gayo', 28000, NULL, 'tersedia', 'Manual brew single origin Aceh Gayo dengan notes floral & fruity.', 'assets/menu-v60.jpg'),
  (7, 1, 'Cappuccino', 26000, NULL, 'tersedia', 'Double shot espresso dengan microfoam susu hangat yang lembut.', 'assets/menu-cappuccino.jpg'),
  (8, 1, 'Caramel Macchiato', 29000, NULL, 'tersedia', 'Espresso dengan susu segar, sirup vanilla, dan saus karamel.', 'assets/menu-caramel-macchiato.jpg'),
  (9, 1, 'Cold Brew Nusantara', 25000, NULL, 'tersedia', 'Kopi seduh dingin 14 jam dengan rasa smooth dan rendah asam.', 'assets/menu-cold-brew.jpg'),
  -- Non Kopi
  (5, 2, 'Matcha Latte', 27000, NULL, 'tersedia', 'Pure ceremonial matcha Jepang dipadukan susu segar.', 'assets/menu-matcha-latte.jpg'),
  (10, 2, 'Chocolate Signature', 26000, NULL, 'tersedia', 'Cokelat Belgia pekat dipadukan susu segar, tersedia panas atau dingin.', 'assets/menu-chocolate.jpg'),
  (11, 2, 'Red Velvet Latte', 27000, NULL, 'tersedia', 'Minuman creamy rasa red velvet dengan aroma kakao lembut.', 'assets/menu-red-velvet.jpg'),
  (12, 2, 'Lychee Tea', 20000, NULL, 'tersedia', 'Teh hitam seduh segar dengan sirup dan buah leci utuh.', 'assets/menu-lychee-tea.jpg'),
  -- Makanan
  (6, 3, 'Butter Croissant', 22000, NULL, 'tersedia', 'Pastry renyah berlapis mentega Prancis, dipanggang hangat setiap pagi.', 'assets/menu-croissant.jpg'),
  (13, 3, 'Pain au Chocolat', 24000, NULL, 'tersedia', 'Pastry croissant lembut berisi batang dark chocolate lumer.', 'assets/menu-pain-au-chocolat.jpg'),
  (14, 3, 'Banana Bread', 20000, NULL, 'tersedia', 'Bolu pisang panggang lembut dengan taburan kacang kenari.', 'assets/menu-banana-bread.jpg'),
  (15, 3, 'Chicken Puff Pastry', 26000, NULL, 'tersedia', 'Puff pastry renyah isi daging ayam berbumbu creamy.', 'assets/menu-chicken-puff.jpg'),
  -- Paket Hemat
  (16, 4, 'Paket Pagi Santai', 39000, 46000, 'tersedia', '1x Kopi Susu Gula Aren + 1x Butter Croissant. Lebih hemat Rp7.000 dari harga satuan!', 'assets/menu-paket-pagi.jpg'),
  (17, 4, 'Paket Kerja Fokus (WFC)', 36000, 44000, 'tersedia', '1x Americano + 1x Pain au Chocolat. Lebih hemat Rp8.000, cocok untuk teman kerja.', 'assets/menu-paket-wfc.jpg'),
  (18, 4, 'Paket Ngopi Berdua', 44000, 50000, 'tersedia', '1x Kopi Susu Gula Aren + 1x Caffe Latte. Lebih hemat Rp6.000 untuk dinikmati berdua.', 'assets/menu-paket-berdua.jpg'),
  (19, 4, 'Paket Non-Kopi Manis', 41000, 47000, 'tersedia', '1x Matcha Latte + 1x Banana Bread. Lebih hemat Rp6.000 untuk pecinta non-kopi.', 'assets/menu-paket-nonkopi.jpg'),
  (20, 4, 'Paket Nongkrong Rame', 99000, 119000, 'tersedia', '2x Kopi Susu Gula Aren + 1x Matcha Latte + 2x Butter Croissant. Lebih hemat Rp20.000!', 'assets/menu-paket-rame.jpg');

INSERT IGNORE INTO `bahan_baku` (`id_bahan`, `nama_bahan`, `satuan`, `stok`, `stok_minimum`) VALUES
  (1, 'Biji Kopi Arabika House Blend', 'gram', 2500.00, 500.00),
  (2, 'Susu Fresh Milk', 'ml', 7500.00, 1500.00),
  (3, 'Gula Aren Cair', 'ml', 1500.00, 300.00),
  (4, 'Bubuk Matcha Jepang', 'gram', 400.00, 100.00),
  (5, 'Croissant Dough', 'pcs', 30.00, 10.00),
  (6, 'Biji Kopi Aceh Gayo', 'gram', 1200.00, 250.00),
  (7, 'Sirup Karamel', 'ml', 1000.00, 200.00),
  (8, 'Bubuk Cokelat Belgia', 'gram', 800.00, 150.00),
  (9, 'Bubuk Red Velvet', 'gram', 700.00, 150.00),
  (10, 'Daun Teh Hitam & Buah Leci', 'porsi', 40.00, 10.00),
  (11, 'Pain au Chocolat Dough', 'pcs', 20.00, 8.00),
  (12, 'Banana Bread Loaf', 'slice', 24.00, 8.00),
  (13, 'Chicken Puff Pastry', 'pcs', 20.00, 8.00);

INSERT IGNORE INTO `resep` (`id_produk`, `id_bahan`, `jumlah_pakai`) VALUES
  -- Kopi
  (1, 1, 18.00), (1, 2, 150.00), (1, 3, 25.00),
  (2, 1, 18.00),
  (3, 1, 18.00), (3, 2, 180.00),
  (4, 6, 18.00),
  (7, 1, 18.00), (7, 2, 150.00),
  (8, 1, 18.00), (8, 2, 160.00), (8, 7, 20.00),
  (9, 1, 25.00),
  -- Non Kopi
  (5, 4, 12.00), (5, 2, 180.00),
  (10, 8, 25.00), (10, 2, 180.00),
  (11, 9, 25.00), (11, 2, 180.00),
  (12, 10, 1.00),
  -- Makanan
  (6, 5, 1.00),
  (13, 11, 1.00),
  (14, 12, 1.00),
  (15, 13, 1.00),
  -- Paket Hemat
  (16, 1, 18.00), (16, 2, 150.00), (16, 3, 25.00), (16, 5, 1.00),
  (17, 1, 18.00), (17, 11, 1.00),
  (18, 1, 36.00), (18, 2, 330.00), (18, 3, 25.00),
  (19, 4, 12.00), (19, 2, 180.00), (19, 12, 1.00),
  (20, 1, 36.00), (20, 2, 480.00), (20, 3, 50.00), (20, 4, 12.00), (20, 5, 2.00);
