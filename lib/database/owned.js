import { notFound } from 'next/navigation';
import { isUuid } from './public';
import { requireDealer } from './session';

// One property of the logged-in dealer (404 for anyone else's id).
export async function getOwnProperty(id) {
  const session = await requireDealer();
  if (!session) return null;
  if (!isUuid(id)) notFound();
  const { data, error } = await session.supabase.from('properties')
    .select('*, property_images(*)').eq('id', id).eq('dealer_id', session.user.id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) notFound();
  return { property: data, dealer: session.dealer };
}
