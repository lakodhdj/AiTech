# SQLite в AI Code Coach

## Обзор

**SQLite** (`data/app.sqlite`) — единое хранилище на сервере: пользователи, задачи, прогресс, викторины, геймификация, админка.

**В браузере (localStorage):**
- токен сессии (`aiCodeCoach.auth`);
- черновики кода (дублируются на сервер в `code_drafts` при сохранении).

**Ключ ИИ** — только на сервере в `config/ai.config.json` (не в localStorage и не в `.env` на клиенте). Запросы к OpenAI идут через `POST /api/ai/chat`.

---

## Схема базы данных

База создаётся и мигрируется в `server/database.js` при старте.

### Основные таблицы

| Таблица | Назначение |
|--------|------------|
| `users` | Логин, хэш пароля, роль, профиль, `is_blocked` |
| `sessions` | Bearer-токены |
| `tasks` | Задания: шаблон, checker, язык, теория, подсказки |
| `progress` | Попытки и решённые задачи по пользователю |
| `user_stats` | Серии, настройка анонимности в лидерборде |
| `user_achievements` | Полученные достижения |
| `task_hint_unlocks` | Открытые уровни подсказок по задаче |
| `task_ai_usage` | Факт использования ИИ на задаче (для достижений) |
| `code_drafts` | Черновики кода на сервере |
| `password_reset_tokens` | Сброс пароля по email-токену |
| `app_config` | Служебные настройки (код восстановления админа) |
| `quizzes` | Викторины (вопросы в JSON) |
| `quiz_results` | Результаты прохождения |
| `groups` / `user_groups` | Группы студентов |
| `announcements` / `announcement_reads` | Объявления и прочтения |

### Поля `users` (миграции)

- `display_name`, `email`, `avatar`, `preferred_language`
- `is_blocked` — заблокированный студент не входит (403)

### Поля `tasks` (миграции)

- `language` — `javascript` \| `python` \| `csharp` \| `cpp`
- `theory_html` — теория к задаче
- `hints_json` — массив подсказок (3 уровня)

### Поля `progress` (миграции)

- `solved_at`, `solve_duration_ms`

При старте сервера вызывается `syncDefaultTasksCatalog()` — каталог из `server/defaultTasks.js` (20 задач). Викторины синхронизируются из `server/defaultQuizzes.js`.

**Учётная запись по умолчанию:** `admin` / `admin123` (создаётся при первом запуске, если нет пользователей).

---

## API (префикс `/api`)

Сервер слушает **127.0.0.1:3001**. В dev Vite проксирует `/api` → `http://127.0.0.1:3001`.

### Служебные
- `GET /api/health` — проверка и путь к БД

### Аутентификация
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`

### Профиль
- `GET /api/profile`
- `PATCH /api/profile`

### Черновики
- `GET /api/drafts/:taskId`
- `PUT /api/drafts/:taskId`

### Задачи
- `GET /api/tasks`
- `POST /api/tasks` (admin)
- `PUT /api/tasks/:id` (admin)
- `DELETE /api/tasks/:id` (admin)
- `POST /api/tasks/reset` (admin)
- `GET /api/tasks/:id/hints`
- `POST /api/tasks/:id/hints` — открыть уровень подсказки
- `POST /api/tasks/:id/run` — проверка решения на сервере

### Прогресс
- `GET /api/progress/stats`
- `POST /api/progress`
- `GET /api/progress/export?format=csv|html`

### Песочница
- `GET /api/sandbox/templates`
- `POST /api/sandbox/run`

### Викторины
- `GET /api/quizzes`
- `GET /api/quizzes/:id`
- `POST /api/quizzes/:id/submit`
- `GET /api/quizzes/stats`

### Геймификация
- `GET /api/gamification/me`
- `PATCH /api/gamification/settings`
- `GET /api/leaderboard`
- `POST /api/ai-usage` — учёт использования ИИ по задаче

### ИИ
- `POST /api/ai/chat` — чат-помощник (ключ из `config/ai.config.json`)

### Уведомления и объявления
- `GET /api/notifications`
- `POST /api/announcements/:id/read`

### Админка (`role: admin`)
- `GET /api/admin/dashboard`
- `GET|POST /api/admin/tasks` (расширенный список)
- `GET|PATCH /api/admin/students`, `GET|PATCH /api/admin/students/:id`
- `DELETE /api/admin/students/:id/achievements/:achievementId`
- `GET|POST /api/admin/groups`, `PATCH|DELETE /api/admin/groups/:id`
- `GET|POST /api/admin/announcements`, `PATCH|DELETE /api/admin/announcements/:id`
- `GET|POST /api/admin/quizzes`, `PUT|DELETE /api/admin/quizzes/:id`, `POST /api/admin/quizzes/reset`
- `GET /api/admin/achievements`
- `GET|POST /api/admin/recovery-code/regenerate`

---

## ИИ и конфиг

Файл `config/ai.config.json` (шаблон: `config/ai.config.example.json`):

```json
{
  "openaiApiKey": "sk-...",
  "model": "gpt-5.4-mini",
  "baseUrl": "https://api.openai.com",
  "proxy": ""
}
```

- `proxy` — HTTP-прокси VPN (например `http://127.0.0.1:1080`), если OpenAI недоступен из региона.
- После изменения конфига перезапустите сервер.

---

## Запуск

### Разработка (клиент + API)

```bash
npm install
npm run dev
```

- Интерфейс: **http://127.0.0.1:5173** (предпочтительно с VPN, а не `localhost`)
- API: **http://127.0.0.1:3001**

Отдельно: `npm run dev:client` / `npm run dev:server`.

### Production

```bash
npm run build
npm start
```

Один процесс на порту 3001 раздаёт API и статику из `dist` (флаг `--serve-static`).

---

## Расположение БД

**Путь:** `./data/app.sqlite`  
Создаётся автоматически при первом запуске `server/server.js`.

---

## Безопасность

- Пароли: `scryptSync` + соль
- Сессии: случайный токен, заголовок `Authorization: Bearer …`
- SQL: prepared statements (`node:sqlite`)
- API-ключ ИИ не передаётся в браузер
- Заблокированные пользователи: отказ при входе и инвалидация сессии

---

## Миграция со старых версий

Данные из localStorage (задачи, прогресс) **не** импортируются автоматически — только токен авторизации в браузере. Задачи и викторины подтягиваются с сервера из SQLite и каталогов по умолчанию.
