import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Auth from './Auth';
import './UserMenu.css';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const [showAuth, setShowAuth] = useState(false);

  if (!user) {
    return (
      <>
        <button type="button" className="userButton" onClick={() => setShowAuth(true)}>
          Войти
        </button>
        {showAuth && <Auth onClose={() => setShowAuth(false)} />}
      </>
    );
  }

  return (
    <div className="userMenu">
      <div className="userInfo">
        <span className="userAvatar" aria-hidden="true">
          {user.avatar || '🧑‍💻'}
        </span>
        <div>
          <span className="userName">{user.displayName || user.username}</span>
          <span className="userRole">{user.role === 'admin' ? 'Админ' : 'Студент'}</span>
        </div>
      </div>
      <div className="userActions">
        {user.role === 'admin' ? (
          <Link className="secondaryButton userProfileLink" to="/admin">
            Админка
          </Link>
        ) : null}
        <Link className="secondaryButton userProfileLink" to="/profile">
          Профиль
        </Link>
        <button className="secondaryButton" type="button" onClick={() => void logout()}>
          Выйти
        </button>
      </div>
    </div>
  );
}
