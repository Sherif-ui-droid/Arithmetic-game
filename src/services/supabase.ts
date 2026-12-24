import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null = url && anonKey
  ? createClient(url, anonKey)
  : null;

export interface LeaderboardEntry {
  display_name: string;
  difficulty: number;
  mode: string;
  score: number;
  correct_answers: number;
  max_streak: number;
  created_at: string;
}
