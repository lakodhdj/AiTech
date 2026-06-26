/** Каталог викторин по теории */
export const DEFAULT_QUIZZES = [
  {
    id: 'quiz-basics',
    title: 'Основы программирования',
    description: 'Переменные, типы данных, условия и циклы.',
    language: '',
    category: 'Общее',
    questions: [
      {
        id: 'q1',
        text: 'Что хранит переменная в программе?',
        type: 'single',
        options: [
          { id: 'a', text: 'Значение (данные)' },
          { id: 'b', text: 'Только имя файла' },
          { id: 'c', text: 'Только комментарий' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q2',
        text: 'Какие конструкции относятся к ветвлению?',
        type: 'multiple',
        options: [
          { id: 'a', text: 'if / else' },
          { id: 'b', text: 'for' },
          { id: 'c', text: 'switch' },
          { id: 'd', text: 'while' },
        ],
        correctIds: ['a', 'c'],
      },
      {
        id: 'q3',
        text: 'Зачем нужны циклы?',
        type: 'single',
        options: [
          { id: 'a', text: 'Повторять действия много раз' },
          { id: 'b', text: 'Удалять операционную систему' },
          { id: 'c', text: 'Менять язык интерфейса' },
        ],
        correctIds: ['a'],
      },
    ],
  },
  {
    id: 'quiz-javascript',
    title: 'JavaScript: теория',
    description: 'Функции, массивы и строки в JS.',
    language: 'javascript',
    category: 'JavaScript',
    questions: [
      {
        id: 'q1',
        text: 'Как объявить функцию в JavaScript?',
        type: 'single',
        options: [
          { id: 'a', text: 'function solve() { }' },
          { id: 'b', text: 'func solve() { }' },
          { id: 'c', text: 'def solve():' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q2',
        text: 'Что вернёт typeof [] в JavaScript?',
        type: 'single',
        options: [
          { id: 'a', text: '"object"' },
          { id: 'b', text: '"array"' },
          { id: 'c', text: '"list"' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q3',
        text: 'Какие методы работают с массивами?',
        type: 'multiple',
        options: [
          { id: 'a', text: 'push' },
          { id: 'b', text: 'pop' },
          { id: 'c', text: 'split' },
          { id: 'd', text: 'map' },
        ],
        correctIds: ['a', 'b', 'd'],
      },
    ],
  },
  {
    id: 'quiz-python',
    title: 'Python: теория',
    description: 'Синтаксис, отступы и базовые типы.',
    language: 'python',
    category: 'Python',
    questions: [
      {
        id: 'q1',
        text: 'Чем задаётся блок кода в Python?',
        type: 'single',
        options: [
          { id: 'a', text: 'Отступами (пробелами)' },
          { id: 'b', text: 'Фигурными скобками { }' },
          { id: 'c', text: 'Точкой с запятой' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q2',
        text: 'Какие типы встречаются в Python?',
        type: 'multiple',
        options: [
          { id: 'a', text: 'int' },
          { id: 'b', text: 'str' },
          { id: 'c', text: 'list' },
          { id: 'd', text: 'char' },
        ],
        correctIds: ['a', 'b', 'c'],
      },
    ],
  },
  {
    id: 'quiz-csharp',
    title: 'C#: теория',
    description: 'Классы, методы и типизация.',
    language: 'csharp',
    category: 'C#',
    questions: [
      {
        id: 'q1',
        text: 'Где обычно размещают метод Solve в наших заданиях?',
        type: 'single',
        options: [
          { id: 'a', text: 'В статическом классе Solution' },
          { id: 'b', text: 'В файле index.html' },
          { id: 'c', text: 'В CSS' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q2',
        text: 'Что означает static у метода?',
        type: 'single',
        options: [
          { id: 'a', text: 'Вызывается без создания объекта класса' },
          { id: 'b', text: 'Метод нельзя вызвать' },
          { id: 'c', text: 'Метод только для строк' },
        ],
        correctIds: ['a'],
      },
    ],
  },
  {
    id: 'quiz-cpp',
    title: 'C++: теория',
    description: 'Типы, функции и стандартная библиотека.',
    language: 'cpp',
    category: 'C++',
    questions: [
      {
        id: 'q1',
        text: 'Какой заголовок нужен для std::string?',
        type: 'single',
        options: [
          { id: 'a', text: '#include <string>' },
          { id: 'b', text: '#include <string.h>' },
          { id: 'c', text: 'using string;' },
        ],
        correctIds: ['a'],
      },
      {
        id: 'q2',
        text: 'Что такое std::vector?',
        type: 'single',
        options: [
          { id: 'a', text: 'Динамический массив' },
          { id: 'b', text: 'Только строка' },
          { id: 'c', text: 'Комментарий' },
        ],
        correctIds: ['a'],
      },
    ],
  },
];
