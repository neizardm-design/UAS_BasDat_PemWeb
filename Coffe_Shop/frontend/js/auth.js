const SESSION_KEY = "coffeeshop_active_user";
const API_BASE = window.location.pathname.includes("/pages/")
  ? "../../backend/api"
  : "../backend/api";

async function apiRequest(endpoint, options = {}) {
  if (window.location.protocol === "file:") {
    throw new Error(
      "Aplikasi harus dijalankan melalui web server (Apache Laragon atau php -S) agar terhubung ke database."
    );
  }

  const fetchOptions = {
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  };

  if (fetchOptions.body && typeof fetchOptions.body !== "string") {
    fetchOptions.body = JSON.stringify(fetchOptions.body);
  }

  const response = await fetch(`${API_BASE}/${endpoint}`, fetchOptions);
  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Respons server tidak valid (HTTP ${response.status}).`);
  }

  if (!response.ok || (data && data.success === false)) {
    throw new Error((data && data.message) || `Permintaan gagal (HTTP ${response.status}).`);
  }

  return data;
}

function getActiveUser() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setActiveUser(user) {
  if (user) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
  } else {
    sessionStorage.removeItem(SESSION_KEY);
  }
}

async function fetchCurrentSession() {
  try {
    const data = await apiRequest("auth.php?action=me", { method: "GET" });
    if (data.authenticated && data.user) {
      setActiveUser(data.user);
      return data.user;
    }
    setActiveUser(null);
    return null;
  } catch {
    return null;
  }
}

async function updateUserProfile(updatedFields) {
  const data = await apiRequest("auth.php?action=profile", {
    method: "PUT",
    body: updatedFields
  });
  if (data.user) {
    setActiveUser(data.user);
    return data.user;
  }
  return null;
}

async function logoutUser() {
  try {
    await apiRequest("auth.php?action=logout", { method: "POST" });
  } catch {
    // Tetap bersihkan sesi lokal jika request logout gagal
  }
  setActiveUser(null);
  window.location.href = "login.html";
}

async function requireAuth() {
  const user = await fetchCurrentSession();
  if (!user) {
    window.location.href = "login.html";
    return null;
  }
  return user;
}

async function initLoginPage() {
  const loginForm = document.getElementById("loginForm");
  if (!loginForm) return;

  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const errorBox = document.getElementById("loginError");
  const demoButtons = document.querySelectorAll(".demo-account-btn");

  if (window.location.protocol === "file:") {
    errorBox.textContent =
      "Mode file:// terdeteksi. Buka aplikasi lewat web server (mis. http://localhost/...) agar terhubung ke PHP & MySQL.";
    errorBox.classList.add("visible");
  } else {
    const existing = await fetchCurrentSession();
    if (existing) {
      window.location.href = "dashboard.html";
      return;
    }
  }

  const demoBox = document.querySelector(".demo-box");
  const isLocalHost = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);
  if (demoBox && !isLocalHost) {
    demoBox.remove();
  }

  demoButtons.forEach((button) => {
    button.addEventListener("click", () => {
      usernameInput.value = button.dataset.username || "";
      passwordInput.value = button.dataset.password || "";
      errorBox.classList.remove("visible");
    });
  });

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    errorBox.classList.remove("visible");

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : "Masuk";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Memeriksa...";
    }

    try {
      const data = await apiRequest("auth.php?action=login", {
        method: "POST",
        body: { username, password }
      });
      setActiveUser(data.user);
      window.location.href = "dashboard.html";
    } catch (err) {
      errorBox.textContent = err.message || "Gagal masuk ke sistem.";
      errorBox.classList.add("visible");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = originalText;
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", initLoginPage);
