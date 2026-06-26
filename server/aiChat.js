import { ProxyAgent } from 'undici';
import { isAiConfigured, loadAiConfig } from './aiConfig.js';

const SYSTEM_PROMPT =
  'Ты помощник-репетитор по программированию. Отвечай по делу: объясняй, задавай наводящие вопросы, но не выдавай полное готовое решение без запроса. Пиши по-русски.';

export class AiServiceError extends Error {
  constructor(message, status = 503) {
    super(message);
    this.name = 'AiServiceError';
    this.status = status;
  }
}

function getFetchOptions() {
  const { proxy } = loadAiConfig();
  if (!proxy) {
    return {};
  }
  return { dispatcher: new ProxyAgent(proxy) };
}

function humanizeAiError(detail) {
  const text = String(detail || '').toLowerCase();

  if (
    text.includes('country') ||
    text.includes('region') ||
    text.includes('territory') ||
    text.includes('not supported')
  ) {
    return (
      'OpenAI недоступен в вашем регионе. Включите VPN с сервером в США или ЕС, ' +
      'либо укажите proxy в config/ai.config.json (адрес прокси из настроек VPN).'
    );
  }

  if (text.includes('access denied') || text.includes('access_denied')) {
    return 'Доступ к OpenAI отклонён. Проверьте API-ключ и настройки VPN/прокси.';
  }

  if (text.includes('incorrect api key') || text.includes('invalid_api_key')) {
    return 'Неверный API-ключ. Проверьте openaiApiKey в config/ai.config.json.';
  }

  if (text.includes('insufficient_quota') || text.includes('billing')) {
    return 'На аккаунте OpenAI закончился баланс или нет доступа к модели.';
  }

  return String(detail || 'Неизвестная ошибка ИИ');
}

function extractResponsesText(payload) {
  if (payload?.output_text?.trim()) {
    return payload.output_text.trim();
  }

  for (const item of payload?.output || []) {
    if (item.type !== 'message') continue;
    for (const part of item.content || []) {
      if (part.type === 'output_text' && part.text?.trim()) {
        return part.text.trim();
      }
    }
  }

  return '';
}

async function readApiError(response) {
  const raw = await response.text();
  try {
    const parsed = JSON.parse(raw);
    return parsed?.error?.message || raw || `HTTP ${response.status}`;
  } catch {
    return raw || `HTTP ${response.status}`;
  }
}

async function callResponsesApi(fullPrompt, openaiApiKey, model, baseUrl) {
  const response = await fetch(`${baseUrl}/v1/responses`, {
    ...getFetchOptions(),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiApiKey}`,
    },
    body: JSON.stringify({
      model,
      instructions: SYSTEM_PROMPT,
      input: fullPrompt,
      reasoning: { effort: 'low' },
      max_output_tokens: 2500,
    }),
  });

  if (!response.ok) {
    const detail = await readApiError(response);
    throw new AiServiceError(humanizeAiError(detail), response.status >= 500 ? 503 : 502);
  }

  const payload = await response.json();

  if (payload.status === 'incomplete') {
    const partial = extractResponsesText(payload);
    if (partial) {
      return { answer: partial, source: 'ai' };
    }
    throw new AiServiceError('ИИ не успел закончить ответ. Попробуйте короче сформулировать вопрос.', 503);
  }

  const answer = extractResponsesText(payload);
  if (!answer) {
    throw new AiServiceError('ИИ вернул пустой ответ. Попробуйте ещё раз.', 503);
  }

  return { answer, source: 'ai' };
}

async function callChatCompletions(fullPrompt, openaiApiKey, model, baseUrl) {
  const response = await fetch(`${baseUrl}/v1/chat/completions`, {
    ...getFetchOptions(),
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${openaiApiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: fullPrompt },
      ],
      max_completion_tokens: 1500,
    }),
  });

  if (!response.ok) {
    const detail = await readApiError(response);
    throw new AiServiceError(humanizeAiError(detail), response.status >= 500 ? 503 : 502);
  }

  const payload = await response.json();
  const answer = payload?.choices?.[0]?.message?.content?.trim();
  if (!answer) {
    throw new AiServiceError('ИИ вернул пустой ответ. Попробуйте ещё раз.', 503);
  }

  return { answer, source: 'ai' };
}

async function callOpenAi(fullPrompt) {
  const { openaiApiKey, model, baseUrl } = loadAiConfig();

  if (model.startsWith('gpt-5') || model.startsWith('o')) {
    return callResponsesApi(fullPrompt, openaiApiKey, model, baseUrl);
  }

  return callChatCompletions(fullPrompt, openaiApiKey, model, baseUrl);
}

export async function askAssistantOnServer({ fullPrompt }) {
  if (!isAiConfigured()) {
    throw new AiServiceError(
      'ИИ не настроен. Укажите ключ в config/ai.config.json и перезапустите сервер.',
      503,
    );
  }

  return callOpenAi(fullPrompt);
}
