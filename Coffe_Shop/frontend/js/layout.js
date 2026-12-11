function refreshHeaderUser(user) {
  const headerUserName = document.getElementById("headerUserName");
  const headerUserRole = document.getElementById("headerUserRole");

  if (headerUserName) headerUserName.textContent = user.name;
  if (headerUserRole) {
    headerUserRole.textContent = user.role;
    headerUserRole.className = `role-badge ${user.role}`;
  }
}

function renderAppLayout(user, onMenuSelect) {
  const roleConfig = getRoleConfig(user.role);
  refreshHeaderUser(user);

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", logoutUser);
  }

  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebarBackdrop");
  const sidebarRoleLabel = document.getElementById("sidebarRoleLabel");
  const navMenu = document.getElementById("navMenu");
  const menuToggleBtn = document.getElementById("menuToggleBtn");

  function closeMobileSidebar() {
    if (sidebar) sidebar.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
  }

  if (sidebarRoleLabel) {
    sidebarRoleLabel.textContent = roleConfig.label;
  }

  if (menuToggleBtn && sidebar) {
    menuToggleBtn.addEventListener("click", () => {
      sidebar.classList.toggle("open");
      if (backdrop) backdrop.classList.toggle("open");
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", closeMobileSidebar);
  }

  if (!navMenu) return;
  navMenu.innerHTML = "";

  function selectMenuById(menuId) {
    const targetMenu = roleConfig.menus.find((m) => m.id === menuId);
    if (!targetMenu) return;

    navMenu.querySelectorAll(".nav-link").forEach((el) => {
      el.classList.toggle("active", el.dataset.menuId === menuId);
    });
    closeMobileSidebar();

    if (typeof onMenuSelect === "function") {
      onMenuSelect(targetMenu);
    }
  }

  roleConfig.menus.forEach((menuItem, index) => {
    const li = document.createElement("li");

    const button = document.createElement("button");
    button.type = "button";
    button.className = `nav-link${index === 0 ? " active" : ""}`;
    button.dataset.menuId = menuItem.id;
    button.innerHTML = `<span class="icon">${getIcon(menuItem.icon)}</span><span>${menuItem.label}</span>`;

    button.addEventListener("click", () => selectMenuById(menuItem.id));

    li.appendChild(button);
    navMenu.appendChild(li);
  });

  // Klik chip user di header untuk membuka halaman Profil Saya
  const userChip = document.querySelector(".user-chip");
  if (userChip) {
    userChip.style.cursor = "pointer";
    userChip.title = "Buka Profil Saya";
    userChip.addEventListener("click", () => selectMenuById("profile"));
  }

  if (roleConfig.menus.length > 0 && typeof onMenuSelect === "function") {
    onMenuSelect(roleConfig.menus[0]);
  }
}
