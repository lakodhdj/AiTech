// Локальная база подсказок и ответов для ИИ-помощника
// Используется, когда OpenAI API недоступен

const HINTS = {
  general: [
    'Начните с простого примера и постепенно усложняйте решение.',
    'Проверьте, что вы используете правильный синтаксис JavaScript.',
    'Убедитесь, что все переменные объявлены и инициализированы.',
    'Используйте console.log() для отладки и проверки значений.',
    'Прочитайте сообщение об ошибке внимательно — оно часто указывает на проблему.',
  ],
  function: [
    'Функция должна иметь правильное имя и параметры.',
    'Убедитесь, что функция возвращает нужный тип данных.',
    'Проверьте область видимости переменных внутри функции.',
    'На JavaScript все параметры функции опциональны, если не проверять их.',
  ],
  array: [
    'Используйте методы массива: map(), filter(), reduce() для трансформации.',
    'Помните, что индексация массивов начинается с нуля.',
    'spread оператор (...) помогает работать с элементами массива.',
    'forEach() и for..of хороши для итерации по массиву.',
  ],
  string: [
    'Используйте методы строк: slice(), substring(), split(), join().',
    'Шаблонные строки (backticks) удобнее для вставки переменных.',
    'toUpperCase() и toLowerCase() меняют регистр.',
    'indexOf() и includes() помогают найти подстроку.',
  ],
  loop: [
    'for с условием, while, do..while или for..of для разных случаев.',
    'Убедитесь, что цикл имеет корректное условие выхода.',
    'Внимательно проверьте инициализацию и инкремент переменной цикла.',
  ],
};

const KEYWORDS = {
  function: ['function', 'solve', 'return'],
  array: ['array', 'sum', 'numbers', 'map', 'filter', 'reduce'],
  string: ['string', 'text', 'reverse', 'replace', 'toUpperCase'],
  loop: ['loop', 'for', 'while', 'iterate'],
};

export function getLocalAssistantHint(taskTitle, userQuestion) {
  // Определяем тип задачи по названию
  let category = 'general';
  
  const title = taskTitle.toLowerCase();
  if (title.includes('array') || title.includes('sum') || title.includes('numbers')) {
    category = 'array';
  } else if (title.includes('string') || title.includes('reverse') || title.includes('text')) {
    category = 'string';
  } else if (title.includes('function') || title.includes('solve')) {
    category = 'function';
  } else if (title.includes('loop') || title.includes('iterate')) {
    category = 'loop';
  }

  // Если в вопросе упоминается конкретная тема, используем её
  const question = userQuestion.toLowerCase();
  for (const [key, keywords] of Object.entries(KEYWORDS)) {
    if (keywords.some(kw => question.includes(kw))) {
      category = key;
      break;
    }
  }

  // Получаем рандомный совет из категории
  const hints = HINTS[category] || HINTS.general;
  const randomHint = hints[Math.floor(Math.random() * hints.length)];

  return {
    answer: `💡 Подсказка: ${randomHint}\n\nЕсли нужна детальная помощь, свяжитесь с администратором или попробуйте описать проблему подробнее.`,
    source: 'local',
    isLocalFallback: true,
  };
}
