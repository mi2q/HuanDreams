import { useState } from 'react';
import { Key, Bot, UserCircle, LogOut, Save } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { DEFAULT_MODEL, FREE_MODELS } from '../lib/openrouter';
import type { UserSettings } from '../lib/types';

export default function MyScreen({
  settings,
  onSettingsChange,
  onSignOut,
}: {
  settings: UserSettings | null;
  onSettingsChange: (s: UserSettings | null) => void;
  onSignOut: () => void;
}) {
  const [apiKey, setApiKey] = useState(settings?.openrouter_api_key ?? '');
  const [modelName, setModelName] = useState(settings?.model_name || DEFAULT_MODEL);
  const [persona, setPersona] = useState(settings?.user_persona ?? '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('請先登入');

      const payload = {
        user_id: uid,
        openrouter_api_key: apiKey.trim() || null,
        model_name: modelName.trim() || DEFAULT_MODEL,
        user_persona: persona.trim() || null,
        updated_at: new Date().toISOString(),
      };
      const { data, error: e } = await supabase
        .from('user_settings')
        .upsert(payload, { onConflict: 'user_id' })
        .select()
        .single();
      if (e) throw new Error(`${e.message}（代碼 ${e.code ?? '未知'}）`);
      onSettingsChange(data);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="px-4 pt-6 pb-8 animate-fade-in max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6">MY</h1>

      <section className="card p-4 mb-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-white mb-3">
          <Key size={15} className="text-accent" /> OpenRouter API Key
        </h2>
        <input
          className="input-dark"
          type="password"
          placeholder="sk-or-…"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
        <p className="text-[11px] text-gray-600 mt-2">
          僅用於你的裝置呼叫 OpenRouter，儲存後雲端同步。
        </p>
      </section>

      <section className="card p-4 mb-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-white mb-3">
          <Bot size={15} className="text-accent" /> 自訂模型名稱
        </h2>
        <input
          className="input-dark"
          placeholder={DEFAULT_MODEL}
          value={modelName}
          onChange={(e) => setModelName(e.target.value)}
        />
        <p className="text-[11px] text-gray-600 mt-2 mb-2">推薦免費模型，點擊快速切換：</p>
        <div className="flex flex-wrap gap-2">
          {FREE_MODELS.map((m) => (
            <button
              key={m}
              onClick={() => setModelName(m)}
              className={`tag-pill transition-colors ${
                modelName === m ? 'bg-accent text-white' : 'hover:bg-base-600'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </section>

      <section className="card p-4 mb-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-white mb-3">
          <UserCircle size={15} className="text-accent" /> 我的全域個人資料（User Persona）
        </h2>
        <textarea
          className="input-dark min-h-24"
          placeholder="例如：我是 25 歲的上班族，個性溫和、喜歡貓。角色未設定專屬身分時將自動套用。"
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
        />
      </section>

      {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

      <button className="btn-accent w-full py-3 flex items-center justify-center gap-2" onClick={save} disabled={saving}>
        <Save size={16} />
        {saving ? '儲存中…' : saved ? '已儲存 ✓' : '儲存設定'}
      </button>

      <button
        onClick={onSignOut}
        className="w-full mt-6 py-3 rounded-full bg-base-800 text-red-400 text-sm flex items-center justify-center gap-2 active:scale-95 transition-transform"
      >
        <LogOut size={15} /> 登出
      </button>
    </div>
  );
}
