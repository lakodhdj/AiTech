import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useAuth } from './AuthContext';
import { fetchNotifications } from '../services/notificationsApi';
import { markAnnouncementRead } from '../services/announcementsApi';

const STORAGE_KEY = 'aiCodeCoach.notifications.seen';
const NotificationContext = createContext();

function readSeenIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeSeenIds(ids) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set(ids)]));
}

function showBrowserNotification(item) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return;
  }
  try {
    new Notification(item.title, { body: item.body, tag: item.id });
  } catch {
    // ignore
  }
}

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const pendingAchievementsRef = useRef([]);

  const refresh = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }

    const seenIds = readSeenIds();
    const recentAchievementIds = pendingAchievementsRef.current;
    try {
      const data = await fetchNotifications({ seenIds, recentAchievementIds });
      const incoming = data.notifications || [];
      setItems(incoming);

      for (const notification of incoming) {
        if (!seenIds.includes(notification.id)) {
          showBrowserNotification(notification);
        }
      }
    } catch {
      setItems([]);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      void Notification.requestPermission();
    }

    void refresh();
    const interval = window.setInterval(() => void refresh(), 5 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [user, refresh]);

  const pushAchievements = useCallback(
    (achievements) => {
      if (!achievements?.length) {
        return;
      }
      pendingAchievementsRef.current = achievements.map((item) => item.id);
      void refresh().finally(() => {
        pendingAchievementsRef.current = [];
      });
    },
    [refresh],
  );

  const markSeen = useCallback((id) => {
    const seen = readSeenIds();
    if (!seen.includes(id)) {
      writeSeenIds([...seen, id]);
    }
    if (id.startsWith('announcement-')) {
      const annId = id.replace(/^announcement-/, '');
      void markAnnouncementRead(annId).catch(() => {});
    }
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const markAllSeen = useCallback(() => {
    const allIds = items.map((item) => item.id);
    writeSeenIds([...readSeenIds(), ...allIds]);
    setItems([]);
    setOpen(false);
  }, [items]);

  const unreadCount = items.length;

  return (
    <NotificationContext.Provider
      value={{
        items,
        unreadCount,
        open,
        setOpen,
        refresh,
        pushAchievements,
        markSeen,
        markAllSeen,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}
