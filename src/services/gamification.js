import { apiRequest, getStoredToken } from './apiClient';

export async function getGamificationProfile() {
  const { profile } = await apiRequest('/api/gamification/me', { auth: true });
  return profile;
}

export async function setLeaderboardAnonymous(anonymous) {
  return apiRequest('/api/gamification/settings', {
    method: 'PATCH',
    body: { leaderboardAnonymous: anonymous },
    auth: true,
  });
}

export async function getLeaderboard() {
  return apiRequest('/api/leaderboard', { auth: true });
}

export async function recordAiUsage(taskId) {
  return apiRequest('/api/ai-usage', {
    method: 'POST',
    body: { taskId },
    auth: true,
  });
}

function parseFilename(contentDisposition, fallback) {
  if (!contentDisposition) {
    return fallback;
  }
  const match = /filename="([^"]+)"/i.exec(contentDisposition);
  return match?.[1] || fallback;
}

export async function downloadProgressExport(format) {
  const token = getStoredToken();
  if (!token) {
    throw new Error('Войдите в аккаунт, чтобы экспортировать прогресс.');
  }

  const response = await fetch(`/api/progress/export?format=${encodeURIComponent(format)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    let message = 'Не удалось скачать отчёт.';
    try {
      const payload = await response.json();
      message = payload?.error || message;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  const filename = parseFilename(
    response.headers.get('Content-Disposition'),
    `progress.${format === 'csv' ? 'csv' : 'html'}`,
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function formatDuration(ms) {
  const total = Math.max(0, Number(ms) || 0);
  if (total < 1000) {
    return `${total} мс`;
  }
  const seconds = Math.floor(total / 1000);
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;
  if (minutes === 0) {
    return `${seconds} с`;
  }
  return `${minutes} мин ${restSeconds} с`;
}
