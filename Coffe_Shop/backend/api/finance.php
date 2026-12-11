<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
$user = requireAuthUser($pdo, ['owner']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = getJsonBody();

if ($method === 'POST') {
    $type = trim((string) ($body['type'] ?? ''));
    $amount = (int) ($body['amount'] ?? 0);
    $date = trim((string) ($body['date'] ?? date('Y-m-d')));

    if ($type === '' || $amount <= 0) {
        jsonResponse(['success' => false, 'message' => 'Jenis beban dan jumlah pengeluaran wajib diisi.'], 400);
    }
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        $date = date('Y-m-d');
    }

    $stmt = $pdo->prepare('INSERT INTO pengeluaran_operasional (id_karyawan, tanggal, jenis_beban, jumlah) VALUES (?, ?, ?, ?)');
    $stmt->execute([$user['id'], $date, $type, $amount]);

    jsonResponse([
        'success' => true,
        'id' => (int) $pdo->lastInsertId(),
        'message' => "Pengeluaran \"$type\" berhasil dicatat.",
    ], 201);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
