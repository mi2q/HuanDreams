import { useState } from 'react';
import { Sparkles, Loader2, ChevronDown, BookOpen } from 'lucide-react';
import { supabase } from '../lib/supabase';
import LorebookManager from './LorebookManager';
import LorebookLinkPicker from '../components/LorebookLinkPicker';
import CharacterWizard from './CharacterWizard';
import { callOpenRouter, DEFAULT_MODEL } from '../lib/openrouter';
import { GENERATE_SYSTEM } from '../lib/prompts';
import type { UserSettings } from '../lib/types';

const emptyForm = {
  name: '',
  subtitle: '',
  avatar_url: '',
  portrait_url: '',
  tags: '',
  system_prompt: '',
  greeting: '',
  acquaintance_date: new Date().toISOString().slice(0, 10),
  user_role: '',
  room_pin: '',
};

export default function CreateScreen({
  settings,
  onSaved,
}: {
  settings: UserSettings | null;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(emptyForm);
  const [worldView, setWorldView] = useState('');
  const [keywords, setKeywords] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [showManual, setShowManual] = useState(false);
  const [subTab, setSubTab] = useState<'create' | 'lore'>('create');
  const [wizardOpen, setWizardOpen] = useState(false);
  const [linkedLorebookIds, setLinkedLorebookIds] = useState<string[]>([]);

  const set = (k: keyof typeof emptyForm) => (v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleGenerate = async () => {
    if (!keywords.trim()) {
      setGenError('請先輸入關鍵字，例如：溫柔的醫生學長');
      return;
    }
    const apiKey = settings?.openrouter_api_key;
    if (!apiKey) {
      setGenError('請先到「MY」頁設定 OpenRouter API Key');
      return;
    }
    setGenError(null);
    setGenerating(true);
    try {
      const raw = await callOpenRouter({
        apiKey,
        model: settings?.model_name || DEFAULT_MODEL,
        systemPrompt: GENERATE_SYSTEM,
        history: [{ role: 'user', content: `關鍵字：${keywords}` }],
      });
      const jsonText = raw.replace(/```json|```/g, '').trim();
      const parsed = JSON.parse(jsonText);
      setForm((f) => ({
        ...f,
        name: parsed.name ?? f.name,
        subtitle: parsed.subtitle ?? f.subtitle,
        tags: parsed.tags ?? f.tags,
        system_prompt: parsed.system_prompt ?? f.system_prompt,
        greeting: parsed.greeting ?? f.greeting,
        acquaintance_date: parsed.acquaintance_date ?? f.acquaintance_date,
        user_role: parsed.user_role ?? f.user_role,
      }));
      setWorldView(parsed.world_view ?? '');
      setShowManual(true);
    } catch (err) {
      setGenError(err instanceof Error ? `生成失敗：${err.message}` : '生成失敗，請再試一次');
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) {
      setError('請至少填寫角色名字');
      return;
    }
    if (form.room_pin && !/^\d{4}$/.test(form.room_pin)) {
      setError('聊天室密碼鎖需為 4 位數字');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('請先登入');

      const payload = {
        user_id: uid,
        name: form.name.trim(),
        subtitle: form.subtitle || null,
        avatar_url: form.avatar_url || null,
        portrait_url: form.portrait_url || null,
        tags: form.tags || null,
        system_prompt: form.system_prompt || null,
        greeting: form.greeting || null,
        world_view: worldView || null,
        signature_line: form.greeting?.slice(0, 50) || null,
        acquaintance_date: form.acquaintance_date || null,
        user_role: form.user_role || null,
        room_pin: form.room_pin || null,
        linked_lorebook_ids: linkedLorebookIds,
      };
      const { error: e } = await supabase.from('characters').insert(payload);
      if (e) throw e;
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  if (subTab === 'lore') {
    return (
      <div className="px-4 pt-6 pb-8 animate-fade-in max-w-lg mx-auto">
        <LorebookManager onDone={() => setSubTab('create')} />
      </div>
    );
  }

  if (wizardOpen) {
    return (
      <CharacterWizard
        settings={settings}
        onClose={() => setWizardOpen(false)}
        onSaved={() => {
          setWizardOpen(false);
          onSaved();
        }}
      />
    );
  }

  return (
    <div className="px-4 pt-6 pb-8 animate-fade-in max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-white">創作角色</h1>
        <button
          onClick={() => setSubTab('lore')}
          className="flex items-center gap-1.5 text-sm text-accent-light px-3 py-1.5 rounded-full bg-base-800 active:scale-95 transition-transform"
        >
          <BookOpen size={15} /> 設定集
        </button>
      </div>

      <div className="card p-4 mb-5">
        <button
          className="btn-accent w-full py-3 flex items-center justify-center gap-2"
          onClick={() => setWizardOpen(true)}
        >
          <Sparkles size={18} />
          AI 互動捏角精靈
        </button>
        <div className="flex items-center gap-2 my-3">
          <div className="flex-1 h-px bg-base-700" />
          <span className="text-[10px] text-gray-600">或</span>
          <div className="flex-1 h-px bg-base-700" />
        </div>
        <button
          className="w-full py-3 flex items-center justify-center gap-2 rounded-full bg-base-800 text-gray-200 text-sm active:scale-95 transition-transform"
          onClick={handleGenerate}
          disabled={generating}
        >
          {generating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
          {generating ? '生成中…' : 'AI 一鍵生成人設'}
        </button>
        <input
          className="input-dark mt-3"
          placeholder="輸入關鍵字，如：傲嬌的天才鋼琴家學妹"
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
        />
        {genError && <p className="text-red-400 text-xs mt-2">{genError}</p>}
      </div>

      <button
        onClick={() => setShowManual((s) => !s)}
        className="flex items-center gap-1 text-sm text-gray-400 mb-3"
      >
        手動設定
        <ChevronDown
          size={16}
          className={`transition-transform ${showManual ? 'rotate-180' : ''}`}
        />
      </button>

      {showManual && (
        <div className="space-y-3 animate-slide-up">
          <input className="input-dark" placeholder="角色名字" value={form.name} onChange={(e) => set('name')(e.target.value)} />
          <input className="input-dark" placeholder="副標題（如：21・計科系大神）" value={form.subtitle} onChange={(e) => set('subtitle')(e.target.value)} />
          <input className="input-dark" placeholder="頭像網址" value={form.avatar_url} onChange={(e) => set('avatar_url')(e.target.value)} />
          <input className="input-dark" placeholder="背景立繪網址" value={form.portrait_url} onChange={(e) => set('portrait_url')(e.target.value)} />
          <input className="input-dark" placeholder="性格標籤（逗號分隔，如：溫柔,傲嬌）" value={form.tags} onChange={(e) => set('tags')(e.target.value)} />
          <textarea
            className="input-dark min-h-28"
            placeholder="詳細人設（System Prompt，可用 {nickname} 代表玩家稱呼）"
            value={form.system_prompt}
            onChange={(e) => set('system_prompt')(e.target.value)}
          />
          <textarea
            className="input-dark min-h-24"
            placeholder="第一個聊天場景（開場白）"
            value={form.greeting}
            onChange={(e) => set('greeting')(e.target.value)}
          />
          <textarea
            className="input-dark min-h-20"
            placeholder="世界觀（選填）"
            value={worldView}
            onChange={(e) => setWorldView(e.target.value)}
          />
          <label className="block text-xs text-gray-500">認識起始日</label>
          <input
            className="input-dark"
            type="date"
            value={form.acquaintance_date}
            onChange={(e) => set('acquaintance_date')(e.target.value)}
          />
          <input
            className="input-dark"
            placeholder="劇本預設我的身分（如：我是剛入職的護士）"
            value={form.user_role}
            onChange={(e) => set('user_role')(e.target.value)}
          />
          <input
            className="input-dark"
            inputMode="numeric"
            maxLength={4}
            placeholder="4 位數聊天室密碼鎖（選填）"
            value={form.room_pin}
            onChange={(e) => set('room_pin')(e.target.value.replace(/\D/g, ''))}
          />
          <LorebookLinkPicker value={linkedLorebookIds} onChange={setLinkedLorebookIds} />
        </div>
      )}

      {error && <p className="text-red-400 text-xs mt-3">{error}</p>}

      <button className="btn-accent w-full py-3 mt-5" onClick={handleSave} disabled={saving}>
        {saving ? '儲存中…' : '儲存角色'}
      </button>
    </div>
  );
}
