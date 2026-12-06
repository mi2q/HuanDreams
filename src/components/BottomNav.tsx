import { Home, MessageCircle, Plus, Heart, User } from 'lucide-react';
import type { Tab } from '../lib/types';

const items: { key: Tab; icon: typeof Home; label: string }[] = [
  { key: 'home', icon: Home, label: '主頁' },
  { key: 'chat', icon: MessageCircle, label: '聊天' },
  { key: 'couple', icon: Heart, label: 'Couple' },
  { key: 'my', icon: User, label: 'MY' },
];

export default function BottomNav({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
}) {
  const left = items.slice(0, 2);
  const right = items.slice(2);

  const btn = (it: (typeof items)[number]) => (
    <button
      key={it.key}
      onClick={() => onChange(it.key)}
      className={`flex flex-col items-center justify-center gap-0.5 flex-1 py-2 transition-colors ${
        active === it.key ? 'text-accent' : 'text-gray-500'
      }`}
    >
      <it.icon size={22} strokeWidth={active === it.key ? 2.4 : 1.8} />
      <span className="text-[10px]">{it.label}</span>
    </button>
  );

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-base-900/95 backdrop-blur border-t border-base-700 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-end max-w-lg mx-auto">
        {left.map(btn)}
        <div className="flex-1 flex flex-col items-center justify-end pb-1">
          <button
            onClick={() => onChange('create')}
            className={`-mt-7 w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-accent/30 active:scale-90 transition-transform ${
              active === 'create' ? 'bg-accent-light' : 'bg-accent'
            }`}
          >
            <Plus size={28} className="text-white" strokeWidth={2.5} />
          </button>
          <span
            className={`text-[10px] mt-0.5 ${
              active === 'create' ? 'text-accent' : 'text-gray-500'
            }`}
          >
            創作
          </span>
        </div>
        {right.map(btn)}
      </div>
    </nav>
  );
}
