import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';

// Support both env var names to be extra safe
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

// Safe initialization - won't crash if env variables are missing
let supabase: any;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('⚠️ Supabase not configured - using local storage mode');

  // Create a safe mock client that won't crash
  supabase = {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: (callback: any) => {
        callback('INITIAL_SESSION', null);
        return { data: { subscription: { unsubscribe: () => {} } } } as any;
      },
      getUser: async () => ({ data: { user: null }, error: null }),
      signUp: async () => ({ data: null, error: { message: 'Auth disabled - Supabase not configured' } }),
      signInWithPassword: async () => ({ data: null, error: { message: 'Auth disabled - Supabase not configured' } }),
      signInWithOAuth: async () => ({ data: null, error: { message: 'Auth disabled - Supabase not configured' } }),
      signOut: async () => ({ error: null }),
      resetPasswordForEmail: async () => ({ error: { message: 'Auth disabled - Supabase not configured' } }),
    },
    from: (_table: string) => ({
      select: async () => ({ data: [], error: null }),
      insert: async () => ({ data: null, error: { message: 'Database disabled - Supabase not configured' } }),
      upsert: async () => ({ data: null, error: { message: 'Database disabled - Supabase not configured' } }),
      update: async () => ({ data: null, error: { message: 'Database disabled - Supabase not configured' } }),
      delete: async () => ({ data: null, error: { message: 'Database disabled - Supabase not configured' } }),
      eq: function() { return this; },
      order: function() { return this; },
      single: async function() { return { data: null, error: null } },
    }),
  };
} else {
  // Normal initialization when env variables exist
  supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      storage: localStorage,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  console.log('✅ Supabase connected');
}

export { supabase };
