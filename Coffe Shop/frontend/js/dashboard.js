const LOW_STOCK_THRESHOLD = 15;

function getStatusFromStock(qty) {
  if (qty <= 0) return "Habis";
  if (qty < LOW_STOCK_THRESHOLD) return "Menipis";
  return "Tersedia";
}

// State statis lokal (pengganti sementara sebelum terhubung ke backend/database)
const appState = {
  menus: [
    { id: 1, name: "Kopi Susu Gula Aren", category: "Espresso Based", price: 24000, stock: 28, notes: "Signature outlet" },
    { id: 2, name: "Americano Iced", category: "Espresso Based", price: 20000, stock: 24, notes: "Double shot arabika" },
    { id: 3, name: "Caffe Latte", category: "Espresso Based", price: 25000, stock: 19, notes: "Susu fresh milk" },
    { id: 4, name: "V60 Aceh Gayo", category: "Manual Brew", price: 28000, stock: 12, notes: "Stok biji terbatas" },
    { id: 5, name: "Matcha Latte", category: "Non-Coffee", price: 26000, stock: 20, notes: "Matcha grade A" },
    { id: 6, name: "Croissant Butter", category: "Pastry & Snack", price: 22000, stock: 0, notes: "Batch berikutnya jam 16.00" }
  ],
  stocks: [
    { id: 1, name: "Biji Kopi Arabika Gayo", unit: "kg", qty: 18 },
    { id: 2, name: "Susu Fresh Milk", unit: "liter", qty: 8 },
    { id: 3, name: "Gula Aren Cair", unit: "liter", qty: 16 },
    { id: 4, name: "Cup Plastik 16oz", unit: "pcs", qty: 12 }
  ],
  staffs: [
    { id: 1, name: "Andi Pratama", username: "kasir", role: "Kasir", shift: "Pagi (08:00 - 15:00)", status: "Aktif" },
    { id: 2, name: "Rizky Maulana", username: "rizky_barista", role: "Barista", shift: "Pagi (08:00 - 15:00)", status: "Aktif" },
    { id: 3, name: "Dewi Lestari", username: "dewi_kasir", role: "Kasir", shift: "Sore (15:00 - 22:00)", status: "Aktif" }
  ],
  orders: [
    {
      id: "ORD-101",
      customer: "Rina",
      type: "Dine-in",
      payment: "QRIS",
      itemsSummary: "2x Kopi Susu Gula Aren, 1x Croissant Butter",
      total: 70000,
      status: "Diproses",
      time: "14:40"
    },
    {
      id: "ORD-102",
      customer: "Bagas",
      type: "Takeaway",
      payment: "Tunai",
      itemsSummary: "1x Americano Iced",
      total: 20000,
      status: "Siap Diambil",
      time: "14:48"
    },
    {
      id: "ORD-100",
      customer: "Tania",
      type: "Dine-in",
      payment: "Debit",
      itemsSummary: "1x Matcha Latte, 1x V60 Aceh Gayo",
      total: 54000,
      status: "Selesai",
      time: "14:15"
    }
  ],
  financeRows: [
    { period: "Minggu 1", income: 11800000, expense: 7200000 },
    { period: "Minggu 2", income: 12950000, expense: 7600000 },
    { period: "Minggu 3", income: 13400000, expense: 7900000 }
  ],
  storeSettings: {
    storeName: "Kopi Nusantara",
    address: "Jl. Senopati No. 45, Jakarta Selatan",
    taxRate: 10,
    openHours: "08:00 - 22:00 WIB"
  },
  posCart: [],
  posCategory: "Semua",
  activeMenu: null,
  currentUser: null
};

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getBadgeClass(status) {
  const map = {
    Tersedia: "available",
    Aman: "available",
    Aktif: "available",
    Selesai: "available",
    Menipis: "pending",
    Diproses: "pending",
    "Siap Diambil": "info",
    Habis: "unavailable",
    Nonaktif: "unavailable"
  };
  return map[status] || "info";
}

function showBanner(id, message) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = message;
  el.classList.add("visible");
  setTimeout(() => el.classList.remove("visible"), 3200);
}

function renderRoleStats(role) {
  const statsGrid = document.getElementById("statsGrid");
  if (!statsGrid) return;

  const totalIncome = appState.financeRows.reduce((sum, r) => sum + r.income, 0);
  const totalExpense = appState.financeRows.reduce((sum, r) => sum + r.expense, 0);
  const completedOrders = appState.orders.filter((o) => o.status === "Selesai");
  const activeOrders = appState.orders.filter((o) => o.status !== "Selesai");
  const shiftRevenue = completedOrders.reduce((sum, o) => sum + o.total, 0);
  const lowStocks = appState.stocks.filter((s) => getStatusFromStock(s.qty) !== "Tersedia").length;
  const availableMenus = appState.menus.filter((m) => getStatusFromStock(m.stock) !== "Habis").length;
  const managedAccounts = getAllAccounts().filter((a) => a.role === "admin" || a.role === "kasir");

  const statsByRole = {
    owner: [
      { label: "Total Pemasukan", value: formatRupiah(totalIncome), meta: "Akumulasi 3 minggu terakhir" },
      { label: "Estimasi Laba Bersih", value: formatRupiah(totalIncome - totalExpense), meta: "Setelah biaya operasional" },
      { label: "Akun Admin & Kasir", value: `${managedAccounts.length} Akun`, meta: "Terdaftar di sistem toko" },
      { label: "Menu Terdaftar", value: `${appState.menus.length} Item`, meta: `${availableMenus} menu berstatus tersedia` }
    ],
    admin: [
      { label: "Total Menu", value: `${appState.menus.length} Item`, meta: `${availableMenus} tersedia untuk dijual` },
      { label: "Stok Perlu Perhatian", value: `${lowStocks} Bahan`, meta: "Status menipis atau habis" },
      { label: "Menu Siap Jual", value: `${availableMenus} Item`, meta: "Aktif di katalog kasir" },
      { label: "Total Transaksi", value: `${appState.orders.length} Order`, meta: `${activeOrders.length} sedang diproses` }
    ],
    kasir: [
      { label: "Antrean Aktif", value: `${activeOrders.length} Pesanan`, meta: "Diproses & siap diambil" },
      { label: "Pesanan Selesai", value: `${completedOrders.length} Order`, meta: "Shift berjalan hari ini" },
      { label: "Menu Siap Jual", value: `${availableMenus} Item`, meta: "Dapat langsung dipesan" },
      { label: "Kas Masuk Shift", value: formatRupiah(shiftRevenue), meta: "Dari pesanan berstatus selesai" }
    ]
  };

  const cards = statsByRole[role] || statsByRole.kasir;
  statsGrid.innerHTML = cards
    .map(
      (stat) => `
      <article class="stat-card">
        <p class="stat-label">${escapeHtml(stat.label)}</p>
        <p class="stat-value">${escapeHtml(stat.value)}</p>
        <p class="stat-meta">${escapeHtml(stat.meta)}</p>
      </article>
    `
    )
    .join("");
}

/* ==================== VIEW: KASIR ==================== */
function renderKasirPos(root) {
  const categories = ["Semua", "Espresso Based", "Manual Brew", "Non-Coffee", "Pastry & Snack"];
  const visibleMenus = appState.menus.filter(
    (m) =>
      getStatusFromStock(m.stock) !== "Habis" &&
      (appState.posCategory === "Semua" || m.category === appState.posCategory)
  );

  const subtotal = appState.posCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = Math.round(subtotal * (appState.storeSettings.taxRate / 100));
  const grandTotal = subtotal + tax;

  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Daftar Menu Coffee Shop</h2>
            <p class="card-subtitle">Klik tombol tambah untuk memasukkan item ke keranjang pesanan</p>
          </div>
          <div class="filter-bar">
            ${categories
              .map(
                (cat) =>
                  `<button type="button" class="filter-pill${
                    appState.posCategory === cat ? " active" : ""
                  }" data-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
              )
              .join("")}
          </div>
        </div>

        <div class="pos-menu-grid">
          ${visibleMenus
            .map(
              (item) => `
              <div class="pos-item-card">
                <div>
                  <div class="pos-item-cat">${escapeHtml(item.category)}</div>
                  <div class="pos-item-name">${escapeHtml(item.name)}</div>
                </div>
                <div class="pos-item-bottom">
                  <span class="pos-item-price">${formatRupiah(item.price)}</span>
                  <button type="button" class="btn btn-primary btn-sm" data-add-menu="${item.id}">
                    <span class="icon">${getIcon("plus")}</span>
                    <span>Tambah</span>
                  </button>
                </div>
              </div>
            `
            )
            .join("")}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Keranjang &amp; Pembayaran</h2>
            <p class="card-subtitle">Lengkapi detail pelanggan sebelum memproses pesanan</p>
          </div>
        </div>

        <div id="posFeedback" class="feedback-banner" role="status"></div>

        <div class="cart-list">
          ${
            appState.posCart.length === 0
              ? `<div class="cart-empty">Belum ada item di keranjang. Pilih menu di sebelah kiri.</div>`
              : appState.posCart
                  .map(
                    (c) => `
                    <div class="cart-row">
                      <div class="cart-row-info">
                        <strong>${escapeHtml(c.name)}</strong>
                        <span>${formatRupiah(c.price)} x ${c.qty} = ${formatRupiah(c.price * c.qty)}</span>
                      </div>
                      <div class="qty-control">
                        <button type="button" class="qty-btn" data-qty-dec="${c.id}">-</button>
                        <span>${c.qty}</span>
                        <button type="button" class="qty-btn" data-qty-inc="${c.id}">+</button>
                      </div>
                    </div>
                  `
                  )
                  .join("")
          }
        </div>

        <div class="cart-summary">
          <div class="cart-summary-row">
            <span>Subtotal</span>
            <span>${formatRupiah(subtotal)}</span>
          </div>
          <div class="cart-summary-row">
            <span>Pajak (${appState.storeSettings.taxRate}%)</span>
            <span>${formatRupiah(tax)}</span>
          </div>
          <div class="cart-summary-total">
            <span>Total Bayar</span>
            <span>${formatRupiah(grandTotal)}</span>
          </div>
        </div>

        <form id="posCheckoutForm" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="customerName">Nama Pelanggan</label>
            <input id="customerName" type="text" class="form-control" placeholder="Contoh: Budi" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="orderType">Tipe Pesanan</label>
            <select id="orderType" class="form-control">
              <option value="Dine-in">Dine-in</option>
              <option value="Takeaway">Takeaway</option>
            </select>
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="paymentMethod">Metode Pembayaran</label>
            <select id="paymentMethod" class="form-control">
              <option value="QRIS">QRIS</option>
              <option value="Tunai">Tunai</option>
              <option value="Debit">Kartu Debit</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="button" id="clearCartBtn" class="btn btn-outline">Kosongkan</button>
            <button type="submit" class="btn btn-primary">Proses Pembayaran</button>
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.posCategory = btn.dataset.cat;
      renderKasirPos(root);
    });
  });

  root.querySelectorAll("[data-add-menu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.addMenu);
      const menu = appState.menus.find((m) => m.id === id);
      if (!menu) return;
      const existing = appState.posCart.find((c) => c.id === id);
      if (existing) {
        existing.qty += 1;
      } else {
        appState.posCart.push({ id: menu.id, name: menu.name, price: menu.price, qty: 1 });
      }
      renderKasirPos(root);
    });
  });

  root.querySelectorAll("[data-qty-inc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = appState.posCart.find((c) => c.id === Number(btn.dataset.qtyInc));
      if (item) item.qty += 1;
      renderKasirPos(root);
    });
  });

  root.querySelectorAll("[data-qty-dec]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.qtyDec);
      const item = appState.posCart.find((c) => c.id === id);
      if (!item) return;
      item.qty -= 1;
      if (item.qty <= 0) {
        appState.posCart = appState.posCart.filter((c) => c.id !== id);
      }
      renderKasirPos(root);
    });
  });

  const clearBtn = document.getElementById("clearCartBtn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      appState.posCart = [];
      renderKasirPos(root);
    });
  }

  const checkoutForm = document.getElementById("posCheckoutForm");
  if (checkoutForm) {
    checkoutForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (appState.posCart.length === 0) {
        showBanner("posFeedback", "Keranjang masih kosong. Pilih minimal satu menu.");
        return;
      }
      const customer = document.getElementById("customerName").value.trim() || "Pelanggan";
      const type = document.getElementById("orderType").value;
      const payment = document.getElementById("paymentMethod").value;
      const now = new Date();
      const time = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const newOrder = {
        id: `ORD-${100 + appState.orders.length + 1}`,
        customer,
        type,
        payment,
        itemsSummary: appState.posCart.map((c) => `${c.qty}x ${c.name}`).join(", "),
        total: grandTotal,
        status: "Diproses",
        time
      };

      appState.posCart.forEach((cartItem) => {
        const menu = appState.menus.find((m) => m.id === cartItem.id);
        if (menu) {
          menu.stock = Math.max(0, menu.stock - cartItem.qty);
        }
      });

      appState.orders.unshift(newOrder);
      appState.posCart = [];
      renderRoleStats(appState.currentUser.role);
      renderKasirPos(root);
      showBanner("posFeedback", `Pesanan ${newOrder.id} (${customer}) masuk ke antrean Diproses.`);
    });
  }
}

function renderOrdersTable(root, onlyActive) {
  const rows = onlyActive
    ? appState.orders.filter((o) => o.status !== "Selesai")
    : appState.orders.filter((o) => o.status === "Selesai");

  root.innerHTML = `
    <div class="content-single">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">${onlyActive ? "Antrean Pesanan Aktif" : "Transaksi Selesai Shift Ini"}</h2>
            <p class="card-subtitle">${
              onlyActive
                ? "Perbarui status pesanan dari Diproses menjadi Siap Diambil hingga Selesai"
                : "Daftar pesanan yang telah diselesaikan dan masuk ke kas shift"
            }</p>
          </div>
        </div>

        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Waktu</th>
                <th>Pelanggan</th>
                <th>Tipe</th>
                <th>Detail Pesanan</th>
                <th>Metode</th>
                <th>Total</th>
                <th>Status</th>
                ${onlyActive ? "<th>Aksi</th>" : ""}
              </tr>
            </thead>
            <tbody>
              ${
                rows.length === 0
                  ? `<tr><td colspan="${onlyActive ? 9 : 8}">Belum ada data pesanan pada daftar ini.</td></tr>`
                  : rows
                      .map(
                        (order) => `
                        <tr>
                          <td><strong>${escapeHtml(order.id)}</strong></td>
                          <td>${escapeHtml(order.time)}</td>
                          <td>${escapeHtml(order.customer)}</td>
                          <td>${escapeHtml(order.type)}</td>
                          <td>${escapeHtml(order.itemsSummary)}</td>
                          <td>${escapeHtml(order.payment)}</td>
                          <td>${formatRupiah(order.total)}</td>
                          <td><span class="status-badge ${getBadgeClass(order.status)}">${escapeHtml(order.status)}</span></td>
                          ${
                            onlyActive
                              ? `<td>
                                  <button type="button" class="btn btn-outline btn-sm" data-advance-order="${escapeHtml(order.id)}">
                                    ${order.status === "Diproses" ? "Tandai Siap" : "Selesaikan"}
                                  </button>
                                </td>`
                              : ""
                          }
                        </tr>
                      `
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  if (onlyActive) {
    root.querySelectorAll("[data-advance-order]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const order = appState.orders.find((o) => o.id === btn.dataset.advanceOrder);
        if (!order) return;
        order.status = order.status === "Diproses" ? "Siap Diambil" : "Selesai";
        renderRoleStats(appState.currentUser.role);
        renderOrdersTable(root, true);
      });
    });
  }
}

/* ==================== VIEW: ADMIN ==================== */
function renderAdminMenuManagement(root) {
  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Daftar Menu Coffee Shop</h2>
            <p class="card-subtitle">Status otomatis dari stok: Tersedia (&ge; 15), Menipis (&lt; 15), Habis (0)</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Menu</th>
                <th>Kategori</th>
                <th>Harga</th>
                <th>Stok</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${appState.menus
                .map((m) => {
                  const status = getStatusFromStock(m.stock);
                  return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(m.name)}</strong><br />
                      <small style="color:var(--text-secondary)">${escapeHtml(m.notes || "-")}</small>
                    </td>
                    <td>${escapeHtml(m.category)}</td>
                    <td>${formatRupiah(m.price)}</td>
                    <td><strong>${m.stock}</strong> porsi</td>
                    <td><span class="status-badge ${getBadgeClass(status)}">${escapeHtml(status)}</span></td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm" data-dec-menu-stock="${m.id}">-1</button>
                      <button type="button" class="btn btn-outline btn-sm" data-inc-menu-stock="${m.id}">+5</button>
                      <button type="button" class="btn btn-danger-ghost btn-sm icon" data-delete-menu="${m.id}" aria-label="Hapus menu">
                        ${getIcon("trash")}
                      </button>
                    </td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Tambah Menu Baru</h2>
            <p class="card-subtitle">Status otomatis ditentukan dari jumlah stok awal</p>
          </div>
        </div>
        <div id="menuFeedback" class="feedback-banner" role="status"></div>
        <form id="adminMenuForm" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="menuName">Nama Menu</label>
            <input id="menuName" type="text" class="form-control" placeholder="Contoh: Caramel Macchiato" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="menuCat">Kategori</label>
            <select id="menuCat" class="form-control">
              <option value="Espresso Based">Espresso Based</option>
              <option value="Manual Brew">Manual Brew</option>
              <option value="Non-Coffee">Non-Coffee</option>
              <option value="Pastry & Snack">Pastry &amp; Snack</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="menuPrice">Harga (Rp)</label>
            <input id="menuPrice" type="number" min="1000" step="500" class="form-control" placeholder="28000" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="menuStock">Stok Awal (porsi)</label>
            <input id="menuStock" type="number" min="0" class="form-control" value="20" required />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="menuNotes">Catatan</label>
            <input id="menuNotes" type="text" class="form-control" placeholder="Keterangan singkat..." />
          </div>
          <div class="form-actions">
            <button type="reset" class="btn btn-outline">Reset</button>
            <button type="submit" class="btn btn-primary">Simpan Menu</button>
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-inc-menu-stock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = appState.menus.find((m) => m.id === Number(btn.dataset.incMenuStock));
      if (!item) return;
      item.stock += 5;
      renderRoleStats(appState.currentUser.role);
      renderAdminMenuManagement(root);
    });
  });

  root.querySelectorAll("[data-dec-menu-stock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = appState.menus.find((m) => m.id === Number(btn.dataset.decMenuStock));
      if (!item) return;
      item.stock = Math.max(0, item.stock - 1);
      renderRoleStats(appState.currentUser.role);
      renderAdminMenuManagement(root);
    });
  });

  root.querySelectorAll("[data-delete-menu]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.menus = appState.menus.filter((m) => m.id !== Number(btn.dataset.deleteMenu));
      renderRoleStats(appState.currentUser.role);
      renderAdminMenuManagement(root);
    });
  });

  const form = document.getElementById("adminMenuForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("menuName").value.trim();
      const category = document.getElementById("menuCat").value;
      const price = Number(document.getElementById("menuPrice").value);
      const stock = Math.max(0, Number(document.getElementById("menuStock").value) || 0);
      const notes = document.getElementById("menuNotes").value.trim();
      if (!name || price <= 0) return;

      appState.menus.unshift({
        id: Date.now(),
        name,
        category,
        price,
        stock,
        notes: notes || "Menu baru"
      });

      renderRoleStats(appState.currentUser.role);
      renderAdminMenuManagement(root);
      showBanner("menuFeedback", `Menu "${name}" ditambahkan dengan status ${getStatusFromStock(stock)}.`);
    });
  }
}

function renderAdminStockManagement(root) {
  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Inventaris Bahan Baku</h2>
            <p class="card-subtitle">Status otomatis dari jumlah stok: Tersedia (&ge; 15), Menipis (&lt; 15), Habis (0)</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Bahan Baku</th>
                <th>Stok Saat Ini</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${appState.stocks
                .map((s) => {
                  const status = getStatusFromStock(s.qty);
                  return `
                  <tr>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td>${s.qty} ${escapeHtml(s.unit)}</td>
                    <td><span class="status-badge ${getBadgeClass(status)}">${escapeHtml(status)}</span></td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm" data-dec-stock="${s.id}">-1</button>
                      <button type="button" class="btn btn-outline btn-sm" data-restock="${s.id}">+5 ${escapeHtml(s.unit)}</button>
                    </td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Catat Bahan Baru</h2>
            <p class="card-subtitle">Status otomatis Menipis jika stok awal di bawah ${LOW_STOCK_THRESHOLD}</p>
          </div>
        </div>
        <div id="stockFeedback" class="feedback-banner" role="status"></div>
        <form id="stockForm" class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="stockName">Nama Bahan</label>
            <input id="stockName" type="text" class="form-control" placeholder="Contoh: Sirup Hazelnut" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="stockQty">Jumlah Awal</label>
            <input id="stockQty" type="number" min="0" class="form-control" placeholder="10" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="stockUnit">Satuan</label>
            <input id="stockUnit" type="text" class="form-control" placeholder="botol / kg / pcs" required />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Tambah Bahan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-restock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stock = appState.stocks.find((s) => s.id === Number(btn.dataset.restock));
      if (!stock) return;
      stock.qty += 5;
      renderRoleStats(appState.currentUser.role);
      renderAdminStockManagement(root);
    });
  });

  root.querySelectorAll("[data-dec-stock]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const stock = appState.stocks.find((s) => s.id === Number(btn.dataset.decStock));
      if (!stock) return;
      stock.qty = Math.max(0, stock.qty - 1);
      renderRoleStats(appState.currentUser.role);
      renderAdminStockManagement(root);
    });
  });

  const stockForm = document.getElementById("stockForm");
  if (stockForm) {
    stockForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("stockName").value.trim();
      const qty = Math.max(0, Number(document.getElementById("stockQty").value) || 0);
      const unit = document.getElementById("stockUnit").value.trim();
      if (!name || !unit) return;

      appState.stocks.unshift({ id: Date.now(), name, qty, unit });
      renderRoleStats(appState.currentUser.role);
      renderAdminStockManagement(root);
      showBanner("stockFeedback", `Bahan "${name}" ditambahkan dengan status ${getStatusFromStock(qty)}.`);
    });
  }
}

/* ==================== VIEW: PROFIL (SEMUA PERAN) ==================== */
function getInitials(name) {
  return String(name || "U")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function renderProfileView(root) {
  const user = appState.currentUser;
  if (!user) return;

  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="profile-header-box">
          <div class="profile-avatar">${escapeHtml(getInitials(user.name))}</div>
          <div>
            <h2 class="card-title">${escapeHtml(user.name)}</h2>
            <p class="card-subtitle">@${escapeHtml(user.username)}</p>
            <div style="margin-top:6px;">
              <span class="role-badge ${escapeHtml(user.role)}">${escapeHtml(user.role)}</span>
            </div>
          </div>
        </div>

        <div class="profile-meta-list">
          <div class="profile-meta-item">
            <span class="profile-meta-label">Email</span>
            <strong>${escapeHtml(user.email || "-")}</strong>
          </div>
          <div class="profile-meta-item">
            <span class="profile-meta-label">Nomor HP</span>
            <strong>${escapeHtml(user.phone || "-")}</strong>
          </div>
          <div class="profile-meta-item">
            <span class="profile-meta-label">Penempatan Outlet</span>
            <strong>${escapeHtml(user.outlet || "Kopi Nusantara Pusat")}</strong>
          </div>
          <div class="profile-meta-item">
            <span class="profile-meta-label">Status Akun</span>
            <span class="status-badge available">Aktif</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Edit Profil Saya</h2>
            <p class="card-subtitle">Perubahan disimpan secara lokal pada sesi browser (versi statis)</p>
          </div>
        </div>

        <div id="profileFeedback" class="feedback-banner" role="status"></div>

        <form id="profileForm" class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="profName">Nama Lengkap</label>
            <input id="profName" type="text" class="form-control" value="${escapeHtml(user.name)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="profEmail">Email</label>
            <input id="profEmail" type="email" class="form-control" value="${escapeHtml(user.email || "")}" placeholder="nama@kopinusantara.id" />
          </div>
          <div class="form-group">
            <label class="form-label" for="profPhone">Nomor HP</label>
            <input id="profPhone" type="text" class="form-control" value="${escapeHtml(user.phone || "")}" placeholder="0812-xxxx-xxxx" />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="profPassword">Password Baru (Opsional)</label>
            <input id="profPassword" type="password" class="form-control" placeholder="Kosongkan jika tidak ingin mengganti password" />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Simpan Perubahan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById("profileForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("profName").value.trim();
      const email = document.getElementById("profEmail").value.trim();
      const phone = document.getElementById("profPhone").value.trim();
      const password = document.getElementById("profPassword").value;
      if (!name) return;

      const updated = updateUserProfile({ name, email, phone, password });
      if (updated) {
        appState.currentUser = updated;
        refreshHeaderUser(updated);
        renderProfileView(root);
        showBanner("profileFeedback", "Profil berhasil diperbarui.");
      }
    });
  }
}

/* ==================== VIEW: OWNER - KELOLA ADMIN & KASIR ==================== */
function renderOwnerAccountManagement(root) {
  if (appState.currentUser?.role !== "owner") {
    root.innerHTML = `
      <div class="content-single">
        <div class="card">
          <h2 class="card-title">Akses Ditolak</h2>
          <p class="card-subtitle">Hanya Owner yang memiliki izin untuk menambahkan atau mengelola akun Admin dan Kasir.</p>
        </div>
      </div>
    `;
    return;
  }

  const accounts = getAllAccounts().filter((a) => a.role === "admin" || a.role === "kasir");

  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Daftar Akun Admin &amp; Kasir</h2>
            <p class="card-subtitle">Akun yang ditambahkan dapat langsung digunakan untuk login statis</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama</th>
                <th>Username</th>
                <th>Peran</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${
                accounts.length === 0
                  ? `<tr><td colspan="5">Belum ada akun Admin atau Kasir.</td></tr>`
                  : accounts
                      .map(
                        (u) => `
                        <tr>
                          <td>
                            <strong>${escapeHtml(u.name)}</strong><br />
                            <small style="color:var(--text-secondary)">${escapeHtml(u.email || "-")}</small>
                          </td>
                          <td>${escapeHtml(u.username)}</td>
                          <td><span class="role-badge ${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></td>
                          <td><span class="status-badge ${getBadgeClass(u.status || "Aktif")}">${escapeHtml(u.status || "Aktif")}</span></td>
                          <td>
                            <button type="button" class="btn btn-outline btn-sm" data-toggle-acc="${u.id}">
                              ${u.status === "Nonaktif" ? "Aktifkan" : "Nonaktifkan"}
                            </button>
                          </td>
                        </tr>
                      `
                      )
                      .join("")
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Tambah Akun Admin / Kasir</h2>
            <p class="card-subtitle">Hak akses khusus Owner untuk mendaftarkan pengguna baru</p>
          </div>
        </div>
        <div id="accountFeedback" class="feedback-banner" role="status"></div>
        <form id="ownerAccountForm" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="accName">Nama Lengkap</label>
            <input id="accName" type="text" class="form-control" placeholder="Contoh: Rina Wijaya" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="accUsername">Username</label>
            <input id="accUsername" type="text" class="form-control" placeholder="Contoh: rina_kasir" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="accRole">Peran</label>
            <select id="accRole" class="form-control">
              <option value="kasir">Kasir</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="accPassword">Password Awal</label>
            <input id="accPassword" type="password" class="form-control" placeholder="Minimal 6 karakter" required />
          </div>
          <div class="form-actions">
            <button type="reset" class="btn btn-outline">Reset</button>
            <button type="submit" class="btn btn-primary">Buat Akun</button>
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-toggle-acc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = Number(btn.dataset.toggleAcc);
      const all = getAllAccounts();
      const target = all.find((a) => a.id === id);
      if (!target) return;
      target.status = target.status === "Nonaktif" ? "Aktif" : "Nonaktif";
      saveAllAccounts(all);
      renderRoleStats(appState.currentUser.role);
      renderOwnerAccountManagement(root);
    });
  });

  const form = document.getElementById("ownerAccountForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("accName").value.trim();
      const username = document.getElementById("accUsername").value.trim().toLowerCase();
      const role = document.getElementById("accRole").value;
      const password = document.getElementById("accPassword").value;

      if (!name || !username || !password) return;

      const all = getAllAccounts();
      if (all.some((a) => a.username.toLowerCase() === username)) {
        showBanner("accountFeedback", `Username "${username}" sudah terdaftar.`);
        return;
      }

      all.unshift({
        id: Date.now(),
        username,
        password,
        name,
        role,
        email: `${username}@kopinusantara.id`,
        phone: "-",
        outlet: appState.storeSettings.storeName,
        status: "Aktif"
      });
      saveAllAccounts(all);
      renderRoleStats(appState.currentUser.role);
      renderOwnerAccountManagement(root);
      showBanner("accountFeedback", `Akun ${role} "${name}" (${username}) berhasil dibuat.`);
    });
  }
}

function renderAllTransactions(root) {
  root.innerHTML = `
    <div class="content-single">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Seluruh Riwayat Transaksi</h2>
            <p class="card-subtitle">Data transaksi dari kasir (aktif maupun selesai)</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Waktu</th>
                <th>Pelanggan</th>
                <th>Detail</th>
                <th>Metode</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${appState.orders
                .map(
                  (o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.id)}</strong></td>
                    <td>${escapeHtml(o.time)}</td>
                    <td>${escapeHtml(o.customer)}</td>
                    <td>${escapeHtml(o.itemsSummary)}</td>
                    <td>${escapeHtml(o.payment)}</td>
                    <td>${formatRupiah(o.total)}</td>
                    <td><span class="status-badge ${getBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

/* ==================== VIEW: OWNER ==================== */
function buildWeeklyRevenueChartSvg(rows) {
  const width = 520;
  const height = 220;
  const padLeft = 56;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...rows.map((r) => Math.max(r.income, r.expense))
  );
  const niceMax = Math.ceil(maxVal / 5000000) * 5000000;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const y = padTop + plotH * (1 - ratio);
    const val = Math.round((niceMax * ratio) / 1000000);
    return `
      <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#ece4dc" stroke-width="1" />
      <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7d6e64">${val} jt</text>
    `;
  });

  const groupW = plotW / Math.max(rows.length, 1);
  const barW = Math.min(26, groupW * 0.28);
  const gap = 6;

  const bars = rows.map((r, i) => {
    const centerX = padLeft + groupW * i + groupW / 2;
    const incomeH = (r.income / niceMax) * plotH;
    const expenseH = (r.expense / niceMax) * plotH;
    const incomeY = padTop + plotH - incomeH;
    const expenseY = padTop + plotH - expenseH;

    return `
      <g>
        <rect x="${centerX - barW - gap / 2}" y="${incomeY}" width="${barW}" height="${incomeH}" rx="4" fill="#b46531">
          <title>${escapeHtml(r.period)} - Pemasukan: ${formatRupiah(r.income)}</title>
        </rect>
        <rect x="${centerX + gap / 2}" y="${expenseY}" width="${barW}" height="${expenseH}" rx="4" fill="#3d281d">
          <title>${escapeHtml(r.period)} - Pengeluaran: ${formatRupiah(r.expense)}</title>
        </rect>
        <text x="${centerX}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#5e5047">${escapeHtml(r.period)}</text>
      </g>
    `;
  });

  return `
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Grafik Pemasukan dan Pengeluaran Mingguan">
      ${gridLines.join("")}
      ${bars.join("")}
    </svg>
  `;
}

function buildCategoryDonutChart() {
  const categoryTotals = [
    { label: "Espresso Based", value: 52, color: "#b46531" },
    { label: "Non-Coffee", value: 22, color: "#d99b66" },
    { label: "Manual Brew", value: 16, color: "#5c3a28" },
    { label: "Pastry & Snack", value: 10, color: "#2c1e16" }
  ];

  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments = categoryTotals.map((item) => {
    const dash = (item.value / 100) * circumference;
    const seg = `
      <circle
        cx="84"
        cy="84"
        r="${radius}"
        fill="transparent"
        stroke="${item.color}"
        stroke-width="22"
        stroke-dasharray="${dash} ${circumference - dash}"
        stroke-dashoffset="${-offset}"
      >
        <title>${escapeHtml(item.label)}: ${item.value}%</title>
      </circle>
    `;
    offset += dash;
    return seg;
  });

  const svg = `
    <svg viewBox="0 0 168 168" class="chart-svg" role="img" aria-label="Grafik Persentase Penjualan per Kategori">
      <g transform="rotate(-90 84 84)">
        ${segments.join("")}
      </g>
      <text x="84" y="80" text-anchor="middle" font-size="18" font-weight="700" fill="#1f1713">100%</text>
      <text x="84" y="98" text-anchor="middle" font-size="10" fill="#6b5d54">Penjualan</text>
    </svg>
  `;

  const legend = categoryTotals
    .map(
      (item) => `
      <div class="donut-legend-row">
        <span class="donut-legend-left">
          <span class="legend-dot" style="background:${item.color};"></span>
          <span>${escapeHtml(item.label)}</span>
        </span>
        <span class="donut-legend-val">${item.value}%</span>
      </div>
    `
    )
    .join("");

  return { svg, legend };
}

function renderOwnerOverview(root) {
  const weeklySvg = buildWeeklyRevenueChartSvg(appState.financeRows);
  const donut = buildCategoryDonutChart();

  root.innerHTML = `
    <div class="charts-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Grafik Pemasukan &amp; Pengeluaran</h2>
            <p class="card-subtitle">Perbandingan mingguan dalam jutaan rupiah</p>
          </div>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot" style="background:#b46531;"></span>Pemasukan</span>
            <span class="legend-item"><span class="legend-dot" style="background:#3d281d;"></span>Pengeluaran</span>
          </div>
        </div>
        <div class="chart-svg-wrap">
          ${weeklySvg}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Komposisi Penjualan</h2>
            <p class="card-subtitle">Persentase kontribusi per kategori menu</p>
          </div>
        </div>
        <div class="donut-layout">
          <div class="donut-svg-wrap">
            ${donut.svg}
          </div>
          <div class="donut-legend-list">
            ${donut.legend}
          </div>
        </div>
      </div>
    </div>

    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Performa Menu Unggulan</h2>
            <p class="card-subtitle">Ringkasan harga dan status ketersediaan menu saat ini</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Menu</th>
                <th>Kategori</th>
                <th>Harga Jual</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${appState.menus
                .map((m) => {
                  const status = getStatusFromStock(m.stock);
                  return `
                  <tr>
                    <td><strong>${escapeHtml(m.name)}</strong></td>
                    <td>${escapeHtml(m.category)}</td>
                    <td>${formatRupiah(m.price)} (${m.stock} porsi)</td>
                    <td><span class="status-badge ${getBadgeClass(status)}">${escapeHtml(status)}</span></td>
                  </tr>
                `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Transaksi Terbaru</h2>
            <p class="card-subtitle">Pantauan order masuk terbaru di toko</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Kode</th>
                <th>Pelanggan</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${appState.orders
                .slice(0, 5)
                .map(
                  (o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.id)}</strong></td>
                    <td>${escapeHtml(o.customer)}</td>
                    <td>${formatRupiah(o.total)}</td>
                    <td><span class="status-badge ${getBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderOwnerFinancialReport(root) {
  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Rekap Keuangan Mingguan</h2>
            <p class="card-subtitle">Perbandingan pemasukan, pengeluaran, dan laba bersih</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Periode</th>
                <th>Pemasukan</th>
                <th>Pengeluaran</th>
                <th>Laba Bersih</th>
              </tr>
            </thead>
            <tbody>
              ${appState.financeRows
                .map(
                  (r) => `
                  <tr>
                    <td><strong>${escapeHtml(r.period)}</strong></td>
                    <td>${formatRupiah(r.income)}</td>
                    <td>${formatRupiah(r.expense)}</td>
                    <td><strong>${formatRupiah(r.income - r.expense)}</strong></td>
                  </tr>
                `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Catat Rekap Periode Baru</h2>
            <p class="card-subtitle">Simulasi penambahan laporan pemasukan &amp; pengeluaran</p>
          </div>
        </div>
        <div id="financeFeedback" class="feedback-banner" role="status"></div>
        <form id="financeForm" class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="finPeriod">Periode</label>
            <input id="finPeriod" type="text" class="form-control" placeholder="Contoh: Minggu 4" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="finIncome">Pemasukan (Rp)</label>
            <input id="finIncome" type="number" min="0" class="form-control" placeholder="14000000" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="finExpense">Pengeluaran (Rp)</label>
            <input id="finExpense" type="number" min="0" class="form-control" placeholder="8100000" required />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Simpan Rekap</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById("financeForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const period = document.getElementById("finPeriod").value.trim();
      const income = Number(document.getElementById("finIncome").value);
      const expense = Number(document.getElementById("finExpense").value);
      if (!period) return;

      appState.financeRows.push({ period, income, expense });
      renderRoleStats(appState.currentUser.role);
      renderOwnerFinancialReport(root);
      showBanner("financeFeedback", `Rekap "${period}" berhasil ditambahkan.`);
    });
  }
}

function renderOwnerSettings(root) {
  const s = appState.storeSettings;
  root.innerHTML = `
    <div class="content-single">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Pengaturan Profil Toko</h2>
            <p class="card-subtitle">Perubahan tarif pajak akan otomatis diterapkan pada perhitungan POS kasir</p>
          </div>
        </div>
        <div id="settingsFeedback" class="feedback-banner" role="status"></div>
        <form id="settingsForm" class="form-grid">
          <div class="form-group">
            <label class="form-label" for="setStoreName">Nama Kedai</label>
            <input id="setStoreName" type="text" class="form-control" value="${escapeHtml(s.storeName)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="setTaxRate">Tarif Pajak (%)</label>
            <input id="setTaxRate" type="number" min="0" max="25" class="form-control" value="${s.taxRate}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="setOpenHours">Jam Operasional</label>
            <input id="setOpenHours" type="text" class="form-control" value="${escapeHtml(s.openHours)}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="setAddress">Alamat Utama</label>
            <input id="setAddress" type="text" class="form-control" value="${escapeHtml(s.address)}" required />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Simpan Pengaturan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById("settingsForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      appState.storeSettings.storeName = document.getElementById("setStoreName").value.trim();
      appState.storeSettings.taxRate = Number(document.getElementById("setTaxRate").value) || 0;
      appState.storeSettings.openHours = document.getElementById("setOpenHours").value.trim();
      appState.storeSettings.address = document.getElementById("setAddress").value.trim();
      showBanner("settingsFeedback", "Pengaturan toko berhasil diperbarui.");
    });
  }
}

/* ==================== ROUTER MENU ==================== */
function renderWorkspaceForMenu(menuItem) {
  appState.activeMenu = menuItem;

  const pageTitle = document.getElementById("pageTitle");
  const pageSubtitle = document.getElementById("pageSubtitle");
  const root = document.getElementById("workspaceRoot");
  if (!root) return;

  if (pageTitle) pageTitle.textContent = menuItem.title;
  if (pageSubtitle) pageSubtitle.textContent = menuItem.subtitle || "";

  switch (menuItem.id) {
    case "pos":
      renderKasirPos(root);
      break;
    case "active-orders":
      renderOrdersTable(root, true);
      break;
    case "daily-history":
      renderOrdersTable(root, false);
      break;
    case "manage-menu":
      renderAdminMenuManagement(root);
      break;
    case "manage-stock":
      renderAdminStockManagement(root);
      break;
    case "manage-accounts":
      renderOwnerAccountManagement(root);
      break;
    case "transactions":
      renderAllTransactions(root);
      break;
    case "profile":
      renderProfileView(root);
      break;
    case "overview":
      renderOwnerOverview(root);
      break;
    case "financial-report":
      renderOwnerFinancialReport(root);
      break;
    case "store-settings":
      renderOwnerSettings(root);
      break;
    default:
      renderOwnerOverview(root);
  }
}

function initDashboard() {
  const user = requireAuth();
  if (!user) return;
  appState.currentUser = user;

  renderRoleStats(user.role);
  renderAppLayout(user, renderWorkspaceForMenu);
}

document.addEventListener("DOMContentLoaded", initDashboard);
