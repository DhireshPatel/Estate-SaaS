import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Target of the password reset email. Supports both Supabase link styles.
export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const type = url.searchParams.get('type');
  const requested = url.searchParams.get('next') || '/reset-password';
  // only same-site paths, to prevent open redirects
  const next = /^\/(?![/\\])[\w\-/]*$/.test(requested) ? requested : '/reset-password';

  const supabase = await createClient();
  let error = true;
  if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else if (tokenHash && type) ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));

  return NextResponse.redirect(new URL(error ? '/login?error=link' : next, url.origin));
}
