import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import ForgotPassword from './ForgotPassword';
import './Auth.css';

export default function Auth({ onClose }) {
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [showForgot, setShowForgot] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const usernameRef = useRef(null);
  const modalRef = useRef(null);

  const submitLabel = submitting
    ? 'Загрузка...'
    : isLogin
      ? 'Войти'
      : 'Зарегистрироваться';

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  const handleModalKeyDown = (event) => {
    if (event.key !== 'Tab') {
      return;
    }
    const root = modalRef.current;
    if (!root) {
      return;
    }
    const nodes = root.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
    );
    const list = Array.from(nodes).filter((el) => !el.hasAttribute('disabled'));
    if (!list.length) {
      return;
    }
    const first = list[0];
    const last = list[list.length - 1];
    if (event.shiftKey) {
      if (document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    } else if (document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!username.trim() || !password.trim()) {
      setError('Заполните все поля');
      return;
    }

    if (!isLogin && !acceptedTerms) {
      setError('Необходимо принять условия Пользовательского соглашения');
      return;
    }

    setSubmitting(true);

    const result = isLogin
      ? await login(username, password)
      : await register(username, password);

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    onClose();
  };

  const modal = (
    <div className="authOverlay" onClick={onClose} role="presentation">
      <div
        className="authModal"
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-dialog-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleModalKeyDown}
      >
        <button type="button" className="closeButton" onClick={onClose} aria-label="Закрыть">
          ×
        </button>

        <h2 id="auth-dialog-title">
          {showForgot ? 'Восстановление пароля' : isLogin ? 'Вход' : 'Регистрация'}
        </h2>

        {showForgot ? (
          <ForgotPassword onBack={() => setShowForgot(false)} />
        ) : (
        <form onSubmit={handleSubmit} className="authForm">
          <label>
            Имя пользователя
            <input
              ref={usernameRef}
              type="text"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Введите имя пользователя"
              required
              disabled={submitting}
              autoComplete="username"
            />
          </label>

          <label>
            Пароль
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Введите пароль"
              required
              disabled={submitting}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
            />
          </label>

          {!isLogin ? (
            <label className="authCheckboxRow">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                disabled={submitting}
              />
              <span className="authCheckboxText">
                Я согласен с условиями{' '}
                <Link to="/terms" target="_blank" rel="noopener noreferrer" className="authTermsLink">
                  Пользовательского соглашения
                </Link>
              </span>
            </label>
          ) : null}

          {error && <p className="errorMessage">{error}</p>}

          <button type="submit" className="primaryButton" disabled={submitting}>
            {submitLabel}
          </button>

          {isLogin ? (
            <button
              type="button"
              className="linkButton authForgotLink"
              onClick={() => {
                setShowForgot(true);
                setError('');
              }}
              disabled={submitting}
            >
              Забыли пароль?
            </button>
          ) : null}
        </form>
        )}

        {!showForgot ? (
        <p className="authSwitch">
          {isLogin ? 'Нет аккаунта?' : 'Уже есть аккаунт?'}{' '}
          <button
            type="button"
            className="linkButton"
            onClick={() => {
              setIsLogin(!isLogin);
              setAcceptedTerms(false);
              setError('');
            }}
            disabled={submitting}
          >
            {isLogin ? 'Регистрация' : 'Вход'}
          </button>
        </p>
        ) : null}

        {!showForgot && isLogin && (
          <details className="adminHint">
            <summary>Подсказка для админа</summary>
            <p>
              Логин: <code>admin</code>
            </p>
            <p>
              Пароль: <code>admin123</code>
            </p>
          </details>
        )}
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
