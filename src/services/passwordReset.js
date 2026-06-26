import { apiRequest } from './apiClient';

export async function requestPasswordResetEmail(username, email) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { username, email },
  });
}

export async function resetPasswordWithToken(token, password) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token, password },
  });
}

export async function resetPasswordWithAdminCode(username, code, password) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { username, code, password },
  });
}

export async function fetchAdminRecoveryCode() {
  const { code } = await apiRequest('/api/admin/recovery-code', { auth: true });
  return code;
}

export async function regenerateAdminRecoveryCode() {
  const { code } = await apiRequest('/api/admin/recovery-code/regenerate', {
    method: 'POST',
    auth: true,
  });
  return code;
}
