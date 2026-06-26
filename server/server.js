import dns from 'node:dns';
import { createReadStream, existsSync } from 'node:fs';

// С VPN на Windows часто ломается IPv6 — приоритет IPv4 для исходящих запросов (в т.ч. к ИИ).
dns.setDefaultResultOrder('ipv4first');
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import {
  authenticateUser,
  createSession,
  createTask,
  createUser,
  deleteSession,
  deleteTask,
  findUserByToken,
  gamification,
  getAdminRecoveryCode,
  getCodeDraft,
  getDatabasePath,
  getProgressStats,
  getTaskById,
  getQuizById,
  getQuizStats,
  getTaskHintsForUser,
  listQuizzes,
  listTasks,
  recordProgress,
  submitQuiz,
  regenerateAdminRecoveryCode,
  requestEmailPasswordReset,
  resetPasswordWithAdminCode,
  resetPasswordWithToken,
  resetTasksToDefaults,
  saveCodeDraft,
  unlockTaskHint,
  updateTask,
  updateUserProfile,
  admin,
  quizStore,
} from './database.js';
import { executeTask, runSandbox } from './executor.js';
import { buildCsv, buildPrintableHtml } from './exportProgress.js';
import { LANGUAGE_TEMPLATES } from './languages.js';
import { normalizeLanguage } from './languages.js';
import { buildNotifications } from './notifications.js';
import { askAssistantOnServer } from './aiChat.js';

const API_PREFIX = '/api';
const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '127.0.0.1';
const serveStatic = process.argv.includes('--serve-static');
const distDirectory = resolve(process.cwd(), 'dist');

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
};

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

function sendEmpty(response, statusCode) {
  response.writeHead(statusCode);
  response.end();
}

async function readJsonBody(request) {
  let body = '';
  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1_000_000) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
    body += chunk;
  }

  if (!body) {
    return {};
  }

  try {
    return JSON.parse(body);
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function getTokenFromRequest(request) {
  const authorization = request.headers.authorization || '';
  if (!authorization.startsWith('Bearer ')) {
    return '';
  }
  return authorization.slice('Bearer '.length).trim();
}

function requireUser(request) {
  const token = getTokenFromRequest(request);
  if (!token) {
    const error = new Error('Authentication required.');
    error.statusCode = 401;
    throw error;
  }

  const user = findUserByToken(token);
  if (!user) {
    const error = new Error('Session expired or invalid.');
    error.statusCode = 401;
    throw error;
  }

  return { token, user };
}

function requireAdmin(request) {
  const session = requireUser(request);
  if (session.user.role !== 'admin') {
    const error = new Error('Administrator access is required.');
    error.statusCode = 403;
    throw error;
  }
  return session;
}

function normalizeTaskPayload(payload) {
  const title = String(payload.title || '').trim();
  if (!title) {
    const error = new Error('Task title is required.');
    error.statusCode = 400;
    throw error;
  }

  const functionName = String(payload?.checker?.functionName || '').trim();
  if (!functionName) {
    const error = new Error('Checker function name is required.');
    error.statusCode = 400;
    throw error;
  }

  return {
    id: payload.id ? String(payload.id).trim() : '',
    title,
    description: String(payload.description || ''),
    template: String(payload.template || ''),
    language: normalizeLanguage(payload.language),
    checker: {
      type: 'functionReturn',
      functionName,
      args: Array.isArray(payload?.checker?.args) ? payload.checker.args : [],
      expected: payload?.checker?.expected ?? null,
    },
    category: String(payload.category || 'General'),
    difficulty: String(payload.difficulty || 'Easy'),
    theory: payload.theory !== undefined ? String(payload.theory) : undefined,
    hints: Array.isArray(payload.hints) ? payload.hints : undefined,
  };
}

function normalizeProgressPayload(payload) {
  const taskId = String(payload.taskId || '').trim();
  if (!taskId) {
    const error = new Error('taskId is required.');
    error.statusCode = 400;
    throw error;
  }

  return {
    taskId,
    success: Boolean(payload.success),
    incrementAttempts: payload.incrementAttempts !== false,
    solveDurationMs: payload.solveDurationMs ?? null,
    verified: Boolean(payload.verified),
  };
}

function sendDownload(response, statusCode, body, contentType, filename) {
  response.writeHead(statusCode, {
    'Content-Type': contentType,
    'Content-Disposition': `attachment; filename="${filename}"`,
  });
  response.end(body);
}

async function serveStaticFile(request, response, pathname) {
  if (!serveStatic) {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }

  if (!existsSync(distDirectory)) {
    sendJson(response, 500, { error: 'dist directory not found. Run "npm run build" first.' });
    return;
  }

  const cleanedPath = pathname === '/' ? '/index.html' : pathname;
  const requestedPath = normalize(cleanedPath).replace(/^(\.\.[/\\])+/, '');
  let absolutePath = join(distDirectory, requestedPath);

  try {
    const fileStat = await stat(absolutePath);
    if (fileStat.isDirectory()) {
      absolutePath = join(absolutePath, 'index.html');
    }
  } catch {
    absolutePath = join(distDirectory, 'index.html');
  }

  createReadStream(absolutePath)
    .on('error', () => {
      sendJson(response, 404, { error: 'Static asset not found.' });
    })
    .once('open', () => {
      response.writeHead(200, {
        'Content-Type': MIME_TYPES[extname(absolutePath)] || 'application/octet-stream',
      });
    })
    .pipe(response);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
  const { pathname } = url;

  if (request.method === 'OPTIONS') {
    sendEmpty(response, 204);
    return;
  }

  try {
    if (request.method === 'GET' && pathname === `${API_PREFIX}/health`) {
      sendJson(response, 200, {
        ok: true,
        databasePath: getDatabasePath(),
      });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/auth/login`) {
      const body = await readJsonBody(request);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!username || !password) {
        sendJson(response, 400, { error: 'Username and password are required.' });
        return;
      }

      const user = authenticateUser(username, password);
      if (!user) {
        sendJson(response, 401, { error: 'Invalid username or password.' });
        return;
      }

      const token = createSession(user.id);
      sendJson(response, 200, { token, user });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/auth/register`) {
      const body = await readJsonBody(request);
      const username = String(body.username || '').trim();
      const password = String(body.password || '');

      if (!username || !password) {
        sendJson(response, 400, { error: 'Username and password are required.' });
        return;
      }

      const user = createUser(username, password);
      const token = createSession(user.id);
      sendJson(response, 201, { token, user });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/auth/me`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { user });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/auth/logout`) {
      const token = getTokenFromRequest(request);
      if (token) {
        deleteSession(token);
      }
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/auth/forgot-password`) {
      const body = await readJsonBody(request);
      const username = String(body.username || '').trim();
      const email = String(body.email || '').trim();
      if (!username || !email) {
        sendJson(response, 400, { error: 'Username and email are required.' });
        return;
      }
      const result = requestEmailPasswordReset(username, email);
      const exposeDev =
        process.env.EXPOSE_RESET_TOKEN === '1' || process.env.NODE_ENV !== 'production';
      sendJson(response, 200, {
        ok: true,
        message: result.message,
        resetToken: exposeDev ? result.resetToken : undefined,
        resetPath: exposeDev && result.resetToken ? `/reset-password?token=${result.resetToken}` : undefined,
      });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/auth/reset-password`) {
      const body = await readJsonBody(request);
      const newPassword = String(body.password || '');
      if (body.token) {
        resetPasswordWithToken(String(body.token), newPassword);
        sendJson(response, 200, { ok: true });
        return;
      }
      const username = String(body.username || '').trim();
      const code = String(body.code || '').trim();
      if (!username || !code || !newPassword) {
        sendJson(response, 400, { error: 'Username, code and password are required.' });
        return;
      }
      resetPasswordWithAdminCode(username, code, newPassword);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/profile`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { user });
      return;
    }

    if (request.method === 'PATCH' && pathname === `${API_PREFIX}/profile`) {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      const updated = updateUserProfile(user.id, body);
      sendJson(response, 200, { user: updated });
      return;
    }

    const draftMatch = pathname.match(/^\/api\/drafts\/([^/]+)$/);
    if (draftMatch && request.method === 'GET') {
      const { user } = requireUser(request);
      const draft = getCodeDraft(user.id, draftMatch[1]);
      sendJson(response, 200, { draft });
      return;
    }

    if (draftMatch && request.method === 'PUT') {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      const draft = saveCodeDraft(user.id, draftMatch[1], body.code);
      sendJson(response, 200, { draft });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/recovery-code`) {
      requireAdmin(request);
      sendJson(response, 200, { code: getAdminRecoveryCode() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/admin/recovery-code/regenerate`) {
      requireAdmin(request);
      sendJson(response, 200, { code: regenerateAdminRecoveryCode() });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/dashboard`) {
      requireAdmin(request);
      sendJson(response, 200, { dashboard: admin.getDashboard() });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/tasks`) {
      requireAdmin(request);
      sendJson(response, 200, { tasks: admin.listTasksForAdmin() });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/students`) {
      requireAdmin(request);
      sendJson(response, 200, { students: admin.listStudents() });
      return;
    }

    const adminStudentMatch = pathname.match(/^\/api\/admin\/students\/([^/]+)$/);
    if (adminStudentMatch && request.method === 'GET') {
      requireAdmin(request);
      const student = admin.getStudentDetail(adminStudentMatch[1]);
      if (!student) {
        sendJson(response, 404, { error: 'Student not found.' });
        return;
      }
      sendJson(response, 200, { student });
      return;
    }

    if (adminStudentMatch && request.method === 'PATCH') {
      requireAdmin(request);
      const body = await readJsonBody(request);
      if (body.isBlocked !== undefined) {
        sendJson(response, 200, admin.setStudentBlocked(adminStudentMatch[1], Boolean(body.isBlocked)));
        return;
      }
      if (body.groupId !== undefined) {
        sendJson(response, 200, admin.setStudentGroup(adminStudentMatch[1], body.groupId || null));
        return;
      }
      sendJson(response, 400, { error: 'No valid fields to update.' });
      return;
    }

    const adminAchievementMatch = pathname.match(
      /^\/api\/admin\/students\/([^/]+)\/achievements\/([^/]+)$/,
    );
    if (adminAchievementMatch && request.method === 'POST') {
      requireAdmin(request);
      admin.grantAchievement(adminAchievementMatch[1], adminAchievementMatch[2]);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (adminAchievementMatch && request.method === 'DELETE') {
      requireAdmin(request);
      admin.revokeAchievement(adminAchievementMatch[1], adminAchievementMatch[2]);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/achievements`) {
      requireAdmin(request);
      sendJson(response, 200, { achievements: admin.listAchievementsCatalog() });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/groups`) {
      requireAdmin(request);
      sendJson(response, 200, { groups: admin.listGroups() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/admin/groups`) {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 201, { group: admin.createGroup(body) });
      return;
    }

    const adminGroupMatch = pathname.match(/^\/api\/admin\/groups\/([^/]+)$/);
    if (adminGroupMatch && request.method === 'PATCH') {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 200, { group: admin.updateGroup(adminGroupMatch[1], body) });
      return;
    }

    if (adminGroupMatch && request.method === 'DELETE') {
      requireAdmin(request);
      admin.deleteGroup(adminGroupMatch[1]);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/announcements`) {
      requireAdmin(request);
      sendJson(response, 200, { announcements: admin.listAnnouncements() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/admin/announcements`) {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 201, { announcement: admin.createAnnouncement(body) });
      return;
    }

    const adminAnnMatch = pathname.match(/^\/api\/admin\/announcements\/([^/]+)$/);
    if (adminAnnMatch && request.method === 'PATCH') {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 200, { announcement: admin.updateAnnouncement(adminAnnMatch[1], body) });
      return;
    }

    if (adminAnnMatch && request.method === 'DELETE') {
      requireAdmin(request);
      admin.deleteAnnouncement(adminAnnMatch[1]);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/admin/quizzes`) {
      requireAdmin(request);
      sendJson(response, 200, { quizzes: quizStore.listQuizzesAdmin() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/admin/quizzes/reset`) {
      requireAdmin(request);
      quizStore.syncDefaultQuizzesCatalog();
      sendJson(response, 200, { quizzes: quizStore.listQuizzesAdmin() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/admin/quizzes`) {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 201, { quiz: quizStore.createQuiz(body) });
      return;
    }

    const adminQuizMatch = pathname.match(/^\/api\/admin\/quizzes\/([^/]+)$/);
    if (adminQuizMatch && request.method === 'GET') {
      requireAdmin(request);
      const quiz = quizStore.getQuizForAdmin(adminQuizMatch[1]);
      if (!quiz) {
        sendJson(response, 404, { error: 'Quiz not found.' });
        return;
      }
      sendJson(response, 200, { quiz });
      return;
    }

    if (adminQuizMatch && request.method === 'PUT') {
      requireAdmin(request);
      const body = await readJsonBody(request);
      sendJson(response, 200, { quiz: quizStore.updateQuiz(adminQuizMatch[1], body) });
      return;
    }

    if (adminQuizMatch && request.method === 'DELETE') {
      requireAdmin(request);
      quizStore.deleteQuiz(adminQuizMatch[1]);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/tasks`) {
      sendJson(response, 200, { tasks: listTasks() });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/tasks`) {
      requireAdmin(request);
      const body = await readJsonBody(request);
      const task = normalizeTaskPayload(body);
      const createdTask = createTask(task);
      sendJson(response, 201, {
        task: admin.getTaskForAdmin(createdTask.id),
        tasks: admin.listTasksForAdmin(),
      });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/tasks/reset`) {
      requireAdmin(request);
      resetTasksToDefaults();
      sendJson(response, 200, {
        tasks: admin.listTasksForAdmin(),
      });
      return;
    }

    const taskHintsMatch = pathname.match(/^\/api\/tasks\/([^/]+)\/hints$/);
    if (taskHintsMatch && request.method === 'GET') {
      const { user } = requireUser(request);
      sendJson(response, 200, getTaskHintsForUser(user.id, taskHintsMatch[1]));
      return;
    }

    if (taskHintsMatch && request.method === 'POST') {
      const { user } = requireUser(request);
      sendJson(response, 200, unlockTaskHint(user.id, taskHintsMatch[1]));
      return;
    }

    const taskRunMatch = pathname.match(/^\/api\/tasks\/([^/]+)\/run$/);
    if (taskRunMatch && request.method === 'POST') {
      const body = await readJsonBody(request);
      const taskId = taskRunMatch[1];
      const task = getTaskById(taskId);
      if (!task) {
        sendJson(response, 404, { error: 'Task not found.' });
        return;
      }

      const userCode = String(body.code || '');
      const language = body.language ? normalizeLanguage(body.language) : task.language;
      const result = await executeTask(task, userCode, language);

      let progressMeta = null;
      try {
        const { user } = requireUser(request);
        const { newAchievements, firstSolve } = recordProgress(user.id, taskId, result.success, {
          incrementAttempts: true,
          solveDurationMs: body.solveDurationMs,
          verified: true,
        });
        progressMeta = { newAchievements, firstSolve };
      } catch {
        // гость может запускать без записи прогресса
      }

      sendJson(response, 200, { result, progress: progressMeta });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/sandbox/run`) {
      const body = await readJsonBody(request);
      const language = normalizeLanguage(body.language || 'javascript');
      const userCode = String(body.code || '');
      const result = await runSandbox(language, userCode);
      sendJson(response, 200, { result });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/sandbox/templates`) {
      sendJson(response, 200, { templates: LANGUAGE_TEMPLATES });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/notifications`) {
      const { user } = requireUser(request);
      const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      const seenParam = url.searchParams.get('seen') || '';
      const seenIds = seenParam ? seenParam.split(',').filter(Boolean) : [];
      const recentParam = url.searchParams.get('recentAchievements') || '';
      const recentAchievementIds = recentParam ? recentParam.split(',').filter(Boolean) : [];
      const profile = gamification.getGamificationProfile(user.id);
      const systemNotifications = buildNotifications(profile, { seenIds, recentAchievementIds });
      const announcements = admin.listActiveAnnouncementsForUser(user.id).filter(
        (item) => !seenIds.includes(item.id),
      );
      sendJson(response, 200, {
        notifications: [...announcements, ...systemNotifications],
        profile: { dayStreak: profile.dayStreak, lastSolveDate: profile.lastSolveDate },
      });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/quizzes`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { quizzes: listQuizzes(user.id) });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/quizzes/stats`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { stats: getQuizStats(user.id) });
      return;
    }

    const quizMatch = pathname.match(/^\/api\/quizzes\/([^/]+)$/);
    if (quizMatch && request.method === 'GET') {
      const { user } = requireUser(request);
      const quiz = getQuizById(quizMatch[1], user.id);
      if (!quiz) {
        sendJson(response, 404, { error: 'Quiz not found.' });
        return;
      }
      sendJson(response, 200, { quiz });
      return;
    }

    if (quizMatch && request.method === 'POST') {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      const answers = body.answers && typeof body.answers === 'object' ? body.answers : {};
      const result = submitQuiz(user.id, quizMatch[1], answers);
      sendJson(response, 200, { result });
      return;
    }

    const annReadMatch = pathname.match(/^\/api\/announcements\/([^/]+)\/read$/);
    if (annReadMatch && request.method === 'POST') {
      const { user } = requireUser(request);
      admin.markAnnouncementRead(user.id, `announcement-${annReadMatch[1]}`);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/gamification/me`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { profile: gamification.getGamificationProfile(user.id) });
      return;
    }

    if (request.method === 'PATCH' && pathname === `${API_PREFIX}/gamification/settings`) {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      gamification.setLeaderboardAnonymous(user.id, Boolean(body.leaderboardAnonymous));
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/leaderboard`) {
      const { user } = requireUser(request);
      const rows = gamification.getLeaderboard();
      const me = rows.find((row) => row.userId === user.id);
      sendJson(response, 200, { leaderboard: rows, me });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/ai/chat`) {
      requireUser(request);
      const body = await readJsonBody(request);
      const fullPrompt = String(body.fullPrompt || '').trim();

      if (!fullPrompt) {
        sendJson(response, 400, { error: 'fullPrompt is required.' });
        return;
      }

      try {
        const result = await askAssistantOnServer({ fullPrompt });
        sendJson(response, 200, result);
      } catch (error) {
        const status = error?.status || 503;
        const message = error?.message || 'Не удалось получить ответ от ИИ.';
        sendJson(response, status, { error: message });
      }
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/ai-usage`) {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      const taskId = String(body.taskId || '').trim();
      if (!taskId) {
        sendJson(response, 400, { error: 'taskId is required.' });
        return;
      }
      gamification.recordAiUsage(user.id, taskId);
      sendJson(response, 200, { ok: true });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/progress/export`) {
      const { user } = requireUser(request);
      const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      const format = url.searchParams.get('format') || 'csv';
      const data = gamification.buildProgressExport(user.id);

      if (format === 'pdf' || format === 'html') {
        const html = buildPrintableHtml(data);
        sendDownload(
          response,
          200,
          html,
          'text/html; charset=utf-8',
          `progress-${data.username}.html`,
        );
        return;
      }

      const csv = buildCsv(data);
      sendDownload(
        response,
        200,
        csv,
        'text/csv; charset=utf-8',
        `progress-${data.username}.csv`,
      );
      return;
    }

    const taskMatch = pathname.match(/^\/api\/tasks\/([^/]+)$/);
    if (taskMatch && request.method === 'PUT') {
      requireAdmin(request);
      const body = await readJsonBody(request);
      const task = normalizeTaskPayload(body);
      const updatedTask = updateTask(taskMatch[1], task);
      sendJson(response, 200, {
        task: admin.getTaskForAdmin(updatedTask.id),
        tasks: admin.listTasksForAdmin(),
      });
      return;
    }

    if (taskMatch && request.method === 'DELETE') {
      requireAdmin(request);
      deleteTask(taskMatch[1]);
      sendJson(response, 200, { tasks: admin.listTasksForAdmin() });
      return;
    }

    if (request.method === 'GET' && pathname === `${API_PREFIX}/progress/stats`) {
      const { user } = requireUser(request);
      sendJson(response, 200, { stats: getProgressStats(user.id) });
      return;
    }

    if (request.method === 'POST' && pathname === `${API_PREFIX}/progress`) {
      const { user } = requireUser(request);
      const body = await readJsonBody(request);
      const progress = normalizeProgressPayload(body);
      const meta = recordProgress(user.id, progress.taskId, progress.success, {
        incrementAttempts: progress.incrementAttempts,
        solveDurationMs: progress.solveDurationMs,
        verified: progress.verified,
      });
      sendJson(response, 200, { ok: true, ...meta });
      return;
    }

    if (!pathname.startsWith(API_PREFIX)) {
      await serveStaticFile(request, response, pathname);
      return;
    }

    sendJson(response, 404, { error: 'Not found.' });
  } catch (error) {
    const statusCode = error?.statusCode || 500;
    sendJson(response, statusCode, {
      error: error?.message || 'Internal server error.',
    });
  }
});

server.listen(PORT, HOST, () => {
  const mode = serveStatic ? 'API + static files' : 'API only';
  console.log(`SQLite server running on http://${HOST}:${PORT} (${mode})`);
});
