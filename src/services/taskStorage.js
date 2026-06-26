import { apiRequest } from './apiClient';

export async function loadTasks() {
  const { tasks } = await apiRequest('/api/tasks');
  return tasks;
}

export async function resetTasks() {
  const { tasks } = await apiRequest('/api/tasks/reset', {
    method: 'POST',
    auth: true,
  });
  return tasks;
}

export async function upsertTask(task) {
  if (task.id) {
    return apiRequest(`/api/tasks/${task.id}`, {
      method: 'PUT',
      body: task,
      auth: true,
    });
  }

  return apiRequest('/api/tasks', {
    method: 'POST',
    body: task,
    auth: true,
  });
}

export async function deleteTask(taskId) {
  return apiRequest(`/api/tasks/${taskId}`, {
    method: 'DELETE',
    auth: true,
  });
}
