// All queries used by the public website. RLS already hides drafts, sold and
// rented listings from anonymous visitors; the filters here make that explicit.
import { cache } from 'react';
import { createPublicClient } from '@/lib/supabase/public';
import { PURPOSES, CATEGORIES, PROPERTY_TYPES, FURNISHING } from '@/lib/helpers/constants';

const CARD = '*, property_images(image_url, is_cover, display_order)';
export const PAGE_SIZE = 9;

function check({ data, error, count }) {
  if (error) throw new Error(error.message);
  return { data, count };
}

export const getDealer = cache(async (slug) => {
  const supabase = createPublicClient();
  return check(await supabase.from('profiles').select('*').eq('slug', slug).maybeSingle()).data;
});

function live(dealerId, options) {
  return createPublicClient()
    .from('properties')
    .select(CARD, options)
    .eq('dealer_id', dealerId)
    .eq('is_published', true)
    .eq('status', 'available');
}

export async function getHomeData(dealerId) {
  const supabase = createPublicClient();
  const [featured, recent, types, testimonials] = await Promise.all([
    live(dealerId).eq('is_featured', true).order('created_at', { ascending: false }).limit(6),
    live(dealerId).order('created_at', { ascending: false }).limit(6),
    supabase.from('properties').select('property_type').eq('dealer_id', dealerId)
      .eq('is_published', true).eq('status', 'available').limit(1000),
    supabase.from('testimonials').select('*').eq('dealer_id', dealerId)
      .order('created_at', { ascending: false }).limit(6),
  ]);
  const counts = {};
  check(types).data.forEach((r) => { counts[r.property_type] = (counts[r.property_type] || 0) + 1; });
  return {
    featured: check(featured).data,
    recent: check(recent).data,
    counts,
    testimonials: check(testimonials).data,
  };
}

const number = (v) => (v !== undefined && v !== '' && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);

export async function searchProperties(dealerId, params) {
  let query = live(dealerId, { count: 'exact' });

  if (Object.hasOwn(PURPOSES, params.purpose)) query = query.eq('purpose', params.purpose);
  if (Object.hasOwn(CATEGORIES, params.category)) query = query.eq('category', params.category);
  if (Object.hasOwn(PROPERTY_TYPES, params.type)) query = query.eq('property_type', params.type);
  if (Object.hasOwn(FURNISHING, params.furnishing)) query = query.eq('furnishing', params.furnishing);

  // strip characters that have a meaning in PostgREST filter syntax
  const location = String(params.location || '').replace(/[,()"\\%*_:]/g, ' ').trim().slice(0, 60);
  if (location) {
    query = query.or(['city', 'locality', 'address', 'title'].map((c) => `${c}.ilike.%${location}%`).join(','));
  }
  if (number(params.min) !== null) query = query.gte('price', number(params.min));
  if (number(params.max) !== null) query = query.lte('price', number(params.max));
  if (number(params.beds) !== null) query = query.gte('bedrooms', Math.floor(number(params.beds)));
  if (number(params.baths) !== null) query = query.gte('bathrooms', Math.floor(number(params.baths)));

  if (params.sort === 'price_asc') query = query.order('price', { ascending: true });
  else if (params.sort === 'price_desc') query = query.order('price', { ascending: false });
  query = query.order('created_at', { ascending: false });

  const page = Math.min(Math.max(Math.floor(number(params.page) || 1), 1), 10000);
  const from = (page - 1) * PAGE_SIZE;
  const result = await query.range(from, from + PAGE_SIZE - 1);
  // a page number past the end is not an error for the visitor
  if (result.error?.code === 'PGRST103') return { properties: [], total: 0, page };
  const { data, count } = check(result);
  return { properties: data, total: count || 0, page };
}

export const isUuid = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export const getProperty = cache(async (dealerId, id) => {
  if (!isUuid(id)) return null;
  return check(await live(dealerId).eq('id', id).maybeSingle()).data;
});

export async function getSimilar(property) {
  const { data } = check(
    await live(property.dealer_id)
      .eq('purpose', property.purpose)
      .eq('category', property.category)
      .neq('id', property.id)
      .order('created_at', { ascending: false })
      .limit(12),
  );
  // same type first, then same city
  const score = (p) => (p.property_type === property.property_type ? 2 : 0) + (p.city === property.city ? 1 : 0);
  return data.sort((a, b) => score(b) - score(a)).slice(0, 3);
}
