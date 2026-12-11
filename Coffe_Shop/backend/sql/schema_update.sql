-- Skrip migrasi aman untuk menyelaraskan database coffeeshop_db dengan aplikasi web
-- (Dijalankan otomatis oleh backend/config/database.php saat pertama kali koneksi dibuat)

CREATE TABLE IF NOT EXISTS `pengaturan_toko` (
  `id` int NOT NULL PRIMARY KEY,
  `nama_kedai` varchar(100) NOT NULL DEFAULT 'Kopi Nusantara',
  `alamat` varchar(255) NOT NULL DEFAULT 'Jl. Senopati No. 45, Jakarta Selatan',
  `tarif_pajak` int NOT NULL DEFAULT 10,
  `jam_operasional` varchar(100) NOT NULL DEFAULT '08:00 - 22:00 WIB'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT IGNORE INTO `pengaturan_toko` (`id`, `nama_kedai`, `alamat`, `tarif_pajak`, `jam_operasional`)
VALUES (1, 'Kopi Nusantara', 'Jl. Senopati No. 45, Jakarta Selatan', 10, '08:00 - 22:00 WIB');
