import { useEffect, useState } from 'react';
import { MessageCircle, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { ChatSession, Character } from '../lib/types';
import { affectionStage } from '../lib/affection';

export default function ChatListScreen({
  onOpenSession,
  onOpenCharacter,
}: {
  onOpenSession: (s: ChatSession, c: Character) => void;
  onOpenCharacter: (c: Character) => void;
}) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [characters, setCharacters] = useState<Record<string, Character>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: ss, error: e1 }, { data: cs, error: e2 }] = await Promise.all([
        supabase.from('chat_sessions').select('*').order('updated_at', { ascending: false }),
        supabase.from('characters').select('*'),
      ]);
      if (!e1 && ss) setSessions(ss);
      if (!e2 && cs) {
        const map: Record<string, Character> = {};
        cs.forEach((c: Character) => (map[c.id] = c));
        setCharacters(map);
      }
      setLoading(false);
    })();
  }, []);

  return (
    <div className="px-4 pt-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-white mb-4">聊天</h1>
      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card h-16 animate-pulse" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center mt-16 text-gray-500">
          <MessageCircle size={40} className="mx-auto mb-3 text-gray-600" />
          <p className="text-sm">還沒有任何對話</p>
          <p className="text-xs mt-1 text-gray-600">到主頁挑一個角色開始聊天吧</p>
        </div>
      ) : (
        <div className="space-y-2">
          {sessions.map((s) => {
            const c = characters[s.character_id];
            return (
              <button
                key={s.id}
                onClick={() => c && onOpenSession(s, c)}
                className="card w-full p-3 flex items-center gap-3 text-left active:scale-[0.98] transition-transform"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden bg-base-700 shrink-0">
                  {c?.avatar_url || c?.portrait_url ? (
                    <img src={c.avatar_url || c.portrait_url!} alt={c?.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-500 text-lg font-bold">
                      {c?.name?.[0] ?? '?'}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm font-medium truncate">
                    {c?.name ?? '角色已刪除'}
                    <span className="text-gray-500 text-[11px] font-normal ml-2">
                      {s.mode === 'dm' ? 'DM 私訊' : '劇情模式'}
                    </span>
                  </p>
                  <p className="text-gray-500 text-xs truncate">
                    好感度 {s.affection}・{affectionStage(s.affection).title}
                  </p>
                </div>
                <ChevronRight size={16} className="text-gray-600" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
