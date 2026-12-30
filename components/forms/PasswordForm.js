'use client';

import { useState } from 'react';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';

export default function PasswordForm({ redirectTo }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const { password, confirm } = Object.fromEntries(new FormData(form));
    if (password.length < 8) return setError('Password must be at least 8 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    setDone(false);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const failure = session
      ? (await supabase.auth.updateUser({ password })).error
      : { message: 'Your reset link has expired. Please request a new one from the login page.' };
    setBusy(false);
    if (failure) return setError(failure.message);
    if (redirectTo) return window.location.assign(redirectTo);
    form.reset();
    setDone(true);
  }

  return (
    <form className="form" onSubmit={submit} method="post">
      <label>New password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <label>Confirm password<input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></label>
      <Alert>{error}</Alert>
      {done && <Alert type="success">Password updated.</Alert>}
      <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
    </form>
  );
}
