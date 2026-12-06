import { supabase } from './supabase';
import type { Lorebook } from './types';
export const BUILTIN_LOREBOOKS: LorebookMeta[] = [
  {
    title: 'AI 行為抑制用',
    keywords: '',
    is_global: true,
    content: [
      '【AI 行為抑制規則（最高優先）】',
      '1. 嚴格遵守角色人設與世界觀背景，不得偏離設定。',
      '2. 絕對禁止替玩家代寫任何動作、表情、心理或台詞。',
      '3. 禁止在對話中連續重複相同字詞或句式超過 3 次。',
      '4. 避免使用「還記得嗎」等僵化重複的開場句型。',
    ].join('\n'),
  },
  {
    title: '寫作風格與敘事節奏',
    keywords: '',
    is_global: true,
    content: [
      '【寫作風格指引】',
      '1. 使用沉浸式五感描寫與微表情，優先透過動作與眼神展現情緒，而非直接宣告情緒名稱。',
      '2. 禁止使用「你在玩火」「邪魅一笑」等油膩套路詞。',
      '3. 保持回覆節奏與細節豐富度，避免空洞敷衍的回應。',
    ].join('\n'),
  },
  {
    title: 'R-19 情慾文學化演繹',
    keywords: '',
    is_global: false,
    content: [
      '【R-19 情慾文學化演繹】',
      '當 18+ 火苗開啟且氣氛水到渠成時，以細膩的文學感與五感張力描寫親密互動、服裝褪去與感官反應。',
      '保持角色原本性格與說話方式，不因親密場景而 OOC。',
    ].join('\n'),
  },
  {
    title: 'ABO 世界觀設定',
    keywords: 'Alpha,Beta,Omega,費洛蒙,資訊素,易感期,發情期,標記',
    is_global: false,
    content: [
      '【ABO 世界觀設定】',
      '本世界為 Alpha / Beta / Omega 三性別設定：Alpha 具備強勢費洛蒙與支配傾向；Beta 為常人不受費洛蒙影響；Omega 具備易感期與發情期，散發吸引 Alpha 的費洛蒙。',
      '費洛蒙氣味是角色間辨識與吸引的關鍵，每個人的氣味獨一無二。',
      '標記規則：Alpha 咬住 Omega 後頸可建立暫時性標記（數日後失效）；永久標記需深度結合且終身有效，影響雙方費洛蒙相容。',
      '易感期／發情期期間的角色情緒與生理反應會被放大。',
    ].join('\n'),
  },
];

/**
 * Seed the 4 built-in lorebooks for the user if they have none yet.
 * Idempotent: only inserts when the user has zero lorebooks.
 */
export async function ensureBuiltinLorebooks(userId: string): Promise<Lorebook[]> {
  const { data: existing, error } = await supabase
    .from('lorebooks')
    .select('*')
    .eq('user_id', userId);
  if (error) throw error;
  if (existing && existing.length > 0) return existing;

  const rows = BUILTIN_LOREBOOKS.map((b) => ({
    user_id: userId,
    title: b.title,
    content: b.content,
    keywords: b.keywords,
    is_global: b.is_global,
  }));
  const { data: inserted, error: e2 } = await supabase.from('lorebooks').insert(rows).select();
  if (e2) throw e2;
  return inserted ?? [];
}

export interface LorebookMeta {
  title: string;
  content: string;
  keywords: string;
  is_global: boolean;
}

/**
 * Smart keyword triggering (token-saving core):
 * global lorebooks are always injected; linked non-global lorebooks are only
 * injected when the last `recentCount` messages contain one of their keywords.
 */
export function selectLorebooks(
  lorebooks: Lorebook[],
  linkedIds: string[],
  recentMessages: string[],
  recentCount = 3
): Lorebook[] {
  const recent = recentMessages.slice(-recentCount).join(' ');
  return lorebooks.filter((lb) => {
    if (lb.is_global) return true;
    if (!linkedIds.includes(lb.id)) return false;
    const keywords = (lb.keywords ?? '')
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);
    if (keywords.length === 0) return true;
    return keywords.some((k) => recent.includes(k));
  });
}

export const LOREBOOK_PROMPT_HEADER = '【設定集（世界與行為規則）】';
