<?php
declare(strict_types=1);

function getDbConfig(): array
{
    return [
        'host' => getenv('DB_HOST') ?: '127.0.0.1',
        'port' => getenv('DB_PORT') ?: '3306',
        'name' => getenv('DB_NAME') ?: 'coffeeshop_db',
        'user' => getenv('DB_USER') ?: 'root',
        'pass' => getenv('DB_PASS') !== false ? getenv('DB_PASS') : '',
    ];
}

function getPDO(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $cfg = getDbConfig();
    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $cfg['host'],
        $cfg['port'],
        $cfg['name']
    );

    $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    ensureDatabaseSchema($pdo);
    return $pdo;
}

function ensureDatabaseSchema(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    // Pastikan tabel pengaturan_toko tersedia
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `pengaturan_toko` (
          `id` int NOT NULL PRIMARY KEY,
          `nama_kedai` varchar(100) NOT NULL DEFAULT 'Kopi Nusantara',
          `alamat` varchar(255) NOT NULL DEFAULT 'Jl. Senopati No. 45, Jakarta Selatan',
          `tarif_pajak` int NOT NULL DEFAULT 10,
          `jam_operasional` varchar(100) NOT NULL DEFAULT '08:00 - 22:00 WIB'
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    $pdo->exec("
        INSERT IGNORE INTO `pengaturan_toko` (`id`, `nama_kedai`, `alamat`, `tarif_pajak`, `jam_operasional`)
        VALUES (1, 'Kopi Nusantara', 'Jl. Senopati No. 45, Jakarta Selatan', 10, '08:00 - 22:00 WIB')
    ");

    // Pastikan tabel operasional tambahan ada (jika database berasal dari dump minimal 6 tabel)
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `bahan_baku` (
          `id_bahan` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
          `nama_bahan` varchar(100) NOT NULL,
          `satuan` varchar(30) NOT NULL DEFAULT 'pcs',
          `stok` decimal(10,2) NOT NULL DEFAULT '0.00',
          `stok_minimum` decimal(10,2) NOT NULL DEFAULT '0.00',
          UNIQUE KEY `nama_bahan` (`nama_bahan`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `resep` (
          `id_produk` int NOT NULL,
          `id_bahan` int NOT NULL,
          `jumlah_pakai` decimal(10,2) NOT NULL,
          PRIMARY KEY (`id_produk`, `id_bahan`),
          KEY `id_bahan` (`id_bahan`),
          CONSTRAINT `resep_ibfk_1` FOREIGN KEY (`id_produk`) REFERENCES `produk` (`id_produk`) ON DELETE CASCADE,
          CONSTRAINT `resep_ibfk_2` FOREIGN KEY (`id_bahan`) REFERENCES `bahan_baku` (`id_bahan`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `pengeluaran_operasional` (
          `id_pengeluaran` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
          `id_karyawan` int NOT NULL,
          `tanggal` date NOT NULL,
          `jenis_beban` varchar(100) NOT NULL,
          `jumlah` int NOT NULL,
          KEY `id_karyawan` (`id_karyawan`),
          CONSTRAINT `pengeluaran_operasional_ibfk_1` FOREIGN KEY (`id_karyawan`) REFERENCES `karyawan` (`id_karyawan`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `pembelian_bahan` (
          `id_pembelian` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
          `id_karyawan` int NOT NULL,
          `tanggal` date NOT NULL,
          `keterangan` varchar(255) DEFAULT NULL,
          `total` int NOT NULL DEFAULT '0',
          KEY `id_karyawan` (`id_karyawan`),
          CONSTRAINT `pembelian_bahan_ibfk_1` FOREIGN KEY (`id_karyawan`) REFERENCES `karyawan` (`id_karyawan`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    $pdo->exec("
        CREATE TABLE IF NOT EXISTS `detail_pembelian` (
          `id_detail_beli` int NOT NULL AUTO_INCREMENT PRIMARY KEY,
          `id_pembelian` int NOT NULL,
          `id_bahan` int NOT NULL,
          `jumlah` decimal(10,2) NOT NULL,
          `harga_satuan` int NOT NULL,
          `subtotal` int NOT NULL,
          KEY `id_pembelian` (`id_pembelian`),
          KEY `id_bahan` (`id_bahan`),
          CONSTRAINT `detail_pembelian_ibfk_1` FOREIGN KEY (`id_pembelian`) REFERENCES `pembelian_bahan` (`id_pembelian`) ON DELETE CASCADE,
          CONSTRAINT `detail_pembelian_ibfk_2` FOREIGN KEY (`id_bahan`) REFERENCES `bahan_baku` (`id_bahan`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    ");

    // Tambah kolom opsional yang dipakai fitur aplikasi bila belum ada
    ensureColumn($pdo, 'karyawan', 'email', "ALTER TABLE `karyawan` ADD COLUMN `email` varchar(100) DEFAULT NULL AFTER `peran`");
    ensureColumn($pdo, 'karyawan', 'no_hp', "ALTER TABLE `karyawan` ADD COLUMN `no_hp` varchar(20) DEFAULT NULL AFTER `email`");
    ensureColumn($pdo, 'karyawan', 'outlet', "ALTER TABLE `karyawan` ADD COLUMN `outlet` varchar(100) NOT NULL DEFAULT 'Kopi Nusantara' AFTER `no_hp`");
    ensureColumn($pdo, 'karyawan', 'status', "ALTER TABLE `karyawan` ADD COLUMN `status` enum('Aktif','Nonaktif') NOT NULL DEFAULT 'Aktif' AFTER `outlet`");

    ensureColumn($pdo, 'produk', 'catatan', "ALTER TABLE `produk` ADD COLUMN `catatan` varchar(255) DEFAULT NULL AFTER `status`");
    ensureColumn($pdo, 'produk', 'gambar', "ALTER TABLE `produk` ADD COLUMN `gambar` varchar(255) DEFAULT NULL AFTER `catatan`");

    ensureColumn($pdo, 'pesanan', 'tipe_pesanan', "ALTER TABLE `pesanan` ADD COLUMN `tipe_pesanan` enum('Dine-in','Takeaway') NOT NULL DEFAULT 'Dine-in' AFTER `metode_pembayaran`");
    ensureColumn($pdo, 'pesanan', 'status_pesanan', "ALTER TABLE `pesanan` ADD COLUMN `status_pesanan` enum('Diproses','Siap Diambil','Selesai') NOT NULL DEFAULT 'Selesai' AFTER `total`");

    // Pastikan satuan pada bahan_baku fleksibel (varchar) jika sebelumnya enum('gram','ml','pcs')
    $satuanCol = $pdo->query("SHOW COLUMNS FROM `bahan_baku` LIKE 'satuan'")->fetch();
    if ($satuanCol && stripos((string) $satuanCol['Type'], 'enum(') !== false) {
        $pdo->exec("ALTER TABLE `bahan_baku` MODIFY COLUMN `satuan` varchar(30) NOT NULL DEFAULT 'pcs'");
    }

    // Seed akun bawaan jika tabel karyawan masih kosong (misal baru import dump kosong)
    $userCount = (int) $pdo->query("SELECT COUNT(*) FROM `karyawan`")->fetchColumn();
    if ($userCount === 0) {
        $stmt = $pdo->prepare("
            INSERT INTO `karyawan` (`nama`, `username`, `password`, `peran`, `email`, `no_hp`, `outlet`, `status`)
            VALUES (?, ?, ?, ?, ?, ?, 'Kopi Nusantara', 'Aktif')
        ");
        $defaults = [
            ['Budi Santoso', 'owner', password_hash('owner123', PASSWORD_DEFAULT), 'owner', 'budi.owner@kopinusantara.id', '0812-3456-7890'],
            ['Siti Rahmawati', 'admin', password_hash('admin123', PASSWORD_DEFAULT), 'admin', 'siti.admin@kopinusantara.id', '0813-9876-5432'],
            ['Andi Pratama', 'kasir', password_hash('kasir123', PASSWORD_DEFAULT), 'kasir', 'andi.kasir@kopinusantara.id', '0856-1122-3344'],
        ];
        foreach ($defaults as $u) {
            $stmt->execute($u);
        }
    }

    $catCount = (int) $pdo->query("SELECT COUNT(*) FROM `kategori`")->fetchColumn();
    if ($catCount === 0) {
        $pdo->exec("INSERT INTO `kategori` (`nama_kategori`) VALUES ('Kopi'), ('Non Kopi'), ('Makanan')");
    }
}

function ensureColumn(PDO $pdo, string $table, string $column, string $alterSql): void
{
    $stmt = $pdo->prepare("
        SELECT COUNT(*)
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?
    ");
    $stmt->execute([$table, $column]);
    if ((int) $stmt->fetchColumn() === 0) {
        $pdo->exec($alterSql);
    }
}
