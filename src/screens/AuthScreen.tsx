import { useState } from 'react';
import { KeyRound, Sparkles } from 'lucide-react';
import { supabase, emailForUsername } from '../lib/supabase';

export default function AuthScreen({
  onSignedIn,
}: {
  onSignedIn: (userId: string, nickname: string) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    const name = username.trim();
    if (!/^[a-zA-Z0-9_]{3,24}$/.test(name)) {
      setError('使用者代號需為 3-24 個英數或底線字元');
      return;
    }
    if (password.length < 6) {
      setError('密碼至少 6 位');
      return;
    }
    setLoading(true);
    const email = emailForUsername(name);
    try {
      if (mode === 'register') {
        const { data, error: e } = await supabase.auth.signUp({ email, password });
        if (e) throw e;
        if (!data.session) throw new Error('註冊失敗，請改用其他代號或稍後再試');
        onSignedIn(data.session.user.id, name);
      } else {
        const { data, error: e } = await supabase.auth.signInWithPassword({ email, password });
        if (e) throw e;
        if (data.session) onSignedIn(data.session.user.id, name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '發生錯誤，請再試一次');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-center px-6 bg-base-950 animate-fade-in">
      <div className="max-w-sm w-full mx-auto">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="text-accent" size={28} />
          <h1 className="text-3xl font-bold text-white">幻幻</h1>
        </div>
        <p className="text-gray-400 text-sm mb-8">你的 AI 伴侶，跨裝置雲端同步。</p>

        <div className="flex gap-2 mb-6 bg-base-800 p-1 rounded-full">
          {(['login', 'register'] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              className={`flex-1 py-2 rounded-full text-sm font-medium transition-colors ${
                mode === m ? 'bg-accent text-white' : 'text-gray-400'
              }`}
            >
              {m === 'login' ? '登入' : '註冊'}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div className="relative">
            <KeyRound size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              className="input-dark pl-10"
              placeholder="使用者代號 (Username)"
              value={username}
              autoCapitalize="none"
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
          <input
            className="input-dark"
            type="password"
            placeholder="密碼"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>

        {error && <p className="text-red-400 text-xs mt-3">{error}</p>}

        <button
          onClick={submit}
          disabled={loading}
          className="btn-accent w-full py-3 mt-6 disabled:opacity-50"
        >
          {loading ? '處理中…' : mode === 'login' ? '登入' : '註冊並開始'}
        </button>
        <p className="text-gray-600 text-[11px] text-center mt-4">
          免信箱驗證：只需自訂代號與密碼即可雲端同步
        </p>
      </div>
    </div>
  );
}
