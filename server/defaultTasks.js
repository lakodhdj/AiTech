/** 5 заданий на каждый язык: JavaScript, Python, C#, C++ (уровни: Лёгкая, Средняя, Сложная) */
export const DEFAULT_TASKS = [
  // —— JavaScript ——
  {
    id: 'js-hello',
    title: 'Привет, JavaScript!',
    language: 'javascript',
    description:
      'Напишите функцию <code>solve()</code>, которая возвращает строку <strong>"Hello, JavaScript!"</strong>.',
    template: `// Заготовка JavaScript
function solve() {
  const greeting = ""; // укажите "Hello, JavaScript!"
  return greeting;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [],
      expected: 'Hello, JavaScript!',
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'js-sum',
    title: 'Сумма массива (JS)',
    language: 'javascript',
    description:
      'Функция <code>solve(numbers)</code> возвращает сумму всех чисел в массиве.',
    template: `function solve(numbers) {
  let sum = 0;
  for (let i = 0; i < numbers.length; i++) {
    sum += numbers[i]; // уже готово: суммируем элементы
  }
  return sum;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[1, 2, 3, 4]],
      expected: 10,
    },
    category: 'Массивы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'js-reverse',
    title: 'Разворот строки (JS)',
    language: 'javascript',
    description:
      'Функция <code>solve(text)</code> возвращает строку <code>text</code> в обратном порядке.',
    template: `function solve(text) {
  let reversed = "";
  // пройдите text с конца и дописывайте символы в reversed
  return reversed;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: ['code'],
      expected: 'edoc',
    },
    category: 'Строки',
    difficulty: 'Средняя',
  },
  {
    id: 'js-max',
    title: 'Максимум в массиве (JS)',
    language: 'javascript',
    description:
      'Функция <code>solve(numbers)</code> возвращает наибольший элемент непустого массива чисел.',
    template: `function solve(numbers) {
  let max = numbers[0];
  for (let i = 1; i < numbers.length; i++) {
    if (numbers[i] > max) {
      max = numbers[i];
    }
  }
  return max;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[3, 9, 2, 7]],
      expected: 9,
    },
    category: 'Массивы',
    difficulty: 'Сложная',
  },
  {
    id: 'js-even',
    title: 'Чётные числа (JS)',
    language: 'javascript',
    description:
      'Функция <code>solve(numbers)</code> возвращает массив только чётных чисел из входного массива.',
    template: `function solve(numbers) {
  const result = [];
  // добавьте в result каждое чётное число (n % 2 === 0)
  return result;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[1, 2, 3, 4, 5, 6]],
      expected: [2, 4, 6],
    },
    category: 'Массивы',
    difficulty: 'Средняя',
  },

  // —— Python ——
  {
    id: 'py-hello',
    title: 'Привет, Python!',
    language: 'python',
    description:
      'Напишите функцию <code>solve()</code>, которая возвращает строку <strong>"Hello, Python!"</strong>.',
    template: `# Заготовка Python
def solve():
    greeting = ""  # укажите "Hello, Python!"
    return greeting
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [],
      expected: 'Hello, Python!',
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'py-sum',
    title: 'Сумма списка (Python)',
    language: 'python',
    description:
      'Функция <code>solve(numbers)</code> возвращает сумму элементов списка.',
    template: `def solve(numbers):
    total = 0
    for n in numbers:
        total += n
    return total
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[1, 2, 3, 4]],
      expected: 10,
    },
    category: 'Массивы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'py-reverse',
    title: 'Разворот строки (Python)',
    language: 'python',
    description:
      'Функция <code>solve(text)</code> возвращает строку задом наперёд.',
    template: `def solve(text):
    reversed_text = ""
    # соберите строку в обратном порядке
    return reversed_text
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: ['python'],
      expected: 'nohtyp',
    },
    category: 'Строки',
    difficulty: 'Средняя',
  },
  {
    id: 'py-max',
    title: 'Максимум в списке (Python)',
    language: 'python',
    description:
      'Функция <code>solve(numbers)</code> возвращает максимальное число в непустом списке.',
    template: `def solve(numbers):
    current_max = numbers[0]
    for n in numbers[1:]:
        if n > current_max:
            current_max = n
    return current_max
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[3, 9, 2, 7]],
      expected: 9,
    },
    category: 'Массивы',
    difficulty: 'Сложная',
  },
  {
    id: 'py-even',
    title: 'Чётные в списке (Python)',
    language: 'python',
    description:
      'Функция <code>solve(numbers)</code> возвращает список чётных чисел.',
    template: `def solve(numbers):
    result = []
    # list comprehension или цикл: if n % 2 == 0
    return result
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[1, 2, 3, 4, 5, 6]],
      expected: [2, 4, 6],
    },
    category: 'Массивы',
    difficulty: 'Средняя',
  },

  // —— C# ——
  {
    id: 'cs-hello',
    title: 'Привет, C#!',
    language: 'csharp',
    description:
      'В классе <code>Solution</code> метод <code>Solve()</code> возвращает <strong>"Hello, C#!"</strong>.',
    template: `// Заготовка C#
public static class Solution
{
    public static string Solve()
    {
        string greeting = ""; // укажите "Hello, C#!"
        return greeting;
    }
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'Solve',
      args: [],
      expected: 'Hello, C#!',
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'cs-sum',
    title: 'Сумма массива (C#)',
    language: 'csharp',
    description:
      'Метод <code>Solve(int[] numbers)</code> возвращает сумму элементов массива.',
    template: `public static class Solution
{
    public static int Solve(int[] numbers)
    {
        int sum = 0;
        foreach (int n in numbers)
        {
            sum += n;
        }
        return sum;
    }
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'Solve',
      args: [[1, 2, 3, 4]],
      expected: 10,
    },
    category: 'Массивы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'cs-multiply',
    title: 'Произведение (C#)',
    language: 'csharp',
    description:
      'Метод <code>Solve(int a, int b)</code> возвращает произведение двух чисел.',
    template: `public static class Solution
{
    public static int Solve(int a, int b)
    {
        int result = 0; // замените на a * b
        return result;
    }
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'Solve',
      args: [6, 7],
      expected: 42,
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'cs-reverse',
    title: 'Разворот строки (C#)',
    language: 'csharp',
    description:
      'Метод <code>Solve(string text)</code> возвращает строку в обратном порядке.',
    template: `public static class Solution
{
    public static string Solve(string text)
    {
        string reversed = "";
        // соберите строку с конца к началу
        return reversed;
    }
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'Solve',
      args: ['code'],
      expected: 'edoc',
    },
    category: 'Строки',
    difficulty: 'Средняя',
  },
  {
    id: 'cs-max',
    title: 'Максимум массива (C#)',
    language: 'csharp',
    description:
      'Метод <code>Solve(int[] numbers)</code> возвращает максимальный элемент.',
    template: `public static class Solution
{
    public static int Solve(int[] numbers)
    {
        int max = numbers[0];
        for (int i = 1; i < numbers.Length; i++)
        {
            if (numbers[i] > max) max = numbers[i];
        }
        return max;
    }
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'Solve',
      args: [[3, 9, 2, 7]],
      expected: 9,
    },
    category: 'Массивы',
    difficulty: 'Сложная',
  },

  // —— C++ ——
  {
    id: 'cpp-hello',
    title: 'Привет, C++!',
    language: 'cpp',
    description:
      'Функция <code>solve()</code> возвращает строку <strong>"Hello, C++!"</strong>.',
    template: `// Заготовка C++
#include <string>

std::string solve() {
    std::string greeting = ""; // укажите "Hello, C++!"
    return greeting;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [],
      expected: 'Hello, C++!',
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'cpp-sum',
    title: 'Сумма вектора (C++)',
    language: 'cpp',
    description:
      'Функция <code>solve(std::vector&lt;int&gt; numbers)</code> возвращает сумму элементов.',
    template: `#include <vector>

int solve(std::vector<int> numbers) {
    int sum = 0;
    for (int n : numbers) {
        sum += n;
    }
    return sum;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[1, 2, 3, 4]],
      expected: 10,
    },
    category: 'Массивы',
    difficulty: 'Средняя',
  },
  {
    id: 'cpp-double',
    title: 'Удвоение (C++)',
    language: 'cpp',
    description:
      'Функция <code>solve(int n)</code> возвращает удвоенное число.',
    template: `int solve(int n) {
    int doubled = 0; // замените на n * 2
    return doubled;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [21],
      expected: 42,
    },
    category: 'Основы',
    difficulty: 'Лёгкая',
  },
  {
    id: 'cpp-max',
    title: 'Максимум вектора (C++)',
    language: 'cpp',
    description:
      'Функция <code>solve(std::vector&lt;int&gt; numbers)</code> возвращает максимальный элемент.',
    template: `#include <vector>

int solve(std::vector<int> numbers) {
    int maxVal = numbers[0];
    for (size_t i = 1; i < numbers.size(); i++) {
        if (numbers[i] > maxVal) maxVal = numbers[i];
    }
    return maxVal;
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [[3, 9, 2, 7]],
      expected: 9,
    },
    category: 'Массивы',
    difficulty: 'Сложная',
  },
  {
    id: 'cpp-abs',
    title: 'Модуль числа (C++)',
    language: 'cpp',
    description:
      'Функция <code>solve(int n)</code> возвращает абсолютное значение (модуль) числа.',
    template: `#include <cstdlib>

int solve(int n) {
    return std::abs(n);
}
`,
    checker: {
      type: 'functionReturn',
      functionName: 'solve',
      args: [-15],
      expected: 15,
    },
    category: 'Основы',
    difficulty: 'Средняя',
  },
];
