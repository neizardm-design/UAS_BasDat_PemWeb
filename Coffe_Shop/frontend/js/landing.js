// Ganti nomor WhatsApp berikut dengan nomor resmi outlet (format internasional tanpa + atau 0 di depan)
const WHATSAPP_NUMBER = "628871551476";

const FALLBACK_MENUS = [
  {
    id: 1,
    name: "Espresso",
    category: "Kopi",
    price: 18000,
    status: "Habis",
    statusClass: "soldout",
    image: "assets/menu-americano.jpg",
    notes: "Single shot espresso arabika pilihan Kopi Nusantara."
  },
  {
    id: 2,
    name: "Kopi Susu Gula Aren",
    category: "Kopi",
    price: 25000,
    status: "Habis",
    statusClass: "soldout",
    image: "assets/menu-kopi-susu.jpg",
    notes: "Signature outlet dengan espresso arabika dan gula aren pilihan."
  },
  {
    id: 3,
    name: "Cappuccino",
    category: "Kopi",
    price: 28000,
    status: "Habis",
    statusClass: "soldout",
    image: "assets/menu-caffe-latte.jpg",
    notes: "Perpaduan espresso lembut dan foam susu creamy."
  },
  {
    id: 6,
    name: "Matcha Latte",
    category: "Non Kopi",
    price: 30000,
    status: "Habis",
    statusClass: "soldout",
    image: "assets/menu-matcha-latte.jpg",
    notes: "Matcha pilihan berpadu susu segar yang seimbang."
  },
  {
    id: 10,
    name: "Croissant",
    category: "Makanan",
    price: 22000,
    status: "Habis",
    statusClass: "soldout",
    image: "assets/menu-croissant.jpg",
    notes: "Pastry renyah berlapis mentega hangat, cocok sebagai teman ngopi."
  }
];

let landingMenus = [...FALLBACK_MENUS];
let selectedMenu = null;
let activeCategory = "Semua";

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

function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function renderCategoryTabs(categories) {
  const tabsWrap = document.querySelector(".menu-tabs");
  if (!tabsWrap) return;

  const list = ["Semua", ...categories];
  if (!list.includes(activeCategory)) {
    activeCategory = "Semua";
  }

  tabsWrap.innerHTML = list
    .map(
      (cat) =>
        `<button type="button" class="menu-tab${activeCategory === cat ? " active" : ""}" data-filter="${escapeHtml(
          cat
        )}">${escapeHtml(cat)}</button>`
    )
    .join("");

  tabsWrap.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.filter;
      tabsWrap.querySelectorAll("[data-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderMenuGrid(activeCategory);
    });
  });
}

function renderPriceBlock(item) {
  if (item.originalPrice && item.originalPrice > item.price) {
    const pct = item.discountPercent || Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);
    return `
      <div class="product-price-wrap">
        <div class="product-price-old-row">
          <span class="product-price-old">${formatRupiah(item.originalPrice)}</span>
          <span class="product-discount-pill">-${pct}%</span>
        </div>
        <span class="product-price">${formatRupiah(item.price)}</span>
      </div>
    `;
  }
  return `<span class="product-price">${formatRupiah(item.price)}</span>`;
}

function renderMenuGrid(category = "Semua") {
  const grid = document.getElementById("landingMenuGrid");
  if (!grid) return;

  const filtered =
    category === "Semua"
      ? landingMenus
      : landingMenus.filter((item) => item.category === category);

  if (filtered.length === 0) {
    const emptyMsg =
      landingMenus.length === 0
        ? "Belum ada menu yang tersedia saat ini."
        : "Belum ada menu pada kategori ini.";
    grid.innerHTML = `<p style="color:var(--lc-muted);grid-column:1/-1;">${emptyMsg}</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map(
      (item) => `
      <article class="product-card">
        <div class="product-thumb">
          <span class="product-badge">${escapeHtml(item.category)}</span>
          <span class="product-status-pill ${escapeHtml(item.statusClass)}">${escapeHtml(item.status)}</span>
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="product-img" loading="lazy" />
        </div>
        <div class="product-body">
          <div>
            <h3>${escapeHtml(item.name)}</h3>
            <p>${escapeHtml(item.notes)}</p>
          </div>
          <div class="product-footer">
            ${renderPriceBlock(item)}
            ${
              item.statusClass === "soldout"
                ? `<button type="button" class="product-action" disabled style="opacity:0.5;cursor:not-allowed;">Stok Habis</button>`
                : `<button type="button" class="product-action" data-order-id="${item.id}">Pesan via WA &rarr;</button>`
            }
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

async function loadPublicCatalog() {
  if (window.location.protocol === "file:") {
    return;
  }

  try {
    const res = await fetch("../backend/api/public.php", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    if (!data || !data.success) return;

    if (data.store) {
      const address = data.store.address || "Jl. Senopati No. 45, Jakarta Selatan";
      const openHours = data.store.openHours || "08:00 - 22:00 WIB";
      const openHoursEl = document.getElementById("outletOpenHoursText");
      const mapLabelEl = document.getElementById("outletMapAddressLabel");
      const mapFrameEl = document.getElementById("outletMapFrame");
      const mapLinkEl = document.getElementById("outletMapLink");
      const mapBtnEl = document.getElementById("outletMapBtn");
      const encodedAddr = encodeURIComponent(address);
      const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddr}`;

      if (openHoursEl) openHoursEl.textContent = openHours;
      if (mapLabelEl) mapLabelEl.textContent = address;
      if (mapFrameEl) mapFrameEl.src = `https://maps.google.com/maps?q=${encodedAddr}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
      if (mapLinkEl) mapLinkEl.href = mapsUrl;
      if (mapBtnEl) mapBtnEl.href = mapsUrl;
    }

    if (Array.isArray(data.menus)) {
      landingMenus = data.menus;
    }
    if (Array.isArray(data.categories) && data.categories.length > 0) {
      renderCategoryTabs(data.categories);
    }
    renderMenuGrid(activeCategory);
  } catch {
    // Tetap gunakan data fallback bila backend belum aktif
    landingMenus = [...FALLBACK_MENUS];
    renderMenuGrid(activeCategory);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (window.location.protocol === "file:") {
    renderCategoryTabs(["Kopi", "Non Kopi", "Makanan"]);
    renderMenuGrid("Semua");
  } else {
    landingMenus = [];
    renderCategoryTabs(["Kopi", "Non Kopi", "Makanan"]);
    loadPublicCatalog();
  }

  // Mobile nav toggle
  const navToggle = document.getElementById("navToggle");
  const navLinks = document.getElementById("navLinks");
  if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
      const isOpen = navLinks.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navLinks.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // WhatsApp Order Modal
  const orderModal = document.getElementById("orderModal");
  const closeOrderModal = document.getElementById("closeOrderModal");
  const menuGrid = document.getElementById("landingMenuGrid");
  const orderQtyInput = document.getElementById("orderQty");
  const qtyMinus = document.getElementById("qtyMinus");
  const qtyPlus = document.getElementById("qtyPlus");
  const modalTotalPrice = document.getElementById("modalTotalPrice");
  const waOrderForm = document.getElementById("waOrderForm");

  function updateModalTotal() {
    if (!selectedMenu || !orderQtyInput || !modalTotalPrice) return;
    const qty = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
    modalTotalPrice.textContent = formatRupiah(selectedMenu.price * qty);
  }

  function closeModal() {
    if (!orderModal) return;
    orderModal.classList.remove("open");
    orderModal.setAttribute("aria-hidden", "true");
  }

  if (menuGrid && orderModal) {
    menuGrid.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-order-id]");
      if (!btn || btn.disabled) return;
      const id = Number(btn.dataset.orderId);
      const item = landingMenus.find((m) => m.id === id);
      if (!item || item.statusClass === "soldout") return;

      selectedMenu = item;
      document.getElementById("modalMenuImg").src = item.image;
      document.getElementById("modalMenuImg").alt = item.name;
      document.getElementById("modalMenuCategory").textContent = item.category;
      document.getElementById("orderModalTitle").textContent = item.name;
      const modalPriceEl = document.getElementById("modalMenuPrice");
      if (item.originalPrice && item.originalPrice > item.price) {
        const pct = item.discountPercent || Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);
        modalPriceEl.innerHTML = `<span class="product-price-old">${formatRupiah(item.originalPrice)}</span> ${formatRupiah(item.price)} <span class="product-discount-pill">-${pct}%</span>`;
      } else {
        modalPriceEl.textContent = formatRupiah(item.price);
      }
      orderQtyInput.value = "1";
      updateModalTotal();

      orderModal.classList.add("open");
      orderModal.setAttribute("aria-hidden", "false");
    });
  }

  if (closeOrderModal) {
    closeOrderModal.addEventListener("click", closeModal);
  }

  if (orderModal) {
    orderModal.addEventListener("click", (e) => {
      if (e.target === orderModal) closeModal();
    });
  }

  if (qtyMinus && orderQtyInput) {
    qtyMinus.addEventListener("click", () => {
      const current = parseInt(orderQtyInput.value, 10) || 1;
      orderQtyInput.value = String(Math.max(1, current - 1));
      updateModalTotal();
    });
  }

  if (qtyPlus && orderQtyInput) {
    qtyPlus.addEventListener("click", () => {
      const current = parseInt(orderQtyInput.value, 10) || 1;
      orderQtyInput.value = String(Math.min(50, current + 1));
      updateModalTotal();
    });
  }

  if (waOrderForm) {
    waOrderForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!selectedMenu) return;

      const qty = Math.max(1, parseInt(orderQtyInput.value, 10) || 1);
      const orderType = document.getElementById("orderType").value;
      const customerName = document.getElementById("customerName").value.trim() || "Pelanggan";
      const notes = document.getElementById("orderNotes").value.trim();
      const total = formatRupiah(selectedMenu.price * qty);

      let message =
        `Halo Kopi Nusantara, saya ingin memesan:\n` +
        `- ${qty}x ${selectedMenu.name} (${formatRupiah(selectedMenu.price)})\n` +
        `Total: ${total}\n` +
        `Tipe: ${orderType}\n` +
        `Nama: ${customerName}`;

      if (notes) {
        message += `\nCatatan: ${notes}`;
      }

      openWhatsApp(message);
      waOrderForm.reset();
      closeModal();
    });
  }

  // Reservation / inquiry form -> WhatsApp
  const visitForm = document.getElementById("visitForm");
  const visitFeedback = document.getElementById("visitFeedback");
  if (visitForm && visitFeedback) {
    visitForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const guestName = document.getElementById("guestName").value.trim() || "Tamu";
      const guestCount = document.getElementById("guestCount").value;
      const visitTime = document.getElementById("visitTime").value;

      const message =
        `Halo Kopi Nusantara, saya ingin reservasi meja:\n` +
        `Nama: ${guestName}\n` +
        `Jumlah: ${guestCount} Orang\n` +
        `Perkiraan Jam: ${visitTime} WIB`;

      openWhatsApp(message);
      visitFeedback.textContent = `Mengarahkan ke WhatsApp untuk reservasi atas nama ${guestName} (${guestCount} orang, pukul ${visitTime} WIB).`;
      visitFeedback.classList.add("show");
      visitForm.reset();
    });
  }

  // Hidden triple-click trigger on footer copyright -> staff login
  const secretLoginTrigger = document.getElementById("secretLoginTrigger");
  if (secretLoginTrigger) {
    let clickCount = 0;
    let clickTimer = null;

    secretLoginTrigger.addEventListener("click", () => {
      clickCount += 1;
      clearTimeout(clickTimer);

      if (clickCount >= 3) {
        clickCount = 0;
        window.location.href = "pages/login.html";
        return;
      }

      clickTimer = setTimeout(() => {
        clickCount = 0;
      }, 800);
    });
  }
});
