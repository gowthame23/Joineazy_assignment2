// Where the login is kept depends on "Remember me":
// - ticked   -> localStorage (survives closing the browser)
// - unticked -> sessionStorage (cleared when the browser/tab is closed)
const TOKEN_KEY = 'joineazy_token';
const USER_KEY = 'joineazy_user';

const read = (key) => localStorage.getItem(key) ?? sessionStorage.getItem(key);

export function getToken() {
  return read(TOKEN_KEY);
}

export function getSavedUser() {
  const raw = read(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    // A corrupted saved value must never crash the app on startup
    clearSession();
    return null;
  }
}

export function saveSession(token, user, remember = true) {
  clearSession();
  const store = remember ? localStorage : sessionStorage;
  store.setItem(TOKEN_KEY, token);
  store.setItem(USER_KEY, JSON.stringify(user));
}

// Refresh the saved user (e.g. after /me) in whichever storage holds the session
export function updateSavedUser(user) {
  const store = localStorage.getItem(TOKEN_KEY) ? localStorage : sessionStorage;
  store.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  for (const store of [localStorage, sessionStorage]) {
    store.removeItem(TOKEN_KEY);
    store.removeItem(USER_KEY);
  }
}
