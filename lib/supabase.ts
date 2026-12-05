import { createClient } from '@supabase/supabase-js';

const globalProcess = (globalThis as unknown as {
  process?: { env?: Record<string, string | undefined> };
}).process;

const supabaseUrl = globalProcess?.env?.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = globalProcess?.env?.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const supabase =
  supabaseUrl && supabaseAnonKey
    ? createClient(supabaseUrl, supabaseAnonKey)
    : null;