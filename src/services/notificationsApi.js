import { apiRequest } from './apiClient';

export async function fetchNotifications({ seenIds = [], recentAchievementIds = [] } = {}) {
  const params = new URLSearchParams();
  if (seenIds.length) {
    params.set('seen', seenIds.join(','));
  }
  if (recentAchievementIds.length) {
    params.set('recentAchievements', recentAchievementIds.join(','));
  }
  const query = params.toString();
  return apiRequest(`/api/notifications${query ? `?${query}` : ''}`, { auth: true });
}
