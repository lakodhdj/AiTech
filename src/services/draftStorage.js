import { apiRequest } from './apiClient';

const LOCAL_PREFIX = 'aiCodeCoach.draft';

function localKey(userId, taskId) {
  return `${LOCAL_PREFIX}.${userId || 'guest'}.${taskId}`;
}

export function loadLocalDraft(userId, taskId) {
  try {
    const raw = localStorage.getItem(localKey(userId, taskId));
    return raw ?? null;
  } catch {
    return null;
  }
}

export function saveLocalDraft(userId, taskId, code) {
  try {
    localStorage.setItem(localKey(userId, taskId), code);
  } catch {
    // ignore quota errors
  }
}

export async function fetchServerDraft(taskId) {
  const { draft } = await apiRequest(`/api/drafts/${taskId}`, { auth: true });
  return draft?.code ?? null;
}

export async function saveServerDraft(taskId, code) {
  await apiRequest(`/api/drafts/${taskId}`, {
    method: 'PUT',
    auth: true,
    body: { code },
  });
}

export async function resolveDraftCode(userId, taskId, template) {
  const local = loadLocalDraft(userId, taskId);
  if (userId) {
    try {
      const remote = await fetchServerDraft(taskId);
      if (remote != null && remote !== template) {
        return remote;
      }
    } catch {
      // offline or unauthorized
    }
  }
  if (local != null && local !== template) {
    return local;
  }
  return template;
}

export async function persistDraft(userId, taskId, code) {
  saveLocalDraft(userId, taskId, code);
  if (!userId) {
    return;
  }
  try {
    await saveServerDraft(taskId, code);
  } catch {
    // local copy still available
  }
}
