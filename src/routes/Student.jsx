import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth } from '../contexts/AuthContext';
import { loadTasks } from '../services/taskStorage';
import { runTask } from '../services/runCode';
import { LANGUAGE_LABELS, LANGUAGE_ORDER } from '../constants/languages';
import { DIFFICULTY_LEVELS } from '../constants/difficulties';
import { useNotifications } from '../contexts/NotificationContext';
import { getProgressStats, updateProgress } from '../services/progressStorage';
import { persistDraft, resolveDraftCode } from '../services/draftStorage';
import TaskCard from '../components/TaskCard';
import CodeEditor from '../components/CodeEditor';
import AiAssistant from '../components/AiAssistant';
import TaskTheory from '../components/TaskTheory';
import TaskHints from '../components/TaskHints';
import './Student.css';

export default function Student() {
  useDocumentTitle('Практика');
  const { user } = useAuth();
  const { pushAchievements } = useNotifications();
  const userId = user?.id;
  const [searchParams, setSearchParams] = useSearchParams();

  const [tasks, setTasks] = useState([]);
  const [solvedByTaskId, setSolvedByTaskId] = useState({});
  const [selectedId, setSelectedId] = useState('');
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [progressError, setProgressError] = useState('');
  const [running, setRunning] = useState(false);
  const [taskStartedAt, setTaskStartedAt] = useState(() => Date.now());
  const [newAchievements, setNewAchievements] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [draftNotice, setDraftNotice] = useState('');
  const [mobileTasksOpen, setMobileTasksOpen] = useState(false);
  const codeRef = useRef('');
  const selectedIdRef = useRef('');

  useEffect(() => {
    let isActive = true;

    (async () => {
      try {
        const loaded = await loadTasks();
        let solved = {};
        try {
          const stats = await getProgressStats();
          for (const row of stats.taskAttempts || []) {
            if (row.solved) {
              solved[row.taskId] = true;
            }
          }
        } catch {
          // Прогресс необязателен для работы списка задач
        }

        if (!isActive) {
          return;
        }

        setTasks(loaded);
        setSolvedByTaskId(solved);
      } catch (loadError) {
        if (isActive) {
          setError(loadError.message);
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (!tasks.length) {
      return;
    }

    const taskParam = searchParams.get('task');
    const langParam = searchParams.get('lang');

    if (taskParam && tasks.some((task) => task.id === taskParam)) {
      const task = tasks.find((item) => item.id === taskParam);
      setSelectedId(taskParam);
      setSelectedLanguage(task?.language || 'javascript');
      return;
    }

    if (langParam && LANGUAGE_ORDER.includes(langParam)) {
      setSelectedLanguage(langParam);
      const first = tasks.find((task) => (task.language || 'javascript') === langParam);
      if (first) {
        setSelectedId(first.id);
      }
      return;
    }

    setSelectedId((current) => current || tasks[0]?.id || '');
  }, [tasks, searchParams]);

  useEffect(() => {
    codeRef.current = code;
  }, [code]);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    if (!tasks.length || !user?.preferredLanguage) {
      return;
    }
    if (!searchParams.get('task') && !searchParams.get('lang')) {
      setSelectedLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage, tasks.length, searchParams]);

  useEffect(() => {
    const task = tasks.find((item) => item.id === selectedId);
    if (!task) {
      return;
    }

    let cancelled = false;
    (async () => {
      const draftCode = await resolveDraftCode(userId, task.id, task.template);
      if (cancelled) {
        return;
      }
      setCode(draftCode);
      setResult(null);
      setProgressError('');
      setTaskStartedAt(Date.now());
      setNewAchievements([]);
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedId, tasks, userId]);

  const saveCurrentDraft = useCallback(async () => {
    const taskId = selectedIdRef.current;
    if (!taskId) {
      return;
    }
    await persistDraft(userId, taskId, codeRef.current);
  }, [userId]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    const timer = window.setTimeout(() => {
      void persistDraft(userId, selectedId, code);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [code, selectedId, userId]);

  const categories = useMemo(() => [...new Set(tasks.map((task) => task.category))], [tasks]);
  const difficulties = useMemo(() => {
    const fromTasks = new Set(tasks.map((task) => task.difficulty));
    return DIFFICULTY_LEVELS.filter((level) => fromTasks.has(level));
  }, [tasks]);

  const languages = useMemo(
    () => LANGUAGE_ORDER.filter((lang) => tasks.some((task) => (task.language || 'javascript') === lang)),
    [tasks],
  );

  const selectLanguageTab = (lang) => {
    setSelectedLanguage(lang);
    const pool = lang
      ? tasks.filter((task) => (task.language || 'javascript') === lang)
      : tasks;
    if (pool.length) {
      setSelectedId(pool[0].id);
    }
    if (lang) {
      setSearchParams({ lang });
    } else {
      setSearchParams({});
    }
  };

  const selectTask = (taskId) => {
    void saveCurrentDraft();
    const task = tasks.find((item) => item.id === taskId);
    setSelectedId(taskId);
    if (task) {
      setSelectedLanguage(task.language || 'javascript');
    }
    setSearchParams({ task: taskId });
    setMobileTasksOpen(false);
  };

  const renderTaskCards = (list) =>
    list.map((task) => (
      <TaskCard
        key={task.id}
        task={task}
        active={task.id === selectedId}
        solved={Boolean(solvedByTaskId[task.id])}
        onSelect={selectTask}
      />
    ));

  const filteredTasks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (selectedCategory && task.category !== selectedCategory) return false;
      if (selectedDifficulty && task.difficulty !== selectedDifficulty) return false;
      if (selectedLanguage && (task.language || 'javascript') !== selectedLanguage) return false;
      if (query) {
        const lang = task.language || 'javascript';
        const langLabel = (LANGUAGE_LABELS[lang] || lang).toLowerCase();
        const haystack = `${task.title} ${task.category} ${lang} ${langLabel}`.toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [tasks, selectedCategory, selectedDifficulty, selectedLanguage, searchQuery]);

  useEffect(() => {
    if (filteredTasks.length && !filteredTasks.find((task) => task.id === selectedId)) {
      setSelectedId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedId]);

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedId) ?? tasks[0],
    [selectedId, tasks],
  );

  const handleRun = useCallback(async () => {
    if (!selectedTask || running) return;

    setRunning(true);
    setProgressError('');

    try {
      const solveDurationMs = Date.now() - taskStartedAt;
      const output = await runTask(selectedTask, code, solveDurationMs);
      setResult(output);

      if (output.progress?.newAchievements?.length) {
        setNewAchievements(output.progress.newAchievements);
        pushAchievements(output.progress.newAchievements);
      }

      if (output.progress) {
        if (output.success) {
          setSolvedByTaskId((prev) => ({ ...prev, [selectedTask.id]: true }));
        }
      } else {
        try {
          await updateProgress(selectedTask.id, output.success, true, solveDurationMs);
          if (output.success) {
            setSolvedByTaskId((prev) => ({ ...prev, [selectedTask.id]: true }));
          }
        } catch (updateError) {
          setProgressError(updateError.message);
        }
      }
    } finally {
      setRunning(false);
    }
  }, [selectedTask, running, taskStartedAt, code]);

  const handleSaveDraft = useCallback(async () => {
    await saveCurrentDraft();
    setDraftNotice('Черновик сохранён');
    window.setTimeout(() => setDraftNotice(''), 2000);
  }, [saveCurrentDraft]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!(event.ctrlKey || event.metaKey)) {
        return;
      }
      if (event.key === 'Enter') {
        event.preventDefault();
        void handleRun();
      }
      if (event.key === 's' || event.key === 'S') {
        event.preventDefault();
        void handleSaveDraft();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRun, handleSaveDraft]);

  const handleReset = () => {
    if (!selectedTask) return;
    setCode(selectedTask.template);
    setResult(null);
    setProgressError('');
    void persistDraft(userId, selectedTask.id, selectedTask.template);
  };

  if (loading) {
    return (
      <section className="student" aria-live="polite">
        <h1>Загрузка заданий...</h1>
      </section>
    );
  }

  if (error) {
    return (
      <section className="student studentError" aria-live="polite">
        <h1>Не удалось загрузить задания</h1>
        <p>{error}</p>
        <p className="hint">
          Убедитесь, что сервер запущен: <code>npm run dev</code>.
        </p>
        <Link className="primaryButton" to="/">
          На главную
        </Link>
      </section>
    );
  }

  if (!selectedTask) {
    return (
      <section className="student" aria-live="polite">
        <h1>Заданий пока нет</h1>
      </section>
    );
  }

  return (
    <section className="student" aria-label="Практический тренажёр">
      <header className="studentHeader">
        <h1>Практика</h1>
        <p>Выберите задание и решайте его прямо в браузере. Ctrl+Enter — запуск, Ctrl+S — черновик.</p>
        {draftNotice ? <p className="draftNotice">{draftNotice}</p> : null}
        {newAchievements.length > 0 ? (
          <div className="achievementToast" role="status">
            <strong>Новое достижение!</strong>
            <ul>
              {newAchievements.map((item) => (
                <li key={item.id}>
                  {item.icon} {item.title} — {item.description}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </header>

      <div className="studentMobileBar">
        <button
          type="button"
          className="secondaryButton"
          onClick={() => setMobileTasksOpen((value) => !value)}
          aria-expanded={mobileTasksOpen}
        >
          {mobileTasksOpen ? 'Скрыть задачи' : 'Список задач'}
        </button>
      </div>

      <div className="studentGrid">
        <aside
          className={`studentSidebar ${mobileTasksOpen ? 'mobileOpen' : ''}`}
          aria-label="Список задач"
        >
          <div className="sidebarHeader">
            <h2>Задачи</h2>
            <span className="hint">Выберите язык и задание</span>

            <label className="taskSearch">
              <span className="sr-only">Поиск заданий</span>
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Поиск: название, категория, язык..."
              />
            </label>

            <div className="languageTabs" role="tablist" aria-label="Языки программирования">
              <button
                type="button"
                role="tab"
                className={`languageTab ${!selectedLanguage ? 'active' : ''}`}
                aria-selected={!selectedLanguage}
                onClick={() => selectLanguageTab('')}
              >
                Все
              </button>
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  role="tab"
                  className={`languageTab ${selectedLanguage === lang ? 'active' : ''}`}
                  aria-selected={selectedLanguage === lang}
                  onClick={() => selectLanguageTab(lang)}
                >
                  {LANGUAGE_LABELS[lang]}
                </button>
              ))}
            </div>

            <div className="filters">
              <label>
                Категория:
                <select
                  value={selectedCategory}
                  onChange={(event) => setSelectedCategory(event.target.value)}
                >
                  <option value="">Все</option>
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Сложность:
                <select
                  value={selectedDifficulty}
                  onChange={(event) => setSelectedDifficulty(event.target.value)}
                >
                  <option value="">Все</option>
                  {difficulties.map((difficulty) => (
                    <option key={difficulty} value={difficulty}>
                      {difficulty}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="taskList">
            {selectedLanguage ? (
              renderTaskCards(filteredTasks)
            ) : (
              LANGUAGE_ORDER.map((lang) => {
                const sectionTasks = filteredTasks.filter(
                  (task) => (task.language || 'javascript') === lang,
                );
                if (!sectionTasks.length) {
                  return null;
                }
                return (
                  <section key={lang} className="languageSection" aria-label={LANGUAGE_LABELS[lang]}>
                    <h3 className="languageSectionTitle">{LANGUAGE_LABELS[lang]}</h3>
                    <div className="languageSectionTasks">{renderTaskCards(sectionTasks)}</div>
                  </section>
                );
              })
            )}
          </div>
        </aside>

        <div className="studentMain">
          <div className="taskMeta">
            <div className="taskMetaTop">
              <h2>{selectedTask.title}</h2>
              <span className="languageBadge">
                {LANGUAGE_LABELS[selectedTask.language] || selectedTask.language || 'JavaScript'}
              </span>
            </div>
            <div
              className="taskDescription"
              dangerouslySetInnerHTML={{ __html: selectedTask.description }}
            />
            <TaskTheory theory={selectedTask.theory} />
            <TaskHints taskId={selectedTask.id} hintCount={selectedTask.hintCount} />
            <div className="taskButtons">
              <button
                className="primaryButton"
                type="button"
                onClick={() => void handleRun()}
                disabled={running}
              >
                {running ? 'Проверка...' : 'Запустить'}
              </button>
              <button className="secondaryButton" type="button" onClick={handleReset}>
                Сбросить
              </button>
            </div>
          </div>

          <div className="editorArea">
            <p className="editorSecurityNote">
              Решение проверяется на сервере в изолированном запуске. Для C# нужен .NET SDK, для C++ — g++, для
              Python — интерпретатор в PATH. Не вставляйте чужой непроверенный код.
            </p>
            <CodeEditor
              value={code}
              onChange={setCode}
              language={selectedTask.language || 'javascript'}
            />

            <section className="resultPanel" aria-live="polite">
              <h3>Результаты</h3>
              {result ? (
                <div className={`resultBlock ${result.success ? 'success' : 'failure'}`}>
                  <p className="resultMessage">{result.message}</p>
                  {progressError ? <p className="hint">{progressError}</p> : null}
                  {result.logs?.length ? (
                    <div className="logs">
                      <div className="logHeader">console.log</div>
                      {result.logs.map((log, index) => (
                        <pre key={index} className="logLine">
                          {log}
                        </pre>
                      ))}
                    </div>
                  ) : null}
                  {result.error ? (
                    <details className="trace">
                      <summary>Подробности ошибки</summary>
                      <pre>
                        {result.error?.stack ||
                          result.error?.message ||
                          String(result.error)}
                      </pre>
                    </details>
                  ) : null}
                </div>
              ) : (
                <p className="hint">Нажмите «Запустить», чтобы проверить решение.</p>
              )}
            </section>

            <AiAssistant currentTask={selectedTask} />
          </div>
        </div>
      </div>
    </section>
  );
}
