import { useEffect, useState } from 'react';
import { Plus, Trash2, Pencil, Globe, X, Link2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ensureBuiltinLorebooks } from '../lib/lorebooks';
import type { Lorebook, Character } from '../lib/types';

export default function LorebookManager({ onDone }: { onDone: () => void }) {
  const [lorebooks, setLorebooks] = useState<Lorebook[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Lorebook | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedLinks, setExpandedLinks] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const { data: userData } = await supabase.auth.getUser();
        const uid = userData.user?.id;
        if (!uid) return;
        const [books, chars] = await Promise.all([
          ensureBuiltinLorebooks(uid),
          supabase.from('characters').select('*').order('created_at', { ascending: false }),
        ]);
        setLorebooks(books ?? []);
        if (!chars.error && chars.data) setCharacters(chars.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '載入失敗');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggleGlobal = async (lb: Lorebook) => {
    const next = !lb.is_global;
    const { data, error: e } = await supabase
      .from('lorebooks')
      .update({ is_global: next })
      .eq('id', lb.id)
      .select()
      .single();
    if (!e && data) setLorebooks((prev) => prev.map((l) => (l.id === lb.id ? data : l)));
  };

  const removeLorebook = async (id: string) => {
    const { error: e } = await supabase.from('lorebooks').delete().eq('id', id);
    if (!e) setLorebooks((prev) => prev.filter((l) => l.id !== id));
  };

  const toggleCharacterLink = async (lb: Lorebook, character: Character) => {
    const current = character.linked_lorebook_ids ?? [];
    const next = current.includes(lb.id)
      ? current.filter((id) => id !== lb.id)
      : [...current, lb.id];
    const { data, error: e } = await supabase
      .from('characters')
      .update({ linked_lorebook_ids: next })
      .eq('id', character.id)
      .select()
      .single();
    if (!e && data) {
      setCharacters((prev) => prev.map((c) => (c.id === character.id ? data : c)));
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-500 text-sm">
        載入設定集…
      </div>
    );
  }

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-bold text-white">設定集庫</h2>
        <button
          onClick={() => setCreating(true)}
          className="flex items-center gap-1 text-xs text-accent-light"
        >
          <Plus size={15} /> 新增設定集
        </button>
      </div>

      {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

      <div className="space-y-2">
        {lorebooks.map((lb) => {
          const linkedCount = characters.filter((c) =>
            (c.linked_lorebook_ids ?? []).includes(lb.id)
          ).length;
          return (
            <div key={lb.id} className="card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white flex items-center gap-1.5">
                    {lb.is_global && <Globe size={13} className="text-accent shrink-0" />}
                    《{lb.title}》
                  </p>
                  <p className="text-[11px] text-gray-500 line-clamp-2 mt-1">{lb.content}</p>
                  {lb.keywords && (
                    <p className="text-[10px] text-gray-600 mt-1">觸發字：{lb.keywords}</p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleGlobal(lb)}
                    className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded-full transition-colors ${
                      lb.is_global ? 'bg-accent text-white' : 'bg-base-700 text-gray-400'
                    }`}
                  >
                    <Globe size={11} /> 全域常駐
                  </button>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setEditing(lb)}
                      className="p-1.5 rounded-lg bg-base-700 text-gray-400"
                    >
                      <Pencil size={12} />
                    </button>
                    <button
                      onClick={() => setExpandedLinks(expandedLinks === lb.id ? null : lb.id)}
                      className="p-1.5 rounded-lg bg-base-700 text-gray-400"
                    >
                      <Link2 size={12} />
                    </button>
                    <button
                      onClick={() => removeLorebook(lb.id)}
                      className="p-1.5 rounded-lg bg-base-700 text-red-400"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </div>

              {expandedLinks === lb.id && (
                <div className="mt-3 pt-3 border-t border-base-700">
                  <p className="text-[11px] text-gray-500 mb-2">
                    連結到角色（已連結 {linkedCount} 個）
                  </p>
                  {characters.length === 0 ? (
                    <p className="text-[11px] text-gray-600">尚無角色可連結</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {characters.map((c) => {
                        const linked = (c.linked_lorebook_ids ?? []).includes(lb.id);
                        return (
                          <button
                            key={c.id}
                            onClick={() => toggleCharacterLink(lb, c)}
                            className={`tag-pill transition-colors ${
                              linked ? 'bg-accent text-white' : ''
                            }`}
                          >
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {(creating || editing) && (
        <LorebookEditor
          initial={editing}
          onClose={() => {
            setCreating(false);
            setEditing(null);
          }}
          onSaved={(lb) => {
            setLorebooks((prev) => {
              const exists = prev.some((l) => l.id === lb.id);
              return exists ? prev.map((l) => (l.id === lb.id ? lb : l)) : [lb, ...prev];
            });
            setCreating(false);
            setEditing(null);
          }}
        />
      )}

      <button onClick={onDone} className="w-full py-3 mt-6 text-xs text-gray-500">
        返回創作頁
      </button>
    </div>
  );
}

function LorebookEditor({
  initial,
  onClose,
  onSaved,
}: {
  initial: Lorebook | null;
  onClose: () => void;
  onSaved: (lb: Lorebook) => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [content, setContent] = useState(initial?.content ?? '');
  const [keywords, setKeywords] = useState(initial?.keywords ?? '');
  const [isGlobal, setIsGlobal] = useState(initial?.is_global ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!title.trim()) {
      setError('請輸入設定集名稱');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('請先登入');
      const payload = {
        user_id: uid,
        title: title.trim(),
        content: content.trim(),
        keywords: keywords.trim(),
        is_global: isGlobal,
      };
      const { data, error: e } = initial
        ? await supabase.from('lorebooks').update(payload).eq('id', initial.id).select().single()
        : await supabase.from('lorebooks').insert(payload).select().single();
      if (e) throw new Error(`${e.message}（代碼 ${e.code ?? '未知'}）`);
      onSaved(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center animate-fade-in" onClick={onClose}>
      <div
        className="bg-base-800 w-full max-w-lg rounded-t-2xl p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] animate-slide-up max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">{initial ? '編輯設定集' : '新增設定集'}</h2>
          <button onClick={onClose} className="text-gray-400">
            <X size={20} />
          </button>
        </div>
        <div className="space-y-3">
          <input
            className="input-dark"
            placeholder="設定集名稱（如：魔法世界規則）"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <textarea
            className="input-dark min-h-32"
            placeholder="設定集內容（將注入 System Prompt）"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <input
            className="input-dark"
            placeholder="觸發關鍵字（逗號分隔，留空則連結後永遠生效）"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
          />
          <button
            onClick={() => setIsGlobal((g) => !g)}
            className="w-full flex items-center justify-between py-2.5 px-3 rounded-xl bg-base-700 text-sm text-gray-200"
          >
            <span className="flex items-center gap-1.5">
              <Globe size={14} /> 全域常駐（不需連結，永遠注入）
            </span>
            <span
              className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
                isGlobal ? 'bg-accent' : 'bg-base-600'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                  isGlobal ? 'translate-x-4' : ''
                }`}
              />
            </span>
          </button>
        </div>
        {error && <p className="text-red-400 text-xs mt-3">{error}</p>}
        <button className="btn-accent w-full py-3 mt-4" onClick={save} disabled={saving}>
          {saving ? '儲存中…' : '儲存'}
        </button>
      </div>
    </div>
  );
}
