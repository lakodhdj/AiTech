function yesterdayIso() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function buildNotifications(profile, options = {}) {
  const { seenIds = [], recentAchievementIds = [] } = options;
  const notifications = [];
  const today = todayIso();

  if (profile.dayStreak > 0 && profile.lastSolveDate === yesterdayIso()) {
    const id = 'streak-at-risk';
    if (!seenIds.includes(id)) {
      notifications.push({
        id,
        type: 'warning',
        title: 'Серия под угрозой',
        body: `У вас серия ${profile.dayStreak} дн. — решите хотя бы одну задачу сегодня, чтобы не потерять её.`,
        href: '/student',
      });
    }
  }

  for (const achievementId of recentAchievementIds) {
    const id = `achievement-${achievementId}`;
    if (seenIds.includes(id)) {
      continue;
    }
    const def = profile.achievements?.find((item) => item.id === achievementId);
    if (def) {
      notifications.push({
        id,
        type: 'success',
        title: 'Новое достижение',
        body: `${def.icon} ${def.title} — ${def.description}`,
        href: '/progress',
      });
    }
  }

  if (
    profile.dayStreak >= 3 &&
    profile.lastSolveDate === today &&
    !seenIds.includes('streak-celebration')
  ) {
    notifications.push({
      id: 'streak-celebration',
      type: 'info',
      title: 'Отличная серия',
      body: `Вы практикуетесь ${profile.dayStreak} дней подряд. Так держать!`,
      href: '/progress',
    });
  }

  return notifications;
}
