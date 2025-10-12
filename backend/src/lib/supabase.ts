import { createClient, SupabaseClient } from '@supabase/supabase-js';

let supabase: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!supabase) {
    const url = process.env.SUPABASE_URL || 'https://placeholder.supabase.co';
    const key = process.env.SUPABASE_ANON_KEY || 'placeholder_key';
    supabase = createClient(url, key);
  }
  return supabase;
}

export function subscribeToNotifications(userId: string, callback: (payload: any) => void) {
  return getSupabase()
    .channel(`user:${userId}`)
    .on('postgres_changes', { 
      event: 'INSERT', 
      schema: 'public', 
      table: 'notifications',
      filter: `user_id=eq.${userId}` 
    }, callback)
    .subscribe();
}
