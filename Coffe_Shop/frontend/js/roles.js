// Konfigurasi menu navigasi berdasarkan peran (tanpa emotikon)
const ROLE_MENUS = {
  owner: {
    label: "Menu Owner",
    menus: [
      {
        id: "overview",
        label: "Ringkasan Bisnis",
        icon: "chart",
        title: "Ringkasan Bisnis",
        subtitle: "Pantauan performa penjualan dan operasional toko"
      },
      {
        id: "financial-report",
        label: "Laporan Keuangan",
        icon: "wallet",
        title: "Laporan Keuangan",
        subtitle: "Rekap pemasukan, pengeluaran operasional, dan laba bersih"
      },
      {
        id: "manage-accounts",
        label: "Kelola Admin & Kasir",
        icon: "users",
        title: "Kelola Akun Admin & Kasir",
        subtitle: "Khusus Owner: tambah dan kelola akun Admin serta Kasir"
      },
      {
        id: "store-settings",
        label: "Pengaturan Toko",
        icon: "settings",
        title: "Pengaturan Toko",
        subtitle: "Konfigurasi identitas kedai, pajak, dan jam operasional"
      },
      {
        id: "profile",
        label: "Profil Saya",
        icon: "user",
        title: "Profil Pengguna",
        subtitle: "Lihat dan perbarui informasi akun Anda"
      }
    ]
  },

  admin: {
    label: "Menu Admin",
    menus: [
      {
        id: "manage-menu",
        label: "Kelola Menu & Harga",
        icon: "coffee",
        title: "Kelola Menu & Harga",
        subtitle: "Tambah menu baru, atur harga jual, dan status ketersediaan"
      },
      {
        id: "manage-stock",
        label: "Stok Bahan Baku",
        icon: "box",
        title: "Stok Bahan Baku",
        subtitle: "Pantau persediaan bahan utama dan catat stok masuk"
      },
      {
        id: "transactions",
        label: "Riwayat Transaksi",
        icon: "receipt",
        title: "Riwayat Transaksi",
        subtitle: "Pantau seluruh transaksi masuk dari kasir"
      },
      {
        id: "profile",
        label: "Profil Saya",
        icon: "user",
        title: "Profil Pengguna",
        subtitle: "Lihat dan perbarui informasi akun Anda"
      }
    ]
  },

  kasir: {
    label: "Menu Kasir",
    menus: [
      {
        id: "pos",
        label: "Kasir / Order Baru",
        icon: "cart",
        title: "Kasir & Order Baru",
        subtitle: "Pilih menu pelanggan, atur jumlah, dan proses pembayaran"
      },
      {
        id: "active-orders",
        label: "Pesanan Aktif",
        icon: "clock",
        title: "Pesanan Aktif",
        subtitle: "Pantau antrean pesanan yang sedang disiapkan barista"
      },
      {
        id: "daily-history",
        label: "Riwayat Shift Ini",
        icon: "receipt",
        title: "Riwayat Transaksi Hari Ini",
        subtitle: "Daftar pesanan yang sudah selesai dan lunas pada shift ini"
      },
      {
        id: "profile",
        label: "Profil Saya",
        icon: "user",
        title: "Profil Pengguna",
        subtitle: "Lihat dan perbarui informasi akun Anda"
      }
    ]
  }
};

function getRoleConfig(role) {
  return ROLE_MENUS[role] || ROLE_MENUS.kasir;
}
