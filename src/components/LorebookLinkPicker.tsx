import { useEffect, useState } from 'react';
import { Link2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { ensureBuiltinLorebooks } from '../lib/lorebooks';
import type { Lorebook } from '../lib/types';

export default function LorebookLinkPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const [lorebooks, setLorebooks] = useState<Lorebook[]>([]);

  useEffect(() => {
    (async () => {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return;
      const books = await ensureBuiltinLorebooks(uid);
      setLorebooks(books.filter((lb) => !lb.is_global));
    })();
  }, []);

  if (lorebooks.length === 0) return null;

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  return (
    <div>
      <p className="text-xs text-gray-500 mb-1.5 flex items-center gap-1">
        <Link2 size={12} /> 連結設定集（可複選，全域常駐的不需選）
      </p>
      <div className="flex flex-wrap gap-1.5">
        {lorebooks.map((lb) => {
          const linked = value.includes(lb.id);
          return (
            <button
              key={lb.id}
              type="button"
              onClick={() => toggle(lb.id)}
              className={`tag-pill transition-colors ${linked ? 'bg-accent text-white' : ''}`}
            >
              《{lb.title}》{linked ? ' ✓' : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
}
