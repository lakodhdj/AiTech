import { ACHIEVEMENTS, getAchievementDefinition } from './achievements.js';

export function createGamification(database, listTasks) {
  function ensureUserStats(userId) {
    database
      .prepare('INSERT INTO user_stats (user_id) VALUES (?) ON CONFLICT(user_id) DO NOTHING')
      .run(userId);
  }

  function getUserStats(userId) {
    ensureUserStats(userId);
    const row = database
      .prepare(
        'SELECT leaderboard_anonymous, day_streak, last_solve_date, solve_streak FROM user_stats WHERE user_id = ?',
      )
      .get(userId);
    return {
      leaderboardAnonymous: Boolean(row?.leaderboard_anonymous),
      dayStreak: row?.day_streak ?? 0,
      lastSolveDate: row?.last_solve_date || null,
      solveStreak: row?.solve_streak ?? 0,
    };
  }

  function setLeaderboardAnonymous(userId, anonymous) {
    ensureUserStats(userId);
    database
      .prepare('UPDATE user_stats SET leaderboard_anonymous = ? WHERE user_id = ?')
      .run(anonymous ? 1 : 0, userId);
  }

  function listUserAchievements(userId) {
    return database
      .prepare('SELECT achievement_id, earned_at FROM user_achievements WHERE user_id = ?')
      .all(userId)
      .map((row) => {
        const def = getAchievementDefinition(row.achievement_id);
        return {
          id: row.achievement_id,
          title: def?.title || row.achievement_id,
          description: def?.description || '',
          icon: def?.icon || '⭐',
          earnedAt: row.earned_at,
        };
      });
  }

  function grantAchievement(userId, achievementId) {
    const exists = database
      .prepare('SELECT 1 FROM user_achievements WHERE user_id = ? AND achievement_id = ?')
      .get(userId, achievementId);
    if (exists) return null;
    database
      .prepare('INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)')
      .run(userId, achievementId);
    return getAchievementDefinition(achievementId);
  }

  function recordAiUsage(userId, taskId) {
    database
      .prepare(
        `INSERT INTO task_ai_usage (user_id, task_id, used) VALUES (?, ?, 1)
         ON CONFLICT(user_id, task_id) DO UPDATE SET used = 1`,
      )
      .run(userId, taskId);
  }

  function hasUsedAi(userId, taskId) {
    const row = database
      .prepare('SELECT used FROM task_ai_usage WHERE user_id = ? AND task_id = ?')
      .get(userId, taskId);
    return Boolean(row?.used);
  }

  function getHintUnlockLevel(userId, taskId) {
    const row = database
      .prepare('SELECT max_level FROM task_hint_unlocks WHERE user_id = ? AND task_id = ?')
      .get(userId, taskId);
    return row?.max_level ?? 0;
  }

  function unlockNextHint(userId, taskId, maxHints) {
    const current = getHintUnlockLevel(userId, taskId);
    if (current >= maxHints) return { level: current, hint: null };
    const next = current + 1;
    database
      .prepare(
        `INSERT INTO task_hint_unlocks (user_id, task_id, max_level) VALUES (?, ?, ?)
         ON CONFLICT(user_id, task_id) DO UPDATE SET max_level = excluded.max_level`,
      )
      .run(userId, taskId, next);
    return { level: next };
  }

  function updateStreaksOnSolve(userId) {
    ensureUserStats(userId);
    const today = new Date().toISOString().slice(0, 10);
    const stats = getUserStats(userId);
    let dayStreak = stats.dayStreak;
    if (stats.lastSolveDate !== today) {
      if (stats.lastSolveDate) {
        const last = new Date(`${stats.lastSolveDate}T12:00:00Z`);
        const now = new Date(`${today}T12:00:00Z`);
        const diff = Math.round((now - last) / 86400000);
        dayStreak = diff === 1 ? dayStreak + 1 : 1;
      } else {
        dayStreak = 1;
      }
    }
    const solveStreak = stats.solveStreak + 1;
    database
      .prepare(
        'UPDATE user_stats SET day_streak = ?, last_solve_date = ?, solve_streak = ? WHERE user_id = ?',
      )
      .run(dayStreak, today, solveStreak, userId);
    return { dayStreak, solveStreak };
  }

  function resetSolveStreakOnFailure(userId) {
    ensureUserStats(userId);
    database.prepare('UPDATE user_stats SET solve_streak = 0 WHERE user_id = ?').run(userId);
  }

  function evaluateAchievements(userId) {
    const granted = [];
    const tasks = listTasks();
    const solvedRows = database
      .prepare('SELECT task_id FROM progress WHERE user_id = ? AND solved = 1')
      .all(userId);
    const solvedIds = new Set(solvedRows.map((r) => r.task_id));
    const languages = new Set();
    tasks.forEach((t) => {
      if (solvedIds.has(t.id)) languages.add(t.language || 'javascript');
    });
    if (languages.size >= 3 && grantAchievement(userId, 'three_languages')) {
      granted.push('three_languages');
    }
    const stats = getUserStats(userId);
    if (stats.solveStreak >= 10 && grantAchievement(userId, 'ten_streak')) {
      granted.push('ten_streak');
    }
    if (stats.dayStreak >= 7 && grantAchievement(userId, 'week_streak')) {
      granted.push('week_streak');
    }
    if (
      tasks.some((t) => solvedIds.has(t.id) && !hasUsedAi(userId, t.id)) &&
      grantAchievement(userId, 'no_ai')
    ) {
      granted.push('no_ai');
    }
    if (tasks.length > 0 && solvedIds.size >= tasks.length && grantAchievement(userId, 'all_tasks')) {
      granted.push('all_tasks');
    }
    return granted.map((id) => getAchievementDefinition(id)).filter(Boolean);
  }

  function getGamificationProfile(userId) {
    const stats = getUserStats(userId);
    const earned = listUserAchievements(userId);
    const earnedIds = new Set(earned.map((a) => a.id));
    const tasks = listTasks();
    const solvedCount = database
      .prepare('SELECT COUNT(*) AS c FROM progress WHERE user_id = ? AND solved = 1')
      .get(userId)?.c;
    return {
      ...stats,
      solvedTasks: solvedCount ?? 0,
      totalTasks: tasks.length,
      achievements: ACHIEVEMENTS.map((item) => ({
        ...item,
        earned: earnedIds.has(item.id),
        earnedAt: earned.find((a) => a.id === item.id)?.earnedAt || null,
      })),
      earnedAchievements: earned,
    };
  }

  function getLeaderboard(limit = 25) {
    return database
      .prepare(
        `
        SELECT
          users.id AS user_id,
          users.username,
          COALESCE(user_stats.leaderboard_anonymous, 0) AS leaderboard_anonymous,
          COALESCE(user_stats.day_streak, 0) AS day_streak,
          COUNT(CASE WHEN progress.solved = 1 THEN 1 END) AS solved_count,
          COALESCE(SUM(CASE WHEN progress.solved = 1 THEN progress.solve_duration_ms ELSE 0 END), 0) AS total_time_ms
        FROM users
        LEFT JOIN user_stats ON user_stats.user_id = users.id
        LEFT JOIN progress ON progress.user_id = users.id
        WHERE users.role = 'student'
        GROUP BY users.id
        HAVING solved_count > 0
        ORDER BY solved_count DESC, total_time_ms ASC
        LIMIT ?
      `,
      )
      .all(limit)
      .map((row, index) => ({
        rank: index + 1,
        userId: row.user_id,
        displayName: row.leaderboard_anonymous ? `Ученик №${index + 1}` : row.username,
        solvedCount: row.solved_count,
        totalTimeMs: row.total_time_ms,
        dayStreak: row.day_streak,
        anonymous: Boolean(row.leaderboard_anonymous),
      }));
  }

  function buildProgressExport(userId) {
    const tasks = listTasks();
    const progressRows = database
      .prepare(
        'SELECT task_id, attempts, solved, solved_at, solve_duration_ms FROM progress WHERE user_id = ?',
      )
      .all(userId);
    const byTask = new Map(progressRows.map((r) => [r.task_id, r]));
    const user = database.prepare('SELECT username FROM users WHERE id = ?').get(userId);
    const gamification = getGamificationProfile(userId);
    return {
      username: user?.username || '',
      exportedAt: new Date().toISOString(),
      gamification,
      rows: tasks.map((task) => {
        const p = byTask.get(task.id);
        return {
          taskId: task.id,
          title: task.title,
          language: task.language,
          category: task.category,
          difficulty: task.difficulty,
          attempts: p?.attempts ?? 0,
          solved: Boolean(p?.solved),
          solvedAt: p?.solved_at || '',
          solveDurationMs: p?.solve_duration_ms ?? 0,
        };
      }),
    };
  }

  return {
    getUserStats,
    setLeaderboardAnonymous,
    listUserAchievements,
    grantAchievement,
    recordAiUsage,
    hasUsedAi,
    getHintUnlockLevel,
    unlockNextHint,
    updateStreaksOnSolve,
    resetSolveStreakOnFailure,
    evaluateAchievements,
    getGamificationProfile,
    getLeaderboard,
    buildProgressExport,
  };
}
