import { useEffect, useMemo, useState } from 'react';
import { askAssistant } from '../services/aiService';
import { recordAiUsage } from '../services/gamification';
import './AiAssistant.css';

export default function AiAssistant({ currentTask }) {
  const [prompt, setPrompt] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setHistory([]);
    setPrompt('');
  }, [currentTask?.id]);

  const contextPrompt = useMemo(() => {
    if (!currentTask) return '';
    return `Задача: ${currentTask.title}\nОписание: ${currentTask.description.replace(/<[^>]+>/g, ' ')}\n`;
  }, [currentTask]);

  const sendQuestion = async () => {
    if (!prompt.trim()) return;
    const question = prompt.trim();
    setPrompt('');
    const message = { role: 'user', text: question };
    setHistory((prev) => [...prev, message]);

    setLoading(true);
    try {
      if (currentTask?.id) {
        recordAiUsage(currentTask.id).catch(() => {});
      }
      const fullPrompt = `${contextPrompt}\nВопрос: ${question}`;
      const result = await askAssistant({
        fullPrompt,
        taskTitle: currentTask?.title || '',
        userQuestion: question,
      });
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: result.answer,
        },
      ]);
    } catch (error) {
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: error?.message || 'Не удалось получить ответ от ИИ.',
          isError: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="aiAssistant" aria-label="ИИ-помощник">
      <div className="assistantHeader">
        <h3>ИИ-помощник</h3>
        <p>Задавайте вопросы по задаче — разбор ошибок, объяснения и помощь с кодом.</p>
      </div>

      <div className="aiToolbar">
        <button
          type="button"
          className="secondaryButton"
          onClick={() => setHistory([])}
          disabled={loading || history.length === 0}
        >
          Очистить чат
        </button>
      </div>

      <div className="chatWindow" aria-live="polite">
        {history.length === 0 ? (
          <div className="hint">Напишите вопрос и нажмите «Спросить ИИ».</div>
        ) : (
          history.map((entry, index) => (
            <div key={`${entry.role}-${index}`} className={`chatRow ${entry.role}${entry.isError ? ' error' : ''}`}>
              <div className="chatRowHeader">
                <div className="chatLabel">{entry.role === 'user' ? 'Вы' : 'ИИ'}</div>
                {entry.role === 'assistant' ? (
                  <button
                    type="button"
                    className="linkLike"
                    onClick={() => {
                      void navigator.clipboard.writeText(entry.text).catch(() => {});
                    }}
                  >
                    Копировать
                  </button>
                ) : null}
              </div>
              <div className="chatText">{entry.text}</div>
            </div>
          ))
        )}
      </div>

      <div className="aiFooter">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Опишите проблему, приведите код, спросите подсказку..."
          rows={3}
        />
        <button
          className="primaryButton"
          type="button"
          onClick={() => void sendQuestion()}
          disabled={!prompt.trim() || loading}
        >
          {loading ? 'Думаю...' : 'Спросить ИИ'}
        </button>
      </div>
    </section>
  );
}
