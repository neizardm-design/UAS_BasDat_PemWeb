<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
requireAuthUser($pdo, ['admin', 'owner']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = getJsonBody();

if ($method === 'POST') {
    $name = trim((string) ($body['name'] ?? ''));
    $qty = max(0.0, (float) ($body['qty'] ?? 0));
    $minQty = max(0.0, (float) ($body['minQty'] ?? 15));
    $unit = trim((string) ($body['unit'] ?? 'pcs'));

    if ($name === '' || $unit === '') {
        jsonResponse(['success' => false, 'message' => 'Nama bahan dan satuan wajib diisi.'], 400);
    }

    $dup = $pdo->prepare('SELECT id_bahan FROM bahan_baku WHERE LOWER(nama_bahan) = LOWER(?)');
    $dup->execute([$name]);
    if ($dup->fetch()) {
        jsonResponse(['success' => false, 'message' => "Bahan \"$name\" sudah terdaftar."], 409);
    }

    $stmt = $pdo->prepare('INSERT INTO bahan_baku (nama_bahan, satuan, stok, stok_minimum) VALUES (?, ?, ?, ?)');
    $stmt->execute([$name, $unit, $qty, $minQty]);

    jsonResponse(['success' => true, 'id' => (int) $pdo->lastInsertId(), 'message' => "Bahan \"$name\" berhasil ditambahkan."], 201);
}

if ($method === 'PUT' || $method === 'PATCH') {
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID bahan tidak valid.'], 400);
    }

    if (array_key_exists('delta', $body)) {
        $delta = (float) $body['delta'];
        $stmt = $pdo->prepare('UPDATE bahan_baku SET stok = GREATEST(0, stok + ?) WHERE id_bahan = ?');
        $stmt->execute([$delta, $id]);
    } elseif (array_key_exists('qty', $body)) {
        $qty = max(0.0, (float) $body['qty']);
        $stmt = $pdo->prepare('UPDATE bahan_baku SET stok = ? WHERE id_bahan = ?');
        $stmt->execute([$qty, $id]);
    } else {
        jsonResponse(['success' => false, 'message' => 'Perubahan stok tidak diberikan.'], 400);
    }

    jsonResponse(['success' => true, 'message' => 'Stok bahan baku diperbarui.']);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
