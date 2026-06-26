import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { loadTasks } from '../services/taskStorage';
import { getProgressStats } from '../services/progressStorage';
import {
  downloadProgressExport,
  formatDuration,
  getGamificationProfile,
  getLeaderboard,
  setLeaderboardAnonymous,
} from '../services/gamification';
import './Progress.css';

function attemptsLabel(count) {
  const n = Number(count) || 0;
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) {
    return `${n} попыток`;
  }
  if (mod10 === 1) {
    return `${n} попытка`;
  }
  if (mod10 >= 2 && mod10 <= 4) {
    return `${n} попытки`;
  }
  return `${n} попыток`;
}

export default function Progress() {
  useDocumentTitle('Прогресс');

  const [stats, setStats] = useState(null);
  const [profile, setProfile] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [leaderboardMe, setLeaderboardMe] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');
  const [settingsBusy, setSettingsBusy] = useState(false);

  useEffect(() => {
    let isActive = true;

    (async () => {
      try {
        const [loadedTasks, progressStats, gamificationProfile, board] = await Promise.all([
          loadTasks(),
          getProgressStats(),
          getGamificationProfile(),
          getLeaderboard(),
        ]);

        if (!isActive) {
          return;
        }

        setTasks(loadedTasks);
        setStats(progressStats);
        setProfile(gamificationProfile);
        setLeaderboard(board.leaderboard || []);
        setLeaderboardMe(board.me || null);
      } catch (loadError) {
        if (isActive) {
          setError(loadError.message);
        }
      }
    })();

    return () => {
      isActive = false;
    };
  }, []);

  const handleAnonymousToggle = async (event) => {
    const anonymous = event.target.checked;
    setSettingsBusy(true);
    try {
      await setLeaderboardAnonymous(anonymous);
      setProfile((prev) => (prev ? { ...prev, leaderboardAnonymous: anonymous } : prev));
      const board = await getLeaderboard();
      setLeaderboard(board.leaderboard || []);
      setLeaderboardMe(board.me || null);
    } catch (toggleError) {
      setError(toggleError.message);
    } finally {
      setSettingsBusy(false);
    }
  };

  const handleExport = async (format) => {
    setExporting(format);
    try {
      await downloadProgressExport(format);
    } catch (exportError) {
      setError(exportError.message);
    } finally {
      setExporting('');
    }
  };

  if (error && !stats) {
    return (
      <section className="progress progressError">
        <h1>Не удалось загрузить прогресс</h1>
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

  if (!stats || !profile) {
    return (
      <div className="progressLoading">
        <p>Загрузка прогресса...</p>
      </div>
    );
  }

  return (
    <section className="progress">
      <header className="progressHeader">
        <h1>Мой прогресс</h1>
        <p>Статистика, достижения, рейтинг и экспорт для портфолио</p>
        {error ? <p className="progressInlineError">{error}</p> : null}
      </header>

      <div className="statsGrid">
        <div className="statCard">
          <h3>Решённые задачи</h3>
          <p className="statValue">{stats.solvedTasks}</p>
          <p className="statTotal">из {tasks.length}</p>
        </div>

        <div className="statCard">
          <h3>Попытки</h3>
          <p className="statValue">{stats.totalAttempts}</p>
        </div>

        <div className="statCard streakCard">
          <h3>Серия дней</h3>
          <p className="statValue">{profile.dayStreak}</p>
          <p className="statTotal">дней подряд с решением</p>
        </div>

        <div className="statCard streakCard">
          <h3>Успехи подряд</h3>
          <p className="statValue">{profile.solveStreak}</p>
          <p className="statTotal">верных проверок без сбоя</p>
        </div>
      </div>

      <section className="progressPanel exportPanel">
        <h2>Экспорт</h2>
        <p className="hint">Скачайте отчёт для преподавателя или портфолио.</p>
        <div className="exportActions">
          <button
            type="button"
            className="secondaryButton"
            disabled={Boolean(exporting)}
            onClick={() => void handleExport('csv')}
          >
            {exporting === 'csv' ? 'Скачивание...' : 'CSV'}
          </button>
          <button
            type="button"
            className="secondaryButton"
            disabled={Boolean(exporting)}
            onClick={() => void handleExport('html')}
          >
            {exporting === 'html' ? 'Скачивание...' : 'HTML (печать в PDF)'}
          </button>
        </div>
      </section>

      <section className="progressPanel achievementsPanel">
        <h2>Достижения</h2>
        <div className="achievementsGrid">
          {profile.achievements.map((item) => (
            <article
              key={item.id}
              className={`achievementCard ${item.earned ? 'earned' : 'locked'}`}
            >
              <span className="achievementIcon" aria-hidden="true">
                {item.icon}
              </span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              {item.earned ? (
                <span className="achievementBadge">Получено</span>
              ) : (
                <span className="achievementBadge muted">Ещё не открыто</span>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="progressPanel leaderboardPanel">
        <div className="leaderboardHeader">
          <h2>Таблица лидеров</h2>
          <label className="anonymousToggle">
            <input
              type="checkbox"
              checked={profile.leaderboardAnonymous}
              disabled={settingsBusy}
              onChange={(event) => void handleAnonymousToggle(event)}
            />
            Показывать меня анонимно
          </label>
        </div>
        {leaderboardMe ? (
          <p className="leaderboardMe">
            Ваша позиция: #{leaderboardMe.rank} — {leaderboardMe.solvedCount} задач,{' '}
            {formatDuration(leaderboardMe.totalTimeMs)}
          </p>
        ) : null}
        {leaderboard.length === 0 ? (
          <p className="hint">Пока никто не решил задач — будьте первым.</p>
        ) : (
          <table className="leaderboardTable">
            <thead>
              <tr>
                <th>#</th>
                <th>Ученик</th>
                <th>Решено</th>
                <th>Время</th>
                <th>Серия</th>
              </tr>
            </thead>
            <tbody>
              {leaderboard.map((row) => (
                <tr key={row.userId} className={row.userId === leaderboardMe?.userId ? 'isMe' : ''}>
                  <td>{row.rank}</td>
                  <td>{row.displayName}</td>
                  <td>{row.solvedCount}</td>
                  <td>{formatDuration(row.totalTimeMs)}</td>
                  <td>{row.dayStreak} дн.</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <div className="categoryProgress">
        <h2>Прогресс по категориям</h2>
        <div className="categoryList">
          {Object.entries(stats.categoryStats).map(([category, { total, solved }]) => (
            <div key={category} className="categoryItem">
              <div className="categoryName">{category}</div>
              <div className="categoryBar">
                <div
                  className="categoryFill"
                  style={{ width: `${total ? (solved / total) * 100 : 0}%` }}
                ></div>
              </div>
              <div className="categoryNumbers">
                {solved}/{total}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="taskAttempts">
        <h2>Попытки по задачам</h2>
        <div className="attemptsList">
          {stats.taskAttempts.map(({ taskId, attempts, solved }) => {
            const task = tasks.find((item) => item.id === taskId);
            return (
              <div key={taskId} className="attemptItem">
                <div className="attemptTask">{task?.title || taskId}</div>
                <div className="attemptCount">{attemptsLabel(attempts)}</div>
                <div className={`attemptStatus ${solved ? 'solved' : 'unsolved'}`}>
                  {solved ? 'Решена' : 'Не решена'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
