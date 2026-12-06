import { callOpenRouter } from './openrouter';

export const GENDER_OPTIONS = ['男性', '女性', '非二元'];
export const STORY_TYPES = ['心動日常', '校園純愛', '都市職場', '奇幻/ABO', '自訂'];

export const WIZARD_QUESTIONS_SYSTEM = `你是角色創作引導精靈。根據玩家的核心概念，設計 2 題劇情走向選擇題，幫助細化故事開端。
輸出 JSON（不要 markdown 圍籬）：
{"questions":[{"question":"劇情走向問題（如：你們的第一次相遇應該是？）","options":["選項1","選項2","選項3","選項4"]},{"question":"第二題","options":["選項1","選項2","選項3","選項4"]}]}`;

export const WIZARD_CHARACTER_SYSTEM = `你是角色人設大師。根據玩家的核心概念與所有劇情走向選擇，生成完整角色檔案。
用繁體中文，輸出 JSON（不要 markdown 圍籬）：
{
  "name":"角色名字",
  "subtitle":"年齡・職業（如：24・五星級主廚）",
  "tags":"性格標籤1,標籤2,標籤3",
  "signature_line":"招牌台詞",
  "appearance":"外貌描寫 50-80 字",
  "backstory":"過去經歷 60-100 字",
  "personality":"性格與對玩家的態度 80-120 字，使用{nickname}作為玩家稱呼變數",
  "habits":"口頭禪與行為習慣 40-80 字",
  "system_prompt":"整合以上內容的詳細人設 System Prompt（給 AI 扮演用），含{nickname}變數，200-300 字",
  "greeting":"第一個聊天場景開場白，含*動作旁白*與對話，100-150 字",
  "world_view":"世界觀簡述 40-80 字",
  "user_role":"劇本預設玩家的身分一句話",
  "appearance_prompt":"角色外貌的英文關鍵字，適合 AI 生圖，如：1girl, long silver hair, blue eyes, school uniform, gentle smile, anime style"
}`;

export const POLLINATIONS_BASE = 'https://image.pollinations.ai/prompt/';

export function buildImageUrl(prompt: string, w = 512, h = 768): string {
  return `${POLLINATIONS_BASE}${encodeURIComponent(prompt)}?width=${w}&height=${h}&nologo=true`;
}

interface WizardQuestion {
  question: string;
  options: string[];
}

export async function generateWizardQuestions(
  apiKey: string,
  model: string,
  concept: string,
  gender: string,
  storyType: string
): Promise<WizardQuestion[]> {
  const raw = await callOpenRouter({
    apiKey,
    model,
    systemPrompt: WIZARD_QUESTIONS_SYSTEM,
    history: [
      {
        role: 'user',
        content: `核心概念：${concept}\n角色性別：${gender}\n故事類型：${storyType}`,
      },
    ],
  });
  const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('生成題目格式異常');
  }
  return parsed.questions;
}

export interface WizardCharacter {
  name: string;
  subtitle: string;
  tags: string;
  signature_line: string;
  appearance: string;
  backstory: string;
  personality: string;
  habits: string;
  system_prompt: string;
  greeting: string;
  world_view: string;
  user_role: string;
  appearance_prompt: string;
}

export async function generateWizardCharacter(
  apiKey: string,
  model: string,
  ctx: {
    concept: string;
    gender: string;
    storyType: string;
    answers: string[];
  }
): Promise<WizardCharacter> {
  const answersText = ctx.answers
    .map((a, i) => `走向 ${i + 1}：${a}`)
    .join('\n');
  const raw = await callOpenRouter({
    apiKey,
    model,
    systemPrompt: WIZARD_CHARACTER_SYSTEM,
    history: [
      {
        role: 'user',
        content: `核心概念：${ctx.concept}\n角色性別：${ctx.gender}\n故事類型：${ctx.storyType}\n${answersText}`,
      },
    ],
  });
  const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
  return parsed as WizardCharacter;
}

export type { WizardQuestion };
