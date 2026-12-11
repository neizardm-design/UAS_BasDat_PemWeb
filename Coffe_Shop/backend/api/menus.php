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
    $categoryId = (int) ($body['categoryId'] ?? 0);
    $price = (int) ($body['price'] ?? 0);
    $status = ($body['status'] ?? 'tersedia') === 'habis' ? 'habis' : 'tersedia';
    $notes = trim((string) ($body['notes'] ?? ''));

    if ($name === '' || $categoryId <= 0 || $price <= 0) {
        jsonResponse(['success' => false, 'message' => 'Nama menu, kategori, dan harga wajib diisi dengan benar.'], 400);
    }

    $catCheck = $pdo->prepare('SELECT id_kategori FROM kategori WHERE id_kategori = ?');
    $catCheck->execute([$categoryId]);
    if (!$catCheck->fetch()) {
        jsonResponse(['success' => false, 'message' => 'Kategori tidak ditemukan.'], 404);
    }

    $stmt = $pdo->prepare('INSERT INTO produk (id_kategori, nama_produk, harga, status, catatan) VALUES (?, ?, ?, ?, ?)');
    $stmt->execute([$categoryId, $name, $price, $status, $notes !== '' ? $notes : null]);

    jsonResponse(['success' => true, 'id' => (int) $pdo->lastInsertId(), 'message' => "Menu \"$name\" berhasil ditambahkan."], 201);
}

if ($method === 'PUT' || $method === 'PATCH') {
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID produk tidak valid.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id_produk, id_kategori, nama_produk, harga, status, catatan FROM produk WHERE id_produk = ?');
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        jsonResponse(['success' => false, 'message' => 'Menu tidak ditemukan.'], 404);
    }

    $action = $body['action'] ?? '';
    if ($action === 'toggle_status') {
        $nextStatus = $existing['status'] === 'tersedia' ? 'habis' : 'tersedia';
        $upd = $pdo->prepare('UPDATE produk SET status = ? WHERE id_produk = ?');
        $upd->execute([$nextStatus, $id]);
        jsonResponse(['success' => true, 'status' => $nextStatus]);
    }

    $name = isset($body['name']) ? trim((string) $body['name']) : $existing['nama_produk'];
    $categoryId = isset($body['categoryId']) ? (int) $body['categoryId'] : (int) $existing['id_kategori'];
    $price = isset($body['price']) ? (int) $body['price'] : (int) $existing['harga'];
    $status = isset($body['status']) ? ($body['status'] === 'habis' ? 'habis' : 'tersedia') : $existing['status'];
    $notes = array_key_exists('notes', $body) ? trim((string) $body['notes']) : $existing['catatan'];

    if ($name === '' || $price <= 0) {
        jsonResponse(['success' => false, 'message' => 'Nama dan harga harus valid.'], 400);
    }

    $upd = $pdo->prepare('UPDATE produk SET id_kategori = ?, nama_produk = ?, harga = ?, status = ?, catatan = ? WHERE id_produk = ?');
    $upd->execute([$categoryId, $name, $price, $status, $notes !== '' ? $notes : null, $id]);

    jsonResponse(['success' => true, 'message' => 'Data menu diperbarui.']);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? $body['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID produk tidak valid.'], 400);
    }

    $usedStmt = $pdo->prepare('SELECT COUNT(*) FROM detail_pesanan WHERE id_produk = ?');
    $usedStmt->execute([$id]);
    if ((int) $usedStmt->fetchColumn() > 0) {
        jsonResponse([
            'success' => false,
            'message' => 'Menu sudah tercatat pada riwayat transaksi dan tidak dapat dihapus. Ubah status menjadi Habis saja.'
        ], 409);
    }

    $del = $pdo->prepare('DELETE FROM produk WHERE id_produk = ?');
    $del->execute([$id]);
    jsonResponse(['success' => true, 'message' => 'Menu berhasil dihapus.']);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
