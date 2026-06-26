import { apiRequest } from './apiClient';

export async function runTaskOnServer(taskId, code, language, solveDurationMs) {
  return apiRequest(`/api/tasks/${taskId}/run`, {
    method: 'POST',
    auth: true,
    body: {
      code,
      language,
      solveDurationMs: solveDurationMs ?? undefined,
    },
  });
}
