import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Auth from '../components/Auth';
import './ProtectedRoute.css';

export default function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, loading } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (loading) {
    return (
      <div className="loading">
        <p>Загрузка...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="protectedRoute">
        <div className="authPrompt">
          <h2>Требуется авторизация</h2>
          <p>Войдите в систему, чтобы получить доступ к этому разделу.</p>
          <button type="button" className="primaryButton" onClick={() => setShowAuth(true)}>
            Войти / Зарегистрироваться
          </button>
        </div>
        {showAuth && <Auth onClose={() => setShowAuth(false)} />}
      </div>
    );
  }

  if (requireAdmin && user.role !== 'admin') {
    return (
      <div className="protectedRoute">
        <div className="authPrompt">
          <h2>Доступ запрещён</h2>
          <p>У вас нет прав для доступа к этому разделу.</p>
          <Link className="primaryButton" to="/">
            На главную
          </Link>
        </div>
      </div>
    );
  }

  return children;
}
