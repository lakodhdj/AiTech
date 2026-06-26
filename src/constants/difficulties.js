export const DIFFICULTY_LEVELS = ['Лёгкая', 'Средняя', 'Сложная'];

export const DIFFICULTY_ORDER = {
  Лёгкая: 1,
  Средняя: 2,
  Сложная: 3,
};

export function difficultyClass(level) {
  if (level === 'Сложная') return 'hard';
  if (level === 'Средняя') return 'medium';
  return 'easy';
}
