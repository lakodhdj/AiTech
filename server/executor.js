import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { normalizeLanguage } from './languages.js';

const RUN_TIMEOUT_MS = 8000;
const RESULT_PREFIX = '__RESULT__:';

function safeDeepEqual(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function runCommand(command, args, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      ...options,
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, RUN_TIMEOUT_MS);

    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({
        code: timedOut ? -1 : code ?? -1,
        stdout,
        stderr,
        timedOut,
      });
    });

    child.on('error', (error) => {
      clearTimeout(timer);
      resolve({
        code: -1,
        stdout,
        stderr: error.message,
        timedOut: false,
        spawnError: error.message,
      });
    });
  });
}

function parseResult(stdout) {
  const lines = stdout.split(/\r?\n/);
  for (const line of lines) {
    if (line.startsWith(RESULT_PREFIX)) {
      return JSON.parse(line.slice(RESULT_PREFIX.length));
    }
  }
  return undefined;
}

function toCSharpLiteral(value) {
  if (value === null) return 'null';
  if (typeof value === 'string') return `@"${value.replace(/"/g, '""')}"`;
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === 'number')) {
      return `new int[] { ${value.join(', ')} }`;
    }
    return `JsonSerializer.Deserialize<object[]>("""${JSON.stringify(value)}""")`;
  }
  return `JsonSerializer.Deserialize<object>("""${JSON.stringify(value)}""")`;
}

function toCppLiteral(value) {
  if (typeof value === 'string') {
    return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
  }
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === 'number')) {
      return `{${value.join(', ')}}`;
    }
  }
  throw new Error('Unsupported argument type for C++ in this task.');
}

function buildPythonScript(userCode, checker) {
  const argsJson = JSON.stringify(checker.args ?? []);
  const fn = checker.functionName || 'solve';
  return `${userCode}

import json

if __name__ == "__main__":
    _args = json.loads(${JSON.stringify(argsJson)})
    _fn = ${fn}
    _result = _fn(*_args) if _args else _fn()
    print("${RESULT_PREFIX}" + json.dumps(_result, ensure_ascii=False, default=str))
`;
}

function buildCSharpScript(userCode, checker) {
  const className = 'Solution';
  const methodName = checker.functionName || 'Solve';
  const args = checker.args ?? [];
  const call =
    args.length > 0
      ? `${className}.${methodName}(${args.map(toCSharpLiteral).join(', ')})`
      : `${className}.${methodName}()`;

  return `${userCode}

using System;
using System.Text.Json;

public static class Harness
{
    public static void Main()
    {
        var result = ${call};
        Console.WriteLine("${RESULT_PREFIX}" + JsonSerializer.Serialize(result));
    }
}
`;
}

function buildCppScript(userCode, checker) {
  const fn = checker.functionName || 'solve';
  const args = checker.args ?? [];
  const call = args.length > 0 ? `${fn}(${args.map(toCppLiteral).join(', ')})` : `${fn}()`;

  return `#include <iostream>
#include <string>
#include <vector>
#include <type_traits>

${userCode}

int main() {
    auto result = ${call};
    std::cout << "${RESULT_PREFIX}";
    if constexpr (std::is_same_v<decltype(result), std::string>) {
        std::cout << '"';
        for (char c : result) {
            if (c == '"') std::cout << "\\\\\\"";
            else if (c == '\\\\') std::cout << "\\\\\\\\";
            else std::cout << c;
        }
        std::cout << '"';
    } else {
        std::cout << result;
    }
    std::cout << std::endl;
    return 0;
}
`;
}

function detectLanguageMismatch(taskLanguage, userCode) {
  const code = userCode.trim();
  if (!code) {
    return 'Код решения пуст.';
  }

  const hints = {
    javascript: /\b(export\s+)?function\s+solve\b|const\s+solve\s*=/,
    python: /^\s*def\s+solve\s*\(/m,
    csharp: /\bclass\s+Solution\b|\bstatic\s+.*\bSolve\s*\(/,
    cpp: /\bauto\s+solve\s*\(|\b(?:int|string)\s+solve\s*\(/,
  };

  const foreign = Object.entries(hints).filter(([lang, pattern]) => {
    return lang !== taskLanguage && pattern.test(code);
  });

  if (foreign.length > 0) {
    const expected = taskLanguage;
    const found = foreign.map(([lang]) => lang).join(', ');
    return `Похоже, код написан не на том языке. Задание: ${expected}, в коде обнаружены признаки: ${found}.`;
  }

  const expectedPattern = hints[taskLanguage];
  if (expectedPattern && !expectedPattern.test(code)) {
    return `В решении должна быть функция \`${taskLanguage === 'csharp' ? 'Solve' : 'solve'}\` в формате выбранного языка.`;
  }

  return null;
}

async function runPython(scriptPath, workDir) {
  for (const command of ['python', 'py', 'python3']) {
    const result = await runCommand(command, [scriptPath], { cwd: workDir });
    if (!result.spawnError) {
      return { ...result, runtime: command };
    }
  }
  return {
    code: -1,
    stdout: '',
    stderr: 'Python не найден. Установите Python и добавьте его в PATH.',
    timedOut: false,
  };
}

async function runCSharp(source, workDir) {
  const programPath = join(workDir, 'Program.cs');
  const projectPath = join(workDir, 'App.csproj');
  await writeFile(programPath, source, 'utf8');
  await writeFile(
    projectPath,
    `<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net8.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
  </PropertyGroup>
</Project>`,
    'utf8',
  );

  const build = await runCommand('dotnet', ['build', '-nologo', '-v', 'q'], { cwd: workDir });
  if (build.code !== 0) {
    return {
      code: build.code,
      stdout: build.stdout,
      stderr: build.stderr || 'Ошибка компиляции C#. Убедитесь, что установлен .NET SDK.',
      timedOut: build.timedOut,
    };
  }

  return runCommand('dotnet', ['run', '--no-build', '-nologo'], { cwd: workDir });
}

async function runCpp(source, workDir) {
  const sourcePath = join(workDir, 'main.cpp');
  const exePath = join(workDir, process.platform === 'win32' ? 'main.exe' : 'main');
  await writeFile(sourcePath, source, 'utf8');

  const compile = await runCommand('g++', ['-std=c++17', '-O2', sourcePath, '-o', exePath], {
    cwd: workDir,
  });
  if (compile.code !== 0) {
    return {
      code: compile.code,
      stdout: compile.stdout,
      stderr: compile.stderr || 'Ошибка компиляции C++. Установите g++ (MinGW) и добавьте в PATH.',
      timedOut: compile.timedOut,
    };
  }

  return runCommand(exePath, [], { cwd: workDir });
}

function runJavaScript(checker, userCode) {
  const logs = [];
  const consoleProxy = {
    log: (...args) => {
      logs.push(args.map(String).join(' '));
    },
  };

  const fn = checker.functionName || 'solve';
  const wrapped = `
      "use strict";
      ${userCode}
      return {
        ${fn}: typeof ${fn} === 'function' ? ${fn} : undefined
      };
    `;
  const runner = new Function('console', wrapped);
  const exports = runner(consoleProxy);
  const solver = exports?.[fn];
  if (typeof solver !== 'function') {
    return {
      success: false,
      message: `Функция \`${fn}\` не найдена. Определите её в коде.`,
      logs,
    };
  }

  const actual = solver(...(checker.args || []));
  const expected = checker.expected;
  const success = safeDeepEqual(actual, expected);

  return {
    success,
    message: success
      ? '✅ Задача решена! Отличная работа.'
      : `❌ Результат некорректен. Ожидалось: ${JSON.stringify(expected)}, получено: ${JSON.stringify(actual)}.`,
    logs,
    actual,
    expected,
  };
}

export async function runSandbox(language, userCode) {
  const lang = normalizeLanguage(language);

  if (lang === 'javascript') {
    const logs = [];
    const consoleProxy = {
      log: (...args) => logs.push(args.map(String).join(' ')),
    };
    try {
      const runner = new Function('console', `"use strict";\n${userCode}`);
      const returned = runner(consoleProxy);
      if (returned !== undefined) {
        logs.push(String(returned));
      }
      return {
        success: true,
        message: 'Код выполнен (песочница, без проверки).',
        logs,
      };
    } catch (error) {
      return {
        success: false,
        message: `Ошибка: ${error?.message ?? error}`,
        logs,
        error: { message: error?.message, stack: error?.stack },
      };
    }
  }

  const workDir = await mkdtemp(join(tmpdir(), 'ai-teach-sandbox-'));
  try {
    if (lang === 'python') {
      const scriptPath = join(workDir, 'playground.py');
      await writeFile(scriptPath, userCode, 'utf8');
      const run = await runPython(scriptPath, workDir);
      return formatSandboxRun(run);
    }
    if (lang === 'csharp') {
      const program = userCode.includes('static void Main')
        ? userCode
        : `${userCode}\n\npublic static class SandboxMain { public static void Main() { } }`;
      await writeFile(join(workDir, 'Program.cs'), program, 'utf8');
      await writeFile(
        join(workDir, 'App.csproj'),
        `<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net8.0</TargetFramework><ImplicitUsings>enable</ImplicitUsings></PropertyGroup></Project>`,
        'utf8',
      );
      const build = await runCommand('dotnet', ['build', '-nologo', '-v', 'q'], { cwd: workDir });
      if (build.code !== 0) {
        return formatSandboxRun(build);
      }
      const run = await runCommand('dotnet', ['run', '--no-build', '-nologo'], { cwd: workDir });
      return formatSandboxRun(run);
    }
    if (lang === 'cpp') {
      const sourcePath = join(workDir, 'playground.cpp');
      const exePath = join(workDir, process.platform === 'win32' ? 'play.exe' : 'play');
      await writeFile(sourcePath, userCode, 'utf8');
      const compile = await runCommand('g++', ['-std=c++17', sourcePath, '-o', exePath], {
        cwd: workDir,
      });
      if (compile.code !== 0) {
        return formatSandboxRun(compile);
      }
      const run = await runCommand(exePath, [], { cwd: workDir });
      return formatSandboxRun(run);
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }

  return { success: false, message: 'Язык не поддерживается.', logs: [] };
}

function formatSandboxRun(run) {
  const output = (run.stdout || run.stderr || '').trim();
  if (run.timedOut) {
    return { success: false, message: 'Превышено время выполнения.', logs: [] };
  }
  if (run.code !== 0) {
    return {
      success: false,
      message: output.slice(0, 1200) || 'Ошибка выполнения.',
      logs: output ? [output] : [],
    };
  }
  return {
    success: true,
    message: 'Код выполнен (песочница).',
    logs: output ? output.split(/\r?\n/).filter(Boolean) : [],
  };
}

export async function executeTask(task, userCode, requestLanguage) {
  const taskLanguage = normalizeLanguage(task.language || 'javascript');
  const submittedLanguage = normalizeLanguage(requestLanguage || taskLanguage);

  if (taskLanguage !== submittedLanguage) {
    return {
      success: false,
      message: `Язык ответа (${submittedLanguage}) не совпадает с языком задания (${taskLanguage}).`,
      logs: [],
    };
  }

  const mismatch = detectLanguageMismatch(taskLanguage, userCode);
  if (mismatch) {
    return {
      success: false,
      message: mismatch,
      logs: [],
    };
  }

  const checker = task.checker;
  if (!checker?.functionName) {
    return {
      success: false,
      message: 'У задания не настроена проверка (имя функции).',
      logs: [],
    };
  }

  if (taskLanguage === 'javascript') {
    try {
      return runJavaScript(checker, userCode);
    } catch (error) {
      return {
        success: false,
        message: `Ошибка выполнения: ${error?.message ?? error}`,
        logs: [],
        error: { message: error?.message, stack: error?.stack },
      };
    }
  }

  const workDir = await mkdtemp(join(tmpdir(), 'ai-teach-run-'));

  try {
    let source;
    let run;

    if (taskLanguage === 'python') {
      source = buildPythonScript(userCode, checker);
      const scriptPath = join(workDir, 'solution.py');
      await writeFile(scriptPath, source, 'utf8');
      run = await runPython(scriptPath, workDir);
    } else if (taskLanguage === 'csharp') {
      source = buildCSharpScript(userCode, checker);
      run = await runCSharp(source, workDir);
    } else if (taskLanguage === 'cpp') {
      source = buildCppScript(userCode, checker);
      run = await runCpp(source, workDir);
    }

    if (run.timedOut) {
      return {
        success: false,
        message: 'Превышено время выполнения (8 с).',
        logs: [],
      };
    }

    if (run.code !== 0) {
      const details = (run.stderr || run.stdout || 'Ошибка выполнения.').trim();
      return {
        success: false,
        message: `Ошибка выполнения:\n${details.slice(0, 1200)}`,
        logs: [],
      };
    }

    let actual;
    try {
      actual = parseResult(run.stdout);
      if (actual === undefined) {
        throw new Error('Программа не вернула результат проверки.');
      }
    } catch (parseError) {
      return {
        success: false,
        message: `Не удалось прочитать результат: ${parseError.message}\n${run.stdout.slice(0, 400)}`,
        logs: [],
      };
    }

    const expected = checker.expected;
    const success = safeDeepEqual(actual, expected);

    return {
      success,
      message: success
        ? '✅ Задача решена! Отличная работа.'
        : `❌ Результат некорректен. Ожидалось: ${JSON.stringify(expected)}, получено: ${JSON.stringify(actual)}.`,
      logs: [],
      actual,
      expected,
    };
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }
}
