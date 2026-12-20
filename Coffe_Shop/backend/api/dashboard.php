<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
$user = requireAuthUser($pdo);

$storeRow = $pdo->query('SELECT nama_kedai, alamat, tarif_pajak, jam_operasional FROM pengaturan_toko WHERE id = 1')->fetch() ?: [
    'nama_kedai' => 'Kopi Nusantara',
    'alamat' => 'Jl. Senopati No. 45, Jakarta Selatan',
    'tarif_pajak' => 10,
    'jam_operasional' => '08:00 - 22:00 WIB',
];

$categories = $pdo->query('SELECT id_kategori, nama_kategori FROM kategori ORDER BY id_kategori ASC')->fetchAll();

// Daftar produk + kategori + estimasi porsi dari resep & bahan baku
$menuSql = "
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
$menus = array_map(static function ($row) {
    $hasRecipe = (int) $row['recipe_count'] > 0;
    $servings = $row['estimated_servings'] !== null ? (int) $row['estimated_servings'] : null;

    if ($row['status'] === 'habis' || ($hasRecipe && $servings <= 0)) {
        $statusLabel = 'Habis';
    } elseif ($hasRecipe && $servings < 15) {
        $statusLabel = 'Menipis';
    } else {
        $statusLabel = 'Tersedia';
    }

    $price = (int) $row['harga'];
    $origPrice = $row['harga_asli'] !== null ? (int) $row['harga_asli'] : null;
    $discountPercent = ($origPrice !== null && $origPrice > $price)
        ? (int) round((($origPrice - $price) / $origPrice) * 100)
        : 0;

    return [
        'id' => (int) $row['id_produk'],
        'categoryId' => (int) $row['id_kategori'],
        'category' => $row['nama_kategori'],
        'name' => $row['nama_produk'],
        'price' => $price,
        'originalPrice' => $origPrice,
        'discountPercent' => $discountPercent,
        'dbStatus' => $row['status'],
        'statusLabel' => $statusLabel,
        'hasRecipe' => $hasRecipe,
        'estimatedStock' => $servings,
        'notes' => $row['catatan'] ?? '',
        'image' => resolveProductImage($row['gambar'], $row['nama_produk'], $row['nama_kategori']),
    ];
}, $pdo->query($menuSql)->fetchAll());

// Daftar bahan baku
$stocks = array_map(static function ($row) {
    $qty = (float) $row['stok'];
    $minQty = (float) $row['stok_minimum'];
    if ($qty <= 0) {
        $statusLabel = 'Habis';
    } elseif ($qty <= $minQty || $qty < 15) {
        $statusLabel = 'Menipis';
    } else {
        $statusLabel = 'Tersedia';
    }
    return [
        'id' => (int) $row['id_bahan'],
        'name' => $row['nama_bahan'],
        'unit' => $row['satuan'],
        'qty' => $qty,
        'minQty' => $minQty,
        'statusLabel' => $statusLabel,
    ];
}, $pdo->query('SELECT id_bahan, nama_bahan, satuan, stok, stok_minimum FROM bahan_baku ORDER BY id_bahan ASC')->fetchAll());

// Daftar pesanan terbaru (dengan detail item)
$ordersSql = "
    SELECT
        ps.id_pesanan,
        ps.tanggal,
        ps.metode_pembayaran,
        ps.tipe_pesanan,
        ps.total,
        ps.status_pesanan,
        COALESCE(pl.nama, 'Pelanggan Umum') AS nama_pelanggan,
        kr.nama AS nama_kasir,
        GROUP_CONCAT(CONCAT(dp.jumlah, 'x ', pr.nama_produk) ORDER BY dp.id_detail SEPARATOR ', ') AS items_summary
    FROM pesanan ps
    LEFT JOIN pelanggan pl ON pl.id_pelanggan = ps.id_pelanggan
    INNER JOIN karyawan kr ON kr.id_karyawan = ps.id_karyawan
    LEFT JOIN detail_pesanan dp ON dp.id_pesanan = ps.id_pesanan
    LEFT JOIN produk pr ON pr.id_produk = dp.id_produk
    GROUP BY ps.id_pesanan, ps.tanggal, ps.metode_pembayaran, ps.tipe_pesanan, ps.total, ps.status_pesanan, pl.nama, kr.nama
    ORDER BY ps.tanggal DESC, ps.id_pesanan DESC
    LIMIT 100
";
$orders = array_map(static function ($row) {
    $dt = strtotime((string) $row['tanggal']);
    $methodMap = ['tunai' => 'Tunai', 'qris' => 'QRIS', 'transfer' => 'Transfer'];
    return [
        'id' => (int) $row['id_pesanan'],
        'code' => 'ORD-' . str_pad((string) $row['id_pesanan'], 3, '0', STR_PAD_LEFT),
        'customer' => $row['nama_pelanggan'],
        'cashier' => $row['nama_kasir'],
        'type' => $row['tipe_pesanan'] ?? 'Dine-in',
        'payment' => $methodMap[$row['metode_pembayaran']] ?? strtoupper((string) $row['metode_pembayaran']),
        'itemsSummary' => $row['items_summary'] ?: '-',
        'total' => (int) $row['total'],
        'status' => $row['status_pesanan'] ?? 'Selesai',
        'time' => $dt ? date('d/m H:i', $dt) : (string) $row['tanggal'],
        'rawDate' => (string) $row['tanggal'],
    ];
}, $pdo->query($ordersSql)->fetchAll());

// Statistik keseluruhan dari database (seluruh row, bukan hanya 100 terbaru)
$orderStats = $pdo->query("
    SELECT
        COUNT(*) AS total_orders,
        COALESCE(SUM(total), 0) AS total_income,
        COALESCE(SUM(CASE WHEN status_pesanan != 'Selesai' THEN 1 ELSE 0 END), 0) AS active_orders,
        COALESCE(SUM(CASE WHEN status_pesanan = 'Selesai' THEN 1 ELSE 0 END), 0) AS completed_orders,
        COALESCE(SUM(CASE WHEN status_pesanan = 'Selesai' AND DATE(tanggal) = CURDATE() THEN total ELSE 0 END), 0) AS today_revenue,
        COALESCE(SUM(CASE WHEN status_pesanan = 'Selesai' THEN total ELSE 0 END), 0) AS completed_revenue
    FROM pesanan
")->fetch();

$totalOpsExpense = (int) $pdo->query('SELECT COALESCE(SUM(jumlah), 0) FROM pengeluaran_operasional')->fetchColumn();
$totalPurchaseExpense = (int) $pdo->query('SELECT COALESCE(SUM(total), 0) FROM pembelian_bahan')->fetchColumn();
$totalExpense = $totalOpsExpense + $totalPurchaseExpense;

// Rekap keuangan bulanan (pemasukan pesanan vs pengeluaran operasional + pembelian bahan)
$periodIncomeRows = $pdo->query("
    SELECT DATE_FORMAT(tanggal, '%Y-%m') AS ym, DATE_FORMAT(tanggal, '%b %Y') AS label, COALESCE(SUM(total), 0) AS total
    FROM pesanan
    GROUP BY ym, label
    ORDER BY ym ASC
")->fetchAll();

$periodOpsRows = $pdo->query("
    SELECT DATE_FORMAT(tanggal, '%Y-%m') AS ym, DATE_FORMAT(tanggal, '%b %Y') AS label, COALESCE(SUM(jumlah), 0) AS total
    FROM pengeluaran_operasional
    GROUP BY ym, label
")->fetchAll();

$periodBuyRows = $pdo->query("
    SELECT DATE_FORMAT(tanggal, '%Y-%m') AS ym, DATE_FORMAT(tanggal, '%b %Y') AS label, COALESCE(SUM(total), 0) AS total
    FROM pembelian_bahan
    GROUP BY ym, label
")->fetchAll();

$periodMap = [];
foreach ($periodIncomeRows as $r) {
    $ym = $r['ym'];
    $periodMap[$ym] = ['ym' => $ym, 'period' => $r['label'], 'income' => (int) $r['total'], 'expense' => 0];
}
foreach ($periodOpsRows as $r) {
    $ym = $r['ym'];
    if (!isset($periodMap[$ym])) {
        $periodMap[$ym] = ['ym' => $ym, 'period' => $r['label'], 'income' => 0, 'expense' => 0];
    }
    $periodMap[$ym]['expense'] += (int) $r['total'];
}
foreach ($periodBuyRows as $r) {
    $ym = $r['ym'];
    if (!isset($periodMap[$ym])) {
        $periodMap[$ym] = ['ym' => $ym, 'period' => $r['label'], 'income' => 0, 'expense' => 0];
    }
    $periodMap[$ym]['expense'] += (int) $r['total'];
}
ksort($periodMap);
$financePeriods = array_values(array_map(static fn($r) => [
    'period' => $r['period'],
    'income' => $r['income'],
    'expense' => $r['expense'],
], $periodMap));

// Rincian pengeluaran operasional terbaru
$expenseDetails = array_map(static fn($r) => [
    'id' => (int) $r['id_pengeluaran'],
    'date' => $r['tanggal'],
    'type' => $r['jenis_beban'],
    'amount' => (int) $r['jumlah'],
    'pic' => $r['nama_karyawan'],
], $pdo->query("
    SELECT po.id_pengeluaran, po.tanggal, po.jenis_beban, po.jumlah, kr.nama AS nama_karyawan
    FROM pengeluaran_operasional po
    INNER JOIN karyawan kr ON kr.id_karyawan = po.id_karyawan
    ORDER BY po.tanggal DESC, po.id_pengeluaran DESC
    LIMIT 50
")->fetchAll());

// Komposisi penjualan per kategori
$catSalesRaw = $pdo->query("
    SELECT k.nama_kategori AS label, COALESCE(SUM(dp.subtotal), 0) AS total_sales
    FROM kategori k
    LEFT JOIN produk p ON p.id_kategori = k.id_kategori
    LEFT JOIN detail_pesanan dp ON dp.id_produk = p.id_produk
    GROUP BY k.id_kategori, k.nama_kategori
    ORDER BY total_sales DESC
")->fetchAll();
$grandCategorySales = array_sum(array_map(static fn($r) => (int) $r['total_sales'], $catSalesRaw));
$palette = ['#b46531', '#d99b66', '#5c3a28', '#2c1e16', '#8d5b4c'];
$categoryBreakdown = [];
foreach ($catSalesRaw as $idx => $row) {
    $sales = (int) $row['total_sales'];
    $pct = $grandCategorySales > 0 ? round(($sales / $grandCategorySales) * 100, 1) : 0;
    $categoryBreakdown[] = [
        'label' => $row['label'],
        'sales' => $sales,
        'value' => $pct,
        'color' => $palette[$idx % count($palette)],
    ];
}

// Daftar akun admin & kasir (khusus owner)
$accounts = [];
if ($user['role'] === 'owner') {
    $accRows = $pdo->query("
        SELECT id_karyawan, nama, username, peran, email, no_hp, outlet, status
        FROM karyawan
        WHERE peran IN ('admin', 'kasir')
        ORDER BY id_karyawan DESC
    ")->fetchAll();
    $accounts = array_map('mapUserRow', $accRows);
}

jsonResponse([
    'success' => true,
    'user' => $user,
    'storeSettings' => [
        'storeName' => $storeRow['nama_kedai'],
        'address' => $storeRow['alamat'],
        'taxRate' => (int) $storeRow['tarif_pajak'],
        'openHours' => $storeRow['jam_operasional'],
    ],
    'categories' => array_map(static fn($c) => [
        'id' => (int) $c['id_kategori'],
        'name' => $c['nama_kategori'],
    ], $categories),
    'menus' => $menus,
    'stocks' => $stocks,
    'orders' => $orders,
    'financeRows' => $financePeriods,
    'expenseDetails' => $expenseDetails,
    'categoryBreakdown' => $categoryBreakdown,
    'accounts' => $accounts,
    'stats' => [
        'totalOrders' => (int) $orderStats['total_orders'],
        'totalIncome' => (int) $orderStats['total_income'],
        'totalExpense' => $totalExpense,
        'activeOrders' => (int) $orderStats['active_orders'],
        'completedOrders' => (int) $orderStats['completed_orders'],
        'todayRevenue' => (int) $orderStats['today_revenue'],
        'completedRevenue' => (int) $orderStats['completed_revenue'],
        'managedAccountsCount' => $user['role'] === 'owner'
            ? count($accounts)
            : (int) $pdo->query("SELECT COUNT(*) FROM karyawan WHERE peran IN ('admin', 'kasir')")->fetchColumn(),
    ],
]);
