import { apiRequest } from './apiClient';

export async function loadQuizzes() {
  const { quizzes } = await apiRequest('/api/quizzes', { auth: true });
  return quizzes;
}

export async function loadQuiz(quizId) {
  const { quiz } = await apiRequest(`/api/quizzes/${quizId}`, { auth: true });
  return quiz;
}

export async function submitQuizAnswers(quizId, answers) {
  const { result } = await apiRequest(`/api/quizzes/${quizId}`, {
    method: 'POST',
    auth: true,
    body: { answers },
  });
  return result;
}
