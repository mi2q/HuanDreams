import { X, Loader2, Sparkles } from 'lucide-react';

export default function SuggestModal({
  loading,
  suggestions,
  onPick,
  onClose,
}: {
  loading: boolean;
  suggestions: string[];
  onPick: (s: string) => void;
  onClose: () => void;
}) {
  const tones = ['溫柔', '撩人', '調皮'];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-end justify-center animate-fade-in"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-lg p-5 rounded-b-none animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white flex items-center gap-1.5">
            <Sparkles size={16} className="text-accent" /> 找靈感
          </h2>
          <button onClick={onClose} className="text-gray-400">
            <X size={20} />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-gray-400 text-sm">
            <Loader2 size={16} className="animate-spin" />
            靈感發想中…
          </div>
        ) : suggestions.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">
            沒有取得建議，請確認 API Key 後再試。
          </p>
        ) : (
          <div className="space-y-2">
            {suggestions.map((s, i) => (
              <button
                key={i}
                onClick={() => onPick(s)}
                className="w-full text-left p-3 rounded-xl bg-base-700 active:scale-[0.98] transition-transform"
              >
                <span className="text-accent-light text-[11px] mr-2">{tones[i] ?? '建議'}</span>
                <span className="text-sm text-gray-100">{s}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
