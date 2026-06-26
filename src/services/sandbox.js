import { apiRequest } from './apiClient';

export async function fetchSandboxTemplates() {
  const { templates } = await apiRequest('/api/sandbox/templates');
  return templates;
}

export async function runSandboxCode(language, code) {
  const { result } = await apiRequest('/api/sandbox/run', {
    method: 'POST',
    body: { language, code },
  });
  return result;
}
