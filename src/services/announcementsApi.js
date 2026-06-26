import { apiRequest } from './apiClient';

export async function markAnnouncementRead(announcementId) {
  return apiRequest(`/api/announcements/${announcementId}/read`, {
    method: 'POST',
    auth: true,
  });
}
