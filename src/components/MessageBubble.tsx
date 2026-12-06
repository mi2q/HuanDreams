import { useState } from 'react';
import {
  Copy,
  Check,
  Pencil,
  Trash2,
  Bookmark,
  GitBranch,
  RotateCcw,
  History,
  X,
} from 'lucide-react';

interface Props {
  role: 'user' | 'assistant';
  content: string;
  showNarration: boolean;
  minimal: boolean;
  bookmarked: boolean;
  onRegenerate: () => void;
  onEdit: (content: string) => void;
  onDelete: () => void;
  onBookmark: () => void;
  onBranch: () => void;
  onRewind: () => void;
}

interface Segment {
  type: 'narration' | 'dialogue';
  text: string;
}

/** Parse *narration* and dialogue text into styled segments. */
function parseSegments(content: string): Segment[] {
  const segments: Segment[] = [];
  const regex = /\*([^*]+)\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match.index > last) {
      segments.push({ type: 'dialogue', text: content.slice(last, match.index) });
    }
    segments.push({ type: 'narration', text: match[1] });
    last = match.index + match[0].length;
  }
  if (last < content.length) {
    segments.push({ type: 'dialogue', text: content.slice(last) });
  }
  return segments.filter((s) => s.text.trim());
}

export default function MessageBubble(props: Props) {
  const {
    role,
    content,
    showNarration,
    minimal,
    bookmarked,
    onRegenerate,
    onEdit,
    onDelete,
    onBookmark,
    onBranch,
    onRewind,
  } = props;

  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);
  const [copied, setCopied] = useState(false);

  const isUser = role === 'user';
  const segments = parseSegments(content).filter(
    (s) => showNarration || s.type === 'dialogue'
  );
  const plain = content.replace(/\*/g, '');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plain);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
      <div className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div
          onClick={() => setMenuOpen((o) => !o)}
          className={`px-3.5 py-2.5 text-sm leading-relaxed cursor-pointer active:opacity-80 transition-opacity ${
            isUser
              ? 'bg-accent text-white rounded-2xl rounded-br-md'
              : minimal
                ? 'bg-base-700 text-gray-100 rounded-2xl rounded-bl-md'
                : 'bg-base-800 text-gray-100 rounded-2xl rounded-bl-md border border-base-700'
          } ${bookmarked && !isUser ? 'ring-1 ring-accent/50' : ''}`}
        >
          {editing ? (
            <div className="flex flex-col gap-2 min-w-48">
              <textarea
                className="input-dark text-xs min-h-16"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              <div className="flex gap-2 justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditing(false);
                  }}
                  className="text-xs text-gray-400 px-2 py-1"
                >
                  取消
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(draft);
                    setEditing(false);
                  }}
                  className="text-xs text-accent px-2 py-1"
                >
                  儲存
                </button>
              </div>
            </div>
          ) : (
            segments.map((s, i) =>
              s.type === 'narration' ? (
                <em key={i} className="text-gray-400 italic block py-0.5">
                  *{s.text.trim()}*
                </em>
              ) : (
                <span key={i} className="whitespace-pre-wrap">
                  {s.text}
                </span>
              )
            )
          )}
        </div>

        {menuOpen && !editing && (
          <div
            className={`card flex items-center gap-0.5 px-1 py-1 mt-1 shadow-lg animate-pop ${
              isUser ? 'self-end' : ''
            }`}
          >
            {isUser && (
              <ToolBtn label="重新生成" onClick={() => { setMenuOpen(false); onRegenerate(); }}>
                <RotateCcw size={14} />
              </ToolBtn>
            )}
            <ToolBtn
              label="編輯"
              onClick={() => {
                setDraft(content);
                setEditing(true);
                setMenuOpen(false);
              }}
            >
              <Pencil size={14} />
            </ToolBtn>
            <ToolBtn label="書籤" active={bookmarked} onClick={() => { onBookmark(); setMenuOpen(false); }}>
              <Bookmark size={14} />
            </ToolBtn>
            <ToolBtn label="複製支線" onClick={() => { onBranch(); setMenuOpen(false); }}>
              <GitBranch size={14} />
            </ToolBtn>
            <ToolBtn label="回溯" onClick={() => { onRewind(); setMenuOpen(false); }}>
              <History size={14} />
            </ToolBtn>
            <ToolBtn label="複製" onClick={copy}>
              {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
            </ToolBtn>
            <ToolBtn label="刪除" onClick={() => { onDelete(); setMenuOpen(false); }}>
              <Trash2 size={14} className="text-red-400" />
            </ToolBtn>
            <ToolBtn label="關閉" onClick={() => setMenuOpen(false)}>
              <X size={14} />
            </ToolBtn>
          </div>
        )}
      </div>
    </div>
  );
}

function ToolBtn({
  children,
  label,
  onClick,
  active,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
}) {
  return (
    <button
      title={label}
      onClick={onClick}
      className={`p-2 rounded-lg active:scale-90 transition-transform ${
        active ? 'text-accent' : 'text-gray-400 hover:text-gray-200'
      }`}
    >
      {children}
    </button>
  );
}
