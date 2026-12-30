import AdminShell from '@/components/admin/AdminShell';
import SignOutButton from '@/components/admin/SignOutButton';
import { EmptyState, SetupNotice } from '@/components/shared/Feedback';
import { getSessionDealer } from '@/lib/database/session';
import { isConfigured } from '@/lib/supabase/config';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dealer admin', robots: { index: false } };

export default async function AdminLayout({ children }) {
  if (!isConfigured) return <SetupNotice />;
  const { dealer } = await getSessionDealer();

  if (!dealer?.is_active) {
    return (
      <div className="container section">
        <EmptyState icon="shield" title="No dealer access">
          <p>This account is not set up as an active dealer. Please contact the platform owner.</p>
          <SignOutButton className="btn btn-primary" />
        </EmptyState>
      </div>
    );
  }

  return <AdminShell dealer={{ name: dealer.business_name, slug: dealer.slug, logo: dealer.logo_url }}>{children}</AdminShell>;
}
