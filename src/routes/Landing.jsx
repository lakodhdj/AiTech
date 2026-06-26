import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { loadTasks } from '../services/taskStorage';
import {
  LANGUAGE_DESCRIPTIONS,
  LANGUAGE_LABELS,
  LANGUAGE_ORDER,
} from '../constants/languages';
import './Landing.css';

export default function Landing() {
  useDocumentTitle('Главная');

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadTasks()
      .then((list) => {
        if (active) setTasks(list);
      })
      .catch(() => {
        if (active) setTasks([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const tasksByLanguage = useMemo(() => {
    const map = {};
    for (const lang of LANGUAGE_ORDER) {
      map[lang] = tasks.filter((task) => (task.language || 'javascript') === lang);
    }
    return map;
  }, [tasks]);

  return (
    <section className="landing">
      <header className="landingHeader">
        <h1>AI Code Coach</h1>
        <p>
          Учись программировать через практику. Решай задачи на JavaScript, Python, C# и C++,
          запускай код и получай подсказки от ИИ-помощника.
        </p>
      </header>

      <section className="landingInnovations" aria-labelledby="innovations-title">
        <span className="innovationsBadge">Наши инновации</span>
        <h2 id="innovations-title">Новые языки программирования для изучения</h2>
        <p className="innovationsLead">
          Платформа вышла за рамки одного JavaScript: теперь задания и проверка кода доступны на
          четырёх языках — выбирайте стек под свои цели и переключайтесь между разделами в
          практике.
        </p>
        <ul className="langShowcase">
          {LANGUAGE_ORDER.map((lang) => (
            <li key={lang} className="langShowcaseItem">
              <Link to={`/student?lang=${lang}`} className="langShowcaseCard">
                <span className="langShowcaseName">{LANGUAGE_LABELS[lang]}</span>
                <span className="langShowcaseDesc">{LANGUAGE_DESCRIPTIONS[lang]}</span>
                <span className="langShowcaseAction">Перейти к заданиям →</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="landingTasks" aria-labelledby="tasks-title">
        <div className="landingTasksHeader">
          <h2 id="tasks-title">Задания для практики</h2>
          <p>Нажмите на карточку — откроется раздел «Практика» с выбранным заданием.</p>
        </div>

        {loading ? (
          <p className="landingTasksHint">Загрузка заданий...</p>
        ) : tasks.length === 0 ? (
          <p className="landingTasksHint">
            Задания не загрузились. Запустите сервер (<code>npm run dev</code>) и обновите страницу.
          </p>
        ) : (
          LANGUAGE_ORDER.map((lang) => {
            const langTasks = tasksByLanguage[lang];
            if (!langTasks?.length) return null;
            return (
              <div key={lang} className="landingLangBlock">
                <div className="landingLangBlockHead">
                  <h3>{LANGUAGE_LABELS[lang]}</h3>
                  <Link className="landingLangLink" to={`/student?lang=${lang}`}>
                    Все задания
                  </Link>
                </div>
                <div className="landingTaskGrid">
                  {langTasks.map((task) => (
                    <Link
                      key={task.id}
                      to={`/student?task=${task.id}`}
                      className="landingTaskCard"
                    >
                      <span className="landingTaskLang">{LANGUAGE_LABELS[lang]}</span>
                      <span className="landingTaskTitle">{task.title}</span>
                      <span className="landingTaskMeta">
                        {task.category} · {task.difficulty}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            );
          })
        )}
      </section>

      <section className="landingCards">
        <article className="card">
          <h2>Мультиязычный редактор</h2>
          <p>Подсветка синтаксиса для JavaScript, Python, C# и C++ в одном интерфейсе.</p>
        </article>
        <article className="card">
          <h2>Проверка на сервере</h2>
          <p>Решения запускаются в изолированной среде — результат сравнивается с эталоном.</p>
        </article>
        <article className="card">
          <h2>ИИ-помощник</h2>
          <p>Застряли на задаче? Помощник подскажет направление, не раскрывая ответ целиком.</p>
        </article>
      </section>

      <footer className="landingFooter">
        <span>Собрано с любовью для обучения программированию.</span>
      </footer>
    </section>
  );
}
