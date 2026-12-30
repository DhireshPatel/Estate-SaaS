-- =====================================================================
-- schema.sql : tables, constraints, indexes, triggers and functions.
-- Run this FIRST in Supabase > SQL Editor, then run policies.sql.
-- =====================================================================

-- ---------- profiles (one row per dealer) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  business_name text not null check (char_length(business_name) between 2 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  custom_domain text unique,
  is_active boolean not null default true,
  logo_url text,
  profile_image_url text,
  hero_image_url text,
  tagline text check (char_length(tagline) <= 160),
  description text check (char_length(description) <= 600),
  about text check (char_length(about) <= 4000),
  why_choose_us text check (char_length(why_choose_us) <= 1000),
  accent_color text not null default '#9a6b2f' check (accent_color ~ '^#[0-9a-fA-F]{6}$'),
  phone text,
  whatsapp_number text,
  email text,
  address text,
  city text,
  state text,
  facebook_url text check (facebook_url ~* '^https?://'),
  instagram_url text check (instagram_url ~* '^https?://'),
  youtube_url text check (youtube_url ~* '^https?://'),
  linkedin_url text check (linkedin_url ~* '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- properties ----------
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 150),
  description text check (char_length(description) <= 6000),
  purpose text not null check (purpose in ('sale', 'rent', 'lease')),
  category text not null check (category in ('residential', 'commercial')),
  property_type text not null check (property_type in
    ('house', 'flat', 'apartment', 'villa', 'plot', 'shop', 'office', 'warehouse', 'other')),
  price numeric(14, 2) not null check (price >= 0),
  price_period text not null default 'total' check (price_period in ('total', 'month', 'year')),
  negotiable boolean not null default false,
  city text not null,
  state text,
  locality text,
  address text,
  pincode text check (pincode ~ '^[0-9]{4,10}$'),
  bedrooms smallint check (bedrooms between 0 and 100),
  bathrooms smallint check (bathrooms between 0 and 100),
  balconies smallint check (balconies between 0 and 100),
  built_up_area numeric(12, 2) check (built_up_area >= 0),
  carpet_area numeric(12, 2) check (carpet_area >= 0),
  plot_area numeric(12, 2) check (plot_area >= 0),
  area_unit text not null default 'sqft' check (area_unit in ('sqft', 'sqyd', 'sqm')),
  furnishing text check (furnishing in ('furnished', 'semi-furnished', 'unfurnished')),
  parking boolean,
  floor_number smallint check (floor_number between -5 and 200),
  total_floors smallint check (total_floors between 0 and 200),
  property_age smallint check (property_age between 0 and 300),
  amenities text[] not null default '{}',
  status text not null default 'available' check (status in ('available', 'sold', 'rented')),
  is_published boolean not null default false,
  is_featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, dealer_id)
);

create index properties_dealer_created_idx on public.properties (dealer_id, created_at desc);
create index properties_public_idx on public.properties (dealer_id, purpose, property_type, price)
  where is_published and status = 'available';

-- ---------- property_images ----------
create table public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null,
  dealer_id uuid not null,
  image_url text not null,
  storage_path text not null unique,
  is_cover boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  -- the composite key makes it impossible to attach an image to another dealer's property
  foreign key (property_id, dealer_id) references public.properties (id, dealer_id) on delete cascade
);

create index property_images_property_idx on public.property_images (property_id, display_order);
create unique index property_images_one_cover_idx on public.property_images (property_id) where is_cover;

-- ---------- enquiries ----------
create table public.enquiries (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.profiles (id) on delete cascade,
  property_id uuid,
  property_title text,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  email text check (char_length(email) <= 120),
  message text not null check (char_length(message) between 5 and 1000),
  status text not null default 'new' check (status in ('new', 'contacted', 'resolved')),
  created_at timestamptz not null default now(),
  foreign key (property_id, dealer_id) references public.properties (id, dealer_id)
    on delete set null (property_id)
);

create index enquiries_dealer_created_idx on public.enquiries (dealer_id, created_at desc);
create index enquiries_dedupe_idx on public.enquiries (dealer_id, phone, created_at desc);

-- ---------- testimonials ----------
create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.profiles (id) on delete cascade,
  customer_name text not null check (char_length(customer_name) between 2 and 80),
  quote text not null check (char_length(quote) between 5 and 600),
  created_at timestamptz not null default now()
);

create index testimonials_dealer_idx on public.testimonials (dealer_id, created_at desc);

-- ---------- updated_at trigger ----------
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger properties_updated_at before update on public.properties
  for each row execute function public.set_updated_at();

-- ---------- helper used by the security policies ----------
create function public.is_active_dealer() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and is_active);
$$;

-- ---------- onboarding: run by the PLATFORM OWNER in the SQL editor ----------
create function public.create_dealer(p_email text, p_business_name text, p_slug text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(p_email);
  if v_id is null then
    raise exception 'No auth user with email %. Create it first in Authentication > Users.', p_email;
  end if;
  insert into public.profiles (id, business_name, slug, email)
  values (v_id, p_business_name, lower(p_slug), p_email);
  return v_id;
end $$;

-- ---------- save a property's photo list atomically ----------
-- p_images: [{"storage_path": "...", "image_url": "...", "is_cover": true}, ...] in display order.
-- Returns the storage paths that are no longer used, so the app can delete the files.
-- "security invoker": row level security still applies to the caller.
create function public.save_property_images(p_property_id uuid, p_images jsonb)
returns text[]
language plpgsql security invoker set search_path = '' as $$
declare
  v_dealer uuid := auth.uid();
  v_removed text[];
  v_cover int;
begin
  perform 1 from public.properties where id = p_property_id and dealer_id = v_dealer for update;
  if not found then
    raise exception 'Property not found';
  end if;
  if jsonb_array_length(p_images) > 30 then
    raise exception 'A property can have at most 30 photos';
  end if;

  select coalesce(array_agg(storage_path), '{}') into v_removed
  from public.property_images
  where property_id = p_property_id
    and storage_path not in (select e ->> 'storage_path' from jsonb_array_elements(p_images) e);

  -- position of the chosen cover (first photo when none is chosen)
  select coalesce(min(ord), 1) into v_cover
  from jsonb_array_elements(p_images) with ordinality as t(e, ord)
  where (e ->> 'is_cover')::boolean;

  delete from public.property_images where property_id = p_property_id;

  insert into public.property_images
    (property_id, dealer_id, image_url, storage_path, is_cover, display_order)
  select p_property_id, v_dealer, e ->> 'image_url', e ->> 'storage_path', ord = v_cover, ord - 1
  from jsonb_array_elements(p_images) with ordinality as t(e, ord);

  return v_removed;
end $$;

-- ---------- public enquiry form ----------
-- Visitors cannot insert into the table directly; every check happens here.
create function public.submit_enquiry(
  p_dealer_id uuid,
  p_property_id uuid,
  p_name text,
  p_phone text,
  p_email text,
  p_message text
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[^0-9+]', '', 'g');
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
  v_message text := btrim(coalesce(p_message, ''));
  v_title text;
begin
  if not exists (select 1 from public.profiles where id = p_dealer_id and is_active) then
    raise exception 'This dealer is not accepting enquiries';
  end if;
  if char_length(v_name) not between 2 and 80 then
    raise exception 'Please enter your name';
  end if;
  if v_phone !~ '^\+?[0-9]{8,15}$' then
    raise exception 'Please enter a valid phone number';
  end if;
  if v_email is not null and (char_length(v_email) > 120 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'Please enter a valid email address';
  end if;
  if char_length(v_message) not between 5 and 1000 then
    raise exception 'Message must be 5 to 1000 characters';
  end if;

  if p_property_id is not null then
    select title into v_title from public.properties
    where id = p_property_id and dealer_id = p_dealer_id
      and is_published and status = 'available';
    if v_title is null then
      raise exception 'This property is no longer available';
    end if;
  end if;

  -- one request at a time per phone number, so duplicate checks cannot be raced
  perform pg_advisory_xact_lock(hashtext(p_dealer_id::text || v_phone));

  -- same message again within 10 minutes: accept silently, store once
  if exists (
    select 1 from public.enquiries
    where dealer_id = p_dealer_id and phone = v_phone
      and property_id is not distinct from p_property_id
      and message = v_message
      and created_at > now() - interval '10 minutes'
  ) then
    return;
  end if;

  if (select count(*) from public.enquiries
      where dealer_id = p_dealer_id and phone = v_phone
        and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from public.enquiries
      where dealer_id = p_dealer_id and created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Too many enquiries. Please try again later or call the dealer.';
  end if;

  insert into public.enquiries
    (dealer_id, property_id, property_title, customer_name, phone, email, message)
  values (p_dealer_id, p_property_id, v_title, v_name, v_phone, v_email, v_message);
end $$;
