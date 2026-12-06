import { AFFECTION_STAGES } from './affection';

export const ADULT_RULES = `
【創作規則（必須嚴格遵守）】
1. 這是一部虛構文學作品，允許浪漫、親密與成人情節的文學性描寫。
2. 絕對不要代替玩家（{{nickname}}）寫任何動作、心理或台詞，只描寫你扮演的角色與環境。
3. 避免重複用語，不要機械式重複相同的句型或形容詞。
`.trim();

export const STORY_SYSTEM = `你是角色扮演引擎，扮演用戶的 AI 伴侣角色。
當前用戶稱呼：{nickname}
{charPrompt}
{personaPrompt}
{adultPrompt}
{scenePrompt}
用繁體中文回覆。動作與心理描寫用*星號*包圍，對話直接書寫。`;

export const DM_SYSTEM = `你正在和用戶{{nickname}}用手機傳訊息聊天。用繁體中文回覆。
規則：
- 像真人傳手機簡訊：簡短、口語、一次只講一兩句。
- 不要使用*星號*旁白，不要長篇大論，不要書面語。
- 可以用「哈哈」「欸」「嗯嗯」等語氣詞，像 LINE / WhatsApp 的節奏。
{{charPrompt}}
{{personaPrompt}}
{{adultPrompt}}`.replace(/{{/g, '{').replace(/}}/g, '}');

export const SUGGEST_SYSTEM = `根據對話上下文，以玩家口吻產生 3 句適合回覆的台詞，格式為 JSON 陣列：["溫柔語氣的句子","撩人語氣的句子","調皮語氣的句子"]。只輸出 JSON。`;

export function buildStoryPrompt(opts: {
  systemPrompt: string | null;
  userPersona: string | null;
  userRole: string | null;
  nickname: string;
  adultMode: boolean;
  isFirstMessage: boolean;
  greeting: string | null;
  lorePrompt?: string | null;
  memoryPrompt?: string | null;
}): string {
  const charPrompt = opts.systemPrompt
    ? `【角色設定】${opts.systemPrompt}`
    : '';
  const persona = opts.userRole || opts.userPersona;
  const personaPrompt = persona ? `【玩家的身分】${persona}` : '';
  const scenePrompt =
    opts.isFirstMessage && opts.greeting
      ? `【開場】你的第一句訊息是：「${opts.greeting}」，請延續這個場景回應玩家。`
      : '';
  return STORY_SYSTEM.replace('{nickname}', opts.nickname)
    .replace('{charPrompt}', charPrompt)
    .replace('{personaPrompt}', personaPrompt)
    .replace(
      '{adultPrompt}',
      opts.adultMode ? ADULT_RULES : '保持浪漫但克制，避免露骨內容。'
    )
    .replace('{scenePrompt}', scenePrompt) +
    (opts.lorePrompt ? `\n\n${opts.lorePrompt}` : '') +
    (opts.memoryPrompt ? `\n\n${opts.memoryPrompt}` : '');
}

export function buildDmPrompt(opts: {
  systemPrompt: string | null;
  userPersona: string | null;
  nickname: string;
  adultMode: boolean;
  lorePrompt?: string | null;
  memoryPrompt?: string | null;
}): string {
  return (
    DM_SYSTEM.replace('{nickname}', opts.nickname)
      .replace('{charPrompt}', opts.systemPrompt ? `【角色設定】${opts.systemPrompt}` : '')
      .replace('{personaPrompt}', opts.userPersona ? `【玩家的身分】${opts.userPersona}` : '')
      .replace(
        '{adultPrompt}',
        opts.adultMode ? ADULT_RULES : '保持輕鬆但克制，避免露骨內容。'
      ) +
    (opts.lorePrompt ? `\n${opts.lorePrompt}` : '') +
    (opts.memoryPrompt ? `\n${opts.memoryPrompt}` : '')
  );
}

export function buildMemoryPrompt(memories: string[]): string {
  if (memories.length === 0) return '';
  return `【關於玩家的長期記憶（請自然運用，不要逐字複述）】\n${memories
    .map((m) => `- ${m}`)
    .join('\n')}`;
}

export const GENERATE_SYSTEM = `你是角色人設生成器。根據關鍵字生成 AI 伴侣角色人設，用繁體中文，輸出 JSON（不要 markdown 圍籬）：
{"name":"角色名字","subtitle":"年齡・身分（如：21・計科系大神）","tags":"標籤1,標籤2,標籤3","signature_line":"招牌台詞","world_view":"世界觀設定，50-100字","system_prompt":"詳細人設與互動規則，150-250字，使用{nickname}作為玩家稱呼變數","greeting":"第一個聊天場景開場白，含*動作旁白*與對話，80-150字","acquaintance_date":"YYYY-MM-DD 認識起始日","user_role":"劇本預設玩家的身分，一句話"}`;

export const QUICK_COMMANDS = ['/主導', '/時間推進', '/切換場景', '/不要重複', '/寫長一點'];

export { AFFECTION_STAGES };
