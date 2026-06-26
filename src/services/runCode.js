import { runTaskOnServer } from './taskRun';

function safeDeepEqual(a, b) {
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

function runJavaScriptLocally(task, userCode) {
  const logs = [];
  const consoleProxy = {
    log: (...args) => {
      logs.push(args.map(String).join(' '));
    },
  };

  const result = {
    success: false,
    message: '',
    logs,
    error: null,
  };

  const fn = task.checker.functionName || 'solve';

  try {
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
      result.message = `Функция \`${fn}\` не найдена. Определите её в коде.`;
      return result;
    }

    const actual = solver(...(task.checker.args || []));
    const expected = task.checker.expected;

    if (safeDeepEqual(actual, expected)) {
      result.success = true;
      result.message = '✅ Задача решена! Отличная работа.';
    } else {
      result.message = `❌ Результат некорректен. Ожидалось: ${JSON.stringify(
        expected,
      )}, получено: ${JSON.stringify(actual)}.`;
    }
  } catch (error) {
    result.error = error;
    result.message = `Ошибка выполнения: ${error?.message ?? error}`;
  }

  return result;
}

export async function runTask(task, userCode, solveDurationMs) {
  const language = task.language || 'javascript';

  try {
    const { result, progress } = await runTaskOnServer(
      task.id,
      userCode,
      language,
      solveDurationMs,
    );
    return { ...result, progress: progress || null };
  } catch (apiError) {
    if (language === 'javascript') {
      const local = runJavaScriptLocally(task, userCode);
      return { ...local, progress: null };
    }

    return {
      success: false,
      message: apiError.message || 'Не удалось проверить решение на сервере.',
      logs: [],
      progress: null,
    };
  }
}
