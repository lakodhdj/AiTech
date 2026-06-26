/** Теория и подсказки (3 уровня) для заданий по id */
export const TASK_LEARNING = {
  'js-hello': {
    theory:
      '<p><strong>Функции в JavaScript</strong> объявляют через <code>function имя() { ... }</code>. Чтобы вернуть значение, используйте <code>return</code>. Строки пишут в кавычках: <code>"Hello, JavaScript!"</code>.</p>',
    hints: [
      'Нужна функция без параметров, которая что-то возвращает.',
      'Используйте <code>return</code> и строку в двойных кавычках.',
      'Подставьте в переменную <code>greeting</code> текст <code>"Hello, JavaScript!"</code> и верните её.',
    ],
  },
  'js-sum': {
    theory:
      '<p><strong>Цикл for</strong> перебирает элементы массива: <code>for (let i = 0; i &lt; arr.length; i++)</code>. Сумму накапливают в переменной: <code>sum += arr[i]</code>.</p>',
    hints: [
      'Пройдите по всем элементам массива <code>numbers</code>.',
      'В цикле прибавляйте каждый элемент к <code>sum</code>.',
      'Строка <code>sum += numbers[i]</code> внутри цикла даст правильную сумму.',
    ],
  },
  'js-reverse': {
    theory:
      '<p>Строка в JS — набор символов. К символу по индексу обращаются как <code>text[i]</code>. Индексы с конца: <code>text.length - 1</code>, затем уменьшайте <code>i</code>.</p>',
    hints: [
      'Создайте пустую строку <code>reversed</code> и идите от конца строки к началу.',
      'Цикл: <code>for (let i = text.length - 1; i &gt;= 0; i--)</code>.',
      'Добавляйте символ: <code>reversed += text[i]</code>.',
    ],
  },
  'py-hello': {
    theory:
      '<p>В Python функции объявляют <code>def solve():</code>. Возврат — <code>return</code>. Строки в кавычках: <code>"Hello, Python!"</code>.</p>',
    hints: [
      'Функция без аргументов должна вернуть строку.',
      'Присвойте строку переменной <code>greeting</code>.',
      'Верните <code>"Hello, Python!"</code>.',
    ],
  },
  'py-sum': {
    theory:
      '<p>Цикл <code>for n in numbers:</code> перебирает список. Сумму копят в <code>total</code>: <code>total += n</code>.</p>',
    hints: [
      'Инициализируйте <code>total = 0</code>.',
      'В цикле добавляйте каждый элемент к <code>total</code>.',
      'Верните <code>total</code> после цикла.',
    ],
  },
  'py-reverse': {
    theory:
      '<p>Срез <code>text[::-1]</code> разворачивает строку. Можно и циклом: <code>for ch in reversed(text)</code> или с конца по индексу.</p>',
    hints: [
      'Пустая строка <code>reversed_text</code>, затем дописывайте символы.',
      'Вариант: <code>return text[::-1]</code>.',
      'Или цикл по <code>reversed(text)</code> с конкатенацией.',
    ],
  },
  'cs-hello': {
    theory:
      '<p>В C# статический метод: <code>public static string Solve()</code> в классе <code>Solution</code>. Возврат типа <code>string</code>.</p>',
    hints: [
      'Метод без параметров в классе <code>Solution</code>.',
      'Тип возврата — <code>string</code>.',
      'Верните <code>"Hello, C#!"</code>.',
    ],
  },
  'cs-sum': {
    theory:
      '<p><code>foreach (int n in numbers)</code> обходит массив. Сумма в <code>int sum</code>, прибавление <code>sum += n</code>.</p>',
    hints: [
      'Переменная <code>sum = 0</code> перед циклом.',
      'В <code>foreach</code> прибавляйте <code>n</code> к <code>sum</code>.',
      'Верните <code>sum</code>.',
    ],
  },
  'cs-multiply': {
    theory:
      '<p>Два параметра метода: <code>Solve(int a, int b)</code>. Произведение — оператор <code>*</code>.</p>',
    hints: [
      'Метод принимает <code>a</code> и <code>b</code>.',
      'Результат — <code>a * b</code>.',
      'Замените <code>0</code> на <code>return a * b;</code>.',
    ],
  },
  'cpp-hello': {
    theory:
      '<p>В C++ для строк подключите <code>#include &lt;string&gt;</code>. Функция <code>std::string solve()</code> возвращает строку.</p>',
    hints: [
      'Тип возврата <code>std::string</code>.',
      'Переменная <code>std::string greeting</code>.',
      'Присвойте <code>"Hello, C++!"</code> и верните.',
    ],
  },
  'cpp-sum': {
    theory:
      '<p><code>#include &lt;vector&gt;</code> для вектора. Цикл <code>for (int n : numbers)</code> — range-based for.</p>',
    hints: [
      'Сумма в <code>int sum = 0</code>.',
      'В цикле <code>sum += n</code>.',
      'Верните <code>sum</code>.',
    ],
  },
  'cpp-double': {
    theory:
      '<p>Удвоение числа: <code>n * 2</code>. Функция принимает <code>int n</code> и возвращает <code>int</code>.</p>',
    hints: [
      'Параметр — одно целое число.',
      'Нужно вернуть удвоенное значение.',
      'Используйте <code>return n * 2;</code>.',
    ],
  },
};

export function enrichTask(task) {
  const extra = TASK_LEARNING[task.id] || { theory: '', hints: [] };
  return {
    ...task,
    theory: task.theory ?? extra.theory,
    hints: task.hints ?? extra.hints,
  };
}
