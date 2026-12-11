<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/../includes/http.php';

$pdo = getPDO();
$user = requireAuthUser($pdo, ['kasir', 'admin', 'owner']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$body = getJsonBody();

if ($method === 'POST') {
    $items = $body['items'] ?? [];
    if (!is_array($items) || count($items) === 0) {
        jsonResponse(['success' => false, 'message' => 'Keranjang masih kosong. Pilih minimal satu menu.'], 400);
    }

    $customerName = trim((string) ($body['customer'] ?? ''));
    $orderType = ($body['type'] ?? 'Dine-in') === 'Takeaway' ? 'Takeaway' : 'Dine-in';
    $paymentInput = strtolower(trim((string) ($body['payment'] ?? 'qris')));
    $paymentMap = [
        'tunai' => 'tunai',
        'qris' => 'qris',
        'transfer' => 'transfer',
        'debit' => 'transfer',
    ];
    $paymentMethod = $paymentMap[$paymentInput] ?? 'qris';

    $taxRate = (int) ($pdo->query('SELECT tarif_pajak FROM pengaturan_toko WHERE id = 1')->fetchColumn() ?: 0);

    $pdo->beginTransaction();
    try {
        // Ambil atau buat pelanggan
        $customerId = null;
        if ($customerName !== '' && strtolower($customerName) !== 'pelanggan umum') {
            $findCust = $pdo->prepare('SELECT id_pelanggan FROM pelanggan WHERE LOWER(nama) = LOWER(?) LIMIT 1');
            $findCust->execute([$customerName]);
            $foundId = $findCust->fetchColumn();
            if ($foundId) {
                $customerId = (int) $foundId;
            } else {
                $insCust = $pdo->prepare('INSERT INTO pelanggan (nama, no_hp) VALUES (?, NULL)');
                $insCust->execute([$customerName]);
                $customerId = (int) $pdo->lastInsertId();
            }
        }

        $prodStmt = $pdo->prepare('SELECT id_produk, nama_produk, harga, status FROM produk WHERE id_produk = ?');
        $resolvedItems = [];
        $subtotalAll = 0;

        foreach ($items as $item) {
            $prodId = (int) ($item['id'] ?? 0);
            $qty = (int) ($item['qty'] ?? 0);
            if ($prodId <= 0 || $qty <= 0) {
                continue;
            }
            $prodStmt->execute([$prodId]);
            $prod = $prodStmt->fetch();
            if (!$prod) {
                throw new RuntimeException('Salah satu menu tidak ditemukan.');
            }
            if ($prod['status'] === 'habis') {
                throw new RuntimeException("Menu \"{$prod['nama_produk']}\" sedang habis.");
            }
            $unitPrice = (int) $prod['harga'];
            $lineSubtotal = $unitPrice * $qty;
            $subtotalAll += $lineSubtotal;
            $resolvedItems[] = [
                'id_produk' => $prodId,
                'jumlah' => $qty,
                'harga_satuan' => $unitPrice,
                'subtotal' => $lineSubtotal,
            ];
        }

        if (count($resolvedItems) === 0) {
            throw new RuntimeException('Tidak ada item valid di keranjang.');
        }

        $taxAmount = (int) round($subtotalAll * ($taxRate / 100));
        $grandTotal = $subtotalAll + $taxAmount;

        $insOrder = $pdo->prepare("
            INSERT INTO pesanan (id_karyawan, id_pelanggan, tanggal, metode_pembayaran, tipe_pesanan, total, status_pesanan)
            VALUES (?, ?, NOW(), ?, ?, ?, 'Diproses')
        ");
        $insOrder->execute([$user['id'], $customerId, $paymentMethod, $orderType, $grandTotal]);
        $orderId = (int) $pdo->lastInsertId();

        $insDetail = $pdo->prepare('
            INSERT INTO detail_pesanan (id_pesanan, id_produk, jumlah, harga_satuan, subtotal)
            VALUES (?, ?, ?, ?, ?)
        ');
        $resepStmt = $pdo->prepare('SELECT id_bahan, jumlah_pakai FROM resep WHERE id_produk = ?');
        $deductStmt = $pdo->prepare('UPDATE bahan_baku SET stok = GREATEST(0, stok - ?) WHERE id_bahan = ?');

        foreach ($resolvedItems as $ri) {
            $insDetail->execute([$orderId, $ri['id_produk'], $ri['jumlah'], $ri['harga_satuan'], $ri['subtotal']]);

            // Kurangi stok bahan baku sesuai resep produk
            $resepStmt->execute([$ri['id_produk']]);
            foreach ($resepStmt->fetchAll() as $r) {
                $usedQty = (float) $r['jumlah_pakai'] * $ri['jumlah'];
                $deductStmt->execute([$usedQty, (int) $r['id_bahan']]);
            }
        }

        $pdo->commit();
        $code = 'ORD-' . str_pad((string) $orderId, 3, '0', STR_PAD_LEFT);
        jsonResponse([
            'success' => true,
            'id' => $orderId,
            'code' => $code,
            'total' => $grandTotal,
            'message' => "Pesanan $code berhasil masuk ke antrean Diproses.",
        ], 201);
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        jsonResponse(['success' => false, 'message' => $e->getMessage()], 400);
    }
}

if ($method === 'PUT' || $method === 'PATCH') {
    $orderId = (int) ($body['id'] ?? 0);
    if ($orderId <= 0) {
        jsonResponse(['success' => false, 'message' => 'ID pesanan tidak valid.'], 400);
    }

    $stmt = $pdo->prepare('SELECT id_pesanan, status_pesanan FROM pesanan WHERE id_pesanan = ?');
    $stmt->execute([$orderId]);
    $order = $stmt->fetch();
    if (!$order) {
        jsonResponse(['success' => false, 'message' => 'Pesanan tidak ditemukan.'], 404);
    }

    $nextStatus = $body['status'] ?? null;
    if ($nextStatus === null) {
        $nextStatus = match ($order['status_pesanan']) {
            'Diproses' => 'Siap Diambil',
            default => 'Selesai',
        };
    }

    if (!in_array($nextStatus, ['Diproses', 'Siap Diambil', 'Selesai'], true)) {
        jsonResponse(['success' => false, 'message' => 'Status pesanan tidak valid.'], 400);
    }

    $upd = $pdo->prepare('UPDATE pesanan SET status_pesanan = ? WHERE id_pesanan = ?');
    $upd->execute([$nextStatus, $orderId]);

    jsonResponse(['success' => true, 'status' => $nextStatus]);
}

jsonResponse(['success' => false, 'message' => 'Metode HTTP tidak didukung.'], 405);
