import { apiRequest, clearStoredSession, getStoredToken, storeSession } from './apiClient';

export async function getCurrentUser() {
  const token = getStoredToken();
  if (!token) {
    return null;
  }

  try {
    const { user } = await apiRequest('/api/auth/me', { auth: true });
    storeSession(token, user);
    return user;
  } catch {
    clearStoredSession();
    return null;
  }
}

export async function login(username, password) {
  try {
    const { token, user } = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { username, password },
    });

    storeSession(token, user);
    return { user };
  } catch (error) {
    return { error: error.message };
  }
}

export async function logout() {
  try {
    if (getStoredToken()) {
      await apiRequest('/api/auth/logout', {
        method: 'POST',
        auth: true,
      });
    }
  } finally {
    clearStoredSession();
  }
}

export async function register(username, password) {
  try {
    const { token, user } = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: { username, password },
    });

    storeSession(token, user);
    return { user };
  } catch (error) {
    return { error: error.message };
  }
}
