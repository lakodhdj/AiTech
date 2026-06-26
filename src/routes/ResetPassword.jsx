import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { resetPasswordWithToken } from '../services/passwordReset';
import './ResetPassword.css';

export default function ResetPassword() {
  useDocumentTitle('Новый пароль');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!token) {
      setError('Ссылка недействительна. Запросите сброс пароля снова.');
      return;
    }

    if (password !== confirm) {
      setError('Пароли не совпадают.');
      return;
    }

    setSubmitting(true);
    try {
      await resetPasswordWithToken(token, password);
      setMessage('Пароль успешно изменён.');
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="resetPassword">
      <h1>Новый пароль</h1>
      {!token ? (
        <p className="hint">Откройте ссылку из письма или запросите сброс на странице входа.</p>
      ) : (
        <form className="resetForm" onSubmit={(event) => void handleSubmit(event)}>
          <label>
            Новый пароль
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={4}
              disabled={submitting}
            />
          </label>
          <label>
            Повторите пароль
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={4}
              disabled={submitting}
            />
          </label>
          <button type="submit" className="primaryButton" disabled={submitting}>
            {submitting ? 'Сохранение...' : 'Сохранить пароль'}
          </button>
        </form>
      )}
      {message ? <p className="resetSuccess">{message}</p> : null}
      {error ? <p className="errorMessage">{error}</p> : null}
      <Link className="primaryButton resetHomeLink" to="/">
        На главную
      </Link>
    </section>
  );
}
