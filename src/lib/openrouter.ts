export const DEFAULT_MODEL = 'openrouter/free';

export const FREE_MODELS = [
  'openrouter/free',
  'google/gemma-4-31b-it:free',
  'baidu/ernie-5.5-flash-preview:free',
];

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

interface ChatOptions {
  apiKey: string;
  model: string;
  systemPrompt: string;
  history: { role: 'user' | 'assistant'; content: string }[];
}

export async function callOpenRouter({
  apiKey,
  model,
  systemPrompt,
  history,
}: ChatOptions): Promise<string> {
  const res = await fetch(OPENROUTER_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || DEFAULT_MODEL,
      messages: [{ role: 'system', content: systemPrompt }, ...history],
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`OpenRouter API 錯誤 (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('AI 回應格式異常，請稍後再試');
  }
  return content.trim();
}
