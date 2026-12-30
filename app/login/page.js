import LoginForm from '@/components/forms/LoginForm';
import { SetupNotice } from '@/components/shared/Feedback';
import { isConfigured } from '@/lib/supabase/config';

export const metadata = { title: 'Dealer login' };

export default async function LoginPage({ searchParams }) {
  if (!isConfigured) return <SetupNotice />;
  const { error } = await searchParams;
  return <LoginForm linkError={error === 'link'} />;
}
