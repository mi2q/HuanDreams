import { useState } from 'react';
import { X, RefreshCw, Wand2, Loader2, Image as ImageIcon, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DEFAULT_MODEL } from '../lib/openrouter';
import {
  GENDER_OPTIONS,
  STORY_TYPES,
  generateWizardQuestions,
  generateWizardCharacter,
  buildImageUrl,
  type WizardCharacter,
} from '../lib/wizard';
import type { UserSettings } from '../lib/types';

export default function CharacterWizard({
  settings,
  onClose,
  onSaved,
}: {
  settings: UserSettings | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState(1);
  const [gender, setGender] = useState('');
  const [storyType, setStoryType] = useState('');
  const [customType, setCustomType] = useState('');
  const [concept, setConcept] = useState('');
  const [questions, setQuestions] = useState<{ question: string; options: string[] }[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [char, setChar] = useState<WizardCharacter | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const apiKey = settings?.openrouter_api_key ?? '';
  const model = settings?.model_name || DEFAULT_MODEL;

  const requireKey = () => {
    if (!apiKey) {
      setError('請先到「MY」頁設定 OpenRouter API Key');
      return false;
    }
    return true;
  };

  const runStep3 = async () => {
    if (!requireKey()) return;
    setError(null);
    setLoading(true);
    try {
      const qs = await generateWizardQuestions(apiKey, model, concept, gender, finalType());
      setQuestions(qs.slice(0, 2));
      setAnswers(new Array(Math.min(2, qs.length)).fill(''));
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成題目失敗');
    } finally {
      setLoading(false);
    }
  };

  const finalType = () => (storyType === '自訂' ? customType || '自訂' : storyType);

  const runStep4 = async (reroll = false) => {
    if (!requireKey()) return;
    setError(null);
    setLoading(true);
    try {
      const c = await generateWizardCharacter(apiKey, model, {
        concept: reroll ? `${concept}（請換一個全新的角色）` : concept,
        gender,
        storyType: finalType(),
        answers,
      });
      setChar(c);
      setImageUrl(buildImageUrl(c.appearance_prompt || c.name));
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : '生成角色失敗');
    } finally {
      setLoading(false);
    }
  };

  const regenImage = () => {
    if (char) setImageUrl(buildImageUrl(`${char.appearance_prompt}, ${Date.now()}`));
  };

  const save = async () => {
    if (!char) return;
    setSaving(true);
    setError(null);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('請先登入');
      const { error: e } = await supabase.from('characters').insert({
        user_id: uid,
        name: char.name,
        subtitle: char.subtitle,
        avatar_url: manualUrl || imageUrl || null,
        portrait_url: manualUrl || imageUrl || null,
        tags: char.tags,
        system_prompt: [
          char.system_prompt,
          `\n【外貌】${char.appearance}`,
          `\n【過去】${char.backstory}`,
          `\n【口頭禪與習慣】${char.habits}`,
        ].join(''),
        greeting: char.greeting,
        world_view: char.world_view,
        signature_line: char.signature_line,
        acquaintance_date: new Date().toISOString().slice(0, 10),
        user_role: char.user_role,
      });
      if (e) throw new Error(`${e.message}（代碼 ${e.code ?? '未知'}）`);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  const stepTitles = ['', '性別與類型', '核心概念', '劇情走向', '角色檔案', '立繪生成', '完成'];

  return (
    <div className="fixed inset-0 z-50 bg-base-950 animate-fade-in flex flex-col">
      <div className="flex items-center justify-between px-4 h-14 border-b border-base-700 bg-base-900">
        <h2 className="text-sm font-semibold text-white flex items-center gap-1.5">
          <Wand2 size={16} className="text-accent" /> AI 互動捏角精靈
        </h2>
        <button onClick={onClose} className="text-gray-400">
          <X size={20} />
        </button>
      </div>

      <div className="px-4 py-3 bg-base-900/60 border-b border-base-700">
        <div className="flex items-center gap-2">
          <span className="text-accent text-xs font-bold">{step}/6</span>
          <div className="flex-1 h-1.5 bg-base-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-accent rounded-full transition-all duration-300"
              style={{ width: `${(step / 6) * 100}%` }}
            />
          </div>
          <span className="text-gray-500 text-[11px]">{stepTitles[step]}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-32 max-w-lg w-full mx-auto">
        {error && <p className="text-red-400 text-xs mb-3">{error}</p>}
        {loading && (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-400 text-sm">
            <Loader2 size={16} className="animate-spin" /> AI 構思中…
          </div>
        )}

        {step === 1 && !loading && (
          <div className="space-y-6 animate-fade-in">
            <div>
              <p className="text-sm text-gray-300 mb-2">角色的性別</p>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    key={g}
                    onClick={() => setGender(g)}
                    className={`tag-pill px-4 py-2 text-sm transition-colors ${
                      gender === g ? 'bg-accent text-white' : ''
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-300 mb-2">故事類型</p>
              <div className="flex flex-wrap gap-2">
                {STORY_TYPES.map((t) => (
                  <button
                    key={t}
                    onClick={() => setStoryType(t)}
                    className={`tag-pill px-4 py-2 text-sm transition-colors ${
                      storyType === t ? 'bg-accent text-white' : ''
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              {storyType === '自訂' && (
                <input
                  className="input-dark mt-3"
                  placeholder="輸入你的故事類型，如：末日求生"
                  value={customType}
                  onChange={(e) => setCustomType(e.target.value)}
                />
              )}
            </div>
          </div>
        )}

        {step === 2 && !loading && (
          <div className="animate-fade-in">
            <p className="text-sm text-gray-300 mb-2">用一句話描述你的角色核心概念</p>
            <textarea
              className="input-dark min-h-24"
              placeholder="例如：高冷校草學長，其實是遊戲界毒舌大神"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
            />
          </div>
        )}

        {step === 3 && !loading && (
          <div className="space-y-6 animate-fade-in">
            {questions.map((q, qi) => (
              <div key={qi}>
                <p className="text-sm text-gray-300 mb-2">
                  {qi + 1}. {q.question}
                </p>
                <div className="space-y-2">
                  {(q.options ?? []).map((opt, oi) => (
                    <button
                      key={oi}
                      onClick={() =>
                        setAnswers((prev) => {
                          const next = [...prev];
                          next[qi] = opt;
                          return next;
                        })
                      }
                      className={`w-full text-left p-3 rounded-xl text-sm transition-colors ${
                        answers[qi] === opt
                          ? 'bg-accent text-white'
                          : 'bg-base-800 text-gray-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
                <input
                  className="input-dark mt-2"
                  placeholder="或自己輸入劇情走向…"
                  value={answers[qi] ?? ''}
                  onChange={(e) =>
                    setAnswers((prev) => {
                      const next = [...prev];
                      next[qi] = e.target.value;
                      return next;
                    })
                  }
                />
              </div>
            ))}
          </div>
        )}

        {step === 4 && !loading && char && (
          <div className="space-y-3 animate-fade-in">
            <CharacterFields char={char} onChange={setChar} />
            <div className="flex gap-2">
              <button
                onClick={() => runStep4(true)}
                className="flex-1 py-2.5 rounded-full bg-base-700 text-gray-200 text-sm flex items-center justify-center gap-1.5"
              >
                <RefreshCw size={14} /> 重抽其他角色
              </button>
              <button
                onClick={() => setStep(5)}
                className="btn-accent flex-1 py-2.5 text-sm"
              >
                下一步：立繪
              </button>
            </div>
          </div>
        )}

        {step === 5 && !loading && char && (
          <div className="space-y-4 animate-fade-in">
            <div className="card overflow-hidden">
              {imageUrl ? (
                <img src={imageUrl} alt="立繪預覽" className="w-full aspect-[2/3] object-cover" />
              ) : (
                <div className="aspect-[2/3] flex items-center justify-center text-gray-500 text-sm">
                  無預覽
                </div>
              )}
            </div>
            <p className="text-[11px] text-gray-500">
              外貌關鍵字：{char.appearance_prompt}
            </p>
            <div className="flex gap-2">
              <button
                onClick={regenImage}
                className="flex-1 py-2.5 rounded-full bg-base-700 text-gray-200 text-sm flex items-center justify-center gap-1.5"
              >
                <RefreshCw size={14} /> 重新生成
              </button>
              <button onClick={() => setStep(6)} className="btn-accent flex-1 py-2.5 text-sm">
                下一步
              </button>
            </div>
          </div>
        )}

        {step === 6 && !loading && char && (
          <div className="space-y-4 animate-fade-in">
            <p className="text-sm text-gray-300">確認圖片或改用手動網址</p>
            <div className="card overflow-hidden">
              {manualUrl || imageUrl ? (
                <img
                  src={manualUrl || imageUrl}
                  alt="立繪"
                  className="w-full aspect-[2/3] object-cover"
                />
              ) : null}
            </div>
            <input
              className="input-dark"
              placeholder="手動貼上圖片網址（選填，優先使用）"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
            />
            <button
              onClick={save}
              disabled={saving}
              className="btn-accent w-full py-3 flex items-center justify-center gap-2"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
              {saving ? '存入中…' : '確認，存入角色庫！'}
            </button>
          </div>
        )}
      </div>

      {!loading && step < 4 && (
        <div className="fixed bottom-0 inset-x-0 p-4 bg-gradient-to-t from-base-950 to-transparent">
          <div className="max-w-lg mx-auto">
            {step === 1 && (
              <button
                onClick={() => gender && storyType && setStep(2)}
                disabled={!gender || !storyType}
                className="btn-accent w-full py-3 disabled:opacity-40"
              >
                下一步
              </button>
            )}
            {step === 2 && (
              <button
                onClick={() => concept.trim() && runStep3()}
                disabled={!concept.trim()}
                className="btn-accent w-full py-3 disabled:opacity-40"
              >
                生成劇情走向題目
              </button>
            )}
            {step === 3 && (
              <button
                onClick={() => runStep4()}
                disabled={answers.some((a) => !a?.trim())}
                className="btn-accent w-full py-3 disabled:opacity-40"
              >
                生成角色檔案
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CharacterFields({
  char,
  onChange,
}: {
  char: WizardCharacter;
  onChange: (c: WizardCharacter) => void;
}) {
  const set = (k: keyof WizardCharacter) => (v: string) => onChange({ ...char, [k]: v });
  const fields: [keyof WizardCharacter, string, boolean][] = [
    ['name', '名字', false],
    ['subtitle', '年齡・職業', false],
    ['signature_line', '招牌台詞', false],
    ['tags', '性格標籤（逗號分隔）', false],
    ['appearance', '外貌', true],
    ['backstory', '過去', true],
    ['personality', '性格與對玩家態度', true],
    ['habits', '口頭禪與行為習慣', true],
    ['system_prompt', 'System Prompt', true],
    ['greeting', '第一個聊天場景（開場白）', true],
    ['world_view', '世界觀', true],
    ['user_role', '劇本預設我的身分', false],
  ];
  return (
    <div className="space-y-2">
      {fields.map(([key, label, long]) =>
        long ? (
          <textarea
            key={key}
            className="input-dark min-h-20 text-xs"
            placeholder={label}
            value={(char[key] as string) ?? ''}
            onChange={(e) => set(key)(e.target.value)}
          />
        ) : (
          <input
            key={key}
            className="input-dark text-xs"
            placeholder={label}
            value={(char[key] as string) ?? ''}
            onChange={(e) => set(key)(e.target.value)}
          />
        )
      )}
      <p className="text-[10px] text-gray-600 flex items-center gap-1">
        <ImageIcon size={11} /> 欄位可直接修改
      </p>
    </div>
  );
}
