import { useEffect, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useAuth } from '../contexts/AuthContext';
import { LANGUAGE_LABELS, LANGUAGE_ORDER } from '../constants/languages';
import { updateProfile } from '../services/profileService';
import './Profile.css';

const AVATAR_OPTIONS = ['🧑‍💻', '👩‍💻', '🦊', '🐱', '🚀', '⭐', '🎯', '📚', '🌿', '🔥'];

export default function Profile() {
  useDocumentTitle('Профиль');
  const { user, refreshUser } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('🧑‍💻');
  const [preferredLanguage, setPreferredLanguage] = useState('javascript');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }
    setDisplayName(user.displayName || user.username);
    setEmail(user.email || '');
    setAvatar(user.avatar || '🧑‍💻');
    setPreferredLanguage(user.preferredLanguage || 'javascript');
  }, [user]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await updateProfile({
        displayName,
        email,
        avatar,
        preferredLanguage,
      });
      await refreshUser();
      setMessage('Профиль сохранён.');
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <section className="profilePage">
      {user.role === 'admin' ? (
        <p className="profileAdminNote">
          Вы администратор. <a href="/admin">Открыть панель управления</a> — задачи, викторины, студенты,
          группы и объявления.
        </p>
      ) : null}
      <header className="profileHeader">
        <span className="profileAvatarPreview" aria-hidden="true">
          {avatar}
        </span>
        <div>
          <h1>Профиль</h1>
          <p>@{user.username}</p>
        </div>
      </header>

      <form className="profileForm" onSubmit={(event) => void handleSubmit(event)}>
        <label>
          Отображаемое имя
          <input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={80}
            disabled={saving}
          />
        </label>

        <label>
          Email (для восстановления пароля)
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            disabled={saving}
          />
        </label>

        <fieldset className="avatarFieldset">
          <legend>Аватар</legend>
          <div className="avatarGrid">
            {AVATAR_OPTIONS.map((item) => (
              <button
                key={item}
                type="button"
                className={`avatarOption ${avatar === item ? 'active' : ''}`}
                onClick={() => setAvatar(item)}
                aria-label={`Аватар ${item}`}
                aria-pressed={avatar === item}
              >
                {item}
              </button>
            ))}
          </div>
        </fieldset>

        <label>
          Язык по умолчанию в практике
          <select
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            disabled={saving}
          >
            {LANGUAGE_ORDER.map((lang) => (
              <option key={lang} value={lang}>
                {LANGUAGE_LABELS[lang]}
              </option>
            ))}
          </select>
        </label>

        {message ? <p className="profileMessage">{message}</p> : null}
        {error ? <p className="errorMessage">{error}</p> : null}

        <button type="submit" className="primaryButton" disabled={saving}>
          {saving ? 'Сохранение...' : 'Сохранить'}
        </button>
      </form>
    </section>
  );
}
