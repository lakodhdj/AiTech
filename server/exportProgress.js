export function buildCsv(exportData) {
  const lines = [
    'AI Code Coach — экспорт прогресса',
    `Пользователь: ${exportData.username}`,
    `Дата: ${exportData.exportedAt}`,
    `Решено задач: ${exportData.gamification?.solvedTasks ?? ''}`,
    `Серия дней: ${exportData.gamification?.dayStreak ?? ''}`,
    '',
    'Задача;Язык;Категория;Сложность;Попытки;Решена;Дата решения;Время (сек)',
  ];

  for (const row of exportData.rows) {
    const secs = row.solveDurationMs ? Math.round(row.solveDurationMs / 1000) : '';
    lines.push(
      [
        row.title,
        row.language,
        row.category,
        row.difficulty,
        row.attempts,
        row.solved ? 'да' : 'нет',
        row.solvedAt,
        secs,
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(';'),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildPrintableHtml(exportData) {
  const rows = exportData.rows
    .map(
      (row) => `
    <tr>
      <td>${escapeHtml(row.title)}</td>
      <td>${escapeHtml(row.language)}</td>
      <td>${row.attempts}</td>
      <td>${row.solved ? '✓' : '—'}</td>
      <td>${escapeHtml(row.solvedAt || '—')}</td>
    </tr>`,
    )
    .join('');

  const badges = (exportData.gamification?.earnedAchievements || [])
    .map((a) => `<span class="badge">${a.icon} ${escapeHtml(a.title)}</span>`)
    .join(' ');

  return `<!DOCTYPE html>
<html lang="ru">
<head>
  <meta charset="utf-8" />
  <title>Прогресс — ${escapeHtml(exportData.username)}</title>
  <style>
    body { font-family: system-ui, sans-serif; padding: 24px; color: #14532d; }
    h1 { font-size: 22px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    th, td { border: 1px solid #bbf7d0; padding: 8px; text-align: left; }
    th { background: #dcfce7; }
    .badge { display: inline-block; margin: 4px; padding: 4px 10px; background: #ecfdf5; border-radius: 4px; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>AI Code Coach — отчёт о прогрессе</h1>
  <p><strong>Ученик:</strong> ${escapeHtml(exportData.username)}</p>
  <p><strong>Дата:</strong> ${escapeHtml(exportData.exportedAt)}</p>
  <p><strong>Решено:</strong> ${exportData.gamification?.solvedTasks ?? 0} · <strong>Серия дней:</strong> ${exportData.gamification?.dayStreak ?? 0}</p>
  ${badges ? `<p><strong>Достижения:</strong> ${badges}</p>` : ''}
  <table>
    <thead>
      <tr><th>Задача</th><th>Язык</th><th>Попытки</th><th>Решена</th><th>Дата</th></tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <script>window.onload = () => window.print();</script>
</body>
</html>`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
