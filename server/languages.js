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

export function normalizeLanguage(value) {
  const language = String(value || 'javascript').trim().toLowerCase();
  if (!SUPPORTED_LANGUAGES.includes(language)) {
    const error = new Error(`Unsupported language: ${value}`);
    error.statusCode = 400;
    throw error;
  }
  return language;
}
