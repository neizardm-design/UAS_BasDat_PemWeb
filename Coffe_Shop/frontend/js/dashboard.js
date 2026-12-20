const appState = {
  menus: [],
  categories: [],
  stocks: [],
  orders: [],
  financeRows: [],
  expenseDetails: [],
  categoryBreakdown: [],
  accounts: [],
  stats: {
    totalOrders: 0,
    totalIncome: 0,
    totalExpense: 0,
    activeOrders: 0,
    completedOrders: 0,
    todayRevenue: 0,
    completedRevenue: 0,
    managedAccountsCount: 0
  },
  storeSettings: {
    storeName: "Kopi Nusantara",
    address: "Jl. Senopati No. 45, Jakarta Selatan",
    taxRate: 10,
    openHours: "08:00 - 22:00 WIB"
  },
  posCart: [],
  posCategory: "Semua",
  posStep: "menu",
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
  return String(value ?? "")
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
  setTimeout(() => el.classList.remove("visible"), 3600);
}

async function loadDashboardState() {
  const data = await apiRequest("dashboard.php", { method: "GET" });
  appState.currentUser = data.user;
  appState.storeSettings = data.storeSettings || appState.storeSettings;
  appState.categories = data.categories || [];
  appState.menus = data.menus || [];
  appState.stocks = data.stocks || [];
  appState.orders = data.orders || [];
  appState.financeRows = data.financeRows || [];
  appState.expenseDetails = data.expenseDetails || [];
  appState.categoryBreakdown = data.categoryBreakdown || [];
  appState.accounts = data.accounts || [];
  appState.stats = data.stats || appState.stats;
  return data;
}

async function reloadAndRefreshView(feedbackId = null, feedbackMsg = null) {
  await loadDashboardState();
  renderRoleStats(appState.currentUser.role);
  if (appState.activeMenu) {
    renderWorkspaceForMenu(appState.activeMenu);
  }
  if (feedbackId && feedbackMsg) {
    showBanner(feedbackId, feedbackMsg);
  }
}

function renderRoleStats(role) {
  const statsGrid = document.getElementById("statsGrid");
  if (!statsGrid) return;

  const s = appState.stats;
  const availableMenus = appState.menus.filter((m) => m.statusLabel !== "Habis").length;
  const lowStocks = appState.stocks.filter((st) => st.statusLabel !== "Tersedia").length;

  const statsByRole = {
    owner: [
      {
        label: "Total Pemasukan",
        value: formatRupiah(s.totalIncome),
        meta: `Akumulasi ${s.totalOrders} transaksi di database`
      },
      {
        label: "Estimasi Laba Bersih",
        value: formatRupiah(s.totalIncome - s.totalExpense),
        meta: "Setelah pengeluaran operasional & bahan"
      },
      {
        label: "Akun Admin & Kasir",
        value: `${s.managedAccountsCount} Akun`,
        meta: "Terdaftar di tabel karyawan"
      },
      {
        label: "Menu Terdaftar",
        value: `${appState.menus.length} Item`,
        meta: `${availableMenus} menu berstatus tersedia`
      }
    ],
    admin: [
      {
        label: "Total Menu",
        value: `${appState.menus.length} Item`,
        meta: `${availableMenus} tersedia untuk dijual`
      },
      {
        label: "Stok Perlu Perhatian",
        value: `${lowStocks} Bahan`,
        meta: "Di bawah stok minimum atau habis"
      },
      {
        label: "Menu Siap Jual",
        value: `${availableMenus} Item`,
        meta: "Aktif di katalog kasir"
      },
      {
        label: "Total Transaksi",
        value: `${s.totalOrders} Order`,
        meta: `${s.activeOrders} sedang diproses`
      }
    ],
    kasir: [
      {
        label: "Antrean Aktif",
        value: `${s.activeOrders} Pesanan`,
        meta: "Diproses & siap diambil"
      },
      {
        label: "Pesanan Selesai",
        value: `${s.completedOrders} Order`,
        meta: "Tercatat di database"
      },
      {
        label: "Menu Siap Jual",
        value: `${availableMenus} Item`,
        meta: "Dapat langsung dipesan"
      },
      {
        label: "Total Pemasukan",
        value: formatRupiah(s.completedRevenue),
        meta: "Dari pesanan berstatus selesai"
      }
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
  const categories = ["Semua", ...appState.categories.map((c) => c.name)];
  if (!categories.includes(appState.posCategory)) {
    appState.posCategory = "Semua";
  }

  const visibleMenus = appState.menus.filter(
    (m) =>
      m.statusLabel !== "Habis" &&
      (appState.posCategory === "Semua" || m.category === appState.posCategory)
  );

  if (appState.posCart.length === 0) {
    appState.posStep = "menu";
  }

  const subtotal = appState.posCart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const originalSubtotal = appState.posCart.reduce(
    (sum, item) => sum + (item.originalPrice && item.originalPrice > item.price ? item.originalPrice : item.price) * item.qty,
    0
  );
  const discountAmount = Math.max(0, originalSubtotal - subtotal);
  const discountPercent = originalSubtotal > 0 && discountAmount > 0 ? Math.round((discountAmount / originalSubtotal) * 100) : 0;
  const tax = Math.round(subtotal * (appState.storeSettings.taxRate / 100));
  const grandTotal = subtotal + tax;
  const totalQty = appState.posCart.reduce((sum, item) => sum + item.qty, 0);

  if (appState.posStep === "menu") {
    root.innerHTML = `
      <div class="content-single">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Daftar Menu Coffee Shop</h2>
              <p class="card-subtitle">Pilih satu atau beberapa menu terlebih dahulu, lalu lanjut ke pembayaran</p>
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

          <div id="posFeedback" class="feedback-banner" role="status"></div>

          <div class="pos-menu-grid">
            ${
              visibleMenus.length === 0
                ? `<p style="color:var(--text-secondary);">Tidak ada menu tersedia pada kategori ini.</p>`
                : visibleMenus
                    .map((item) => {
                      const inCart = appState.posCart.find((c) => c.id === item.id);
                      return `
                        <div class="pos-item-card${inCart ? " in-cart" : ""}">
                          <div>
                            <div class="pos-item-cat">${escapeHtml(item.category)}</div>
                            <div class="pos-item-name">${escapeHtml(item.name)}</div>
                          </div>
                          <div class="pos-item-bottom">
                            <div class="pos-price-wrap">
                              ${
                                item.originalPrice && item.originalPrice > item.price
                                  ? `<div class="pos-price-old-row"><span class="pos-price-old">${formatRupiah(item.originalPrice)}</span><span class="pos-discount-pill">-${item.discountPercent || Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}%</span></div>`
                                  : ""
                              }
                              <span class="pos-item-price">${formatRupiah(item.price)}</span>
                            </div>
                            <button type="button" class="btn btn-primary btn-sm" data-add-menu="${item.id}">
                              <span class="icon">${getIcon("plus")}</span>
                              <span>${inCart ? `Tambah (${inCart.qty})` : "Tambah"}</span>
                            </button>
                          </div>
                        </div>
                      `;
                    })
                    .join("")
            }
          </div>
        </div>

        ${
          totalQty > 0
            ? `
              <div class="pos-floating-bar">
                <div class="pos-floating-info">
                  <strong>${totalQty} item dipilih</strong>
                  <span>
                    Total + Pajak (${appState.storeSettings.taxRate}%):
                    <b>${formatRupiah(grandTotal)}</b>
                    ${discountAmount > 0 ? `<em class="pos-floating-save">Hemat ${formatRupiah(discountAmount)} (${discountPercent}%)</em>` : ""}
                  </span>
                </div>
                <div class="pos-floating-actions">
                  <button type="button" id="clearCartBtn" class="btn btn-outline btn-sm">Kosongkan</button>
                  <button type="button" id="goToCheckoutBtn" class="btn btn-primary">
                    Lanjut ke Pembayaran (${formatRupiah(grandTotal)}) &rarr;
                  </button>
                </div>
              </div>
            `
            : ""
        }
      </div>
    `;
  } else {
    root.innerHTML = `
      <div class="content-grid">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Keranjang &amp; Pembayaran</h2>
              <p class="card-subtitle">Periksa kembali pesanan pelanggan sebelum memproses pembayaran</p>
            </div>
            <button type="button" id="backToMenuBtn" class="btn btn-outline btn-sm">
              &larr; Tambah Menu Lagi
            </button>
          </div>

          <div id="posFeedback" class="feedback-banner" role="status"></div>

          <div class="cart-list">
            ${appState.posCart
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
              .join("")}
          </div>

          <div class="cart-summary">
            ${
              discountAmount > 0
                ? `
                  <div class="cart-summary-row">
                    <span>Harga Normal</span>
                    <span class="pos-price-old">${formatRupiah(originalSubtotal)}</span>
                  </div>
                  <div class="cart-summary-row cart-discount-row">
                    <span>Potongan Paket (${discountPercent}%)</span>
                    <span>-${formatRupiah(discountAmount)}</span>
                  </div>
                `
                : ""
            }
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
                <option value="qris">QRIS</option>
                <option value="tunai">Tunai</option>
                <option value="transfer">Transfer / Debit</option>
              </select>
            </div>
            <div id="cashCalculatorBox" class="form-group full-width" style="display:none;">
              <label class="form-label" for="cashReceived">Uang Diterima (Tunai)</label>
              <input id="cashReceived" type="number" min="0" step="500" class="form-control" placeholder="Masukkan nominal uang tunai" />
              <div class="cash-quick-pills">
                <button type="button" class="filter-pill" data-cash-preset="${grandTotal}">Uang Pas</button>
                <button type="button" class="filter-pill" data-cash-preset="50000">Rp 50.000</button>
                <button type="button" class="filter-pill" data-cash-preset="100000">Rp 100.000</button>
              </div>
            </div>
            <div class="form-actions">
              <button type="button" id="clearCartBtn" class="btn btn-outline">Kosongkan</button>
              <button type="submit" class="btn btn-primary">Proses Pembayaran</button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Preview Struk Pembayaran</h2>
              <p class="card-subtitle">Tampilan struk otomatis menyesuaikan data pesanan</p>
            </div>
          </div>
          <div id="liveReceiptPreview" class="receipt-paper receipt-preview-box"></div>
        </div>
      </div>
    `;
  }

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
        appState.posCart.push({
          id: menu.id,
          name: menu.name,
          price: menu.price,
          originalPrice: menu.originalPrice || null,
          discountPercent: menu.discountPercent || 0,
          qty: 1
        });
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
      appState.posStep = "menu";
      renderKasirPos(root);
    });
  }

  const goCheckoutBtn = document.getElementById("goToCheckoutBtn");
  if (goCheckoutBtn) {
    goCheckoutBtn.addEventListener("click", () => {
      appState.posStep = "checkout";
      renderKasirPos(root);
    });
  }

  const backToMenuBtn = document.getElementById("backToMenuBtn");
  if (backToMenuBtn) {
    backToMenuBtn.addEventListener("click", () => {
      appState.posStep = "menu";
      renderKasirPos(root);
    });
  }

  const checkoutForm = document.getElementById("posCheckoutForm");
  if (checkoutForm) {
    const customerInput = document.getElementById("customerName");
    const orderTypeSelect = document.getElementById("orderType");
    const paymentSelect = document.getElementById("paymentMethod");
    const cashBox = document.getElementById("cashCalculatorBox");
    const cashInput = document.getElementById("cashReceived");
    const previewBox = document.getElementById("liveReceiptPreview");

    const updateLivePreview = () => {
      if (!previewBox) return;
      const cust = (customerInput?.value || "").trim() || "Pelanggan Umum";
      const oType = orderTypeSelect?.value || "Dine-in";
      const payVal = paymentSelect?.value || "qris";
      const payLabel = payVal === "tunai" ? "Tunai" : payVal === "transfer" ? "Transfer / Debit" : "QRIS";
      const isCash = payVal === "tunai";
      if (cashBox) cashBox.style.display = isCash ? "" : "none";

      const cashPaid = isCash ? Math.max(0, Number(cashInput?.value || 0)) : 0;
      const change = isCash && cashPaid >= grandTotal ? cashPaid - grandTotal : 0;
      const cashShort = isCash && cashPaid > 0 && cashPaid < grandTotal;

      previewBox.innerHTML = `
        <div class="receipt-header">
          <h3>${escapeHtml(appState.storeSettings.storeName)}</h3>
          <p>${escapeHtml(appState.storeSettings.address)}</p>
        </div>
        <div class="receipt-meta">
          <div><span>Kasir</span><span>${escapeHtml(appState.currentUser?.name || "Kasir")}</span></div>
          <div><span>Pelanggan</span><span>${escapeHtml(cust)} (${escapeHtml(oType)})</span></div>
          <div><span>Pembayaran</span><strong>${escapeHtml(payLabel)}</strong></div>
        </div>
        <div class="receipt-items">
          ${appState.posCart
            .map((c) => {
              const hasDisc = c.originalPrice && c.originalPrice > c.price;
              const pct = hasDisc ? c.discountPercent || Math.round(((c.originalPrice - c.price) / c.originalPrice) * 100) : 0;
              return `
                <div class="receipt-item-row">
                  <div>
                    <strong>${escapeHtml(c.name)}</strong>
                    <small>${c.qty} x ${formatRupiah(c.price)}${
                      hasDisc ? ` <span class="receipt-item-old">(${formatRupiah(c.originalPrice)} -${pct}%)</span>` : ""
                    }</small>
                  </div>
                  <span>${formatRupiah(c.price * c.qty)}</span>
                </div>
              `;
            })
            .join("")}
        </div>
        <div class="receipt-totals">
          ${
            discountAmount > 0
              ? `
                <div class="receipt-total-row">
                  <span>Harga Normal</span>
                  <span class="pos-price-old">${formatRupiah(originalSubtotal)}</span>
                </div>
                <div class="receipt-total-row receipt-discount">
                  <span>Potongan Diskon (${discountPercent}%)</span>
                  <span>-${formatRupiah(discountAmount)}</span>
                </div>
              `
              : ""
          }
          <div class="receipt-total-row">
            <span>Subtotal</span>
            <span>${formatRupiah(subtotal)}</span>
          </div>
          <div class="receipt-total-row">
            <span>Pajak (${appState.storeSettings.taxRate}%)</span>
            <span>${formatRupiah(tax)}</span>
          </div>
          <div class="receipt-total-row receipt-grand">
            <span>Total Bayar</span>
            <span>${formatRupiah(grandTotal)}</span>
          </div>
          ${
            isCash && cashPaid > 0
              ? `
                <div class="receipt-total-row" style="margin-top:4px;">
                  <span>Uang Tunai</span>
                  <span>${formatRupiah(cashPaid)}</span>
                </div>
                <div class="receipt-total-row" style="font-weight:700;color:${cashShort ? "#b43c1e" : "#2e6f40"};">
                  <span>${cashShort ? "Kurang Bayar" : "Kembalian"}</span>
                  <span>${formatRupiah(cashShort ? grandTotal - cashPaid : change)}</span>
                </div>
              `
              : ""
          }
        </div>
      `;
    };

    [customerInput, orderTypeSelect, paymentSelect, cashInput].forEach((el) => {
      if (el) el.addEventListener("input", updateLivePreview);
      if (el) el.addEventListener("change", updateLivePreview);
    });

    root.querySelectorAll("[data-cash-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (cashInput) {
          cashInput.value = btn.dataset.cashPreset;
          updateLivePreview();
        }
      });
    });

    updateLivePreview();

    checkoutForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (appState.posCart.length === 0) {
        showBanner("posFeedback", "Keranjang masih kosong. Pilih minimal satu menu.");
        return;
      }
      const customer = customerInput.value.trim() || "Pelanggan Umum";
      const type = orderTypeSelect.value;
      const payment = paymentSelect.value;
      const cashPaid = payment === "tunai" ? Number(cashInput?.value || 0) : 0;

      if (payment === "tunai" && cashPaid > 0 && cashPaid < grandTotal) {
        showBanner("posFeedback", `Uang tunai kurang ${formatRupiah(grandTotal - cashPaid)}.`);
        return;
      }

      const submitBtn = checkoutForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;

      try {
        const res = await apiRequest("orders.php", {
          method: "POST",
          body: {
            items: appState.posCart.map((c) => ({ id: c.id, qty: c.qty })),
            customer,
            type,
            payment
          }
        });
        appState.posCart = [];
        appState.posStep = "menu";
        await reloadAndRefreshView("posFeedback", res.message);
        if (res.receipt) {
          if (payment === "tunai" && cashPaid >= grandTotal) {
            res.receipt.cashPaid = cashPaid;
            res.receipt.changeAmount = cashPaid - grandTotal;
          }
          showReceiptModal(res.receipt);
        }
      } catch (err) {
        showBanner("posFeedback", err.message || "Gagal memproses pesanan.");
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
}

function showReceiptModal(receipt) {
  const existing = document.getElementById("receiptModalOverlay");
  if (existing) existing.remove();

  const overlay = document.createElement("div");
  overlay.id = "receiptModalOverlay";
  overlay.className = "receipt-modal-overlay";
  overlay.innerHTML = `
    <div class="receipt-modal" role="dialog" aria-modal="true" aria-label="Struk Pembayaran">
      <div class="receipt-paper" id="receiptPrintable">
        <div class="receipt-header">
          <h3>${escapeHtml(receipt.storeName)}</h3>
          <p>${escapeHtml(receipt.storeAddress)}</p>
        </div>
        <div class="receipt-meta">
          <div><span>No. Order</span><strong>${escapeHtml(receipt.code)}</strong></div>
          <div><span>Tanggal</span><span>${escapeHtml(receipt.dateTime)}</span></div>
          <div><span>Kasir</span><span>${escapeHtml(receipt.cashier)}</span></div>
          <div><span>Pelanggan</span><span>${escapeHtml(receipt.customer)} (${escapeHtml(receipt.orderType)})</span></div>
          <div><span>Pembayaran</span><span>${escapeHtml(receipt.paymentMethod)}</span></div>
        </div>
        <div class="receipt-items">
          ${receipt.items
            .map(
              (it) => `
              <div class="receipt-item-row">
                <div>
                  <strong>${escapeHtml(it.name)}</strong>
                  <small>${it.qty} x ${formatRupiah(it.unitPrice)}${
                    it.discountPercent > 0
                      ? ` <span class="receipt-item-old">(${formatRupiah(it.originalUnitPrice)} -${it.discountPercent}%)</span>`
                      : ""
                  }</small>
                </div>
                <span>${formatRupiah(it.subtotal)}</span>
              </div>
            `
            )
            .join("")}
        </div>
        <div class="receipt-totals">
          ${
            receipt.discountAmount > 0
              ? `
                <div class="receipt-total-row">
                  <span>Harga Normal</span>
                  <span class="pos-price-old">${formatRupiah(receipt.originalSubtotal)}</span>
                </div>
                <div class="receipt-total-row receipt-discount">
                  <span>Potongan Diskon (${receipt.discountPercent}%)</span>
                  <span>-${formatRupiah(receipt.discountAmount)}</span>
                </div>
              `
              : ""
          }
          <div class="receipt-total-row">
            <span>Subtotal</span>
            <span>${formatRupiah(receipt.subtotal)}</span>
          </div>
          <div class="receipt-total-row">
            <span>Pajak (${receipt.taxRate}%)</span>
            <span>${formatRupiah(receipt.taxAmount)}</span>
          </div>
          <div class="receipt-total-row receipt-grand">
            <span>Total Bayar</span>
            <span>${formatRupiah(receipt.grandTotal)}</span>
          </div>
          ${
            receipt.cashPaid > 0
              ? `
                <div class="receipt-total-row" style="margin-top:4px;">
                  <span>Uang Tunai</span>
                  <span>${formatRupiah(receipt.cashPaid)}</span>
                </div>
                <div class="receipt-total-row" style="font-weight:700;color:#2e6f40;">
                  <span>Kembalian</span>
                  <span>${formatRupiah(receipt.changeAmount || 0)}</span>
                </div>
              `
              : ""
          }
        </div>
        <div class="receipt-footer">
          ${
            receipt.discountAmount > 0
              ? `<p class="receipt-saved-msg">Anda hemat ${formatRupiah(receipt.discountAmount)} (${receipt.discountPercent}%) dari harga normal!</p>`
              : ""
          }
          <p>Terima kasih telah berkunjung!</p>
        </div>
      </div>
      <div class="receipt-actions">
        <button type="button" class="btn btn-outline" id="closeReceiptBtn">Tutup</button>
        <button type="button" class="btn btn-primary" id="printReceiptBtn">Cetak Struk</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  document.getElementById("closeReceiptBtn").addEventListener("click", () => overlay.remove());
  document.getElementById("printReceiptBtn").addEventListener("click", () => window.print());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });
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
            <h2 class="card-title">${onlyActive ? "Antrean Pesanan Aktif" : "Riwayat Transaksi Selesai"}</h2>
            <p class="card-subtitle">${
              onlyActive
                ? "Perbarui status pesanan dari Diproses menjadi Siap Diambil hingga Selesai"
                : "Daftar pesanan yang telah diselesaikan (menampilkan hingga 100 transaksi terbaru)"
            }</p>
          </div>
        </div>

        <div id="orderTableFeedback" class="feedback-banner" role="status"></div>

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
                          <td><strong>${escapeHtml(order.code)}</strong></td>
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
                                  <button type="button" class="btn btn-outline btn-sm" data-advance-order="${order.id}">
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
      btn.addEventListener("click", async () => {
        const orderId = Number(btn.dataset.advanceOrder);
        btn.disabled = true;
        try {
          await apiRequest("orders.php", {
            method: "PATCH",
            body: { id: orderId }
          });
          await reloadAndRefreshView("orderTableFeedback", "Status pesanan berhasil diperbarui.");
        } catch (err) {
          showBanner("orderTableFeedback", err.message || "Gagal memperbarui status pesanan.");
          btn.disabled = false;
        }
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
            <p class="card-subtitle">Terhubung langsung ke tabel produk &amp; estimasi stok resep bahan baku</p>
          </div>
        </div>
        <div id="menuListFeedback" class="feedback-banner" role="status"></div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Menu</th>
                <th>Kategori</th>
                <th>Harga</th>
                <th>Estimasi Porsi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${appState.menus
                .map((m) => {
                  const porsiLabel = m.hasRecipe ? `${m.estimatedStock} porsi` : "Manual";
                  return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(m.name)}</strong><br />
                      <small style="color:var(--text-secondary)">${escapeHtml(m.notes || "-")}</small>
                    </td>
                    <td>${escapeHtml(m.category)}</td>
                    <td>${formatRupiah(m.price)}</td>
                    <td><strong>${escapeHtml(porsiLabel)}</strong></td>
                    <td><span class="status-badge ${getBadgeClass(m.statusLabel)}">${escapeHtml(m.statusLabel)}</span></td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm" data-toggle-menu="${m.id}">
                        ${m.dbStatus === "tersedia" ? "Set Habis" : "Set Tersedia"}
                      </button>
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
            <p class="card-subtitle">Data langsung disimpan ke tabel produk di MySQL</p>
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
              ${appState.categories
                .map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="menuPrice">Harga (Rp)</label>
            <input id="menuPrice" type="number" min="1000" step="500" class="form-control" placeholder="28000" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="menuStatus">Status</label>
            <select id="menuStatus" class="form-control">
              <option value="tersedia">Tersedia</option>
              <option value="habis">Habis</option>
            </select>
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

  root.querySelectorAll("[data-toggle-menu]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.toggleMenu);
      btn.disabled = true;
      try {
        await apiRequest("menus.php", {
          method: "PATCH",
          body: { id, action: "toggle_status" }
        });
        await reloadAndRefreshView("menuListFeedback", "Status menu diperbarui.");
      } catch (err) {
        showBanner("menuListFeedback", err.message || "Gagal memperbarui menu.");
        btn.disabled = false;
      }
    });
  });

  root.querySelectorAll("[data-delete-menu]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.deleteMenu);
      btn.disabled = true;
      try {
        const res = await apiRequest(`menus.php?id=${id}`, { method: "DELETE" });
        await reloadAndRefreshView("menuListFeedback", res.message || "Menu dihapus.");
      } catch (err) {
        showBanner("menuListFeedback", err.message || "Gagal menghapus menu.");
        btn.disabled = false;
      }
    });
  });

  const form = document.getElementById("adminMenuForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("menuName").value.trim();
      const categoryId = Number(document.getElementById("menuCat").value);
      const price = Number(document.getElementById("menuPrice").value);
      const status = document.getElementById("menuStatus").value;
      const notes = document.getElementById("menuNotes").value.trim();
      if (!name || price <= 0) return;

      try {
        const res = await apiRequest("menus.php", {
          method: "POST",
          body: { name, categoryId, price, status, notes }
        });
        await reloadAndRefreshView("menuFeedback", res.message);
      } catch (err) {
        showBanner("menuFeedback", err.message || "Gagal menambahkan menu.");
      }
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
            <p class="card-subtitle">Status dibandingkan otomatis dengan batas stok minimum di database</p>
          </div>
        </div>
        <div id="stockListFeedback" class="feedback-banner" role="status"></div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Bahan Baku</th>
                <th>Stok Saat Ini</th>
                <th>Stok Minimum</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              ${appState.stocks
                .map((s) => {
                  return `
                  <tr>
                    <td><strong>${escapeHtml(s.name)}</strong></td>
                    <td>${s.qty} ${escapeHtml(s.unit)}</td>
                    <td>${s.minQty} ${escapeHtml(s.unit)}</td>
                    <td><span class="status-badge ${getBadgeClass(s.statusLabel)}">${escapeHtml(s.statusLabel)}</span></td>
                    <td>
                      <button type="button" class="btn btn-outline btn-sm" data-dec-stock="${s.id}">-1</button>
                      <button type="button" class="btn btn-outline btn-sm" data-restock="${s.id}">+50 ${escapeHtml(s.unit)}</button>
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
            <p class="card-subtitle">Tambahkan bahan baku baru ke tabel bahan_baku</p>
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
            <input id="stockQty" type="number" min="0" step="0.01" class="form-control" placeholder="100" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="stockMinQty">Stok Minimum</label>
            <input id="stockMinQty" type="number" min="0" step="0.01" class="form-control" value="20" required />
          </div>
          <div class="form-group full-width">
            <label class="form-label" for="stockUnit">Satuan</label>
            <select id="stockUnit" class="form-control">
              <option value="gram">gram</option>
              <option value="ml">ml</option>
              <option value="pcs">pcs</option>
              <option value="kg">kg</option>
              <option value="liter">liter</option>
              <option value="botol">botol</option>
            </select>
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Tambah Bahan</button>
          </div>
        </form>
      </div>
    </div>
  `;

  root.querySelectorAll("[data-restock]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.restock);
      btn.disabled = true;
      try {
        await apiRequest("stocks.php", {
          method: "PATCH",
          body: { id, delta: 50 }
        });
        await reloadAndRefreshView("stockListFeedback", "Stok bahan berhasil ditambah.");
      } catch (err) {
        showBanner("stockListFeedback", err.message || "Gagal memperbarui stok.");
        btn.disabled = false;
      }
    });
  });

  root.querySelectorAll("[data-dec-stock]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.decStock);
      btn.disabled = true;
      try {
        await apiRequest("stocks.php", {
          method: "PATCH",
          body: { id, delta: -1 }
        });
        await reloadAndRefreshView("stockListFeedback", "Stok bahan berhasil dikurangi.");
      } catch (err) {
        showBanner("stockListFeedback", err.message || "Gagal memperbarui stok.");
        btn.disabled = false;
      }
    });
  });

  const stockForm = document.getElementById("stockForm");
  if (stockForm) {
    stockForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("stockName").value.trim();
      const qty = Math.max(0, Number(document.getElementById("stockQty").value) || 0);
      const minQty = Math.max(0, Number(document.getElementById("stockMinQty").value) || 0);
      const unit = document.getElementById("stockUnit").value.trim();
      if (!name || !unit) return;

      try {
        const res = await apiRequest("stocks.php", {
          method: "POST",
          body: { name, qty, minQty, unit }
        });
        await reloadAndRefreshView("stockFeedback", res.message);
      } catch (err) {
        showBanner("stockFeedback", err.message || "Gagal menambahkan bahan.");
      }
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
            <strong>${escapeHtml(user.outlet || appState.storeSettings.storeName)}</strong>
          </div>
          <div class="profile-meta-item">
            <span class="profile-meta-label">Status Akun</span>
            <span class="status-badge available">${escapeHtml(user.status || "Aktif")}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Edit Profil Saya</h2>
            <p class="card-subtitle">Perubahan disimpan langsung ke tabel karyawan di database MySQL</p>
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
            <input id="profPassword" type="password" class="form-control" placeholder="Minimal 6 karakter jika ingin mengubah password" />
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
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("profName").value.trim();
      const email = document.getElementById("profEmail").value.trim();
      const phone = document.getElementById("profPhone").value.trim();
      const password = document.getElementById("profPassword").value;
      if (!name) return;

      try {
        const updated = await updateUserProfile({ name, email, phone, password });
        if (updated) {
          appState.currentUser = updated;
          refreshHeaderUser(updated);
          renderProfileView(root);
          showBanner("profileFeedback", "Profil berhasil diperbarui di database.");
        }
      } catch (err) {
        showBanner("profileFeedback", err.message || "Gagal memperbarui profil.");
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

  const accounts = appState.accounts;

  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Daftar Akun Admin &amp; Kasir</h2>
            <p class="card-subtitle">Akun tersimpan di tabel karyawan dan dapat langsung digunakan untuk login</p>
          </div>
        </div>
        <div id="accountListFeedback" class="feedback-banner" role="status"></div>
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
    btn.addEventListener("click", async () => {
      const id = Number(btn.dataset.toggleAcc);
      btn.disabled = true;
      try {
        await apiRequest("accounts.php", {
          method: "PATCH",
          body: { id }
        });
        await reloadAndRefreshView("accountListFeedback", "Status akun berhasil diperbarui.");
      } catch (err) {
        showBanner("accountListFeedback", err.message || "Gagal memperbarui status akun.");
        btn.disabled = false;
      }
    });
  });

  const form = document.getElementById("ownerAccountForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("accName").value.trim();
      const username = document.getElementById("accUsername").value.trim().toLowerCase();
      const role = document.getElementById("accRole").value;
      const password = document.getElementById("accPassword").value;

      if (!name || !username || !password) return;

      try {
        const res = await apiRequest("accounts.php", {
          method: "POST",
          body: { name, username, role, password }
        });
        await reloadAndRefreshView("accountFeedback", res.message);
      } catch (err) {
        showBanner("accountFeedback", err.message || "Gagal membuat akun.");
      }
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
            <p class="card-subtitle">Data transaksi dari database (menampilkan hingga 100 transaksi terbaru)</p>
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
              ${
                appState.orders.length === 0
                  ? `<tr><td colspan="7">Belum ada transaksi tercatat.</td></tr>`
                  : appState.orders
                      .map(
                        (o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong></td>
                    <td>${escapeHtml(o.time)}</td>
                    <td>${escapeHtml(o.customer)}</td>
                    <td>${escapeHtml(o.itemsSummary)}</td>
                    <td>${escapeHtml(o.payment)}</td>
                    <td>${formatRupiah(o.total)}</td>
                    <td><span class="status-badge ${getBadgeClass(o.status)}">${escapeHtml(o.status)}</span></td>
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
}

/* ==================== VIEW: OWNER ==================== */
function buildWeeklyRevenueChartSvg(rows) {
  if (!rows || rows.length === 0) {
    return `<p style="color:var(--text-secondary);padding:24px 0;">Belum ada data transaksi atau pengeluaran untuk ditampilkan.</p>`;
  }

  const width = 520;
  const height = 220;
  const padLeft = 60;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(1, ...rows.map((r) => Math.max(r.income, r.expense)));
  const stepUnit = maxVal >= 5000000 ? 5000000 : 1000000;
  const niceMax = Math.max(stepUnit, Math.ceil(maxVal / stepUnit) * stepUnit);

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((ratio) => {
    const y = padTop + plotH * (1 - ratio);
    const rawVal = niceMax * ratio;
    const label = rawVal >= 1000000
      ? `${(rawVal / 1000000).toFixed(rawVal % 1000000 === 0 ? 0 : 1)} jt`
      : `${Math.round(rawVal / 1000)} rb`;
    return `
      <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" stroke="#ece4dc" stroke-width="1" />
      <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7d6e64">${label}</text>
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
    <svg viewBox="0 0 ${width} ${height}" class="chart-svg" role="img" aria-label="Grafik Pemasukan dan Pengeluaran">
      ${gridLines.join("")}
      ${bars.join("")}
    </svg>
  `;
}

function buildCategoryDonutChart(categoryTotals) {
  const items = Array.isArray(categoryTotals) && categoryTotals.length > 0
    ? categoryTotals
    : [{ label: "Belum Ada Penjualan", value: 100, color: "#e5ddd3" }];

  const totalPct = items.reduce((acc, item) => acc + item.value, 0);
  const radius = 62;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  const segments =
    totalPct <= 0
      ? `<circle cx="84" cy="84" r="${radius}" fill="transparent" stroke="#e5ddd3" stroke-width="22" />`
      : items
          .map((item) => {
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
          })
          .join("");

  const svg = `
    <svg viewBox="0 0 168 168" class="chart-svg" role="img" aria-label="Grafik Persentase Penjualan per Kategori">
      <g transform="rotate(-90 84 84)">
        ${segments}
      </g>
      <text x="84" y="80" text-anchor="middle" font-size="18" font-weight="700" fill="#1f1713">${totalPct > 0 ? "100%" : "0%"}</text>
      <text x="84" y="98" text-anchor="middle" font-size="10" fill="#6b5d54">Penjualan</text>
    </svg>
  `;

  const legend = items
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
  const periodSvg = buildWeeklyRevenueChartSvg(appState.financeRows);
  const donut = buildCategoryDonutChart(appState.categoryBreakdown);

  root.innerHTML = `
    <div class="charts-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Grafik Pemasukan &amp; Pengeluaran</h2>
            <p class="card-subtitle">Agregasi langsung dari pesanan, pengeluaran operasional &amp; pembelian bahan</p>
          </div>
          <div class="chart-legend">
            <span class="legend-item"><span class="legend-dot" style="background:#b46531;"></span>Pemasukan</span>
            <span class="legend-item"><span class="legend-dot" style="background:#3d281d;"></span>Pengeluaran</span>
          </div>
        </div>
        <div class="chart-svg-wrap">
          ${periodSvg}
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Komposisi Penjualan</h2>
            <p class="card-subtitle">Kontribusi omzet per kategori dari detail pesanan</p>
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
                  const porsiInfo = m.hasRecipe ? ` (${m.estimatedStock} porsi)` : "";
                  return `
                  <tr>
                    <td><strong>${escapeHtml(m.name)}</strong></td>
                    <td>${escapeHtml(m.category)}</td>
                    <td>${formatRupiah(m.price)}${escapeHtml(porsiInfo)}</td>
                    <td><span class="status-badge ${getBadgeClass(m.statusLabel)}">${escapeHtml(m.statusLabel)}</span></td>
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
                .slice(0, 6)
                .map(
                  (o) => `
                  <tr>
                    <td><strong>${escapeHtml(o.code)}</strong></td>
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
  const todayStr = new Date().toISOString().slice(0, 10);

  root.innerHTML = `
    <div class="content-grid">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Rekap Keuangan Bulanan</h2>
            <p class="card-subtitle">Perbandingan pemasukan pesanan, pengeluaran operasional &amp; bahan baku</p>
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
              ${
                appState.financeRows.length === 0
                  ? `<tr><td colspan="4">Belum ada data keuangan.</td></tr>`
                  : appState.financeRows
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
                      .join("")
              }
            </tbody>
          </table>
        </div>

        <div class="card-header" style="margin-top:24px;">
          <div>
            <h3 class="card-title">Rincian Pengeluaran Operasional</h3>
            <p class="card-subtitle">Catatan beban operasional dari tabel pengeluaran_operasional</p>
          </div>
        </div>
        <div class="table-responsive">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tanggal</th>
                <th>Jenis Beban</th>
                <th>PIC</th>
                <th>Jumlah</th>
              </tr>
            </thead>
            <tbody>
              ${
                appState.expenseDetails.length === 0
                  ? `<tr><td colspan="4">Belum ada pengeluaran operasional tercatat.</td></tr>`
                  : appState.expenseDetails
                      .map(
                        (ex) => `
                  <tr>
                    <td>${escapeHtml(ex.date)}</td>
                    <td><strong>${escapeHtml(ex.type)}</strong></td>
                    <td>${escapeHtml(ex.pic)}</td>
                    <td>${formatRupiah(ex.amount)}</td>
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
            <h2 class="card-title">Catat Pengeluaran Operasional</h2>
            <p class="card-subtitle">Simpan catatan beban baru ke database (Listrik, Air, Gaji, dll.)</p>
          </div>
        </div>
        <div id="financeFeedback" class="feedback-banner" role="status"></div>
        <form id="financeForm" class="form-grid">
          <div class="form-group full-width">
            <label class="form-label" for="finType">Jenis Beban</label>
            <input id="finType" type="text" class="form-control" placeholder="Contoh: Listrik / Internet / Perawatan Mesin" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="finDate">Tanggal</label>
            <input id="finDate" type="date" class="form-control" value="${todayStr}" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="finAmount">Jumlah (Rp)</label>
            <input id="finAmount" type="number" min="1000" step="1000" class="form-control" placeholder="500000" required />
          </div>
          <div class="form-actions">
            <button type="submit" class="btn btn-primary">Simpan Pengeluaran</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const form = document.getElementById("financeForm");
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const type = document.getElementById("finType").value.trim();
      const date = document.getElementById("finDate").value;
      const amount = Number(document.getElementById("finAmount").value);
      if (!type || amount <= 0) return;

      try {
        const res = await apiRequest("finance.php", {
          method: "POST",
          body: { type, date, amount }
        });
        await reloadAndRefreshView("financeFeedback", res.message);
      } catch (err) {
        showBanner("financeFeedback", err.message || "Gagal mencatat pengeluaran.");
      }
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
            <p class="card-subtitle">Disimpan ke tabel pengaturan_toko dan otomatis diterapkan pada POS kasir</p>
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
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const storeName = document.getElementById("setStoreName").value.trim();
      const taxRate = Number(document.getElementById("setTaxRate").value) || 0;
      const openHours = document.getElementById("setOpenHours").value.trim();
      const address = document.getElementById("setAddress").value.trim();

      try {
        const res = await apiRequest("settings.php", {
          method: "PUT",
          body: { storeName, taxRate, openHours, address }
        });
        await reloadAndRefreshView("settingsFeedback", res.message);
      } catch (err) {
        showBanner("settingsFeedback", err.message || "Gagal memperbarui pengaturan toko.");
      }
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

async function initDashboard() {
  const user = await requireAuth();
  if (!user) return;
  appState.currentUser = user;

  try {
    await loadDashboardState();
  } catch (err) {
    const root = document.getElementById("workspaceRoot");
    if (root) {
      root.innerHTML = `<div class="card"><h2 class="card-title">Gagal Memuat Database</h2><p class="card-subtitle">${escapeHtml(
        err.message || "Tidak dapat terhubung ke server."
      )}</p></div>`;
    }
    return;
  }

  renderRoleStats(appState.currentUser.role);
  renderAppLayout(appState.currentUser, renderWorkspaceForMenu);
}

document.addEventListener("DOMContentLoaded", initDashboard);
