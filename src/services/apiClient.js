const AUTH_KEY = 'aiCodeCoach.auth';

function readStoredSession() {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    localStorage.removeItem(AUTH_KEY);
    return null;
  }
}

export function getStoredToken() {
  return readStoredSession()?.token || '';
}

export function storeSession(token, user) {
  localStorage.setItem(
    AUTH_KEY,
    JSON.stringify({
      token,
      user,
    }),
  );
}

export function clearStoredSession() {
  localStorage.removeItem(AUTH_KEY);
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = options.token || (options.auth ? getStoredToken() : '');

  if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json');
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response;
  try {
    response = await fetch(path, {
      method: options.method || 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (cause) {
    const message =
      cause?.name === 'TypeError' || String(cause?.message || '').toLowerCase().includes('fetch')
        ? 'Нет соединения с сервером. Запустите проект: npm run dev'
        : cause?.message || 'Ошибка сети.';
    const error = new Error(message);
    error.cause = cause;
    throw error;
  }

  const text = await response.text();
  let payload = null;

  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { error: text };
    }
  }

  if (!response.ok) {
    const error = new Error(payload?.error || `Request failed with status ${response.status}.`);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}
