<?php
declare(strict_types=1);

ini_set('display_errors', '0');

set_exception_handler(static function (Throwable $e): void {
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store, no-cache, must-revalidate');
    }
    echo json_encode([
        'success' => false,
        'message' => 'Terjadi kesalahan server: ' . $e->getMessage(),
    ], JSON_UNESCAPED_UNICODE);
    exit;
});

function startAppSession(): void
{
    if (session_status() === PHP_SESSION_NONE) {
        $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
            || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
        session_set_cookie_params([
            'lifetime' => 0,
            'path' => '/',
            'secure' => $isHttps,
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
        session_start();
    }
}

function jsonResponse(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

function getJsonBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function mapUserRow(array $row): array
{
    return [
        'id' => (int) $row['id_karyawan'],
        'username' => $row['username'],
        'name' => $row['nama'],
        'role' => $row['peran'],
        'email' => $row['email'] ?? '',
        'phone' => $row['no_hp'] ?? '',
        'outlet' => $row['outlet'] ?? 'Kopi Nusantara',
        'status' => $row['status'] ?? 'Aktif',
    ];
}

function requireAuthUser(PDO $pdo, ?array $allowedRoles = null): array
{
    startAppSession();
    $sessionUser = $_SESSION['user'] ?? null;
    if (!is_array($sessionUser) || empty($sessionUser['id'])) {
        jsonResponse(['success' => false, 'message' => 'Sesi login tidak ditemukan. Silakan login kembali.'], 401);
    }

    $stmt = $pdo->prepare('SELECT id_karyawan, nama, username, peran, email, no_hp, outlet, status FROM karyawan WHERE id_karyawan = ?');
    $stmt->execute([(int) $sessionUser['id']]);
    $row = $stmt->fetch();

    if (!$row) {
        session_destroy();
        jsonResponse(['success' => false, 'message' => 'Akun tidak ditemukan.'], 401);
    }

    if (($row['status'] ?? 'Aktif') === 'Nonaktif') {
        session_destroy();
        jsonResponse(['success' => false, 'message' => 'Akun Anda sedang dinonaktifkan oleh Owner.'], 403);
    }

    $user = mapUserRow($row);
    $_SESSION['user'] = $user;

    if ($allowedRoles !== null && !in_array($user['role'], $allowedRoles, true)) {
        jsonResponse(['success' => false, 'message' => 'Anda tidak memiliki izin untuk aksi ini.'], 403);
    }

    return $user;
}

function resolveProductImage(?string $gambar, string $namaProduk, string $namaKategori): string
{
    if ($gambar !== null && trim($gambar) !== '') {
        return $gambar;
    }

    $name = strtolower($namaProduk);
    $cat = strtolower($namaKategori);

    if (str_contains($name, 'gula aren') || str_contains($name, 'kopi susu')) {
        return 'assets/menu-kopi-susu.jpg';
    }
    if (str_contains($name, 'americano') || str_contains($name, 'espresso')) {
        return 'assets/menu-americano.jpg';
    }
    if (str_contains($name, 'matcha')) {
        return 'assets/menu-matcha-latte.jpg';
    }
    if (str_contains($name, 'latte') || str_contains($name, 'cappuccino')) {
        return 'assets/menu-caffe-latte.jpg';
    }
    if (str_contains($name, 'v60') || str_contains($name, 'gayo')) {
        return 'assets/menu-v60.jpg';
    }
    if (str_contains($name, 'croissant') || str_contains($name, 'roti')) {
        return 'assets/menu-croissant.jpg';
    }

    if (str_contains($cat, 'makanan') || str_contains($cat, 'pastry')) {
        return 'assets/menu-croissant.jpg';
    }
    if (str_contains($cat, 'non')) {
        return 'assets/menu-matcha-latte.jpg';
    }
    return 'assets/menu-v60.jpg';
}
