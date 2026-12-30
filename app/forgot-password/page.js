'use client';

import Link from 'next/link';
import { useState } from 'react';
import AuthCard from '@/components/forms/AuthCard';
import { Alert } from '@/components/shared/Feedback';
import { createClient } from '@/lib/supabase/client';

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get('email').trim();
    setBusy(true);
    setError('');
    const { error: failure } = await createClient().auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
    });
    setBusy(false);
    if (failure) return setError(failure.message);
    setSent(true);
  }

  return (
    <AuthCard title="Forgot password" subtitle="We will email you a reset link">
      {sent ? (
        <Alert type="success">If an account exists for that email, a reset link is on its way. Open it in this same browser.</Alert>
      ) : (
        <form className="form" onSubmit={submit} method="post">
          <label>Email<input name="email" type="email" required autoComplete="email" /></label>
          <Alert>{error}</Alert>
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <p><Link href="/login">Back to login</Link></p>
    </AuthCard>
  );
}
