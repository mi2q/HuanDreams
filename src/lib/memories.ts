import { supabase } from './supabase';
import type { CharacterMemory } from './types';

export async function loadMemories(characterId: string): Promise<CharacterMemory[]> {
  const { data, error } = await supabase
    .from('character_memories')
    .select('*')
    .eq('character_id', characterId)
    .order('is_pinned', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addMemory(
  characterId: string,
  content: string,
  memoryType: 'memo' | 'summary' = 'memo'
): Promise<CharacterMemory> {
  const { data, error } = await supabase
    .from('character_memories')
    .insert({ character_id: characterId, content, memory_type: memoryType })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteMemory(id: string): Promise<void> {
  const { error } = await supabase.from('character_memories').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Ask the AI to distill one new memory about the player from the recent
 * conversation. Returns null when the AI decides there is nothing worth
 * remembering (or on any failure — summarizing must never break chat).
 */
export async function summarizeMemory(
  apiKey: string,
  model: string,
  recent: { role: 'user' | 'assistant'; content: string }[],
  existing: string[]
): Promise<string | null> {
  try {
    const known = existing.length
      ? `已知記憶（不要重複）：\n${existing.map((m) => `- ${m}`).join('\n')}`
      : '目前沒有已知記憶。';
    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: model || 'openrouter/free',
        messages: [
          {
            role: 'system',
            content: `你是長期記憶摘要器。根據近期對話，判斷是否有一條「關於玩家」值得長期記住的新資訊（喜好、身分、習慣、重要事件、關係進展等）。
${known}
若有，輸出一條 50 字內的第三人稱記憶（例如：「玩家平時加班到很晚，喜歡睡前聊天」）。
若沒有值得記的新資訊，只輸出：NONE
只輸出記憶內容或 NONE，不要其他文字。`,
          },
          ...recent.slice(-10).map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    const text: unknown = data?.choices?.[0]?.message?.content;
    if (typeof text !== 'string') return null;
    const cleaned = text.replace(/```json|```/g, '').trim();
    if (!cleaned || cleaned === 'NONE' || cleaned.includes('NONE')) return null;
    return cleaned.slice(0, 200);
  } catch {
    return null;
  }
}
