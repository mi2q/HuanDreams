export interface UserSettings {
  id: string;
  user_id: string;
  openrouter_api_key: string | null;
  model_name: string | null;
  user_persona: string | null;
}

export interface Character {
  id: string;
  user_id: string;
  name: string;
  subtitle: string | null;
  avatar_url: string | null;
  portrait_url: string | null;
  tags: string | null;
  system_prompt: string | null;
  greeting: string | null;
  world_view: string | null;
  signature_line: string | null;
  acquaintance_date: string | null;
  user_role: string | null;
  room_pin: string | null;
  linked_lorebook_ids: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface ChatSession {
  id: string;
  user_id: string;
  character_id: string;
  mode: 'story' | 'dm';
  affection: number;
  show_narration: boolean;
  adult_mode: boolean;
  branched_from: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  user_id: string;
  session_id: string;
  role: 'user' | 'assistant';
  content: string;
  bookmarked: boolean;
  branched_from: string | null;
  created_at: string;
}

export interface Lorebook {
  id: string;
  user_id: string;
  character_id: string | null;
  title: string;
  content: string | null;
  keywords: string | null;
  is_global: boolean;
  created_at: string;
}

export interface CharacterMemory {
  id: string;
  character_id: string;
  user_id: string;
  memory_type: 'memo' | 'summary';
  content: string;
  is_pinned: boolean;
  created_at: string;
}

export interface LorebookMeta {
  title: string;
  content: string;
  keywords: string;
  is_global: boolean;
}

export type Tab = 'home' | 'chat' | 'create' | 'couple' | 'my';
