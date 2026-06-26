import { apiRequest } from './apiClient';

/**
 * @param {{ fullPrompt: string; taskTitle: string; userQuestion: string }} params
 * @returns {Promise<{ answer: string; source?: string }>}
 */
export async function askAssistant({ fullPrompt, taskTitle, userQuestion }) {
  return apiRequest('/api/ai/chat', {
    method: 'POST',
    auth: true,
    body: { fullPrompt, taskTitle, userQuestion },
  });
}
