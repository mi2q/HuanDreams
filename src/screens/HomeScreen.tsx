import { useEffect, useMemo, useState } from 'react';
import { Search, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Character } from '../lib/types';

const DEFAULT_AVATAR =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#2A2A2A"/><circle cx="150" cy="160" r="50" fill="#3A3A3A"/><rect x="90" y="230" width="120" height="110" rx="30" fill="#3A3A3A"/></svg>`
  );

export function charImage(c: Character): string {
  return c.portrait_url || c.avatar_url || DEFAULT_AVATAR;
}

export default function HomeScreen({
  nickname,
  onOpenCharacter,
}: {
  nickname: string;
  onOpenCharacter: (c: Character) => void;
}) {
  const [characters, setCharacters] = useState<Character[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTag, setActiveTag] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('characters')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && data) setCharacters(data);
      setLoading(false);
    })();
  }, []);

  const tags = useMemo(() => {
    const set = new Set<string>();
    characters.forEach((c) =>
      (c.tags ?? '')
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .forEach((t) => set.add(t))
    );
    return Array.from(set).slice(0, 12);
  }, [characters]);

  const filtered = characters.filter((c) => {
    if (activeTag && !(c.tags ?? '').includes(activeTag)) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) || (c.subtitle ?? '').toLowerCase().includes(q)
    );
  });

  const hasCharacters = characters.length > 0;

  return (
    <div className="px-4 pt-6 animate-fade-in">
      <header className="mb-4">
        <h1 className="text-2xl font-bold text-white">嗨，{nickname} 👋</h1>
        <p className="text-gray-500 text-sm mt-0.5">今天想和誰聊聊？</p>
      </header>

      <div className="relative mb-3">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input-dark pl-10"
          placeholder="搜尋角色…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {tags.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 mb-3">
          {tags.map((t) => (
            <button
              key={t}
              onClick={() => setActiveTag(activeTag === t ? null : t)}
              className={`tag-pill shrink-0 transition-colors ${
                activeTag === t ? 'bg-accent text-white' : ''
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-3 mt-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card aspect-[3/4] animate-pulse" />
          ))}
        </div>
      ) : !hasCharacters ? (
        <div className="text-center mt-16 text-gray-500">
          <p className="text-4xl mb-3">✨</p>
          <p className="text-sm">還沒有任何角色</p>
          <p className="text-xs mt-1 text-gray-600">點下方粉色按鈕創建你的第一位 AI 伴侶</p>
        </div>
      ) : filtered.length === 0 ? (
        <p className="text-center text-gray-500 text-sm mt-16">沒有符合條件的角色</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 pb-4">
          {filtered.map((c) => (
            <button
              key={c.id}
              onClick={() => onOpenCharacter(c)}
              className="card overflow-hidden text-left active:scale-95 transition-transform animate-pop"
            >
              <div className="aspect-[3/4] bg-base-700">
                <img
                  src={charImage(c)}
                  alt={c.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = DEFAULT_AVATAR;
                  }}
                />
              </div>
              <div className="p-2.5">
                <p className="font-semibold text-white text-sm truncate">{c.name}</p>
                {c.subtitle && (
                  <p className="text-[11px] text-gray-500 truncate">{c.subtitle}</p>
                )}
                <p className="text-[11px] text-gray-400 line-clamp-2 mt-1 leading-snug">
                  {c.greeting?.slice(0, 40) || '…'}
                </p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {(c.tags ?? '')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((t) => (
                      <span key={t} className="tag-pill">{t}</span>
                    ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

    </div>
  );
}
