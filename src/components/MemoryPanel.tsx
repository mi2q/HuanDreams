import { useState } from 'react';
import { Brain, X, Plus, Trash2, Loader2, Pin } from 'lucide-react';
import type { CharacterMemory } from '../lib/types';

export default function MemoryPanel({
  memories,
  onAdd,
  onDelete,
  onClose,
}: {
  characterId: string;
  memories: CharacterMemory[];
  onAdd: (content: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const content = draft.trim();
    if (!content) return;
    setAdding(true);
    setError(null);
    try {
      await onAdd(content);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? `${err.message}（代碼 ${(err as { code?: string }).code ?? '未知'}）` : '新增失敗');
    } finally {
      setAdding(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="bg-base-800 w-full max-w-lg rounded-t-2xl p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] animate-slide-up max-h-[80vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white flex items-center gap-1.5">
            <Brain size={17} className="text-accent" /> 記憶與備忘錄
          </h2>
          <button onClick={onClose} className="text-gray-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex gap-2 mb-4">
          <input
            className="input-dark flex-1"
            placeholder="手動新增一條記憶或備忘…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
            }}
          />
          <button
            onClick={submit}
            disabled={adding || !draft.trim()}
            className="btn-accent w-10 shrink-0 flex items-center justify-center disabled:opacity-40"
          >
            {adding ? <Loader2 size={16} className="animate-spin" /> : <Plus size={18} />}
          </button>
        </div>

        {error && <p className="text-red-400 text-xs mb-3">{error}</p>}

        <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
          {memories.length === 0 ? (
            <p className="text-gray-500 text-xs text-center py-8">
              還沒有記憶。對話累積滿 10 則訊息時，AI 會自動記下一條關於你的記憶。
            </p>
          ) : (
            memories.map((m) => (
              <div key={m.id} className="card p-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 mb-0.5 flex items-center gap-1">
                    {m.is_pinned && <Pin size={10} className="text-accent" />}
                    {m.memory_type === 'summary' ? 'AI 自動記憶' : '手動備忘'}
                  </p>
                  <p className="text-sm text-gray-200 whitespace-pre-wrap">{m.content}</p>
                </div>
                <button
                  onClick={() => onDelete(m.id)}
                  className="p-1.5 rounded-lg bg-base-700 text-red-400 shrink-0"
                  aria-label="刪除記憶"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>

        <p className="text-[10px] text-gray-600 mt-3">
          每次對話會自動帶入最近的記憶，讓角色不失憶。
        </p>
      </div>
    </div>
  );
}
