// Dealer-side writes, run in the browser with the dealer's session.
// The dealer id always comes from Supabase Auth, and RLS verifies it again.
import { PHOTO_BUCKET } from '@/lib/helpers/constants';

export async function currentDealerId(supabase) {
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) throw new Error('Your session has expired. Please log in again.');
  return user.id;
}

export function unwrap({ data, error, count }) {
  if (error) throw new Error(error.message);
  return { data, count };
}

// update/delete succeed silently when no row matches, so ask for the rows back
function requireRow(result) {
  const { data } = unwrap(result);
  if (!data?.length) throw new Error('Record not found, or you do not have access to it.');
  return data[0];
}

export async function updateProperty(supabase, id, changes) {
  return requireRow(await supabase.from('properties').update(changes).eq('id', id).select('id'));
}

export async function deleteProperty(supabase, id) {
  const { data: images } = unwrap(await supabase.from('property_images').select('storage_path').eq('property_id', id));
  requireRow(await supabase.from('properties').delete().eq('id', id).select('id'));
  await removeFiles(supabase, PHOTO_BUCKET, images.map((i) => i.storage_path));
}

export async function removeFiles(supabase, bucket, paths) {
  if (!paths.length) return;
  const { error } = await supabase.storage.from(bucket).remove(paths);
  // the database is already correct; a leftover file is harmless, so only log it
  if (error) console.warn('Could not delete files from storage:', error.message);
}

export async function updateEnquiry(supabase, id, status) {
  return requireRow(await supabase.from('enquiries').update({ status }).eq('id', id).select('id'));
}

export async function deleteEnquiry(supabase, id) {
  return requireRow(await supabase.from('enquiries').delete().eq('id', id).select('id'));
}
