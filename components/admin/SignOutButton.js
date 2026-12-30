'use client';

import { useState } from 'react';
import Icon from '@/components/shared/Icon';
import { createClient } from '@/lib/supabase/client';

export default function SignOutButton({ className }) {
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    await createClient().auth.signOut({ scope: 'local' });
    window.location.assign('/login');
  }
  return (
    <button type="button" className={className} onClick={signOut} disabled={busy}>
      <Icon name="logout" /> {busy ? 'Signing out…' : 'Log out'}
    </button>
  );
}
