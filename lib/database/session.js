import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

// Verifies the logged-in user with Supabase Auth and loads their dealer profile.
export const getSessionDealer = cache(async () => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: dealer, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return { supabase, user, dealer };
});

// For admin pages: the layout shows the "no access" screen for everyone else.
export async function requireDealer() {
  const session = await getSessionDealer();
  return session.dealer?.is_active ? session : null;
}
