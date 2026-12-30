-- =====================================================================
-- policies.sql : grants, Row Level Security and Storage.
-- Run AFTER schema.sql.
--
-- Model
--   anon          = public website visitors: read published, available data only
--   authenticated = a logged-in dealer: sees and changes ONLY their own rows
-- =====================================================================

alter table public.profiles        enable row level security;
alter table public.properties      enable row level security;
alter table public.property_images enable row level security;
alter table public.enquiries       enable row level security;
alter table public.testimonials    enable row level security;

-- ---------- table privileges (start from nothing) ----------
revoke all on public.profiles, public.properties, public.property_images,
  public.enquiries, public.testimonials from anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.properties, public.property_images, public.testimonials to anon;
grant select on public.profiles to authenticated;
-- dealers cannot change id, slug, is_active or custom_domain (platform owner only)
grant update (business_name, logo_url, profile_image_url, hero_image_url, tagline, description,
  about, why_choose_us, accent_color, phone, whatsapp_number, email, address, city, state,
  facebook_url, instagram_url, youtube_url, linkedin_url) on public.profiles to authenticated;
grant select, insert, update, delete on public.properties, public.property_images,
  public.testimonials to authenticated;
grant select, delete on public.enquiries to authenticated;
grant update (status) on public.enquiries to authenticated;
grant all on public.profiles, public.properties, public.property_images,
  public.enquiries, public.testimonials to service_role;

-- ---------- functions ----------
revoke execute on function public.create_dealer(text, text, text) from public, anon, authenticated;
revoke execute on function public.save_property_images(uuid, jsonb) from public, anon;
grant execute on function public.save_property_images(uuid, jsonb) to authenticated;
grant execute on function public.is_active_dealer() to authenticated;
grant execute on function public.submit_enquiry(uuid, uuid, text, text, text, text) to anon, authenticated;

-- ---------- profiles ----------
create policy "public reads active dealers" on public.profiles
  for select to anon using (is_active);
create policy "dealer reads own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "dealer updates own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and is_active)
  with check (id = (select auth.uid()));

-- ---------- properties ----------
create policy "public reads live listings" on public.properties
  for select to anon using (
    is_published and status = 'available'
    and exists (select 1 from public.profiles p where p.id = dealer_id and p.is_active)
  );
create policy "dealer manages own properties" on public.properties
  for all to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()))
  with check (dealer_id = (select auth.uid()) and (select public.is_active_dealer()));

-- ---------- property_images ----------
create policy "public reads images of live listings" on public.property_images
  for select to anon using (
    exists (select 1 from public.properties p where p.id = property_id)
  );
create policy "dealer manages own images" on public.property_images
  for all to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()))
  with check (
    dealer_id = (select auth.uid()) and (select public.is_active_dealer())
    and starts_with(storage_path, (select auth.uid())::text || '/')
  );

-- ---------- enquiries (inserted only through submit_enquiry) ----------
create policy "dealer reads own enquiries" on public.enquiries
  for select to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()));
create policy "dealer updates own enquiries" on public.enquiries
  for update to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()))
  with check (dealer_id = (select auth.uid()));
create policy "dealer deletes own enquiries" on public.enquiries
  for delete to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()));

-- ---------- testimonials ----------
create policy "public reads testimonials" on public.testimonials
  for select to anon using (
    exists (select 1 from public.profiles p where p.id = dealer_id and p.is_active)
  );
create policy "dealer manages own testimonials" on public.testimonials
  for all to authenticated
  using (dealer_id = (select auth.uid()) and (select public.is_active_dealer()))
  with check (dealer_id = (select auth.uid()) and (select public.is_active_dealer()));

-- =====================================================================
-- STORAGE
-- Buckets are public so photos load by URL. Writing, listing and deleting
-- are limited to the dealer's own folder:  <dealer_id>/...
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('property-images', 'property-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('dealer-assets',   'dealer-assets',   true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "dealer lists own files" on storage.objects
  for select to authenticated using (
    bucket_id in ('property-images', 'dealer-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "dealer uploads own files" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('property-images', 'dealer-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_active_dealer())
  );
create policy "dealer deletes own files" on storage.objects
  for delete to authenticated using (
    bucket_id in ('property-images', 'dealer-assets')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_active_dealer())
  );
