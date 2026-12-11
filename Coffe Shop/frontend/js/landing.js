// Ganti nomor WhatsApp berikut dengan nomor resmi outlet (format internasional tanpa + atau 0 di depan)
const WHATSAPP_NUMBER = "6281234567890";

const LANDING_MENUS = [
  {
    id: 1,
    name: "Kopi Susu Gula Aren",
    category: "Espresso Based",
    price: 24000,
    status: "Tersedia",
    statusClass: "available",
    image: "assets/menu-kopi-susu.jpg",
    notes: "Signature outlet dengan espresso arabika dan gula aren pilihan."
  },
  {
    id: 2,
    name: "Americano Iced",
    category: "Espresso Based",
    price: 20000,
    status: "Tersedia",
    statusClass: "available",
    image: "assets/menu-americano.jpg",
    notes: "Double shot arabika yang bersih, segar, dan berkarakter."
  },
  {
    id: 3,
    name: "Caffe Latte",
    category: "Espresso Based",
    price: 25000,
    status: "Tersedia",
    statusClass: "available",
    image: "assets/menu-caffe-latte.jpg",
    notes: "Perpaduan espresso lembut dan susu fresh milk bertekstur creamy."
  },
  {
    id: 4,
    name: "V60 Aceh Gayo",
    category: "Manual Brew",
    price: 28000,
    status: "Terbatas",
    statusClass: "limited",
    image: "assets/menu-v60.jpg",
    notes: "Seduhan manual single origin Aceh Gayo dengan aroma rempah dan citrus."
  },
  {
    id: 5,
    name: "Matcha Latte",
    category: "Non-Coffee",
    price: 26000,
    status: "Tersedia",
    statusClass: "available",
    image: "assets/menu-matcha-latte.jpg",
    notes: "Matcha grade A berpadu susu segar yang seimbang dan tidak terlalu manis."
  },
  {
    id: 6,
    name: "Croissant Butter",
    category: "Pastry & Snack",
    price: 22000,
    status: "Batch 16.00",
    statusClass: "soldout",
    image: "assets/menu-croissant.jpg",
    notes: "Pastry renyah berlapis mentega hangat, cocok sebagai teman ngopi."
  }
];

let selectedMenu = null;

function formatRupiah(amount) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(amount);
}

function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}

function renderMenuGrid(category = "Semua") {
  const grid = document.getElementById("landingMenuGrid");
  if (!grid) return;

  const filtered =
    category === "Semua"
      ? LANDING_MENUS
      : LANDING_MENUS.filter((item) => item.category === category);

  grid.innerHTML = filtered
    .map(
      (item) => `
      <article class="product-card">
        <div class="product-thumb">
          <span class="product-badge">${item.category}</span>
          <span class="product-status-pill ${item.statusClass}">${item.status}</span>
          <img src="${item.image}" alt="${item.name}" class="product-img" loading="lazy" />
        </div>
        <div class="product-body">
          <div>
            <h3>${item.name}</h3>
            <p>${item.notes}</p>
          </div>
          <div class="product-footer">
            <span class="product-price">${formatRupiah(item.price)}</span>
            <button type="button" class="product-action" data-order-id="${item.id}">
              Pesan via WA &rarr;
            </button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  renderMenuGrid("Semua");

  const filterButtons = document.querySelectorAll("[data-filter]");
  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderMenuGrid(btn.dataset.filter);
    });
  });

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
      if (!btn) return;
      const id = Number(btn.dataset.orderId);
      const item = LANDING_MENUS.find((m) => m.id === id);
      if (!item) return;

      selectedMenu = item;
      document.getElementById("modalMenuImg").src = item.image;
      document.getElementById("modalMenuImg").alt = item.name;
      document.getElementById("modalMenuCategory").textContent = item.category;
      document.getElementById("orderModalTitle").textContent = item.name;
      document.getElementById("modalMenuPrice").textContent = formatRupiah(item.price);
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
