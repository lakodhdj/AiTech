export const ACHIEVEMENTS = [
  {
    id: 'three_languages',
    title: 'Полиглот кода',
    description: 'Решили задачи на трёх разных языках.',
    icon: '🌐',
  },
  {
    id: 'ten_streak',
    title: 'Десять подряд',
    description: 'Десять успешных проверок кода подряд.',
    icon: '🔥',
  },
  {
    id: 'no_ai',
    title: 'Без ИИ',
    description: 'Решили задачу, не используя ИИ-помощника.',
    icon: '🧠',
  },
  {
    id: 'week_streak',
    title: 'Неделя практики',
    description: 'Семь дней подряд с решённой задачей.',
    icon: '📅',
  },
  {
    id: 'all_tasks',
    title: 'Мастер тренажёра',
    description: 'Решили все задания каталога.',
    icon: '🏆',
  },
];

export function getAchievementDefinition(id) {
  return ACHIEVEMENTS.find((item) => item.id === id) || null;
}
