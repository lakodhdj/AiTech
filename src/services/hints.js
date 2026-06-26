import { apiRequest } from './apiClient';

export async function fetchTaskHints(taskId) {
  return apiRequest(`/api/tasks/${taskId}/hints`, { auth: true });
}

export async function unlockTaskHint(taskId) {
  return apiRequest(`/api/tasks/${taskId}/hints`, {
    method: 'POST',
    auth: true,
  });
}
