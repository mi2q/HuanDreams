/*
# Create 幻幻 (HuanHuan) core tables

1. Plain-English explanation
   This app is an AI companion chat app. Users sign in with a username/password.
   Each user creates AI characters, chats with them in sessions, and exchanges
   messages. Five tables back this: user_settings, characters, chat_sessions,
   messages, lorebooks.

2. New Tables
   - `user_settings`: one row per user. Stores the OpenRouter API key, custom
     model name, and global user persona.
   - `characters`: user-created AI characters (name, subtitle, avatar, portrait,
     tags, system prompt, greeting, relationship start date, user's role in the
     story, optional 4-digit room pin).
   - `chat_sessions`: one conversation between the user and a character. Tracks
     affection points, mode (story / dm), and whether narration is shown.
   - `messages`: individual chat messages inside a session, with role, content,
     bookmark flag, and optional branch source for branching conversations.
   - `lorebooks`: reserved table for world-building lore entries, scoped to a
     character.

3. Modified Tables
   - None (all tables are new).

4. Security
   - RLS is ENABLED on every table.
   - All policies are scoped TO authenticated with owner predicate auth.uid() = user_id.
   - INSERT policies use the DEFAULT auth.uid() pattern (user_id defaults to auth.uid()).
   - Explicit GRANTs to authenticated for the verbs the app uses; no anon access.

5. Important Notes
   - user_id columns default to auth.uid() so client inserts may omit it.
   - messages reference chat_sessions with ON DELETE CASCADE.
   - chat_sessions reference characters with ON DELETE CASCADE.
*/

CREATE TABLE IF NOT EXISTS user_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  openrouter_api_key text,
  model_name text DEFAULT 'gryphe/mythomax-l2-13b',
  user_persona text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS characters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  subtitle text,
  avatar_url text,
  portrait_url text,
  tags text,
  system_prompt text,
  greeting text,
  world_view text,
  signature_line text,
  acquaintance_date date DEFAULT CURRENT_DATE,
  user_role text,
  room_pin text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  mode text NOT NULL DEFAULT 'story' CHECK (mode IN ('story', 'dm')),
  affection integer NOT NULL DEFAULT 0,
  show_narration boolean NOT NULL DEFAULT true,
  adult_mode boolean NOT NULL DEFAULT false,
  branched_from uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant')),
  content text NOT NULL,
  bookmarked boolean NOT NULL DEFAULT false,
  branched_from uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS lorebooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id uuid REFERENCES characters(id) ON DELETE CASCADE,
  title text NOT NULL,
  content text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_characters_user ON characters(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_character ON chat_sessions(character_id);
CREATE INDEX IF NOT EXISTS idx_messages_session ON messages(session_id, created_at);

ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE lorebooks ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_settings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON characters TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON chat_sessions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON lorebooks TO authenticated;

-- user_settings: one row per user, readable/writable by its owner
DROP POLICY IF EXISTS "settings_select_own" ON user_settings;
CREATE POLICY "settings_select_own" ON user_settings FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "settings_insert_own" ON user_settings;
CREATE POLICY "settings_insert_own" ON user_settings FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "settings_update_own" ON user_settings;
CREATE POLICY "settings_update_own" ON user_settings FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "settings_delete_own" ON user_settings;
CREATE POLICY "settings_delete_own" ON user_settings FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- characters
DROP POLICY IF EXISTS "characters_select_own" ON characters;
CREATE POLICY "characters_select_own" ON characters FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "characters_insert_own" ON characters;
CREATE POLICY "characters_insert_own" ON characters FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "characters_update_own" ON characters;
CREATE POLICY "characters_update_own" ON characters FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "characters_delete_own" ON characters;
CREATE POLICY "characters_delete_own" ON characters FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- chat_sessions
DROP POLICY IF EXISTS "sessions_select_own" ON chat_sessions;
CREATE POLICY "sessions_select_own" ON chat_sessions FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "sessions_insert_own" ON chat_sessions;
CREATE POLICY "sessions_insert_own" ON chat_sessions FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "sessions_update_own" ON chat_sessions;
CREATE POLICY "sessions_update_own" ON chat_sessions FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "sessions_delete_own" ON chat_sessions;
CREATE POLICY "sessions_delete_own" ON chat_sessions FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- messages
DROP POLICY IF EXISTS "messages_select_own" ON messages;
CREATE POLICY "messages_select_own" ON messages FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "messages_insert_own" ON messages;
CREATE POLICY "messages_insert_own" ON messages FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "messages_update_own" ON messages;
CREATE POLICY "messages_update_own" ON messages FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "messages_delete_own" ON messages;
CREATE POLICY "messages_delete_own" ON messages FOR DELETE
TO authenticated USING (auth.uid() = user_id);

-- lorebooks
DROP POLICY IF EXISTS "lorebooks_select_own" ON lorebooks;
CREATE POLICY "lorebooks_select_own" ON lorebooks FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "lorebooks_insert_own" ON lorebooks;
CREATE POLICY "lorebooks_insert_own" ON lorebooks FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "lorebooks_update_own" ON lorebooks;
CREATE POLICY "lorebooks_update_own" ON lorebooks FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "lorebooks_delete_own" ON lorebooks;
CREATE POLICY "lorebooks_delete_own" ON lorebooks FOR DELETE
TO authenticated USING (auth.uid() = user_id);