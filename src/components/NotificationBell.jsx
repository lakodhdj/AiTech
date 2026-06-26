import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import './NotificationBell.css';

export default function NotificationBell() {
  const { user } = useAuth();
  const { items, unreadCount, open, setOpen, markSeen, markAllSeen } = useNotifications();

  if (!user) {
    return null;
  }

  return (
    <div className="notificationBellWrap">
      <button
        type="button"
        className="notificationBell"
        onClick={() => setOpen((value) => !value)}
        aria-label={`Уведомления${unreadCount ? `, ${unreadCount} новых` : ''}`}
        aria-expanded={open}
      >
        🔔
        {unreadCount > 0 ? <span className="notificationBadge">{unreadCount}</span> : null}
      </button>

      {open ? (
        <div className="notificationPanel" role="dialog" aria-label="Уведомления">
          <div className="notificationPanelHeader">
            <strong>Уведомления</strong>
            {items.length > 0 ? (
              <button type="button" className="linkButton" onClick={markAllSeen}>
                Прочитать все
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="hint">Нет новых уведомлений</p>
          ) : (
            <ul className="notificationList">
              {items.map((item) => (
                <li key={item.id} className={`notificationItem ${item.type}`}>
                  <div className="notificationItemBody">
                    <strong>{item.title}</strong>
                    <p>{item.body}</p>
                    {item.href ? (
                      <Link to={item.href} onClick={() => markSeen(item.id)}>
                        Перейти
                      </Link>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className="notificationDismiss"
                    aria-label="Скрыть"
                    onClick={() => markSeen(item.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
