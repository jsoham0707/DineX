/* ============================================================
   DineX — shared logic
   Loaded on every page. Handles:
   - storage (Claude's platform storage when available, else localStorage)
   - accounts (signup/login/session)
   - per-account inventory persistence
   - nav bar wiring (user badge, logout, active tab, auth gating)
   ============================================================ */

// ---- Storage abstraction ----
// Prefer window.storage (persists server-side when viewed inside Claude.ai).
// Fall back to localStorage when this is opened as a plain static site
// (GitHub Pages, double-clicked file, any normal web host) — window.storage
// only exists inside Claude's own preview, so this keeps the app fully
// working everywhere else too.
const hasPlatformStorage = (typeof window.storage !== 'undefined' && window.storage !== null);

async function storageGet(key) {
  if (hasPlatformStorage) {
    return await window.storage.get(key, false);
  }
  const raw = localStorage.getItem(key);
  if (raw === null) throw new Error('not found: ' + key);
  return { key, value: raw };
}

async function storageSet(key, value) {
  if (hasPlatformStorage) {
    return await window.storage.set(key, value, false);
  }
  localStorage.setItem(key, value);
  return { key, value };
}

async function storageDelete(key) {
  if (hasPlatformStorage) {
    return await window.storage.delete(key, false);
  }
  localStorage.removeItem(key);
  return { key, deleted: true };
}

// ---- Accounts ----
async function loadUsers() {
  try {
    const result = await storageGet('users');
    return result && result.value ? JSON.parse(result.value) : {};
  } catch (err) {
    return {};
  }
}

async function saveUsers(users) {
  try {
    await storageSet('users', JSON.stringify(users));
  } catch (err) {
    console.error('Could not save users:', err);
  }
}

async function saveSession(username) {
  try {
    await storageSet('session', JSON.stringify({ username }));
  } catch (err) {
    console.error('Could not save session:', err);
  }
}

async function loadSession() {
  try {
    const result = await storageGet('session');
    return result && result.value ? JSON.parse(result.value) : null;
  } catch (err) {
    return null;
  }
}

async function clearSession() {
  try {
    await storageDelete('session');
  } catch (err) {
    // nothing to clear
  }
}

// Returns { username, name } if logged in, otherwise null.
async function getCurrentUser() {
  const session = await loadSession();
  if (!session || !session.username) return null;

  const users = await loadUsers();
  const user = users[session.username];
  if (!user) return null;

  return { username: session.username, name: user.name };
}

// ---- Inventory (scoped per account) ----
async function loadInventory(username) {
  try {
    const result = await storageGet('inventory:' + username);
    if (result && result.value) {
      const data = JSON.parse(result.value);
      return {
        products: data.products || [],
        nextId: data.nextId || 1
      };
    }
  } catch (err) {
    // no saved inventory yet
  }
  return { products: [], nextId: 1 };
}

async function saveInventory(username, products, nextId) {
  try {
    await storageSet('inventory:' + username, JSON.stringify({ products, nextId }));
  } catch (err) {
    console.error('Could not save inventory:', err);
  }
}

// ---- Small shared helpers ----
function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function trimGst(gst) {
  return String(gst).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
}

function hidePreloader() {
  const pre = document.getElementById('preloader');
  if (pre) pre.classList.add('hide');
}

/**
 * Wires up the shared nav bar on every page: shows either
 * "Log in / Sign up" or the user badge + logout + tabs, depending
 * on session state. Also enforces page access rules.
 *
 * @param {string} activeTab - 'home' | 'inventory' | 'billing' | ''
 * @param {object} opts
 *   - requireAuth: true  -> redirect to login.html if not logged in
 *   - guestOnly:   true  -> redirect to index.html if already logged in (for login/signup pages)
 * @returns {object|null} currentUser, or null if redirecting away
 */
async function initNav(activeTab, opts = {}) {
  const currentUser = await getCurrentUser();

  if (opts.requireAuth && !currentUser) {
    window.location.href = 'login.html';
    return null;
  }
  if (opts.guestOnly && currentUser) {
    window.location.href = 'index.html';
    return null;
  }

  const navTabs = document.getElementById('nav-tabs');
  const navRight = document.getElementById('nav-right');

  if (currentUser && navRight) {
    navTabs.style.display = 'flex';
    navRight.innerHTML = `
      <span class="user-badge">Hi, <strong>${escapeHtml(currentUser.name)}</strong></span>
      <a class="logout-btn" href="#" id="logout-link">Log out</a>
    `;
    document.getElementById('logout-link').addEventListener('click', async (e) => {
      e.preventDefault();
      await clearSession();
      window.location.href = 'login.html';
    });
  } else if (navRight) {
    navTabs.style.display = 'none';
    navRight.innerHTML = `
      <a class="btn btn-line" href="login.html">Log in</a>
      <a class="btn btn-primary" href="signup.html">Sign up</a>
    `;
  }

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === activeTab);
  });

  return currentUser;
}
