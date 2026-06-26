import { apiRequest } from './apiClient';

export async function updateProgress(
  taskId,
  success,
  incrementAttempts = true,
  solveDurationMs = null,
) {
  return apiRequest('/api/progress', {
    method: 'POST',
    auth: true,
    body: {
      taskId,
      success,
      incrementAttempts,
      solveDurationMs,
      verified: true,
    },
  });
}

export async function getProgressStats() {
  const { stats } = await apiRequest('/api/progress/stats', {
    auth: true,
  });
  return stats;
}
