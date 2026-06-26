import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CONFIG_PATH = join(process.cwd(), 'config', 'ai.config.json');

const PLACEHOLDER_MARKERS = ['вставьте', 'your-api-key', 'sk-вставьте'];

export function loadAiConfig() {
  const fallback = {
    openaiApiKey: '',
    model: 'gpt-5.4-mini',
    baseUrl: 'https://api.openai.com',
    proxy: '',
  };

  if (!existsSync(CONFIG_PATH)) {
    return fallback;
  }

  try {
    const parsed = JSON.parse(readFileSync(CONFIG_PATH, 'utf8'));
    const baseUrl = String(parsed.baseUrl || 'https://api.openai.com').trim().replace(/\/$/, '');
    return {
      openaiApiKey: String(parsed.openaiApiKey || '').trim(),
      model: String(parsed.model || 'gpt-5.4-mini').trim() || 'gpt-5.4-mini',
      baseUrl: baseUrl || 'https://api.openai.com',
      proxy: String(parsed.proxy || '').trim(),
    };
  } catch {
    return fallback;
  }
}

export function isAiConfigured() {
  const { openaiApiKey } = loadAiConfig();
  if (!openaiApiKey || openaiApiKey.length < 20) {
    return false;
  }
  const lower = openaiApiKey.toLowerCase();
  return !PLACEHOLDER_MARKERS.some((marker) => lower.includes(marker));
}
