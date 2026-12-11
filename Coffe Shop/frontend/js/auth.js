const SESSION_KEY = "coffeeshop_active_user";
const ACCOUNTS_KEY = "coffeeshop_static_accounts";

// Daftar pengguna awal (statis sebelum terhubung ke database)
const DEFAULT_STATIC_USERS = [
  {
    id: 1,
    username: "owner",
    password: "owner123",
    name: "Budi Santoso",
    role: "owner",
    email: "budi.owner@kopinusantara.id",
    phone: "0812-3456-7890",
    outlet: "Kopi Nusantara",
    status: "Aktif"
  },
  {
    id: 2,
    username: "admin",
    password: "admin123",
    name: "Siti Rahmawati",
    role: "admin",
    email: "siti.admin@kopinusantara.id",
    phone: "0813-9876-5432",
    outlet: "Kopi Nusantara",
    status: "Aktif"
  },
  {
    id: 3,
    username: "kasir",
    password: "kasir123",
    name: "Andi Pratama",
    role: "kasir",
    email: "andi.kasir@kopinusantara.id",
    phone: "0856-1122-3344",
    outlet: "Kopi Nusantara",
    status: "Aktif"
  }
];

function getAllAccounts() {
  const raw = localStorage.getItem(ACCOUNTS_KEY);
  if (!raw) {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_STATIC_USERS));
    return [...DEFAULT_STATIC_USERS];
  }
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...DEFAULT_STATIC_USERS];
  } catch {
    return [...DEFAULT_STATIC_USERS];
  }
}

function saveAllAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getActiveUser() {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setActiveUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function updateUserProfile(updatedFields) {
  const current = getActiveUser();
  if (!current) return null;

  const accounts = getAllAccounts();
  const idx = accounts.findIndex((acc) => acc.username === current.username);

  const nextSession = {
    ...current,
    name: updatedFields.name ?? current.name,
    email: updatedFields.email ?? current.email,
    phone: updatedFields.phone ?? current.phone,
    outlet: updatedFields.outlet ?? current.outlet
  };

  if (idx !== -1) {
    accounts[idx] = {
      ...accounts[idx],
      name: nextSession.name,
      email: nextSession.email,
      phone: nextSession.phone,
      outlet: nextSession.outlet,
      password: updatedFields.password ? updatedFields.password : accounts[idx].password
    };
    saveAllAccounts(accounts);
  }

  setActiveUser(nextSession);
  return nextSession;
}

function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = "login.html";
}

function requireAuth() {
  const user = getActiveUser();
  if (!user) {
    window.location.href = "login.html";
    return null;
  }
  return user;
}

function initLoginPage() {
  const loginForm = document.getElementById("loginForm");
  if (!loginForm) return;

  if (getActiveUser()) {
    window.location.href = "dashboard.html";
    return;
  }

  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("loginError");
  const demoButtons = document.querySelectorAll(".demo-account-btn");

  demoButtons.forEach((button) => {
    button.addEventListener("click", () => {
      usernameInput.value = button.dataset.username || "";
      passwordInput.value = button.dataset.password || "";
      errorBox.classList.remove("visible");
    });
  });

  loginForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    const accounts = getAllAccounts();
    const matchedUser = accounts.find(
      (user) => user.username.toLowerCase() === username && user.password === password
    );

    if (!matchedUser) {
      errorBox.textContent = "Username atau password tidak sesuai. Silakan coba lagi.";
      errorBox.classList.add("visible");
      return;
    }

    if (matchedUser.status === "Nonaktif") {
      errorBox.textContent = "Akun ini sedang dinonaktifkan oleh Owner.";
      errorBox.classList.add("visible");
      return;
    }

    setActiveUser({
      id: matchedUser.id,
      username: matchedUser.username,
      name: matchedUser.name,
      role: matchedUser.role,
      email: matchedUser.email || "",
      phone: matchedUser.phone || "",
      outlet: matchedUser.outlet || "Kopi Nusantara Pusat"
    });

    window.location.href = "dashboard.html";
  });
}

document.addEventListener("DOMContentLoaded", initLoginPage);
