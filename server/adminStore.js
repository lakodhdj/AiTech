import { randomBytes } from 'node:crypto';
import { ACHIEVEMENTS, getAchievementDefinition } from './achievements.js';

export function createAdminStore(database, deps) {
  const { listTasks, getTaskById, getProgressStats, gamification } = deps;

  function createId(prefix) {
    return `${prefix}_${randomBytes(8).toString('hex')}`;
  }

  function parseHints(raw) {
    try {
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function serializeStudentRow(row) {
    const solved = database
      .prepare('SELECT COUNT(*) AS c FROM progress WHERE user_id = ? AND solved = 1')
      .get(row.id)?.c;
    const attempts = database
      .prepare('SELECT COALESCE(SUM(attempts), 0) AS a FROM progress WHERE user_id = ?')
      .get(row.id)?.a;
    const group = database
      .prepare(
        `SELECT g.id, g.name FROM groups g
         INNER JOIN user_groups ug ON ug.group_id = g.id
         WHERE ug.user_id = ? LIMIT 1`,
      )
      .get(row.id);

    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name?.trim() || row.username,
      email: row.email || '',
      role: row.role,
      isBlocked: Boolean(row.is_blocked),
      solvedTasks: solved ?? 0,
      totalAttempts: attempts ?? 0,
      group: group ? { id: group.id, name: group.name } : null,
      createdAt: row.created_at,
    };
  }

  function listStudents() {
    return database
      .prepare(
        `SELECT id, username, display_name, email, role, is_blocked, created_at
         FROM users WHERE role = 'student' ORDER BY username COLLATE NOCASE`,
      )
      .all()
      .map(serializeStudentRow);
  }

  function getStudentDetail(userId) {
    const row = database
      .prepare(
        `SELECT id, username, display_name, email, role, is_blocked, created_at, avatar, preferred_language
         FROM users WHERE id = ? AND role = 'student'`,
      )
      .get(userId);
    if (!row) {
      return null;
    }

    const stats = getProgressStats(userId);
    const profile = gamification.getGamificationProfile(userId);
    const achievements = database
      .prepare('SELECT achievement_id, earned_at FROM user_achievements WHERE user_id = ?')
      .all(userId);
    const quizResults = database
      .prepare('SELECT quiz_id, score, total, passed, completed_at FROM quiz_results WHERE user_id = ?')
      .all(userId);
    const groups = database
      .prepare(
        `SELECT g.id, g.name FROM groups g
         INNER JOIN user_groups ug ON ug.group_id = g.id WHERE ug.user_id = ?`,
      )
      .all(userId);

    return {
      ...serializeStudentRow(row),
      avatar: row.avatar,
      preferredLanguage: row.preferred_language,
      stats,
      dayStreak: profile.dayStreak,
      solveStreak: profile.solveStreak,
      achievements,
      quizResults,
      groups,
    };
  }

  function setStudentBlocked(userId, blocked) {
    const row = database.prepare('SELECT role FROM users WHERE id = ?').get(userId);
    if (!row || row.role !== 'student') {
      const error = new Error('Student not found.');
      error.statusCode = 404;
      throw error;
    }
    database.prepare('UPDATE users SET is_blocked = ? WHERE id = ?').run(blocked ? 1 : 0, userId);
    return { ok: true, isBlocked: blocked };
  }

  function listGroups() {
    const groups = database
      .prepare('SELECT id, name, description, created_at FROM groups ORDER BY name')
      .all();
    return groups.map((group) => {
      const memberCount = database
        .prepare('SELECT COUNT(*) AS c FROM user_groups WHERE group_id = ?')
        .get(group.id)?.c;
      return {
        id: group.id,
        name: group.name,
        description: group.description,
        memberCount: memberCount ?? 0,
        createdAt: group.created_at,
      };
    });
  }

  function createGroup({ name, description }) {
    const id = createId('group');
    database
      .prepare('INSERT INTO groups (id, name, description) VALUES (?, ?, ?)')
      .run(id, String(name).trim(), String(description || '').trim());
    return listGroups().find((g) => g.id === id);
  }

  function updateGroup(groupId, { name, description }) {
    const result = database
      .prepare('UPDATE groups SET name = ?, description = ? WHERE id = ?')
      .run(String(name).trim(), String(description || '').trim(), groupId);
    if (!result.changes) {
      const error = new Error('Group not found.');
      error.statusCode = 404;
      throw error;
    }
    return listGroups().find((g) => g.id === groupId);
  }

  function deleteGroup(groupId) {
    database.prepare('DELETE FROM user_groups WHERE group_id = ?').run(groupId);
    const result = database.prepare('DELETE FROM groups WHERE id = ?').run(groupId);
    if (!result.changes) {
      const error = new Error('Group not found.');
      error.statusCode = 404;
      throw error;
    }
    return { ok: true };
  }

  function setStudentGroup(userId, groupId) {
    const student = database.prepare('SELECT role FROM users WHERE id = ?').get(userId);
    if (!student || student.role !== 'student') {
      const error = new Error('Student not found.');
      error.statusCode = 404;
      throw error;
    }
    database.prepare('DELETE FROM user_groups WHERE user_id = ?').run(userId);
    if (groupId) {
      const group = database.prepare('SELECT 1 FROM groups WHERE id = ?').get(groupId);
      if (!group) {
        const error = new Error('Group not found.');
        error.statusCode = 404;
        throw error;
      }
      database.prepare('INSERT INTO user_groups (user_id, group_id) VALUES (?, ?)').run(userId, groupId);
    }
    return { ok: true };
  }

  function listAnnouncements() {
    return database
      .prepare(
        'SELECT id, title, body, active, created_at FROM announcements ORDER BY created_at DESC',
      )
      .all()
      .map((row) => ({
        id: row.id,
        title: row.title,
        body: row.body,
        active: Boolean(row.active),
        createdAt: row.created_at,
      }));
  }

  function createAnnouncement({ title, body, active }) {
    const id = createId('ann');
    database
      .prepare('INSERT INTO announcements (id, title, body, active) VALUES (?, ?, ?, ?)')
      .run(id, String(title).trim(), String(body).trim(), active === false ? 0 : 1);
    return listAnnouncements().find((a) => a.id === id);
  }

  function updateAnnouncement(id, { title, body, active }) {
    const result = database
      .prepare('UPDATE announcements SET title = ?, body = ?, active = ? WHERE id = ?')
      .run(String(title).trim(), String(body).trim(), active === false ? 0 : 1, id);
    if (!result.changes) {
      const error = new Error('Announcement not found.');
      error.statusCode = 404;
      throw error;
    }
    return listAnnouncements().find((a) => a.id === id);
  }

  function deleteAnnouncement(id) {
    database.prepare('DELETE FROM announcement_reads WHERE announcement_id = ?').run(id);
    const result = database.prepare('DELETE FROM announcements WHERE id = ?').run(id);
    if (!result.changes) {
      const error = new Error('Announcement not found.');
      error.statusCode = 404;
      throw error;
    }
    return { ok: true };
  }

  function listActiveAnnouncementsForUser(userId) {
    const rows = database
      .prepare('SELECT id, title, body, created_at FROM announcements WHERE active = 1 ORDER BY created_at DESC')
      .all();
    return rows
      .filter((row) => {
        const read = database
          .prepare(
            'SELECT 1 FROM announcement_reads WHERE user_id = ? AND announcement_id = ?',
          )
          .get(userId, row.id);
        return !read;
      })
      .map((row) => ({
        id: `announcement-${row.id}`,
        type: 'info',
        title: row.title,
        body: row.body,
        href: '/progress',
      }));
  }

  function markAnnouncementRead(userId, announcementId) {
    const rawId = announcementId.replace(/^announcement-/, '');
    database
      .prepare(
        `INSERT INTO announcement_reads (user_id, announcement_id) VALUES (?, ?)
         ON CONFLICT(user_id, announcement_id) DO NOTHING`,
      )
      .run(userId, rawId);
    return { ok: true };
  }

  function listAchievementsCatalog() {
    return ACHIEVEMENTS;
  }

  function listStudentAchievements(userId) {
    return database
      .prepare('SELECT achievement_id, earned_at FROM user_achievements WHERE user_id = ?')
      .all(userId);
  }

  function grantAchievement(userId, achievementId) {
    if (!getAchievementDefinition(achievementId)) {
      const error = new Error('Unknown achievement.');
      error.statusCode = 400;
      throw error;
    }
    database
      .prepare(
        `INSERT INTO user_achievements (user_id, achievement_id) VALUES (?, ?)
         ON CONFLICT(user_id, achievement_id) DO NOTHING`,
      )
      .run(userId, achievementId);
    return { ok: true };
  }

  function revokeAchievement(userId, achievementId) {
    database
      .prepare('DELETE FROM user_achievements WHERE user_id = ? AND achievement_id = ?')
      .run(userId, achievementId);
    return { ok: true };
  }

  function getTaskForAdmin(taskId) {
    const row = database
      .prepare(`SELECT id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json FROM tasks WHERE id = ?`)
      .get(taskId);
    if (!row) {
      return null;
    }
    return {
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
    };
  }

  function listTasksForAdmin() {
    return database
      .prepare(
        `SELECT id, title, description, template, checker_json, category, difficulty, language, theory_html, hints_json
         FROM tasks ORDER BY position ASC`,
      )
      .all()
      .map((row) => ({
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
        hintCount: parseHints(row.hints_json).length,
      }));
  }

  function getDashboard() {
    const studentCount = database
      .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student'")
      .get()?.c;
    const blockedCount = database
      .prepare("SELECT COUNT(*) AS c FROM users WHERE role = 'student' AND is_blocked = 1")
      .get()?.c;
    const taskCount = database.prepare('SELECT COUNT(*) AS c FROM tasks').get()?.c;
    const quizCount = database.prepare('SELECT COUNT(*) AS c FROM quizzes').get()?.c;
    const groupCount = database.prepare('SELECT COUNT(*) AS c FROM groups').get()?.c;
    return {
      studentCount: studentCount ?? 0,
      blockedCount: blockedCount ?? 0,
      taskCount: taskCount ?? 0,
      quizCount: quizCount ?? 0,
      groupCount: groupCount ?? 0,
    };
  }

  return {
    listStudents,
    getStudentDetail,
    setStudentBlocked,
    listGroups,
    createGroup,
    updateGroup,
    deleteGroup,
    setStudentGroup,
    listAnnouncements,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    listActiveAnnouncementsForUser,
    markAnnouncementRead,
    listAchievementsCatalog,
    listStudentAchievements,
    grantAchievement,
    revokeAchievement,
    getTaskForAdmin,
    listTasksForAdmin,
    getDashboard,
  };
}
