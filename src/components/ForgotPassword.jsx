import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  requestPasswordResetEmail,
  resetPasswordWithAdminCode,
} from '../services/passwordReset';
import './ForgotPassword.css';

export default function ForgotPassword({ onBack }) {
  const [mode, setMode] = useState('email');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [devLink, setDevLink] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleEmailSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setDevLink('');
    setSubmitting(true);
    try {
      const result = await requestPasswordResetEmail(username, email);
      setMessage(result.message);
      if (result.resetPath) {
        setDevLink(result.resetPath);
      }
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await resetPasswordWithAdminCode(username, code, password);
      setMessage('Пароль обновлён. Теперь можно войти с новым паролем.');
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="forgotPassword">
      <h2>Восстановление пароля</h2>

      <div className="forgotTabs" role="tablist">
        <button
          type="button"
          role="tab"
          className={mode === 'email' ? 'active' : ''}
          onClick={() => {
            setMode('email');
            setError('');
            setMessage('');
          }}
        >
          По email
        </button>
        <button
          type="button"
          role="tab"
          className={mode === 'admin' ? 'active' : ''}
          onClick={() => {
            setMode('admin');
            setError('');
            setMessage('');
          }}
        >
          Код от админа
        </button>
      </div>

      {mode === 'email' ? (
        <form className="forgotForm" onSubmit={(event) => void handleEmailSubmit(event)}>
          <label>
            Имя пользователя
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={submitting}
            />
          </label>
          <label>
            Email (как в профиле)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={submitting}
            />
          </label>
          <p className="forgotHint">
            Если email ещё не указан, он будет привязан к аккаунту при первом запросе сброса.
          </p>
          <button type="submit" className="primaryButton" disabled={submitting}>
            {submitting ? 'Отправка...' : 'Отправить ссылку'}
          </button>
        </form>
      ) : (
        <form className="forgotForm" onSubmit={(event) => void handleAdminSubmit(event)}>
          <label>
            Имя пользователя
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              disabled={submitting}
            />
          </label>
          <label>
            Код восстановления
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              disabled={submitting}
              placeholder="Код от преподавателя"
            />
          </label>
          <label>
            Новый пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={submitting}
              minLength={4}
            />
          </label>
          <button type="submit" className="primaryButton" disabled={submitting}>
            {submitting ? 'Сохранение...' : 'Сменить пароль'}
          </button>
        </form>
      )}

      {message ? <p className="forgotSuccess">{message}</p> : null}
      {devLink ? (
        <p className="forgotDev">
          Режим разработки: <Link to={devLink}>перейти к сбросу пароля</Link>
        </p>
      ) : null}
      {error ? <p className="errorMessage">{error}</p> : null}

      <button type="button" className="linkButton forgotBack" onClick={onBack}>
        ← Назад ко входу
      </button>
    </div>
  );
}
