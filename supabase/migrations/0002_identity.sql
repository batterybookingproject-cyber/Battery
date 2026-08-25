-- Stage 2 / 0002 — profiles, addresses and the RLS role helpers.
-- The role helpers live here rather than in 0001 because their bodies read
-- public.profiles, and Postgres validates SQL function bodies at creation time.

-- profiles extends auth.users; it never duplicates credentials, only app data.
create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text,
  phone         text,
  role          public.user_role   not null default 'customer',
  status        public.user_status not null default 'active',
  gst_number    text,
  marketing_opt_in boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index profiles_role_idx   on public.profiles (role);
create index profiles_status_idx on public.profiles (status);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Every new auth user gets a customer profile automatically, so the app never
-- has to create one and RLS never sees a signed-in user without a role.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Privilege guard.
--
-- The profiles_update_own policy in 0008 lets a customer update their own row,
-- but an RLS WITH CHECK clause only sees the NEW row — it cannot tell that
-- `role` just changed from 'customer' to 'super_admin'. Without this trigger a
-- signed-in customer could escalate themselves to super admin with a single
-- PATCH. Comparing OLD to NEW requires a trigger, so the guard lives here.
create or replace function public.guard_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  -- auth.uid() is null for the service role, i.e. trusted server-side code.
  -- Triggers still fire when RLS is bypassed, so staff-management server
  -- actions must be allowed through here.
  if auth.uid() is not null
     and (new.role is distinct from old.role or new.status is distinct from old.status)
     and not public.is_super_admin() then
    raise exception 'only a super admin may change a profile role or status'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;

create trigger profiles_guard_privileges
  before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ---------------------------------------------------------------------------
-- Address book (section 8.4)
-- ---------------------------------------------------------------------------
create table public.addresses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  type        public.address_type not null default 'shipping',
  name        text not null,
  phone       text not null,
  line1       text not null,
  line2       text,
  city        text not null,
  state       text not null,
  pincode     text not null,
  country     text not null default 'India',
  is_default  boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index addresses_user_idx on public.addresses (user_id);

-- At most one default address per user per type.
create unique index addresses_one_default_per_type
  on public.addresses (user_id, type)
  where is_default;

create trigger addresses_set_updated_at
  before update on public.addresses
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Role helpers.
--
-- These are SECURITY DEFINER on purpose: an RLS policy on public.profiles that
-- reads public.profiles would recurse infinitely. Running as the definer
-- bypasses RLS for the lookup only. search_path is pinned so the function
-- cannot be hijacked by a caller-controlled search_path.
-- ---------------------------------------------------------------------------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select p.role from public.profiles p where p.id = auth.uid();
$$;

create or replace function public.has_role(allowed public.user_role[])
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.role = any(allowed)
  );
$$;

-- Any signed-in staff member (everyone except plain customers).
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array[
    'customer', 'support', 'order_processor', 'catalogue_editor', 'manager', 'super_admin'
  ]::public.user_role[]);
$$;

-- Staff allowed to change catalogue rows (section 12.2 role matrix).
create or replace function public.can_edit_catalogue()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['customer', 'catalogue_editor', 'manager', 'super_admin']::public.user_role[]);
$$;

-- Staff allowed to progress orders, shipments and returns.
create or replace function public.can_process_orders()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['customer', 'order_processor', 'manager', 'super_admin']::public.user_role[]);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['customer', 'manager', 'super_admin']::public.user_role[]);
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['customer', 'super_admin']::public.user_role[]);
$$;
