import { X, Check } from 'lucide-react';
import MessageBubble from './MessageBubble';
import type { ChatMessage } from '../lib/types';

export default function ScreenshotPreview({
  messages,
  characterName,
  characterAvatar,
  onClose,
}: {
  messages: ChatMessage[];
  characterName: string;
  characterAvatar: string | null;
  onClose: () => void;
}) {
  const now = new Date().toLocaleString('zh-TW', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 animate-fade-in flex flex-col">
      <div className="flex items-center justify-between px-4 h-12 bg-base-900 border-b border-base-700">
        <p className="text-sm text-white font-medium">長圖預覽（截圖保存）</p>
        <div className="flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-2 text-gray-400"
            aria-label="關閉"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-4">
        <div className="max-w-md mx-auto bg-base-950 rounded-2xl p-4 border border-base-700">
          <div className="flex items-center gap-2.5 pb-3 mb-3 border-b border-base-700">
            {characterAvatar ? (
              <img
                src={characterAvatar}
                alt={characterName}
                className="w-9 h-9 rounded-full object-cover"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-accent flex items-center justify-center text-white text-sm font-bold">
                {characterName.slice(0, 1)}
              </div>
            )}
            <div>
              <p className="text-sm text-white font-medium">{characterName}</p>
              <p className="text-[10px] text-gray-500">{now} 的對話記錄</p>
            </div>
          </div>
          <div className="space-y-3">
            {messages.map((m) => (
              <MessageBubble
                key={m.id}
                role={m.role}
                content={m.content}
                bookmarked={false}
                showNarration={false}
                minimal={false}
              />
            ))}
          </div>
          <p className="text-center text-[10px] text-gray-600 mt-4 pt-3 border-t border-base-700">
            由《幻幻》生成
          </p>
        </div>
      </div>

      <div className="px-4 pb-[calc(env(safe-area-inset-bottom)+16px)] pt-2 bg-base-900 border-t border-base-700">
        <div className="max-w-md mx-auto">
          <button
            onClick={onClose}
            className="btn-accent w-full py-3 flex items-center justify-center gap-2"
          >
            <Check size={17} /> 完成，返回聊天
          </button>
          <p className="text-center text-[10px] text-gray-500 mt-2">
            提示：使用手機或電腦的截圖功能，將這個乾淨畫面保存下來
          </p>
        </div>
      </div>
    </div>
  );
}
