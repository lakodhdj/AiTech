import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { DEFAULT_TASKS } from './defaultTasks.js';
import { createGamification } from './gamification.js';
import { normalizeLanguage } from './languages.js';
import { enrichTask } from './taskLearning.js';
import { createAdminStore } from './adminStore.js';
import { createQuizStore } from './quizzes.js';

const dataDirectory = fileURLToPath(new URL('../data/', import.meta.url));
const databasePath = fileURLToPath(new URL('../data/app.sqlite', import.meta.url));

mkdirSync(dataDirectory, { recursive: true });

const database = new DatabaseSync(databasePath);

database.exec(`
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('admin', 'student')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    template TEXT NOT NULL,
    checker_json TEXT NOT NULL,
    category TEXT NOT NULL,
    difficulty TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS progress (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    solved INTEGER NOT NULL DEFAULT 0 CHECK (solved IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, task_id)
  );
`);

const quizStore = createQuizStore(database);

migrateDatabase();
seedDatabase();
syncDefaultTasksCatalog();
quizStore.syncDefaultQuizzesCatalog();

function hasColumn(table, columnName) {
  return database
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((column) => column.name === columnName);
}

function migrateDatabase() {
  if (!hasColumn('tasks', 'language')) {
    database.exec(`ALTER TABLE tasks ADD COLUMN language TEXT NOT NULL DEFAULT 'javascript'`);
  }
  if (!hasColumn('tasks', 'theory_html')) {
    database.exec(`ALTER TABLE tasks ADD COLUMN theory_html TEXT NOT NULL DEFAULT ''`);
  }
  if (!hasColumn('tasks', 'hints_json')) {
    database.exec(`ALTER TABLE tasks ADD COLUMN hints_json TEXT NOT NULL DEFAULT '[]'`);
  }
  if (!hasColumn('progress', 'solved_at')) {
    database.exec(`ALTER TABLE progress ADD COLUMN solved_at TEXT`);
  }
  if (!hasColumn('progress', 'solve_duration_ms')) {
    database.exec(`ALTER TABLE progress ADD COLUMN solve_duration_ms INTEGER`);
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS user_stats (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      leaderboard_anonymous INTEGER NOT NULL DEFAULT 0,
      day_streak INTEGER NOT NULL DEFAULT 0,
      last_solve_date TEXT,
      solve_streak INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS user_achievements (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      achievement_id TEXT NOT NULL,
      earned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, achievement_id)
    );

    CREATE TABLE IF NOT EXISTS task_hint_unlocks (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      max_level INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, task_id)
    );

    CREATE TABLE IF NOT EXISTS task_ai_usage (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      used INTEGER NOT NULL DEFAULT 1,
      PRIMARY KEY (user_id, task_id)
    );

    CREATE TABLE IF NOT EXISTS code_drafts (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id TEXT NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, task_id)
    );

    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0 CHECK (used IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quizzes (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      language TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      questions_json TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      quiz_id TEXT NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0 CHECK (passed IN (0, 1)),
      completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, quiz_id)
    );
  `);

  if (!hasColumn('users', 'display_name')) {
    database.exec(`ALTER TABLE users ADD COLUMN display_name TEXT NOT NULL DEFAULT ''`);
  }
  if (!hasColumn('users', 'email')) {
    database.exec(`ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''`);
  }
  if (!hasColumn('users', 'avatar')) {
    database.exec(`ALTER TABLE users ADD COLUMN avatar TEXT NOT NULL DEFAULT '🧑‍💻'`);
  }
  if (!hasColumn('users', 'preferred_language')) {
    database.exec(
      `ALTER TABLE users ADD COLUMN preferred_language TEXT NOT NULL DEFAULT 'javascript'`,
    );
  }
  if (!hasColumn('users', 'is_blocked')) {
    database.exec(`ALTER TABLE users ADD COLUMN is_blocked INTEGER NOT NULL DEFAULT 0`);
  }

  database.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_groups (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, group_id)
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS announcement_reads (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      announcement_id TEXT NOT NULL REFERENCES announcements(id) ON DELETE CASCADE,
      read_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, announcement_id)
    );
  `);

  ensureAppConfig('admin_recovery_code', () => randomBytes(4).toString('hex').toUpperCase());
}

function inTransaction(action) {
  database.exec('BEGIN');
  try {
    const result = action();
    database.exec('COMMIT');
    return result;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

const USER_SELECT =
  'users.id, users.username, users.role, users.display_name, users.email, users.avatar, users.preferred_language, users.is_blocked';

function serializeUser(row) {
  if (!row) {
    return null;
  }

  return {
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: row.display_name?.trim() || row.username,
    email: row.email || '',
    avatar: row.avatar || '🧑‍💻',
    preferredLanguage: row.preferred_language || 'javascript',
    isBlocked: Boolean(row.is_blocked),
  };
}

function ensureAppConfig(key, valueFactory) {
  const row = database.prepare('SELECT value FROM app_config WHERE key = ?').get(key);
  if (!row) {
    database.prepare('INSERT INTO app_config (key, value) VALUES (?, ?)').run(key, valueFactory());
  }
}

function getAppConfig(key) {
  const row = database.prepare('SELECT value FROM app_config WHERE key = ?').get(key);
  return row?.value || '';
}

function setAppConfig(key, value) {
  database
    .prepare(
      `INSERT INTO app_config (key, value) VALUES (?, ?)
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    )
    .run(key, value);
}

function parseHints(raw) {
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function serializeTask(row) {
  const task = enrichTask({
    id: row.id,
    title: row.title,
    description: row.description,
    template: row.template,
    checker: JSON.parse(row.checker_json),
    category: row.category,
    difficulty: row.difficulty,
    language: row.language || 'javascript',
    theory: row.theory_html || '',
    hints: parseHints(row.hints_json),
  });
  const hintCount = task.hints?.length ?? 0;
  const { hints: _hidden, ...publicTask } = task;
  return {
    ...publicTask,
    hintCount,
  };
}

const TASK_SELECT = `
  id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json
`;

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, passwordHash) {
  if (!passwordHash.includes(':')) {
    return password === passwordHash;
  }

  const [salt, hash] = passwordHash.split(':');
  const stored = Buffer.from(hash, 'hex');
  const derived = scryptSync(password, salt, stored.length);
  return timingSafeEqual(stored, derived);
}

function createId(prefix) {
  return `${prefix}_${randomBytes(12).toString('hex')}`;
}

function createSessionToken() {
  return randomBytes(32).toString('hex');
}

function taskIdExists(taskId) {
  const row = database.prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId);
  return Boolean(row);
}

function createTaskId(title) {
  const clean = String(title)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'task';

  if (!taskIdExists(clean)) {
    return clean;
  }

  let counter = 2;
  while (taskIdExists(`${clean}-${counter}`)) {
    counter += 1;
  }

  return `${clean}-${counter}`;
}

function getNewestTaskPosition() {
  const row = database.prepare('SELECT MIN(position) AS min_position FROM tasks').get();
  if (!row || row.min_position === null) {
    return 0;
  }
  return row.min_position - 1;
}

function taskContentFields(task) {
  const enriched = enrichTask(task);
  const theory =
    task.theory !== undefined ? String(task.theory) : enriched.theory || '';
  const hintsList =
    task.hints !== undefined
      ? Array.isArray(task.hints)
        ? task.hints
        : []
      : enriched.hints || [];
  return {
    theory,
    hints: JSON.stringify(hintsList),
  };
}

function insertTask(task, position) {
  const { theory, hints } = taskContentFields(task);
  database
    .prepare(`
      INSERT INTO tasks (id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      task.id,
      task.title,
      task.description,
      task.template,
      JSON.stringify(task.checker),
      task.category,
      task.difficulty,
      normalizeLanguage(task.language),
      theory,
      hints,
      position,
    );
}

function syncDefaultTasksCatalog() {
  const defaultIds = DEFAULT_TASKS.map((task) => task.id);
  const placeholders = defaultIds.map(() => '?').join(', ');

  const updateStatement = database.prepare(`
    UPDATE tasks
    SET title = ?, description = ?, template = ?, checker_json = ?,
        category = ?, difficulty = ?, language = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);

  const upsertStatement = database.prepare(`
    INSERT INTO tasks (id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json, position)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      title = excluded.title,
      description = excluded.description,
      template = excluded.template,
      checker_json = excluded.checker_json,
      category = excluded.category,
      difficulty = excluded.difficulty,
      language = excluded.language,
      position = excluded.position,
      updated_at = CURRENT_TIMESTAMP
  `);

  inTransaction(() => {
    if (defaultIds.length) {
      database
        .prepare(`DELETE FROM tasks WHERE id NOT IN (${placeholders})`)
        .run(...defaultIds);
    }

    DEFAULT_TASKS.forEach((task, index) => {
      const { theory, hints } = taskContentFields(task);
      upsertStatement.run(
        task.id,
        task.title,
        task.description,
        task.template,
        JSON.stringify(task.checker),
        task.category,
        task.difficulty,
        normalizeLanguage(task.language),
        theory,
        hints,
        index,
      );
    });
  });
}

function seedDatabase() {
  const adminExists = database
    .prepare('SELECT 1 FROM users WHERE username = ? COLLATE NOCASE')
    .get('admin');

  if (!adminExists) {
    database
      .prepare('INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)')
      .run(createId('user'), 'admin', hashPassword('admin123'), 'admin');
  }

  const taskCount = database.prepare('SELECT COUNT(*) AS count FROM tasks').get();
  if (taskCount?.count) {
    return;
  }

  inTransaction(() => {
    DEFAULT_TASKS.forEach((task, index) => {
      insertTask(task, index);
    });
  });
}

export function getDatabasePath() {
  return databasePath;
}

export function createUser(username, password) {
  const existingUser = database
    .prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE')
    .get(username);

  if (existingUser) {
    const error = new Error('A user with this username already exists.');
    error.statusCode = 409;
    throw error;
  }

  const userId = createId('user');
  database
    .prepare('INSERT INTO users (id, username, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(userId, username, hashPassword(password), 'student');

  return findUserById(userId);
}

export function authenticateUser(username, password) {
  const row = database
    .prepare(
      `SELECT id, username, password_hash, role, display_name, email, avatar, preferred_language, is_blocked
       FROM users WHERE username = ? COLLATE NOCASE`,
    )
    .get(username);

  if (!row || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  if (row.is_blocked) {
    const error = new Error('Аккаунт заблокирован. Обратитесь к преподавателю.');
    error.statusCode = 403;
    throw error;
  }

  return serializeUser(row);
}

export function createSession(userId) {
  const token = createSessionToken();
  database.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  return token;
}

export function deleteSession(token) {
  database.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

export function findUserById(userId) {
  const row = database.prepare(`SELECT ${USER_SELECT} FROM users WHERE users.id = ?`).get(userId);
  return serializeUser(row);
}

export function findUserByToken(token) {
  const row = database
    .prepare(`
      SELECT ${USER_SELECT}
      FROM sessions
      INNER JOIN users ON users.id = sessions.user_id
      WHERE sessions.token = ?
    `)
    .get(token);

  if (!row) {
    return null;
  }

  if (row.is_blocked) {
    database.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  return serializeUser(row);
}

export function updateUserProfile(userId, payload) {
  const user = findUserById(userId);
  if (!user) {
    const error = new Error('User not found.');
    error.statusCode = 404;
    throw error;
  }

  const displayName = String(payload.displayName ?? user.displayName).trim().slice(0, 80);
  const email = String(payload.email ?? user.email).trim().slice(0, 120);
  const avatar = String(payload.avatar ?? user.avatar).trim().slice(0, 32) || '🧑‍💻';
  const preferredLanguage = normalizeLanguage(
    payload.preferredLanguage ?? user.preferredLanguage,
  );

  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    const error = new Error('Invalid email format.');
    error.statusCode = 400;
    throw error;
  }

  database
    .prepare(
      `UPDATE users SET display_name = ?, email = ?, avatar = ?, preferred_language = ? WHERE id = ?`,
    )
    .run(displayName, email, avatar, preferredLanguage, userId);

  return findUserById(userId);
}

export function getCodeDraft(userId, taskId) {
  const row = database
    .prepare('SELECT code, updated_at FROM code_drafts WHERE user_id = ? AND task_id = ?')
    .get(userId, taskId);
  return row ? { code: row.code, updatedAt: row.updated_at } : null;
}

export function saveCodeDraft(userId, taskId, code) {
  const task = database.prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId);
  if (!task) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }

  database
    .prepare(
      `INSERT INTO code_drafts (user_id, task_id, code, updated_at)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)
       ON CONFLICT(user_id, task_id) DO UPDATE SET
         code = excluded.code,
         updated_at = CURRENT_TIMESTAMP`,
    )
    .run(userId, taskId, String(code));

  return getCodeDraft(userId, taskId);
}

export function updateUserPassword(userId, newPassword) {
  if (!String(newPassword).trim() || String(newPassword).length < 4) {
    const error = new Error('Password must be at least 4 characters.');
    error.statusCode = 400;
    throw error;
  }

  database
    .prepare('UPDATE users SET password_hash = ? WHERE id = ?')
    .run(hashPassword(newPassword), userId);
}

export function requestEmailPasswordReset(username, email) {
  const row = database
    .prepare(
      `SELECT id, username, email FROM users WHERE username = ? COLLATE NOCASE`,
    )
    .get(String(username).trim());

  const generic = {
    ok: true,
    message: 'Если аккаунт найден, на email отправлена ссылка для сброса пароля.',
  };

  if (!row) {
    return generic;
  }

  const normalizedEmail = String(email).trim().toLowerCase();
  if (!normalizedEmail) {
    const error = new Error('Email is required.');
    error.statusCode = 400;
    throw error;
  }

  const storedEmail = String(row.email || '').trim().toLowerCase();
  if (storedEmail && storedEmail !== normalizedEmail) {
    return generic;
  }

  if (!storedEmail) {
    database.prepare('UPDATE users SET email = ? WHERE id = ?').run(normalizedEmail, row.id);
  }

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  database
    .prepare('INSERT INTO password_reset_tokens (token, user_id, expires_at) VALUES (?, ?, ?)')
    .run(token, row.id, expiresAt);

  return {
    ...generic,
    resetToken: token,
    expiresAt,
  };
}

export function resetPasswordWithToken(token, newPassword) {
  const row = database
    .prepare(
      `SELECT user_id, expires_at, used FROM password_reset_tokens WHERE token = ?`,
    )
    .get(String(token).trim());

  if (!row || row.used) {
    const error = new Error('Invalid or expired reset link.');
    error.statusCode = 400;
    throw error;
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    const error = new Error('Invalid or expired reset link.');
    error.statusCode = 400;
    throw error;
  }

  updateUserPassword(row.user_id, newPassword);
  database.prepare('UPDATE password_reset_tokens SET used = 1 WHERE token = ?').run(token);
  return { ok: true };
}

export function resetPasswordWithAdminCode(username, code, newPassword) {
  const expected = getAppConfig('admin_recovery_code');
  const provided = String(code).trim().toUpperCase();
  if (!expected || provided !== expected) {
    const error = new Error('Invalid recovery code.');
    error.statusCode = 400;
    throw error;
  }

  const row = database
    .prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE')
    .get(String(username).trim());

  if (!row) {
    const error = new Error('User not found.');
    error.statusCode = 404;
    throw error;
  }

  updateUserPassword(row.id, newPassword);
  return { ok: true };
}

export function getAdminRecoveryCode() {
  return getAppConfig('admin_recovery_code');
}

export function regenerateAdminRecoveryCode() {
  const code = randomBytes(4).toString('hex').toUpperCase();
  setAppConfig('admin_recovery_code', code);
  return code;
}

export function listTasks() {
  return database
    .prepare(`
      SELECT ${TASK_SELECT}
      FROM tasks
      ORDER BY position ASC, created_at ASC
    `)
    .all()
    .map(serializeTask);
}

const gamification = createGamification(database, listTasks);

export function createTask(task) {
  const taskId = task.id?.trim() || createTaskId(task.title);
  if (taskIdExists(taskId)) {
    const error = new Error('A task with this id already exists.');
    error.statusCode = 409;
    throw error;
  }

  insertTask(
    {
      ...task,
      id: taskId,
    },
    getNewestTaskPosition(),
  );

  return getTaskById(taskId);
}

export function updateTask(taskId, task) {
  const currentTask = getTaskById(taskId);
  if (!currentTask) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }

  const { theory, hints } = taskContentFields(task);
  database
    .prepare(`
      UPDATE tasks
      SET title = ?, description = ?, template = ?, checker_json = ?, category = ?, difficulty = ?, language = ?, theory_html = ?, hints_json = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `)
    .run(
      task.title,
      task.description,
      task.template,
      JSON.stringify(task.checker),
      task.category,
      task.difficulty,
      normalizeLanguage(task.language),
      theory,
      hints,
      taskId,
    );

  return getTaskById(taskId);
}

export function deleteTask(taskId) {
  const result = database.prepare('DELETE FROM tasks WHERE id = ?').run(taskId);
  if (!result.changes) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }
}

export function getTaskById(taskId) {
  const row = database
    .prepare(`
      SELECT ${TASK_SELECT}
      FROM tasks
      WHERE id = ?
    `)
    .get(taskId);

  return row ? serializeTask(row) : null;
}

export function getTaskHintsForUser(userId, taskId) {
  const task = getTaskById(taskId);
  if (!task) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }
  const unlocked = gamification.getHintUnlockLevel(userId, taskId);
  return {
    taskId,
    unlockedLevel: unlocked,
    hintCount: task.hints.length,
    hints: task.hints.slice(0, unlocked),
  };
}

export function unlockTaskHint(userId, taskId) {
  const task = getTaskById(taskId);
  if (!task) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }
  const { level } = gamification.unlockNextHint(userId, taskId, task.hints.length);
  const hint = task.hints[level - 1] || null;
  return { level, hint, hints: task.hints.slice(0, level) };
}

export function resetTasksToDefaults() {
  const defaultIds = DEFAULT_TASKS.map((task) => task.id);
  const placeholders = defaultIds.map(() => '?').join(', ');

  inTransaction(() => {
    if (defaultIds.length) {
      database
        .prepare(`DELETE FROM tasks WHERE id NOT IN (${placeholders})`)
        .run(...defaultIds);
    } else {
      database.exec('DELETE FROM tasks');
    }

    const statement = database.prepare(`
      INSERT INTO tasks (id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json, position)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        template = excluded.template,
        checker_json = excluded.checker_json,
        category = excluded.category,
        difficulty = excluded.difficulty,
        language = excluded.language,
        theory_html = excluded.theory_html,
        hints_json = excluded.hints_json,
        position = excluded.position,
        updated_at = CURRENT_TIMESTAMP
    `);

    DEFAULT_TASKS.forEach((task, index) => {
      const { theory, hints } = taskContentFields(task);
      statement.run(
        task.id,
        task.title,
        task.description,
        task.template,
        JSON.stringify(task.checker),
        task.category,
        task.difficulty,
        normalizeLanguage(task.language),
        theory,
        hints,
        index,
      );
    });
  });

  return listTasks();
}

export function recordProgress(userId, taskId, success, options = {}) {
  const { incrementAttempts = true, solveDurationMs = null, verified = false } = options;
  const task = database.prepare('SELECT 1 FROM tasks WHERE id = ?').get(taskId);
  if (!task) {
    const error = new Error('Task not found.');
    error.statusCode = 404;
    throw error;
  }

  const attemptsToAdd = incrementAttempts ? 1 : 0;
  const solvedValue = success ? 1 : 0;
  const existing = database
    .prepare('SELECT solved, solved_at FROM progress WHERE user_id = ? AND task_id = ?')
    .get(userId, taskId);
  const firstSolve = success && !existing?.solved;
  const solvedAt = firstSolve ? new Date().toISOString() : existing?.solved_at || null;
  const duration =
    firstSolve && solveDurationMs != null ? Math.max(0, Number(solveDurationMs) || 0) : null;

  database
    .prepare(`
      INSERT INTO progress (user_id, task_id, attempts, solved, solved_at, solve_duration_ms)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id, task_id) DO UPDATE SET
        attempts = progress.attempts + excluded.attempts,
        solved = CASE
          WHEN progress.solved = 1 OR excluded.solved = 1 THEN 1
          ELSE 0
        END,
        solved_at = COALESCE(progress.solved_at, excluded.solved_at),
        solve_duration_ms = COALESCE(progress.solve_duration_ms, excluded.solve_duration_ms),
        updated_at = CURRENT_TIMESTAMP
    `)
    .run(userId, taskId, attemptsToAdd, solvedValue, solvedAt, duration);

  let newAchievements = [];
  if (success && verified) {
    gamification.updateStreaksOnSolve(userId);
    newAchievements = gamification.evaluateAchievements(userId);
  } else if (!success && incrementAttempts) {
    gamification.resetSolveStreakOnFailure(userId);
  }

  return { newAchievements, firstSolve };
}

export function getProgressStats(userId) {
  const tasks = listTasks();
  const progressRows = database
    .prepare(`
      SELECT task_id, attempts, solved
      FROM progress
      WHERE user_id = ?
    `)
    .all(userId);

  const progressByTaskId = new Map(
    progressRows.map((row) => [
      row.task_id,
      {
        attempts: row.attempts,
        solved: Boolean(row.solved),
      },
    ]),
  );

  const solvedTasks = progressRows.filter((row) => row.solved).length;
  const totalAttempts = progressRows.reduce((sum, row) => sum + row.attempts, 0);

  const categoryStats = {};
  tasks.forEach((task) => {
    if (!categoryStats[task.category]) {
      categoryStats[task.category] = { total: 0, solved: 0 };
    }

    categoryStats[task.category].total += 1;
    if (progressByTaskId.get(task.id)?.solved) {
      categoryStats[task.category].solved += 1;
    }
  });

  const taskAttempts = progressRows
    .map((row) => ({
      taskId: row.task_id,
      attempts: row.attempts,
      solved: Boolean(row.solved),
      position: tasks.findIndex((task) => task.id === row.task_id),
    }))
    .sort((left, right) => left.position - right.position)
    .map(({ taskId, attempts, solved }) => ({
      taskId,
      attempts,
      solved,
    }));

  const gamificationProfile = gamification.getGamificationProfile(userId);

  return {
    solvedTasks,
    totalAttempts,
    categoryStats,
    taskAttempts,
    dayStreak: gamificationProfile.dayStreak,
    solveStreak: gamificationProfile.solveStreak,
    achievements: gamificationProfile.achievements,
    earnedAchievements: gamificationProfile.earnedAchievements,
    leaderboardAnonymous: gamificationProfile.leaderboardAnonymous,
  };
}

export const listQuizzes = (userId) => quizStore.listQuizzes(userId);
export const getQuizById = (quizId, userId) => quizStore.getQuizById(quizId, userId);
export const submitQuiz = (userId, quizId, answers) =>
  quizStore.submitQuiz(userId, quizId, answers);
export const getQuizStats = (userId) => quizStore.getQuizStats(userId);

const adminStore = createAdminStore(database, {
  listTasks,
  getTaskById,
  getProgressStats,
  gamification,
});

export const admin = adminStore;

export { gamification, quizStore };
