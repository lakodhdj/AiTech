import { apiRequest, storeSession, getStoredToken } from './apiClient';

export async function fetchProfile() {
  const { user } = await apiRequest('/api/profile', { auth: true });
  return user;
}

export async function updateProfile(payload) {
  const { user } = await apiRequest('/api/profile', {
    method: 'PATCH',
    auth: true,
    body: payload,
  });
  const token = getStoredToken();
  if (token) {
    storeSession(token, user);
  }
  return user;
}
