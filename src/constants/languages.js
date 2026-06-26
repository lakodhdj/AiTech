export const SUPPORTED_LANGUAGES = ['javascript', 'python', 'csharp', 'cpp'];

export const LANGUAGE_LABELS = {
  javascript: 'JavaScript',
  python: 'Python',
  csharp: 'C#',
  cpp: 'C++',
};

export const LANGUAGE_TEMPLATES = {
  javascript: `function solve() {
  // TODO
}
`,
  python: `def solve():
    # TODO
    pass
`,
  csharp: `public static class Solution
{
    public static object Solve()
    {
        // TODO
        return null;
    }
}
`,
  cpp: `#include <string>

auto solve() {
    // TODO
    return std::string{};
}
`,
};

export const PRISM_LANGUAGE_IDS = {
  javascript: 'javascript',
  python: 'python',
  csharp: 'csharp',
  cpp: 'cpp',
};

export function getDefaultFunctionName(language) {
  return language === 'csharp' ? 'Solve' : 'solve';
}

export const LANGUAGE_DESCRIPTIONS = {
  javascript: 'Классика веба — быстрый старт и мгновенная проверка в браузере.',
  python: 'Читаемый синтаксис, идеален для алгоритмов и анализа данных.',
  csharp: 'Строгая типизация и .NET — отличный выбор для приложений и игр.',
  cpp: 'Производительность и контроль памяти для системного программирования.',
};

export const LANGUAGE_ORDER = ['javascript', 'python', 'csharp', 'cpp'];
