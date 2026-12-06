import { useEffect, useState } from 'react';
import { ArrowLeft, MessageCircle, Lock, Info, BookOpen, Link2, X } from 'lucide-react';
import type { Character, ChatSession, Lorebook } from '../lib/types';
import { supabase } from '../lib/supabase';
import { ensureBuiltinLorebooks } from '../lib/lorebooks';
import { charImage } from './HomeScreen';

export default function CharacterDetail({
  character,
  nickname,
  onStart,
  onBack,
}: {
  character: Character;
  nickname: string;
  onStart: (s: ChatSession) => void;
  onBack: () => void;
}) {
  const [tab, setTab] = useState<'scene' | 'lore'>('scene');
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [showPin, setShowPin] = useState(false);
  const [starting, setStarting] = useState(false);
  const [lorebooks, setLorebooks] = useState<Lorebook[]>([]);
  const [linkedIds, setLinkedIds] = useState<string[]>(character.linked_lorebook_ids ?? []);

  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return;
      const books = await ensureBuiltinLorebooks(uid);
      setLorebooks(books);
    })();
  }, []);

  const toggleLink = async (lb: Lorebook) => {
    const next = linkedIds.includes(lb.id)
      ? linkedIds.filter((id) => id !== lb.id)
      : [...linkedIds, lb.id];
    setLinkedIds(next);
    await supabase
      .from('characters')
      .update({ linked_lorebook_ids: next })
      .eq('id', character.id);
  };

  const tags = (character.tags ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);

  const beginChat = async () => {
    setStarting(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) throw new Error('請先登入');
      const { data, error } = await supabase
        .from('chat_sessions')
        .insert({ user_id: uid, character_id: character.id, mode: 'story' })
        .select()
        .single();
      if (error) throw error;
      onStart(data);
    } catch {
      setPinError('無法建立聊天室，請再試一次');
      setStarting(false);
    }
  };

  const handleStart = () => {
    if (character.room_pin && !showPin) {
      setShowPin(true);
      return;
    }
    if (character.room_pin && pin !== character.room_pin) {
      setPinError('密碼錯誤，請輸入 4 位數密碼');
      return;
    }
    setPinError(null);
    beginChat();
  };

  return (
    <div className="min-h-screen bg-base-950 animate-fade-in pb-28">
      <div className="relative">
        <div className="aspect-[3/4] max-h-[55vh] overflow-hidden bg-base-800">
          <img src={charImage(character)} alt={character.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-base-950 via-transparent to-base-950/40" />
        </div>
        <button
          onClick={onBack}
          className="absolute top-4 left-4 w-10 h-10 rounded-full bg-black/50 backdrop-blur flex items-center justify-center text-white active:scale-90 transition-transform"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="absolute bottom-3 inset-x-0 px-5">
          <h1 className="text-3xl font-bold text-white">{character.name}</h1>
          {character.subtitle && <p className="text-gray-300 text-sm mt-0.5">{character.subtitle}</p>}
          {character.signature_line && (
            <p className="text-accent-light text-sm italic mt-1">「{character.signature_line}」</p>
          )}
          <div className="flex flex-wrap gap-1.5 mt-2">
            {tags.map((t) => (
              <span key={t} className="tag-pill bg-black/40 backdrop-blur">{t}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="px-5 mt-4">
        <div className="flex gap-2 bg-base-800 p-1 rounded-full">
          {([
            ['scene', '第一個聊天場景', MessageCircle],
            ['lore', '敘述設定', BookOpen],
          ] as const).map(([key, label, Icon]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-sm transition-colors ${
                tab === key ? 'bg-accent text-white' : 'text-gray-400'
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        <div className="card p-4 mt-3 text-sm leading-relaxed text-gray-300 whitespace-pre-wrap min-h-32">
          {tab === 'scene' ? (
            character.greeting || '這個角色還沒有寫開場白。'
          ) : (
            <>
              <section className="mb-3">
                <p className="text-accent-light text-xs mb-1.5 flex items-center gap-1">
                  <Link2 size={12} /> 連結設定集
                </p>
                {lorebooks.filter((lb) => !lb.is_global).length === 0 ? (
                  <p className="text-[11px] text-gray-600">尚無非全域設定集</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {lorebooks
                      .filter((lb) => !lb.is_global)
                      .map((lb) => {
                        const linked = linkedIds.includes(lb.id);
                        return (
                          <button
                            key={lb.id}
                            onClick={() => toggleLink(lb)}
                            className={`tag-pill transition-colors ${
                              linked ? 'bg-accent text-white' : ''
                            }`}
                          >
                            《{lb.title}》{linked ? ' ✓' : ''}
                          </button>
                        );
                      })}
                  </div>
                )}
              </section>
              {character.world_view && (
                <section className="mb-3">
                  <p className="text-accent-light text-xs mb-1 flex items-center gap-1">
                    <Info size={12} /> 世界觀
                  </p>
                  {character.world_view}
                </section>
              )}
              <section>
                <p className="text-accent-light text-xs mb-1">詳細人設</p>
                {character.system_prompt || '尚無詳細人設。'}
              </section>
            </>
          )}
        </div>
      </div>

      <div className="fixed bottom-0 inset-x-0 p-4 bg-gradient-to-t from-base-950 via-base-950/95 to-transparent pb-[calc(env(safe-area-inset-bottom)+16px)]">
        <div className="max-w-lg mx-auto">
          {showPin && character.room_pin && (
            <div className="mb-2">
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  className="input-dark pl-10 text-center tracking-[0.5em]"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
                />
              </div>
              {pinError && <p className="text-red-400 text-xs mt-1.5">{pinError}</p>}
            </div>
          )}
          <button className="btn-accent w-full py-3.5 text-base" onClick={handleStart} disabled={starting}>
            {starting ? '準備中…' : '開始聊天'}
          </button>
          <p className="text-center text-gray-600 text-[11px] mt-2">
            你將以「{nickname}」的身分登場
            {character.user_role ? `・${character.user_role}` : ''}
          </p>
        </div>
      </div>
    </div>
  );
}
