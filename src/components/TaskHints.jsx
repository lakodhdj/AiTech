import { useEffect, useState } from 'react';
import { fetchTaskHints, unlockTaskHint } from '../services/hints';
import './TaskHints.css';

export default function TaskHints({ taskId, hintCount = 0 }) {
  const [unlockedLevel, setUnlockedLevel] = useState(0);
  const [hints, setHints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!taskId || !hintCount) {
      setUnlockedLevel(0);
      setHints([]);
      return;
    }

    let active = true;
    fetchTaskHints(taskId)
      .then((data) => {
        if (!active) return;
        setUnlockedLevel(data.unlockedLevel);
        setHints(data.hints || []);
      })
      .catch(() => {
        if (active) {
          setUnlockedLevel(0);
          setHints([]);
        }
      });

    return () => {
      active = false;
    };
  }, [taskId, hintCount]);

  const handleUnlock = async () => {
    if (!taskId || unlockedLevel >= hintCount) return;
    setLoading(true);
    setError('');
    try {
      const data = await unlockTaskHint(taskId);
      setUnlockedLevel(data.level);
      setHints(data.hints || []);
    } catch (unlockError) {
      setError(unlockError.message);
    } finally {
      setLoading(false);
    }
  };

  if (!hintCount) {
    return null;
  }

  return (
    <section className="taskHints" aria-label="Подсказки">
      <div className="taskHintsHeader">
        <h3>Подсказки</h3>
        <span className="taskHintsMeta">
          Открыто {unlockedLevel} из {hintCount}
        </span>
      </div>

      {hints.length > 0 ? (
        <ol className="taskHintsList">
          {hints.map((hint, index) => (
            <li key={index} className="taskHintItem">
              <span className="taskHintLevel">Уровень {index + 1}</span>
              <div className="taskHintText" dangerouslySetInnerHTML={{ __html: hint }} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="taskHintsEmpty">Подсказки скрыты — откройте первую, когда понадобится помощь.</p>
      )}

      {unlockedLevel < hintCount ? (
        <button
          type="button"
          className="secondaryButton"
          onClick={() => void handleUnlock()}
          disabled={loading}
        >
          {loading
            ? 'Открываем...'
            : `Открыть подсказку ${unlockedLevel + 1}`}
        </button>
      ) : null}

      {error ? <p className="taskHintsError">{error}</p> : null}
    </section>
  );
}
