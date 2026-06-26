import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth } from '../contexts/AuthContext';
import TaskCard from '../components/TaskCard';
import {
  getDefaultFunctionName,
  LANGUAGE_LABELS,
  LANGUAGE_TEMPLATES,
  SUPPORTED_LANGUAGES,
} from '../constants/languages';
import { DIFFICULTY_LEVELS } from '../constants/difficulties';
import {
  createGroup,
  deleteAdminQuiz,
  deleteAdminTask,
  deleteAnnouncement,
  deleteGroup,
  fetchAchievementsCatalog,
  fetchAdminDashboard,
  fetchAdminQuiz,
  fetchAdminQuizzes,
  fetchAdminTasks,
  fetchAnnouncements,
  fetchGroups,
  fetchRecoveryCode,
  fetchStudentDetail,
  fetchStudents,
  grantStudentAchievement,
  patchStudent,
  regenerateRecoveryCode,
  resetAdminQuizzes,
  resetAdminTasks,
  revokeStudentAchievement,
  saveAdminQuiz,
  saveAdminTask,
  saveAnnouncement,
  updateGroup,
} from '../services/adminApi';
import './Admin.css';

const TABS = [
  { id: 'overview', label: 'Обзор' },
  { id: 'tasks', label: 'Задачи' },
  { id: 'quizzes', label: 'Викторины' },
  { id: 'students', label: 'Студенты' },
  { id: 'groups', label: 'Группы' },
  { id: 'announcements', label: 'Уведомления' },
  { id: 'settings', label: 'Настройки' },
];

function emptyTask() {
  const language = 'javascript';
  return {
    id: '',
    title: '',
    description: '',
    language,
    category: 'Основы',
    difficulty: 'Лёгкая',
    template: LANGUAGE_TEMPLATES[language],
    theory: '',
    hints: ['', '', ''],
    checker: {
      type: 'functionReturn',
      functionName: getDefaultFunctionName(language),
      args: [],
      expected: null,
    },
  };
}

function emptyQuiz() {
  return {
    _isNew: true,
    id: '',
    title: '',
    description: '',
    language: '',
    category: 'Общее',
    questions: [
      {
        id: 'q1',
        text: '',
        type: 'single',
        options: [
          { id: 'a', text: '' },
          { id: 'b', text: '' },
        ],
        correctIds: ['a'],
      },
    ],
  };
}

function taskFromApi(task) {
  const hints = [...(task.hints || [])];
  while (hints.length < 3) hints.push('');
  return { ...task, hints: hints.slice(0, 3) };
}

export default function Admin() {
  useDocumentTitle('Админка');
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState('overview');
  const [message, setMessage] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const [tasks, setTasks] = useState([]);
  const [activeTaskId, setActiveTaskId] = useState('');
  const [taskDraft, setTaskDraft] = useState(emptyTask());
  const [taskSaving, setTaskSaving] = useState(false);

  const [quizzes, setQuizzes] = useState([]);
  const [activeQuizId, setActiveQuizId] = useState('');
  const [quizDraft, setQuizDraft] = useState(emptyQuiz());
  const [quizJson, setQuizJson] = useState('');

  const [students, setStudents] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentDetail, setStudentDetail] = useState(null);
  const [achievementCatalog, setAchievementCatalog] = useState([]);

  const [groups, setGroups] = useState([]);
  const [groupDraft, setGroupDraft] = useState({ name: '', description: '' });
  const [editingGroupId, setEditingGroupId] = useState('');

  const [announcements, setAnnouncements] = useState([]);
  const [annDraft, setAnnDraft] = useState({ title: '', body: '', active: true });
  const [editingAnnId, setEditingAnnId] = useState('');

  const [recoveryCode, setRecoveryCode] = useState('');

  const showMsg = (text) => setMessage(text);

  const loadOverview = useCallback(async () => {
    const [dash, code] = await Promise.all([fetchAdminDashboard(), fetchRecoveryCode()]);
    setDashboard(dash);
    setRecoveryCode(code);
  }, []);

  const loadTasks = useCallback(async () => {
    const list = await fetchAdminTasks();
    setTasks(list);
    if (list.length && !list.find((t) => t.id === activeTaskId)) {
      setActiveTaskId(list[0].id);
    }
  }, [activeTaskId]);

  const loadQuizzes = useCallback(async () => {
    const list = await fetchAdminQuizzes();
    setQuizzes(list);
    if (list.length && !list.find((q) => q.id === activeQuizId)) {
      setActiveQuizId(list[0].id);
    }
  }, [activeQuizId]);

  const loadStudents = useCallback(async () => {
    setStudents(await fetchStudents());
  }, []);

  const loadGroups = useCallback(async () => {
    setGroups(await fetchGroups());
  }, []);

  const loadAnnouncements = useCallback(async () => {
    setAnnouncements(await fetchAnnouncements());
  }, []);

  useEffect(() => {
    void loadOverview().catch((e) => showMsg(e.message));
  }, [loadOverview]);

  useEffect(() => {
    if (tab === 'tasks') void loadTasks().catch((e) => showMsg(e.message));
    if (tab === 'quizzes') void loadQuizzes().catch((e) => showMsg(e.message));
    if (tab === 'students') {
      void Promise.all([loadStudents(), loadGroups(), fetchAchievementsCatalog()])
        .then(([, , catalog]) => setAchievementCatalog(catalog))
        .catch((e) => showMsg(e.message));
    }
    if (tab === 'groups') void loadGroups().catch((e) => showMsg(e.message));
    if (tab === 'announcements') void loadAnnouncements().catch((e) => showMsg(e.message));
  }, [tab, loadTasks, loadQuizzes, loadStudents, loadGroups, loadAnnouncements]);

  useEffect(() => {
    const task = tasks.find((t) => t.id === activeTaskId);
    if (task) setTaskDraft(taskFromApi(task));
    else if (!activeTaskId) setTaskDraft(emptyTask());
  }, [activeTaskId, tasks]);

  useEffect(() => {
    if (!activeQuizId) return;
    void fetchAdminQuiz(activeQuizId)
      .then((quiz) => {
        setQuizDraft({ ...quiz, _isNew: false });
        setQuizJson(JSON.stringify(quiz.questions, null, 2));
      })
      .catch((e) => showMsg(e.message));
  }, [activeQuizId]);

  useEffect(() => {
    if (!selectedStudentId) {
      setStudentDetail(null);
      return;
    }
    void fetchStudentDetail(selectedStudentId)
      .then(setStudentDetail)
      .catch((e) => showMsg(e.message));
  }, [selectedStudentId]);

  const handleSaveTask = async () => {
    setTaskSaving(true);
    try {
      const payload = {
        ...taskDraft,
        hints: taskDraft.hints.filter((h) => h.trim()),
        checker: {
          ...taskDraft.checker,
          args:
            typeof taskDraft.checker.args === 'string'
              ? JSON.parse(taskDraft.checker.args)
              : taskDraft.checker.args,
          expected:
            typeof taskDraft.checker.expected === 'string'
              ? JSON.parse(taskDraft.checker.expected)
              : taskDraft.checker.expected,
        },
      };
      const { task, tasks: next } = await saveAdminTask(payload);
      setTasks(next);
      setActiveTaskId(task.id);
      showMsg('Задача сохранена');
    } catch (e) {
      showMsg(e.message);
    } finally {
      setTaskSaving(false);
    }
  };

  const handleSaveQuiz = async () => {
    try {
      let questions;
      try {
        questions = JSON.parse(quizJson);
      } catch {
        showMsg('Некорректный JSON вопросов');
        return;
      }
      const saved = await saveAdminQuiz({ ...quizDraft, questions });
      await loadQuizzes();
      setActiveQuizId(saved.id);
      showMsg('Викторина сохранена');
    } catch (e) {
      showMsg(e.message);
    }
  };

  const earnedIds = useMemo(
    () => new Set((studentDetail?.achievements || []).map((a) => a.achievement_id)),
    [studentDetail],
  );

  return (
    <section className="admin">
      <header className="adminHeader">
        <div>
          <h1>Панель администратора</h1>
          <p>
            {user?.displayName || user?.username} — управление контентом, студентами и уведомлениями.
          </p>
        </div>
        <Link className="secondaryButton" to="/profile">
          Мой профиль
        </Link>
      </header>

      {message ? <p className="adminMessage">{message}</p> : null}

      <nav className="adminTabs" aria-label="Разделы админки">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id ? 'active' : ''}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {tab === 'overview' && dashboard ? (
        <div className="adminOverview">
          <div className="adminStatGrid">
            <div className="adminStat">
              <strong>{dashboard.studentCount}</strong>
              <span>Студентов</span>
            </div>
            <div className="adminStat">
              <strong>{dashboard.blockedCount}</strong>
              <span>Заблокировано</span>
            </div>
            <div className="adminStat">
              <strong>{dashboard.taskCount}</strong>
              <span>Задач</span>
            </div>
            <div className="adminStat">
              <strong>{dashboard.quizCount}</strong>
              <span>Викторин</span>
            </div>
            <div className="adminStat">
              <strong>{dashboard.groupCount}</strong>
              <span>Групп</span>
            </div>
          </div>
        </div>
      ) : null}

      {tab === 'tasks' ? (
        <div className="adminGrid">
          <aside className="adminSidebar">
            <div className="adminToolbar">
              <button type="button" className="secondaryButton" onClick={() => { setActiveTaskId(''); setTaskDraft(emptyTask()); }}>
                Новая
              </button>
              <button type="button" className="secondaryButton" onClick={() => void resetAdminTasks().then((list) => { setTasks(list); showMsg('Каталог сброшен'); })}>
                Сброс
              </button>
            </div>
            <div className="taskList">
              {tasks.map((task) => (
                <TaskCard key={task.id} task={task} active={task.id === activeTaskId} onSelect={setActiveTaskId} />
              ))}
            </div>
          </aside>
          <main className="adminMain adminForm">
            <label>Заголовок<input value={taskDraft.title} onChange={(e) => setTaskDraft({ ...taskDraft, title: e.target.value })} /></label>
            <div className="adminRow">
              <label>Язык<select value={taskDraft.language} onChange={(e) => setTaskDraft({ ...taskDraft, language: e.target.value })}>{SUPPORTED_LANGUAGES.map((l) => <option key={l} value={l}>{LANGUAGE_LABELS[l]}</option>)}</select></label>
              <label>Категория<input value={taskDraft.category} onChange={(e) => setTaskDraft({ ...taskDraft, category: e.target.value })} /></label>
              <label>Сложность<select value={taskDraft.difficulty} onChange={(e) => setTaskDraft({ ...taskDraft, difficulty: e.target.value })}>{DIFFICULTY_LEVELS.map((d) => <option key={d}>{d}</option>)}</select></label>
            </div>
            <label>Описание (HTML)<textarea rows={3} value={taskDraft.description} onChange={(e) => setTaskDraft({ ...taskDraft, description: e.target.value })} /></label>
            <label>Теория (HTML)<textarea rows={4} value={taskDraft.theory} onChange={(e) => setTaskDraft({ ...taskDraft, theory: e.target.value })} /></label>
            <fieldset><legend>Подсказки (3 уровня)</legend>
              {taskDraft.hints.map((hint, i) => (
                <label key={i}>Уровень {i + 1}<textarea rows={2} value={hint} onChange={(e) => { const hints = [...taskDraft.hints]; hints[i] = e.target.value; setTaskDraft({ ...taskDraft, hints }); }} /></label>
              ))}
            </fieldset>
            <label>Шаблон кода<textarea className="codeArea" rows={8} value={taskDraft.template} onChange={(e) => setTaskDraft({ ...taskDraft, template: e.target.value })} /></label>
            <fieldset><legend>Проверка</legend>
              <label>Функция<input value={taskDraft.checker.functionName} onChange={(e) => setTaskDraft({ ...taskDraft, checker: { ...taskDraft.checker, functionName: e.target.value } })} /></label>
              <label>Аргументы (JSON)<textarea rows={2} value={typeof taskDraft.checker.args === 'string' ? taskDraft.checker.args : JSON.stringify(taskDraft.checker.args)} onChange={(e) => setTaskDraft({ ...taskDraft, checker: { ...taskDraft.checker, args: e.target.value } })} /></label>
              <label>Ожидание (JSON)<textarea rows={2} value={typeof taskDraft.checker.expected === 'string' ? taskDraft.checker.expected : JSON.stringify(taskDraft.checker.expected)} onChange={(e) => setTaskDraft({ ...taskDraft, checker: { ...taskDraft.checker, expected: e.target.value } })} /></label>
            </fieldset>
            <div className="formActions">
              <button type="button" className="primaryButton" disabled={taskSaving} onClick={() => void handleSaveTask()}>Сохранить</button>
              <button type="button" className="secondaryButton" disabled={!activeTaskId} onClick={() => activeTaskId && void deleteAdminTask(activeTaskId).then(() => loadTasks())}>Удалить</button>
            </div>
          </main>
        </div>
      ) : null}

      {tab === 'quizzes' ? (
        <div className="adminGrid">
          <aside className="adminSidebar">
            <div className="adminToolbar">
              <button type="button" className="secondaryButton" onClick={() => { setActiveQuizId(''); setQuizDraft(emptyQuiz()); setQuizJson(JSON.stringify(emptyQuiz().questions, null, 2)); }}>Новая</button>
              <button type="button" className="secondaryButton" onClick={() => void resetAdminQuizzes().then((list) => { setQuizzes(list); showMsg('Викторины сброшены'); })}>Сброс</button>
            </div>
            <div className="taskList">
              {quizzes.map((q) => (
                <button key={q.id} type="button" className={`taskCard ${q.id === activeQuizId ? 'active' : ''}`} onClick={() => setActiveQuizId(q.id)}>
                  <strong>{q.title}</strong>
                  <span>{q.questionCount} вопр.</span>
                </button>
              ))}
            </div>
          </aside>
          <main className="adminMain adminForm">
            <label>ID<input value={quizDraft.id} disabled={!quizDraft._isNew} onChange={(e) => setQuizDraft({ ...quizDraft, id: e.target.value })} /></label>
            <label>Название<input value={quizDraft.title} onChange={(e) => setQuizDraft({ ...quizDraft, title: e.target.value })} /></label>
            <label>Описание<textarea rows={2} value={quizDraft.description} onChange={(e) => setQuizDraft({ ...quizDraft, description: e.target.value })} /></label>
            <div className="adminRow">
              <label>Язык<input value={quizDraft.language} placeholder="пусто = общее" onChange={(e) => setQuizDraft({ ...quizDraft, language: e.target.value })} /></label>
              <label>Категория<input value={quizDraft.category} onChange={(e) => setQuizDraft({ ...quizDraft, category: e.target.value })} /></label>
            </div>
            <label>Вопросы (JSON: type single|multiple, correctIds)<textarea className="codeArea" rows={16} value={quizJson} onChange={(e) => setQuizJson(e.target.value)} /></label>
            <div className="formActions">
              <button type="button" className="primaryButton" onClick={() => void handleSaveQuiz()}>Сохранить</button>
              <button type="button" className="secondaryButton" disabled={!activeQuizId} onClick={() => activeQuizId && void deleteAdminQuiz(activeQuizId).then(() => loadQuizzes())}>Удалить</button>
            </div>
          </main>
        </div>
      ) : null}

      {tab === 'students' ? (
        <div className="adminSplit">
          <table className="adminTable">
            <thead><tr><th>Логин</th><th>Имя</th><th>Решено</th><th>Группа</th><th>Статус</th></tr></thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id} className={s.id === selectedStudentId ? 'active' : ''} onClick={() => setSelectedStudentId(s.id)}>
                  <td>{s.username}</td>
                  <td>{s.displayName}</td>
                  <td>{s.solvedTasks}</td>
                  <td>{s.group?.name || '—'}</td>
                  <td>{s.isBlocked ? 'Заблокирован' : 'Активен'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {studentDetail ? (
            <aside className="adminStudentPanel">
              <h3>{studentDetail.displayName}</h3>
              <p>Попыток: {studentDetail.stats?.totalAttempts} · Решено: {studentDetail.stats?.solvedTasks}</p>
              <p>Серия дней: {studentDetail.dayStreak}</p>
              <label>Группа<select value={studentDetail.groups[0]?.id || ''} onChange={(e) => void patchStudent(studentDetail.id, { groupId: e.target.value || null }).then(() => { loadStudents(); setSelectedStudentId(studentDetail.id); })}>
                <option value="">Без группы</option>
                {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
              </select></label>
              <button type="button" className="secondaryButton" onClick={() => void patchStudent(studentDetail.id, { isBlocked: !studentDetail.isBlocked }).then(() => { loadStudents(); setSelectedStudentId(studentDetail.id); })}>
                {studentDetail.isBlocked ? 'Разблокировать' : 'Заблокировать'}
              </button>
              <h4>Достижения</h4>
              <ul className="adminAchievementList">
                {achievementCatalog.map((a) => (
                  <li key={a.id}>
                    {a.icon} {a.title}
                    {earnedIds.has(a.id) ? (
                      <button type="button" className="linkButton" onClick={() => void revokeStudentAchievement(studentDetail.id, a.id).then(() => setSelectedStudentId(studentDetail.id))}>Отозвать</button>
                    ) : (
                      <button type="button" className="linkButton" onClick={() => void grantStudentAchievement(studentDetail.id, a.id).then(() => setSelectedStudentId(studentDetail.id))}>Выдать</button>
                    )}
                  </li>
                ))}
              </ul>
            </aside>
          ) : null}
        </div>
      ) : null}

      {tab === 'groups' ? (
        <div className="adminForm adminGroups">
          <label>Название<input value={groupDraft.name} onChange={(e) => setGroupDraft({ ...groupDraft, name: e.target.value })} /></label>
          <label>Описание<textarea value={groupDraft.description} onChange={(e) => setGroupDraft({ ...groupDraft, description: e.target.value })} /></label>
          <button type="button" className="primaryButton" onClick={() => void (editingGroupId ? updateGroup(editingGroupId, groupDraft) : createGroup(groupDraft)).then(() => { loadGroups(); setGroupDraft({ name: '', description: '' }); setEditingGroupId(''); showMsg('Группа сохранена'); })}>
            {editingGroupId ? 'Обновить' : 'Создать'}
          </button>
          <ul className="adminList">
            {groups.map((g) => (
              <li key={g.id}>
                <strong>{g.name}</strong> ({g.memberCount} чел.)
                <button type="button" className="linkButton" onClick={() => { setEditingGroupId(g.id); setGroupDraft({ name: g.name, description: g.description }); }}>Изменить</button>
                <button type="button" className="linkButton" onClick={() => void deleteGroup(g.id).then(loadGroups)}>Удалить</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === 'announcements' ? (
        <div className="adminForm">
          <label>Заголовок<input value={annDraft.title} onChange={(e) => setAnnDraft({ ...annDraft, title: e.target.value })} /></label>
          <label>Текст<textarea rows={3} value={annDraft.body} onChange={(e) => setAnnDraft({ ...annDraft, body: e.target.value })} /></label>
          <label className="adminCheckbox"><input type="checkbox" checked={annDraft.active} onChange={(e) => setAnnDraft({ ...annDraft, active: e.target.checked })} /> Активно (показывать в колокольчике)</label>
          <button type="button" className="primaryButton" onClick={() => void saveAnnouncement(annDraft, editingAnnId || undefined).then(() => { loadAnnouncements(); setAnnDraft({ title: '', body: '', active: true }); setEditingAnnId(''); showMsg('Сохранено'); })}>Сохранить объявление</button>
          <ul className="adminList">
            {announcements.map((a) => (
              <li key={a.id}>
                <strong>{a.title}</strong> {a.active ? '' : '(выкл.)'}
                <button type="button" className="linkButton" onClick={() => { setEditingAnnId(a.id); setAnnDraft({ title: a.title, body: a.body, active: a.active }); }}>Изменить</button>
                <button type="button" className="linkButton" onClick={() => void deleteAnnouncement(a.id).then(loadAnnouncements)}>Удалить</button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {tab === 'settings' ? (
        <section className="adminRecovery">
          <h2>Код восстановления пароля</h2>
          <p className="hint">Студенты: вход → «Забыли пароль?» → «Код от админа».</p>
          <p className="recoveryCodeValue"><code>{recoveryCode}</code></p>
          <button type="button" className="secondaryButton" onClick={() => void regenerateRecoveryCode().then((code) => { setRecoveryCode(code); showMsg('Новый код'); })}>Сгенерировать новый</button>
          <p className="hint" style={{ marginTop: 16 }}>Профиль администратора (имя, email, аватар) — в разделе <Link to="/profile">Профиль</Link>. После сохранения нажмите обновление страницы или перелогиньтесь.</p>
          <button type="button" className="secondaryButton" onClick={() => void refreshUser()}>Обновить данные сессии</button>
        </section>
      ) : null}
    </section>
  );
}
