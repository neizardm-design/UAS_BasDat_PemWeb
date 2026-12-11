<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
requireAuthUser($pdo, ['owner']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = getJsonBody();

if ($method === 'PUT' || $method === 'POST') {
    $storeName = trim((string) ($body['storeName'] ?? ''));
    $taxRate = max(0, min(25, (int) ($body['taxRate'] ?? 0)));
    $openHours = trim((string) ($body['openHours'] ?? ''));
    $address = trim((string) ($body['address'] ?? ''));

    if ($storeName === '' || $openHours === '' || $address === '') {
        jsonResponse(['success' => false, 'message' => 'Nama kedai, jam operasional, dan alamat wajib diisi.'], 400);
    }

    $stmt = $pdo->prepare('UPDATE pengaturan_toko SET nama_kedai = ?, alamat = ?, tarif_pajak = ?, jam_operasional = ? WHERE id = 1');
    $stmt->execute([$storeName, $address, $taxRate, $openHours]);

    jsonResponse(['success' => true, 'message' => 'Pengaturan toko berhasil diperbarui.']);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
