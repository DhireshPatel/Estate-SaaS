import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_URL, SUPABASE_KEY } from './config';

// Browser client. It carries the dealer's session; RLS limits what it can do.
export function createClient() {
  return createBrowserClient(SUPABASE_URL, SUPABASE_KEY);
}
