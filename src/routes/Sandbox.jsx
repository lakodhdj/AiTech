import { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CodeEditor from '../components/CodeEditor';
import { LANGUAGE_LABELS, LANGUAGE_ORDER, LANGUAGE_TEMPLATES } from '../constants/languages';
import { fetchSandboxTemplates, runSandboxCode } from '../services/sandbox';
import './Sandbox.css';

export default function Sandbox() {
  useDocumentTitle('Песочница');

  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState(LANGUAGE_TEMPLATES.javascript);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    fetchSandboxTemplates().catch(() => {});
  }, []);

  useEffect(() => {
    setCode(LANGUAGE_TEMPLATES[language] || '');
    setResult(null);
  }, [language]);

  const handleRun = async () => {
    setRunning(true);
    try {
      const output = await runSandboxCode(language, code);
      setResult(output);
    } catch (error) {
      setResult({ success: false, message: error.message, logs: [] });
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="sandbox">
      <header className="sandboxHeader">
        <h1>Песочница</h1>
        <p>Пишите и запускайте код без проверки заданий — для экспериментов и обучения.</p>
      </header>

      <div className="sandboxToolbar">
        <label>
          Язык
          <select value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGUAGE_ORDER.map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="primaryButton" onClick={() => void handleRun()} disabled={running}>
          {running ? 'Выполнение...' : 'Запустить'}
        </button>
        <button
          type="button"
          className="secondaryButton"
          onClick={() => setCode(LANGUAGE_TEMPLATES[language] || '')}
        >
          Сбросить шаблон
        </button>
      </div>

      <CodeEditor value={code} onChange={setCode} language={language} />

      <section className="sandboxResult" aria-live="polite">
        <h2>Вывод</h2>
        {result ? (
          <div className={`resultBlock ${result.success ? 'success' : 'failure'}`}>
            <p className="resultMessage">{result.message}</p>
            {result.logs?.length ? (
              <div className="logs">
                {result.logs.map((line, index) => (
                  <pre key={index} className="logLine">
                    {line}
                  </pre>
                ))}
              </div>
            ) : null}
          </div>
        ) : (
          <p className="hint">Нажмите «Запустить», чтобы выполнить код.</p>
        )}
      </section>
    </section>
  );
}
