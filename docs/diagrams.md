# Диаграммы проекта AI Code Coach

Файл содержит три диаграммы на основе текущей архитектуры проекта:

- ER диаграмма базы данных SQLite.
- Диаграмма развертывания клиентской и серверной частей.
- Функциональная диаграмма возможностей пользователей.

## ER Диаграмма

```plantuml
@startuml
title ER диаграмма AI Code Coach

hide circle
skinparam linetype ortho

entity "users" as users {
  * id : TEXT <<PK>>
  --
  username : TEXT <<UNIQUE>>
  password_hash : TEXT
  role : TEXT
  created_at : TEXT
}

entity "sessions" as sessions {
  * token : TEXT <<PK>>
  --
  user_id : TEXT <<FK>>
  created_at : TEXT
}

entity "tasks" as tasks {
  * id : TEXT <<PK>>
  --
  title : TEXT
  description : TEXT
  template : TEXT
  checker_json : TEXT
  category : TEXT
  difficulty : TEXT
  position : INTEGER
  created_at : TEXT
  updated_at : TEXT
}

entity "progress" as progress {
  * user_id : TEXT <<PK, FK>>
  * task_id : TEXT <<PK, FK>>
  --
  attempts : INTEGER
  solved : INTEGER
  updated_at : TEXT
}

users ||--o{ sessions : "создает сессии"
users ||--o{ progress : "имеет прогресс"
tasks ||--o{ progress : "отслеживается"

@enduml
```

### Пояснение к ER диаграмме

- `users` хранит аккаунты пользователей. Роль может быть `admin` или `student`.
- `sessions` хранит токены авторизации. Один пользователь может иметь несколько сессий.
- `tasks` хранит учебные задачи, шаблон кода и JSON-описание проверки.
- `progress` связывает пользователя и задачу. Составной ключ: `user_id + task_id`.
- При удалении пользователя или задачи связанные записи удаляются каскадно через внешние ключи.

## Диаграмма Развертывания

```plantuml
@startuml
title Диаграмма развертывания AI Code Coach

skinparam componentStyle rectangle
skinparam linetype ortho

node "Устройство пользователя" as userDevice {
  artifact "Браузер" as browser
  database "localStorage\n- auth token\n- OpenAI key" as localStorage
}

node "Frontend dev server" as frontend {
  component "Vite\nhttp://localhost:5173" as vite
  component "React SPA\nAI Code Coach" as reactApp
}

node "Node.js API server" as backend {
  component "server/server.js\nhttp://localhost:3001" as httpServer
  component "Auth API\n/login /register /me /logout" as authApi
  component "Tasks API\n/tasks" as tasksApi
  component "Progress API\n/progress" as progressApi
  component "Static files mode\n--serve-static" as staticServer
}

node "Локальное хранилище сервера" as storage {
  database "SQLite\n/data/app.sqlite" as sqlite
}

cloud "Внешний сервис" as external {
  component "OpenAI Chat Completions API" as openAi
}

browser --> vite : "открывает сайт"
vite --> reactApp : "отдает SPA"
reactApp --> localStorage : "читает/пишет"
reactApp --> httpServer : "/api/* через Vite proxy"

httpServer --> authApi
httpServer --> tasksApi
httpServer --> progressApi
httpServer --> staticServer

authApi --> sqlite
tasksApi --> sqlite
progressApi --> sqlite

reactApp --> openAi : "если задан API key"

@enduml
```

### Пояснение к развертыванию

- В режиме разработки `npm run dev` запускает два процесса:
  - Vite на `http://localhost:5173`.
  - Node API на `http://localhost:3001`.
- Vite проксирует запросы `/api/*` на сервер Node.js.
- В production-режиме `npm run build` собирает клиент в `dist`, а `npm run start` запускает API с флагом `--serve-static`.
- SQLite база лежит локально в `data/app.sqlite`.
- Токен авторизации и OpenAI key хранятся на клиенте в `localStorage`.
- ИИ-помощник обращается к OpenAI напрямую из браузера, если задан ключ. Если ключа нет или API недоступен, используется локальная система подсказок.

## Функциональная Диаграмма

```plantuml
@startuml
title Функциональная диаграмма AI Code Coach

left to right direction
skinparam packageStyle rectangle

actor "Гость" as Guest
actor "Студент" as Student
actor "Администратор" as Admin

rectangle "Публичные возможности" {
  usecase "Открыть главную страницу" as ViewLanding
  usecase "Открыть окно\nвхода / регистрации" as OpenAuth
  usecase "Прочитать\nпользовательское соглашение" as ReadTerms
}

rectangle "Авторизация" {
  usecase "Зарегистрироваться\nс согласием на условия" as Register
  usecase "Войти" as Login
  usecase "Выйти" as Logout
  usecase "Восстановить сессию\nпо токену" as RestoreSession
}

rectangle "Практика студента" {
  usecase "Просматривать задачи" as ViewTasks
  usecase "Фильтровать по категории\nи сложности" as FilterTasks
  usecase "Писать код\nв редакторе" as EditCode
  usecase "Запускать проверку\nрешения" as RunCode
  usecase "Видеть результат,\nошибки и console.log" as ViewResult
  usecase "Сохранять попытки\nи статус решения" as SaveProgress
  usecase "Смотреть статистику\nпрогресса" as ViewProgress
  usecase "Задавать вопросы\nИИ-помощнику" as AskAssistant
  usecase "Получать локальные\nподсказки без OpenAI key" as LocalHints
}

rectangle "Возможности администратора" {
  usecase "Открыть\nадмин-панель" as OpenAdmin
  usecase "Создать задачу" as CreateTask
  usecase "Редактировать задачу" as EditTask
  usecase "Удалить задачу" as DeleteTask
  usecase "Сбросить задачи\nк набору по умолчанию" as ResetTasks
}

Guest --> ViewLanding
Guest --> OpenAuth
Guest --> ReadTerms
Guest --> Register
Guest --> Login

Student --|> Guest
Admin --|> Student

Student --> RestoreSession
Student --> Logout
Student --> ViewTasks
Student --> FilterTasks
Student --> EditCode
Student --> RunCode
RunCode ..> ViewResult : <<include>>
RunCode ..> SaveProgress : <<include>>
Student --> ViewProgress
Student --> AskAssistant
AskAssistant ..> LocalHints : <<extend>>

Admin --> OpenAdmin
Admin --> CreateTask
Admin --> EditTask
Admin --> DeleteTask
Admin --> ResetTasks

Register ..> Student : "создает роль student"
Login ..> Student : "роль student"
Login ..> Admin : "роль admin"

@enduml
```

### Пояснение к функциональной диаграмме

- Гость может открыть главную страницу, прочитать соглашение и открыть форму входа/регистрации.
- Новый пользователь регистрируется как `student`.
- При регистрации пользователь должен отметить согласие с Пользовательским соглашением.
- Студент получает доступ к практике, запуску кода, сохранению прогресса и ИИ-помощнику.
- Администратор имеет все базовые возможности и доступ к управлению задачами.
- Верхняя вкладка «Админка» скрыта, но защищенный маршрут `/admin` остается доступным для администратора.
