<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
requireAuthUser($pdo, ['owner']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = getJsonBody();

if ($method === 'POST') {
    $name = trim((string) ($body['name'] ?? ''));
    $username = strtolower(trim((string) ($body['username'] ?? '')));
    $role = ($body['role'] ?? 'kasir') === 'admin' ? 'admin' : 'kasir';
    $password = (string) ($body['password'] ?? '');

    if ($name === '' || $username === '' || $password === '') {
        jsonResponse(['success' => false, 'message' => 'Nama, username, dan password wajib diisi.'], 400);
    }
    if (strlen($password) < 6) {
        jsonResponse(['success' => false, 'message' => 'Password awal minimal 6 karakter.'], 400);
    }

    $dup = $pdo->prepare('SELECT id_karyawan FROM karyawan WHERE LOWER(username) = LOWER(?)');
    $dup->execute([$username]);
    if ($dup->fetch()) {
        jsonResponse(['success' => false, 'message' => "Username \"$username\" sudah terdaftar."], 409);
    }

    $storeName = (string) ($pdo->query('SELECT nama_kedai FROM pengaturan_toko WHERE id = 1')->fetchColumn() ?: 'Kopi Nusantara');
    $email = $username . '@kopinusantara.id';
    $hash = password_hash($password, PASSWORD_DEFAULT);

    $stmt = $pdo->prepare("
        INSERT INTO karyawan (nama, username, password, peran, email, no_hp, outlet, status)
        VALUES (?, ?, ?, ?, ?, NULL, ?, 'Aktif')
    ");
    $stmt->execute([$name, $username, $hash, $role, $email, $storeName]);

    jsonResponse([
        'success' => true,
        'id' => (int) $pdo->lastInsertId(),
        'message' => "Akun $role \"$name\" ($username) berhasil dibuat.",
    ], 201);
}

if ($method === 'PUT' || $method === 'PATCH') {
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID akun tidak valid.'], 400);
    }

    $stmt = $pdo->prepare("SELECT id_karyawan, peran, status FROM karyawan WHERE id_karyawan = ? AND peran IN ('admin', 'kasir')");
    $stmt->execute([$id]);
    $target = $stmt->fetch();
    if (!$target) {
        jsonResponse(['success' => false, 'message' => 'Akun tidak ditemukan.'], 404);
    }

    $nextStatus = ($target['status'] ?? 'Aktif') === 'Nonaktif' ? 'Aktif' : 'Nonaktif';
    $upd = $pdo->prepare('UPDATE karyawan SET status = ? WHERE id_karyawan = ?');
    $upd->execute([$nextStatus, $id]);

    jsonResponse(['success' => true, 'status' => $nextStatus]);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
