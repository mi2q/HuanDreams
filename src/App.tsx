import { useEffect, useState } from 'react';
import { supabase, emailForUsername } from './lib/supabase';
import type { UserSettings, Character, ChatSession, ChatMessage } from './lib/types';
import AuthScreen from './screens/AuthScreen';
import HomeScreen from './screens/HomeScreen';
import CreateScreen from './screens/CreateScreen';
import CharacterDetail from './screens/CharacterDetail';
import ChatScreen from './screens/ChatScreen';
import ChatListScreen from './screens/ChatListScreen';
import CoupleScreen from './screens/CoupleScreen';
import MyScreen from './screens/MyScreen';
import BottomNav from './components/BottomNav';
import type { Tab } from './lib/types';

export default function App() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<null | { user_id: string; nickname: string }>(null);
  const [tab, setTab] = useState<Tab>('home');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [detailChar, setDetailChar] = useState<Character | null>(null);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setSession({
          user_id: data.session.user.id,
          nickname: (data.session.user.email ?? '').split('@')[0],
        });
      }
      setReady(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      (async () => {
        if (s) {
          setSession({ user_id: s.user.id, nickname: (s.user.email ?? '').split('@')[0] });
        } else {
          setSession(null);
          setTab('home');
          setDetailChar(null);
          setActiveSession(null);
        }
      })();
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    (async () => {
      const { data } = await supabase
        .from('user_settings')
        .select('*')
        .eq('user_id', session.user_id)
        .maybeSingle();
      setSettings(data ?? null);
    })();
  }, [session]);

  if (!ready) {
    return <div className="min-h-screen flex items-center justify-center text-gray-500">載入中…</div>;
  }

  if (!session) {
    return <AuthScreen onSignedIn={(uid, nickname) => setSession({ user_id: uid, nickname })} />;
  }

  const handleOpenCharacter = (c: Character) => {
    setDetailChar(c);
  };

  const handleStartChat = (s: ChatSession) => {
    setActiveSession(s);
    setDetailChar(null);
    setTab('chat');
  };
  const handleExitChat = () => {
    setActiveSession(null);
    setTab('home');
  };

  const screens: Record<Tab, React.ReactNode> = {
    home: (
      <HomeScreen
        nickname={session.nickname}
        onOpenCharacter={handleOpenCharacter}
      />
    ),
    chat: activeSession ? (
      <ChatScreen
        key={activeSession.id}
        session={activeSession}
        character={detailChar}
        nickname={session.nickname}
        settings={settings}
        onSettingsChange={setSettings}
        onExit={handleExitChat}
      />
    ) : (
      <ChatListScreen
        onOpenSession={(s, c) => {
          setDetailChar(c);
          setActiveSession(s);
        }}
        onOpenCharacter={handleOpenCharacter}
      />
    ),
    create: (
      <CreateScreen
        settings={settings}
        onSaved={() => setTab('home')}
      />
    ),
    couple: <CoupleScreen />,
    my: <MyScreen settings={settings} onSettingsChange={setSettings} onSignOut={() => supabase.auth.signOut()} />,
  };

  return (
    <div className="min-h-screen bg-base-950 pb-24">
      {detailChar ? (
        <CharacterDetail
          character={detailChar}
          nickname={session.nickname}
          onStart={handleStartChat}
          onBack={() => setDetailChar(null)}
        />
      ) : (
        <>
          {screens[tab]}
          <BottomNav active={tab} onChange={setTab} />
        </>
      )}
    </div>
  );
}
