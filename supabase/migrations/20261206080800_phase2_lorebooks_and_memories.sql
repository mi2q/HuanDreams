/*
# Phase 2: lorebook links, built-in lorebook fields, character memories

1. Plain-English explanation
   Adds long-term memory and a lorebook (settings collection) system.
   - characters get a list of linked lorebooks.
   - lorebooks get keywords (for smart triggering), a global-always-on flag,
     and a trigger type (keyword vs always).
   - New table character_memories stores manual memos about the player and
     auto-generated story summaries, pinned entries stay on top.

2. Modified Tables
   - `characters`: add `linked_lorebook_ids uuid[] NOT NULL DEFAULT '{}'`.
   - `lorebooks`: add `keywords text DEFAULT ''`, `is_global boolean NOT NULL DEFAULT false`.

3. New Tables
   - `character_memories`:
     - id uuid PK
     - character_id uuid NOT NULL (cascade delete with character)
     - user_id uuid NOT NULL default auth.uid()
     - memory_type text CHECK in ('memo','summary')
     - content text NOT NULL
     - is_pinned boolean NOT NULL DEFAULT false
     - created_at timestamptz default now()

4. Security
   - RLS enabled on character_memories, owner-scoped (auth.uid() = user_id),
     4 separate CRUD policies TO authenticated.
   - Grants to authenticated for the CRUD verbs only.

5. Important Notes
   - Non-destructive: only ADD COLUMN IF NOT EXISTS, no drops.
   - Index on character_memories(character_id, created_at) for memory fetch.
*/

ALTER TABLE characters
  ADD COLUMN IF NOT EXISTS linked_lorebook_ids uuid[] NOT NULL DEFAULT '{}';

ALTER TABLE lorebooks
  ADD COLUMN IF NOT EXISTS keywords text DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_global boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS character_memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id uuid NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  memory_type text NOT NULL CHECK (memory_type IN ('memo', 'summary')),
  content text NOT NULL,
  is_pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_memories_character ON character_memories(character_id, created_at);

ALTER TABLE character_memories ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON character_memories TO authenticated;

DROP POLICY IF EXISTS "memories_select_own" ON character_memories;
CREATE POLICY "memories_select_own" ON character_memories FOR SELECT
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "memories_insert_own" ON character_memories;
CREATE POLICY "memories_insert_own" ON character_memories FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "memories_update_own" ON character_memories;
CREATE POLICY "memories_update_own" ON character_memories FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "memories_delete_own" ON character_memories;
CREATE POLICY "memories_delete_own" ON character_memories FOR DELETE
TO authenticated USING (auth.uid() = user_id);