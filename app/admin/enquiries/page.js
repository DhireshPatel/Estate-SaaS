import EnquiriesManager from '@/components/admin/EnquiriesManager';
import { requireDealer } from '@/lib/database/session';

export default async function EnquiriesPage() {
  const session = await requireDealer();
  if (!session) return null;
  return <EnquiriesManager businessName={session.dealer.business_name} />;
}
