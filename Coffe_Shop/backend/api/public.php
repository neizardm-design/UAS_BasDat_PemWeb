<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();

$store = $pdo->query('SELECT nama_kedai, alamat, tarif_pajak, jam_operasional FROM pengaturan_toko WHERE id = 1')->fetch() ?: [
    'nama_kedai' => 'Kopi Nusantara',
    'alamat' => 'Jl. Senopati No. 45, Jakarta Selatan',
    'tarif_pajak' => 10,
    'jam_operasional' => '08:00 - 22:00 WIB',
];

$categories = $pdo->query('SELECT id_kategori, nama_kategori FROM kategori ORDER BY id_kategori ASC')->fetchAll();

$sql = "
    SELECT
        p.id_produk,
        p.id_kategori,
        k.nama_kategori,
        p.nama_produk,
        p.harga,
        p.harga_asli,
        p.status,
        p.catatan,
        p.gambar,
        MIN(CASE WHEN r.jumlah_pakai > 0 THEN FLOOR(b.stok / r.jumlah_pakai) ELSE NULL END) AS estimated_servings,
        COUNT(r.id_bahan) AS recipe_count
    FROM produk p
    INNER JOIN kategori k ON k.id_kategori = p.id_kategori
    LEFT JOIN resep r ON r.id_produk = p.id_produk
    LEFT JOIN bahan_baku b ON b.id_bahan = r.id_bahan
    GROUP BY p.id_produk, p.id_kategori, k.nama_kategori, p.nama_produk, p.harga, p.harga_asli, p.status, p.catatan, p.gambar
    ORDER BY p.id_produk ASC
";

$rows = $pdo->query($sql)->fetchAll();
$menus = [];

foreach ($rows as $row) {
    $hasRecipe = (int) $row['recipe_count'] > 0;
    $servings = $row['estimated_servings'] !== null ? (int) $row['estimated_servings'] : null;

    if ($row['status'] === 'habis' || ($hasRecipe && $servings <= 0)) {
        $statusText = 'Habis';
        $statusClass = 'soldout';
    } elseif ($hasRecipe && $servings < 15) {
        $statusText = 'Terbatas';
        $statusClass = 'limited';
    } else {
        $statusText = 'Tersedia';
        $statusClass = 'available';
    }

    $notes = $row['catatan'];
    if ($notes === null || trim($notes) === '') {
        $notes = 'Racikan segar ' . $row['nama_kategori'] . ' pilihan Kopi Nusantara.';
    }

    $price = (int) $row['harga'];
    $origPrice = $row['harga_asli'] !== null ? (int) $row['harga_asli'] : null;
    $discountPercent = ($origPrice !== null && $origPrice > $price)
        ? (int) round((($origPrice - $price) / $origPrice) * 100)
        : 0;

    $menus[] = [
        'id' => (int) $row['id_produk'],
        'name' => $row['nama_produk'],
        'category' => $row['nama_kategori'],
        'price' => $price,
        'originalPrice' => $origPrice,
        'discountPercent' => $discountPercent,
        'status' => $statusText,
        'statusClass' => $statusClass,
        'image' => resolveProductImage($row['gambar'], $row['nama_produk'], $row['nama_kategori']),
        'notes' => $notes,
    ];
}

jsonResponse([
    'success' => true,
    'store' => [
        'storeName' => $store['nama_kedai'],
        'address' => $store['alamat'],
        'taxRate' => (int) $store['tarif_pajak'],
        'openHours' => $store['jam_operasional'],
    ],
    'categories' => array_map(static fn($c) => $c['nama_kategori'], $categories),
    'menus' => $menus,
]);
