import { DEFAULT_QUIZZES } from './defaultQuizzes.js';

export function createQuizStore(database) {
  function parseQuestions(raw) {
    try {
      const parsed = JSON.parse(raw || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function serializeQuizPublic(row, userId) {
    const questions = parseQuestions(row.questions_json);
    const result = userId
      ? database
          .prepare(
            'SELECT score, total, passed, completed_at FROM quiz_results WHERE user_id = ? AND quiz_id = ?',
          )
          .get(userId, row.id)
      : null;

    return {
      id: row.id,
      title: row.title,
      description: row.description,
      language: row.language || '',
      category: row.category,
      questionCount: questions.length,
      result: result
        ? {
            score: result.score,
            total: result.total,
            passed: Boolean(result.passed),
            completedAt: result.completed_at,
          }
        : null,
    };
  }

  function serializeQuizDetail(row, userId) {
    const questions = parseQuestions(row.questions_json).map((question) => ({
      id: question.id,
      text: question.text,
      type: question.type === 'multiple' ? 'multiple' : 'single',
      options: (question.options || []).map((option) => ({
        id: option.id,
        text: option.text,
      })),
    }));

    return {
      ...serializeQuizPublic(row, userId),
      questions,
    };
  }

  function syncDefaultQuizzesCatalog() {
    const defaultIds = DEFAULT_QUIZZES.map((quiz) => quiz.id);
    const placeholders = defaultIds.map(() => '?').join(', ');

    const upsert = database.prepare(`
      INSERT INTO quizzes (id, title, description, language, category, questions_json, position)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        description = excluded.description,
        language = excluded.language,
        category = excluded.category,
        questions_json = excluded.questions_json,
        position = excluded.position
    `);

    database.exec('BEGIN');
    try {
      if (defaultIds.length) {
        database
          .prepare(`DELETE FROM quizzes WHERE id NOT IN (${placeholders})`)
          .run(...defaultIds);
      }
      DEFAULT_QUIZZES.forEach((quiz, index) => {
        upsert.run(
          quiz.id,
          quiz.title,
          quiz.description,
          quiz.language || '',
          quiz.category,
          JSON.stringify(quiz.questions || []),
          index,
        );
      });
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
  }

  function listQuizzes(userId) {
    return database
      .prepare(
        `SELECT id, title, description, language, category, questions_json
         FROM quizzes ORDER BY position ASC, title ASC`,
      )
      .all()
      .map((row) => serializeQuizPublic(row, userId));
  }

  function getQuizById(quizId, userId) {
    const row = database
      .prepare(
        `SELECT id, title, description, language, category, questions_json
         FROM quizzes WHERE id = ?`,
      )
      .get(quizId);
    if (!row) {
      return null;
    }
    return serializeQuizDetail(row, userId);
  }

  function getQuizAnswers(quizId) {
    const row = database.prepare('SELECT questions_json FROM quizzes WHERE id = ?').get(quizId);
    if (!row) {
      return null;
    }
    return parseQuestions(row.questions_json);
  }

  function gradeAnswers(questions, answersByQuestionId) {
    let score = 0;
    const details = [];

    for (const question of questions) {
      const submitted = new Set(answersByQuestionId[question.id] || []);
      const correct = new Set(question.correctIds || []);
      const isCorrect =
        submitted.size === correct.size && [...correct].every((id) => submitted.has(id));

      if (isCorrect) {
        score += 1;
      }

      details.push({
        questionId: question.id,
        correct: isCorrect,
        correctIds: [...correct],
      });
    }

    return { score, total: questions.length, details };
  }

  function submitQuiz(userId, quizId, answersByQuestionId) {
    const questions = getQuizAnswers(quizId);
    if (!questions.length) {
      const error = new Error('Quiz not found.');
      error.statusCode = 404;
      throw error;
    }

    const { score, total, details } = gradeAnswers(questions, answersByQuestionId);
    const passed = score === total;

    database
      .prepare(
        `INSERT INTO quiz_results (user_id, quiz_id, score, total, passed, completed_at)
         VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
         ON CONFLICT(user_id, quiz_id) DO UPDATE SET
           score = excluded.score,
           total = excluded.total,
           passed = excluded.passed,
           completed_at = CURRENT_TIMESTAMP`,
      )
      .run(userId, quizId, score, total, passed ? 1 : 0);

    return { score, total, passed, details };
  }

  function serializeQuizAdmin(row) {
    return {
      id: row.id,
      title: row.title,
      description: row.description,
      language: row.language || '',
      category: row.category,
      questions: parseQuestions(row.questions_json),
      questionCount: parseQuestions(row.questions_json).length,
    };
  }

  function listQuizzesAdmin() {
    return database
      .prepare(
        `SELECT id, title, description, language, category, questions_json
         FROM quizzes ORDER BY position ASC`,
      )
      .all()
      .map(serializeQuizAdmin);
  }

  function getQuizForAdmin(quizId) {
    const row = database
      .prepare(
        `SELECT id, title, description, language, category, questions_json FROM quizzes WHERE id = ?`,
      )
      .get(quizId);
    return row ? serializeQuizAdmin(row) : null;
  }

  function createQuizId(title) {
    const base =
      String(title)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'quiz';
    let id = base;
    let n = 2;
    while (database.prepare('SELECT 1 FROM quizzes WHERE id = ?').get(id)) {
      id = `${base}-${n}`;
      n += 1;
    }
    return id;
  }

  function normalizeQuestions(questions) {
    if (!Array.isArray(questions)) {
      return [];
    }
    return questions.map((q, index) => ({
      id: q.id || `q${index + 1}`,
      text: String(q.text || ''),
      type: q.type === 'multiple' ? 'multiple' : 'single',
      options: (q.options || []).map((opt, optIndex) => ({
        id: opt.id || `o${optIndex + 1}`,
        text: String(opt.text || ''),
      })),
      correctIds: Array.isArray(q.correctIds) ? q.correctIds : [],
    }));
  }

  function createQuiz(payload) {
    const id = payload.id?.trim() || createQuizId(payload.title);
    const position =
      database.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS p FROM quizzes').get()?.p ?? 0;
    database
      .prepare(
        `INSERT INTO quizzes (id, title, description, language, category, questions_json, position)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        String(payload.title || '').trim(),
        String(payload.description || ''),
        payload.language || '',
        String(payload.category || 'Общее'),
        JSON.stringify(normalizeQuestions(payload.questions)),
        position,
      );
    return getQuizForAdmin(id);
  }

  function updateQuiz(quizId, payload) {
    const existing = getQuizForAdmin(quizId);
    if (!existing) {
      const error = new Error('Quiz not found.');
      error.statusCode = 404;
      throw error;
    }
    database
      .prepare(
        `UPDATE quizzes SET title = ?, description = ?, language = ?, category = ?, questions_json = ?
         WHERE id = ?`,
      )
      .run(
        String(payload.title ?? existing.title).trim(),
        String(payload.description ?? existing.description),
        payload.language ?? existing.language,
        String(payload.category ?? existing.category),
        JSON.stringify(normalizeQuestions(payload.questions ?? existing.questions)),
        quizId,
      );
    return getQuizForAdmin(quizId);
  }

  function deleteQuiz(quizId) {
    database.prepare('DELETE FROM quiz_results WHERE quiz_id = ?').run(quizId);
    const result = database.prepare('DELETE FROM quizzes WHERE id = ?').run(quizId);
    if (!result.changes) {
      const error = new Error('Quiz not found.');
      error.statusCode = 404;
      throw error;
    }
    return { ok: true };
  }

  function getQuizStats(userId) {
    const rows = database
      .prepare(
        `SELECT quiz_id, score, total, passed, completed_at FROM quiz_results WHERE user_id = ?`,
      )
      .all(userId);
    const passed = rows.filter((row) => row.passed).length;
    return {
      attempted: rows.length,
      passed,
      results: rows.map((row) => ({
        quizId: row.quiz_id,
        score: row.score,
        total: row.total,
        passed: Boolean(row.passed),
        completedAt: row.completed_at,
      })),
    };
  }

  return {
    syncDefaultQuizzesCatalog,
    listQuizzes,
    getQuizById,
    submitQuiz,
    getQuizStats,
    listQuizzesAdmin,
    getQuizForAdmin,
    createQuiz,
    updateQuiz,
    deleteQuiz,
  };
}
