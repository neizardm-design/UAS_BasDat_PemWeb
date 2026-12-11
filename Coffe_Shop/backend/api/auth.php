<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

startAppSession();
$pdo = getPDO();
$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'me' && $method === 'GET') {
    $sessionUser = $_SESSION['user'] ?? null;
    if (!is_array($sessionUser) || empty($sessionUser['id'])) {
        jsonResponse(['authenticated' => false, 'user' => null]);
    }

    $stmt = $pdo->prepare('SELECT id_karyawan, nama, username, peran, email, no_hp, outlet, status FROM karyawan WHERE id_karyawan = ?');
    $stmt->execute([(int) $sessionUser['id']]);
    $row = $stmt->fetch();

    if (!$row || ($row['status'] ?? 'Aktif') === 'Nonaktif') {
        $_SESSION = [];
        session_destroy();
        jsonResponse(['authenticated' => false, 'user' => null]);
    }

    $user = mapUserRow($row);
    $_SESSION['user'] = $user;
    jsonResponse(['authenticated' => true, 'user' => $user]);
}

if ($action === 'login' && $method === 'POST') {
    $body = getJsonBody();
    $username = trim((string) ($body['username'] ?? ''));
    $password = (string) ($body['password'] ?? '');

    if ($username === '' || $password === '') {
        jsonResponse(['success' => false, 'message' => 'Username dan password wajib diisi.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id_karyawan, nama, username, password, peran, email, no_hp, outlet, status FROM karyawan WHERE LOWER(username) = LOWER(?) LIMIT 1');
    $stmt->execute([$username]);
    $row = $stmt->fetch();

    if (!$row) {
        jsonResponse(['success' => false, 'message' => 'Username atau password tidak sesuai. Silakan coba lagi.'], 401);
    }

    $storedPassword = (string) $row['password'];
    $validPassword = password_verify($password, $storedPassword);

    // Fallback jika ada akun yang password-nya tersimpan plain-text di SQL, langsung upgrade ke bcrypt
    if (!$validPassword && hash_equals($storedPassword, $password)) {
        $validPassword = true;
        $newHash = password_hash($password, PASSWORD_DEFAULT);
        $upd = $pdo->prepare('UPDATE karyawan SET password = ? WHERE id_karyawan = ?');
        $upd->execute([$newHash, (int) $row['id_karyawan']]);
    }

    if (!$validPassword) {
        jsonResponse(['success' => false, 'message' => 'Username atau password tidak sesuai. Silakan coba lagi.'], 401);
    }

    if (($row['status'] ?? 'Aktif') === 'Nonaktif') {
        jsonResponse(['success' => false, 'message' => 'Akun ini sedang dinonaktifkan oleh Owner.'], 403);
    }

    session_regenerate_id(true);
    $user = mapUserRow($row);
    $_SESSION['user'] = $user;

    jsonResponse(['success' => true, 'user' => $user]);
}

if ($action === 'logout' && ($method === 'POST' || $method === 'GET')) {
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', (bool) $params['secure'], (bool) $params['httponly']);
    }
    session_destroy();
    jsonResponse(['success' => true]);
}

if ($action === 'profile' && ($method === 'PUT' || $method === 'POST')) {
    $currentUser = requireAuthUser($pdo);
    $body = getJsonBody();

    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $phone = trim((string) ($body['phone'] ?? ''));
    $password = (string) ($body['password'] ?? '');

    if ($name === '') {
        jsonResponse(['success' => false, 'message' => 'Nama lengkap tidak boleh kosong.'], 400);
    }

    if ($password !== '') {
        if (strlen($password) < 6) {
            jsonResponse(['success' => false, 'message' => 'Password baru minimal 6 karakter.'], 400);
        }
        $hash = password_hash($password, PASSWORD_DEFAULT);
        $stmt = $pdo->prepare('UPDATE karyawan SET nama = ?, email = ?, no_hp = ?, password = ? WHERE id_karyawan = ?');
        $stmt->execute([$name, $email !== '' ? $email : null, $phone !== '' ? $phone : null, $hash, $currentUser['id']]);
    } else {
        $stmt = $pdo->prepare('UPDATE karyawan SET nama = ?, email = ?, no_hp = ? WHERE id_karyawan = ?');
        $stmt->execute([$name, $email !== '' ? $email : null, $phone !== '' ? $phone : null, $currentUser['id']]);
    }

    $stmt = $pdo->prepare('SELECT id_karyawan, nama, username, peran, email, no_hp, outlet, status FROM karyawan WHERE id_karyawan = ?');
    $stmt->execute([$currentUser['id']]);
    $updated = mapUserRow($stmt->fetch());
    $_SESSION['user'] = $updated;

    jsonResponse(['success' => true, 'user' => $updated]);
}

jsonResponse(['success' => false, 'message' => 'Endpoint auth tidak valid.'], 404);
