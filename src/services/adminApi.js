import { apiRequest } from './apiClient';

export async function fetchAdminDashboard() {
  const { dashboard } = await apiRequest('/api/admin/dashboard', { auth: true });
  return dashboard;
}

export async function fetchAdminTasks() {
  const { tasks } = await apiRequest('/api/admin/tasks', { auth: true });
  return tasks;
}

export async function resetAdminTasks() {
  const { tasks } = await apiRequest('/api/tasks/reset', { method: 'POST', auth: true });
  return tasks;
}

export async function saveAdminTask(task) {
  if (task.id) {
    return apiRequest(`/api/tasks/${task.id}`, { method: 'PUT', body: task, auth: true });
  }
  return apiRequest('/api/tasks', { method: 'POST', body: task, auth: true });
}

export async function deleteAdminTask(taskId) {
  return apiRequest(`/api/tasks/${taskId}`, { method: 'DELETE', auth: true });
}

export async function fetchStudents() {
  const { students } = await apiRequest('/api/admin/students', { auth: true });
  return students;
}

export async function fetchStudentDetail(userId) {
  const { student } = await apiRequest(`/api/admin/students/${userId}`, { auth: true });
  return student;
}

export async function patchStudent(userId, body) {
  return apiRequest(`/api/admin/students/${userId}`, { method: 'PATCH', body, auth: true });
}

export async function fetchGroups() {
  const { groups } = await apiRequest('/api/admin/groups', { auth: true });
  return groups;
}

export async function createGroup(body) {
  const { group } = await apiRequest('/api/admin/groups', { method: 'POST', body, auth: true });
  return group;
}

export async function updateGroup(groupId, body) {
  const { group } = await apiRequest(`/api/admin/groups/${groupId}`, {
    method: 'PATCH',
    body,
    auth: true,
  });
  return group;
}

export async function deleteGroup(groupId) {
  return apiRequest(`/api/admin/groups/${groupId}`, { method: 'DELETE', auth: true });
}

export async function fetchAdminQuizzes() {
  const { quizzes } = await apiRequest('/api/admin/quizzes', { auth: true });
  return quizzes;
}

export async function fetchAdminQuiz(quizId) {
  const { quiz } = await apiRequest(`/api/admin/quizzes/${quizId}`, { auth: true });
  return quiz;
}

export async function saveAdminQuiz(quiz) {
  if (quiz.id && !quiz._isNew) {
    const { quiz: saved } = await apiRequest(`/api/admin/quizzes/${quiz.id}`, {
      method: 'PUT',
      body: quiz,
      auth: true,
    });
    return saved;
  }
  const { quiz: saved } = await apiRequest('/api/admin/quizzes', {
    method: 'POST',
    body: quiz,
    auth: true,
  });
  return saved;
}

export async function deleteAdminQuiz(quizId) {
  return apiRequest(`/api/admin/quizzes/${quizId}`, { method: 'DELETE', auth: true });
}

export async function resetAdminQuizzes() {
  const { quizzes } = await apiRequest('/api/admin/quizzes/reset', { method: 'POST', auth: true });
  return quizzes;
}

export async function fetchAnnouncements() {
  const { announcements } = await apiRequest('/api/admin/announcements', { auth: true });
  return announcements;
}

export async function saveAnnouncement(data, id) {
  if (id) {
    const { announcement } = await apiRequest(`/api/admin/announcements/${id}`, {
      method: 'PATCH',
      body: data,
      auth: true,
    });
    return announcement;
  }
  const { announcement } = await apiRequest('/api/admin/announcements', {
    method: 'POST',
    body: data,
    auth: true,
  });
  return announcement;
}

export async function deleteAnnouncement(id) {
  return apiRequest(`/api/admin/announcements/${id}`, { method: 'DELETE', auth: true });
}

export async function fetchAchievementsCatalog() {
  const { achievements } = await apiRequest('/api/admin/achievements', { auth: true });
  return achievements;
}

export async function grantStudentAchievement(userId, achievementId) {
  return apiRequest(`/api/admin/students/${userId}/achievements/${achievementId}`, {
    method: 'POST',
    auth: true,
  });
}

export async function revokeStudentAchievement(userId, achievementId) {
  return apiRequest(`/api/admin/students/${userId}/achievements/${achievementId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function fetchRecoveryCode() {
  const { code } = await apiRequest('/api/admin/recovery-code', { auth: true });
  return code;
}

export async function regenerateRecoveryCode() {
  const { code } = await apiRequest('/api/admin/recovery-code/regenerate', {
    method: 'POST',
    auth: true,
  });
  return code;
}
