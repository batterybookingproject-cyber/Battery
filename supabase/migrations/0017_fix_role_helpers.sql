-- Stage 6 / 0017 — fix role helpers: remove 'customer' from staff arrays.
--
-- The original role helpers in 0002 included 'customer' in every staff check,
-- which meant any signed-in customer passed is_staff(), can_edit_catalogue(),
-- can_process_orders(), is_admin() and is_super_admin(). This gave every
-- authenticated user full staff access through RLS policies.
--
-- These replacements remove 'customer' so only genuine staff roles pass.

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array[
    'support', 'order_processor', 'catalogue_editor', 'manager', 'super_admin'
  ]::public.user_role[]);
$$;

create or replace function public.can_edit_catalogue()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['catalogue_editor', 'manager', 'super_admin']::public.user_role[]);
$$;

create or replace function public.can_process_orders()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['order_processor', 'manager', 'super_admin']::public.user_role[]);
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['manager', 'super_admin']::public.user_role[]);
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.has_role(array['super_admin']::public.user_role[]);
$$;
