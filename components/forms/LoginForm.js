'use client';

import Link from 'next/link';
import { useState } from 'react';
import AuthCard from './AuthCard';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';

export default function LoginForm({ linkError }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(linkError ? 'That reset link is invalid or has expired. Request a new one.' : '');

  async function submit(event) {
    event.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    const { error: failure } = await createClient().auth.signInWithPassword({ email: email.trim(), password });
    if (failure) {
      setBusy(false);
      return setError(failure.message);
    }
    window.location.assign('/admin/dashboard');
  }

  return (
    <AuthCard title="Dealer login" subtitle="Manage your listings and enquiries">
      <form className="form" onSubmit={submit} method="post">
        <label>Email<input name="email" type="email" required autoComplete="username" /></label>
        <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
        <Alert>{error}</Alert>
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p><Link href="/forgot-password">Forgot password?</Link></p>
    </AuthCard>
  );
}
