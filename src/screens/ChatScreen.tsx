import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Flame, MoreVertical, Bookmark, X, Loader2, Sparkles } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { callOpenRouter, DEFAULT_MODEL } from '../lib/openrouter';
import {
  buildStoryPrompt,
  buildDmPrompt,
  SUGGEST_SYSTEM,
  QUICK_COMMANDS,
} from '../lib/prompts';
import { affectionStage, stageProgress, daysKnown } from '../lib/affection';
import MessageBubble from '../components/MessageBubble';
import SuggestModal from '../components/SuggestModal';
import type { ChatSession, ChatMessage, Character, UserSettings } from '../lib/types';

export default function ChatScreen({
  session,
  character,
  nickname,
  settings,
  onSettingsChange,
  onExit,
}: {
  session: ChatSession;
  character: Character | null;
  nickname: string;
  settings: UserSettings | null;
  onSettingsChange: (s: UserSettings | null) => void;
  onExit: () => void;
}) {
  const [mode, setMode] = useState<'story' | 'dm'>(session.mode);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [affection, setAffection] = useState(session.affection);
  const [showNarration, setShowNarration] = useState(session.show_narration);
  const [adultMode, setAdultMode] = useState(session.adult_mode);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [bookmarkFilter, setBookmarkFilter] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const apiKey = settings?.openrouter_api_key ?? '';
  const model = settings?.model_name || DEFAULT_MODEL;

  useEffect(() => {
    (async () => {
      const { data, error: e } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', session.id)
        .order('created_at', { ascending: true });
      if (!e && data) {
        setMessages(data);
        if (data.length === 0 && character?.greeting) {
          await supabase.from('messages').insert({
            user_id: session.user_id,
            session_id: session.id,
            role: 'assistant',
            content: character.greeting,
          });
          const { data: seeded } = await supabase
            .from('messages')
            .select('*')
            .eq('session_id', session.id)
            .order('created_at', { ascending: true });
          if (seeded) setMessages(seeded);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const updateSession = async (patch: Partial<ChatSession>) => {
    const { data } = await supabase
      .from('chat_sessions')
      .update(patch)
      .eq('id', session.id)
      .select()
      .single();
    return data;
  };

  const toggleAdult = () => {
    const next = !adultMode;
    setAdultMode(next);
    updateSession({ adult_mode: next });
  };

  const toggleNarration = () => {
    const next = !showNarration;
    setShowNarration(next);
    updateSession({ show_narration: next });
  };

  const switchMode = (m: 'story' | 'dm') => {
    setMode(m);
    updateSession({ mode: m });
  };

  const systemPromptFor = (msgCount: number) => {
    if (mode === 'dm') {
      return buildDmPrompt({
        systemPrompt: character?.system_prompt ?? null,
        userPersona: character?.user_role || settings?.user_persona || null,
        nickname,
        adultMode,
      });
    }
    return buildStoryPrompt({
      systemPrompt: character?.system_prompt ?? null,
      userPersona: settings?.user_persona || null,
      userRole: character?.user_role || null,
      nickname,
      adultMode,
      isFirstMessage: msgCount <= 1,
      greeting: character?.greeting ?? null,
    });
  };

  const callAI = async (history: ChatMessage[]) => {
    const res = await callOpenRouter({
      apiKey,
      model,
      systemPrompt: systemPromptFor(history.length),
      history: history.map((m) => ({ role: m.role, content: m.content })),
    });
    return res;
  };

  const sendMessage = async (text: string, replaceFromIndex?: number) => {
    const content = text.trim();
    if (!content || sending) return;
    if (!apiKey) {
      setError('請先到「MY」頁設定 OpenRouter API Key');
      return;
    }
    setError(null);
    setSending(true);
    setInput('');

    let base = messages;
    if (typeof replaceFromIndex === 'number') {
      base = messages.slice(0, replaceFromIndex);
      const removeIds = messages.slice(replaceFromIndex).map((m) => m.id);
      if (removeIds.length) {
        await supabase.from('messages').delete().in('id', removeIds);
      }
      setMessages(base);
    }

    try {
      const { data: userMsg, error: e1 } = await supabase
        .from('messages')
        .insert({
          user_id: session.user_id,
          session_id: session.id,
          role: 'user',
          content,
        })
        .select()
        .single();
      if (e1) throw e1;
      const withUser = [...base, userMsg];
      setMessages(withUser);

      const reply = await callAI(withUser);
      const { data: aiMsg, error: e2 } = await supabase
        .from('messages')
        .insert({
          user_id: session.user_id,
          session_id: session.id,
          role: 'assistant',
          content: reply,
        })
        .select()
        .single();
      if (e2) throw e2;
      setMessages((prev) => [...prev, aiMsg]);

      if (mode === 'story') {
        const next = affection + 5;
        setAffection(next);
        updateSession({ affection: next });
      }
      updateSession({ updated_at: new Date().toISOString() });
    } catch (err) {
      setError(err instanceof Error ? err.message : '傳送失敗，請再試一次');
    } finally {
      setSending(false);
    }
  };

  const regenerate = async (index: number) => {
    const msg = messages[index];
    if (!msg || sending || !apiKey) return;
    setSending(true);
    setError(null);
    try {
      const reply = await callAI(messages.slice(0, index));
      const { data, error: e } = await supabase
        .from('messages')
        .update({ content: reply })
        .eq('id', msg.id)
        .select()
        .single();
      if (e) throw e;
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? data : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : '重新生成失敗');
    } finally {
      setSending(false);
    }
  };

  const editMessage = async (id: string, content: string) => {
    const { data, error: e } = await supabase
      .from('messages')
      .update({ content })
      .eq('id', id)
      .select()
      .single();
    if (!e && data) setMessages((prev) => prev.map((m) => (m.id === id ? data : m)));
  };

  const deleteMessage = async (id: string) => {
    await supabase.from('messages').delete().eq('id', id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const toggleBookmark = async (id: string) => {
    const msg = messages.find((m) => m.id === id);
    if (!msg) return;
    const next = !msg.bookmarked;
    const { data, error: e } = await supabase
      .from('messages')
      .update({ bookmarked: next })
      .eq('id', id)
      .select()
      .single();
    if (!e && data) setMessages((prev) => prev.map((m) => (m.id === id ? data : m)));
  };

  const branchFrom = async (index: number) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const uid = userData.user?.id;
      if (!uid) return;
      const { data: newSession, error: e1 } = await supabase
        .from('chat_sessions')
        .insert({
          user_id: uid,
          character_id: session.character_id,
          mode,
          affection,
          show_narration: showNarration,
          adult_mode: adultMode,
          branched_from: session.id,
        })
        .select()
        .single();
      if (e1) throw e1;
      const slice = messages.slice(0, index + 1);
      if (slice.length) {
        const { error: e2 } = await supabase.from('messages').insert(
          slice.map((m) => ({
            user_id: uid,
            session_id: newSession.id,
            role: m.role,
            content: m.content,
          }))
        );
        if (e2) throw e2;
      }
      onExit();
    } catch (err) {
      setError(err instanceof Error ? '建立支線失敗' : '建立支線失敗');
    }
  };

  const rewindTo = async (index: number) => {
    const remove = messages.slice(index + 1);
    if (remove.length) {
      await supabase.from('messages').delete().in('id', remove.map((m) => m.id));
    }
    setMessages((prev) => prev.slice(0, index + 1));
  };

  const findInspiration = async () => {
    if (!apiKey) {
      setError('請先到「MY」頁設定 OpenRouter API Key');
      return;
    }
    setSuggestLoading(true);
    setSuggestOpen(true);
    setSuggestions([]);
    try {
      const recent = messages.slice(-6).map((m) => ({ role: m.role, content: m.content }));
      const raw = await callOpenRouter({
        apiKey,
        model,
        systemPrompt: SUGGEST_SYSTEM,
        history: recent,
      });
      const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
      setSuggestions(Array.isArray(parsed) ? parsed.slice(0, 3) : []);
    } catch {
      setSuggestions([]);
    } finally {
      setSuggestLoading(false);
    }
  };

  const stage = affectionStage(affection);
  const progress = stageProgress(affection);
  const visible = bookmarkFilter ? messages.filter((m) => m.bookmarked) : messages;

  return (
    <div className="min-h-screen bg-base-950 animate-fade-in flex flex-col">
      {/* Top bars */}
      <div className="sticky top-0 z-30 bg-base-900/95 backdrop-blur border-b border-base-700">
        <div className="flex items-center gap-2 px-3 h-12">
          <button onClick={onExit} className="p-2 text-gray-300 active:scale-90 transition-transform">
            <ArrowLeft size={20} />
          </button>
          <p className="flex-1 text-sm font-medium text-white truncate">
            {character?.name ?? '聊天'}
            <span className="text-gray-500 text-[11px] ml-2">
              {mode === 'dm' ? 'DM 私訊' : '劇情模式'}
            </span>
          </p>
          <button
            onClick={toggleAdult}
            className={`flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] transition-colors ${
              adultMode ? 'bg-accent text-white' : 'bg-base-700 text-gray-400'
            }`}
          >
            <Flame size={13} />
            火苗 18+
          </button>
          <button
            onClick={() => setDrawerOpen(true)}
            className="p-2 text-gray-300 active:scale-90 transition-transform"
          >
            <MoreVertical size={20} />
          </button>
        </div>

        {mode === 'story' && (
          <div className="flex items-center gap-3 px-4 pb-2.5">
            <span className="text-accent text-xs font-semibold shrink-0">{stage.title}</span>
            <div className="flex-1 h-1.5 bg-base-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-accent rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(4, progress * 100))}%` }}
              />
            </div>
            <span className="text-gray-500 text-[11px] shrink-0">
              {affection}・認識 {daysKnown(character?.acquaintance_date ?? null)} 天
            </span>
          </div>
        )}

        <div className="flex px-3 pb-2 gap-1.5">
          {(['story', 'dm'] as const).map((m) => (
            <button
              key={m}
              onClick={() => switchMode(m)}
              className={`flex-1 py-1.5 rounded-full text-xs transition-colors ${
                mode === m ? 'bg-accent text-white' : 'bg-base-800 text-gray-400'
              }`}
            >
              {m === 'story' ? '劇情模式（A）' : 'DM 私訊（B）'}
            </button>
          ))}
        </div>
      </div>

      {/* Bookmark filter banner */}
      {bookmarkFilter && (
        <div className="flex items-center justify-between px-4 py-2 bg-accent/10 text-accent-light text-xs">
          <span className="flex items-center gap-1">
            <Bookmark size={13} /> 書籤檢視（{visible.length}）
          </span>
          <button onClick={() => setBookmarkFilter(false)} className="p-1">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 px-4 py-3 space-y-3">
        {visible.map((m, i) => (
          <MessageBubble
            key={m.id}
            role={m.role}
            content={m.content}
            bookmarked={m.bookmarked}
            showNarration={mode === 'story' && showNarration}
            minimal={mode === 'dm'}
            onRegenerate={() => regenerate(i)}
            onEdit={(c) => editMessage(m.id, c)}
            onDelete={() => deleteMessage(m.id)}
            onBookmark={() => toggleBookmark(m.id)}
            onBranch={() => branchFrom(i)}
            onRewind={() => rewindTo(i)}
          />
        ))}
        {sending && (
          <div className="flex items-center gap-2 text-gray-500 text-xs pl-2">
            <Loader2 size={14} className="animate-spin" />
            對方正在輸入…
          </div>
        )}
        {error && <p className="text-red-400 text-xs text-center">{error}</p>}
        <div ref={bottomRef} />
      </div>

      {/* Input bar */}
      <div className="sticky bottom-0 bg-base-900/95 backdrop-blur border-t border-base-700 px-3 pt-2 pb-[calc(env(safe-area-inset-bottom)+8px)]">
        {mode === 'story' && (
          <div className="flex gap-1.5 overflow-x-auto pb-2">
            <button
              onClick={() => setInput((v) => `${v}*`)}
              className="tag-pill shrink-0 hover:bg-base-600"
            >
              *(行動)*
            </button>
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                onClick={() => sendMessage(cmd)}
                className="tag-pill shrink-0 hover:bg-base-600"
              >
                {cmd}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <button
            onClick={findInspiration}
            className="shrink-0 h-10 px-3 rounded-full bg-base-700 flex items-center gap-1 text-xs text-accent-light active:scale-95 transition-transform"
          >
            <Sparkles size={14} />
            找靈感
          </button>
          <textarea
            className="input-dark flex-1 min-h-10 max-h-32 resize-none py-2.5"
            rows={1}
            placeholder={mode === 'dm' ? '傳訊息…' : '描述你的行動或說話…'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendMessage(input);
              }
            }}
          />
          <button
            onClick={() => sendMessage(input)}
            disabled={sending || !input.trim()}
            className="btn-accent h-10 w-10 shrink-0 flex items-center justify-center disabled:opacity-40"
          >
            <ArrowLeft size={18} className="rotate-90" />
          </button>
        </div>
      </div>

      {/* Settings drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 animate-fade-in"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="absolute right-0 top-0 h-full w-72 bg-base-800 p-5 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-semibold text-white">聊天室設定</h2>
              <button onClick={() => setDrawerOpen(false)} className="text-gray-400">
                <X size={20} />
              </button>
            </div>
            <button
              onClick={toggleNarration}
              className="w-full flex items-center justify-between py-3 border-b border-base-700 text-sm text-gray-200"
            >
              <span>顯示旁白（*星號*）</span>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
                  showNarration ? 'bg-accent' : 'bg-base-600'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    showNarration ? 'translate-x-4' : ''
                  }`}
                />
              </span>
            </button>
            <button
              onClick={() => setBookmarkFilter((b) => !b)}
              className="w-full flex items-center gap-2 py-3 border-b border-base-700 text-sm text-gray-200"
            >
              <Bookmark size={15} /> 書籤檢視
            </button>
            <button
              onClick={toggleAdult}
              className="w-full flex items-center justify-between py-3 text-sm text-gray-200"
            >
              <span className="flex items-center gap-2">
                <Flame size={15} className="text-accent" /> 火苗 18+ 成人模式
              </span>
              <span
                className={`w-10 h-6 rounded-full p-0.5 transition-colors ${
                  adultMode ? 'bg-accent' : 'bg-base-600'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                    adultMode ? 'translate-x-4' : ''
                  }`}
                />
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Suggestions modal */}
      {suggestOpen && (
        <SuggestModal
          loading={suggestLoading}
          suggestions={suggestions}
          onPick={(s) => {
            setInput(s);
            setSuggestOpen(false);
          }}
          onClose={() => setSuggestOpen(false)}
        />
      )}
    </div>
  );
}
