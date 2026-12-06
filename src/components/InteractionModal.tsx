import { useState } from 'react';
import { X, Bike, Gift, Banknote, Image as ImageIcon } from 'lucide-react';
import type { InteractionKind, InteractionPayload } from './InteractionCard';

const MENU: { kind: InteractionKind; emoji: string; label: string; icon: typeof Gift }[] = [
  { kind: 'food', emoji: '🍔', label: '點外賣', icon: Bike },
  { kind: 'gift', emoji: '🎁', label: '送禮物', icon: Gift },
  { kind: 'transfer', emoji: '💸', label: '轉帳', icon: Banknote },
  { kind: 'image', emoji: '🖼️', label: '傳圖片', icon: ImageIcon },
];

export default function InteractionModal({
  onSend,
  onClose,
}: {
  onSend: (payload: InteractionPayload) => void;
  onClose: () => void;
}) {
  const [kind, setKind] = useState<InteractionKind | null>(null);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const current = MENU.find((m) => m.kind === kind);

  const submit = () => {
    if (!kind) return;
    if (kind === 'transfer') {
      const amount = title.trim();
      if (!amount || Number.isNaN(Number(amount))) {
        setError('請輸入有效的金額');
        return;
      }
      onSend({
        kind,
        title: `NT$ ${Number(amount).toLocaleString()}`,
        detail: detail.trim() || '無備註',
      });
    } else if (kind === 'image') {
      const desc = title.trim();
      if (!desc && !imageUrl.trim()) {
        setError('請輸入畫面描述或貼上圖片網址');
        return;
      }
      onSend({ kind, title: desc, detail: desc || '圖片', imageUrl: imageUrl.trim() || undefined });
    } else {
      const name = title.trim();
      if (!name) {
        setError(kind === 'food' ? '請輸入餐點名稱' : '請輸入禮物名稱');
        return;
      }
      onSend({ kind, title: name, detail: name });
    }
  };

  const reset = () => {
    setKind(null);
    setTitle('');
    setDetail('');
    setImageUrl('');
    setError(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-end justify-center animate-fade-in"
      onClick={() => {
        reset();
        onClose();
      }}
    >
      <div
        className="bg-base-800 w-full max-w-lg rounded-t-2xl p-5 pb-[calc(env(safe-area-inset-bottom)+20px)] animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {!kind ? (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white">生活互動</h2>
              <button onClick={onClose} className="text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-3">
              {MENU.map((m) => (
                <button
                  key={m.kind}
                  onClick={() => setKind(m.kind)}
                  className="flex flex-col items-center gap-1.5 py-3 rounded-xl bg-base-700 active:scale-95 transition-transform"
                >
                  <span className="text-2xl">{m.emoji}</span>
                  <span className="text-[11px] text-gray-300">{m.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-white flex items-center gap-1.5">
                <span className="text-lg">{current?.emoji}</span> {current?.label}
              </h2>
              <button onClick={reset} className="text-gray-400">
                <X size={20} />
              </button>
            </div>
            <div className="space-y-3">
              {kind === 'transfer' ? (
                <input
                  className="input-dark"
                  inputMode="decimal"
                  placeholder="金額（如：520）"
                  value={title}
                  onChange={(e) => setTitle(e.target.value.replace(/[^\d.]/g, ''))}
                  autoFocus
                />
              ) : (
                <input
                  className="input-dark"
                  placeholder={
                    kind === 'food'
                      ? '餐點名稱（如：霜淇淋牛肉麵＋珍珠奶茶）'
                      : kind === 'gift'
                        ? '禮物名稱（如：一束向日葵）'
                        : '畫面描述（如：雨中的車站月台）'
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              )}
              {kind === 'transfer' && (
                <input
                  className="input-dark"
                  placeholder="備註（如：請你喝飲料）"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                />
              )}
              {kind === 'image' && (
                <input
                  className="input-dark"
                  placeholder="或貼上圖片網址（選填）"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              )}
              {kind === 'transfer' && (
                <div className="flex gap-1.5 flex-wrap">
                  {['52', '131', '520', '1314'].map((amt) => (
                    <button
                      key={amt}
                      onClick={() => setTitle(amt)}
                      className={`tag-pill transition-colors ${title === amt ? 'bg-accent text-white' : ''}`}
                    >
                      {amt}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {error && <p className="text-red-400 text-xs mt-3">{error}</p>}
            <button
              onClick={submit}
              className="btn-accent w-full py-3 mt-4 flex items-center justify-center gap-2"
            >
              送出
            </button>
          </>
        )}
      </div>
    </div>
  );
}
