-- Stage 2 / 0018 — Dedicated serviceable pincodes table.
--
-- Shipping zones already carry pincodes, but this table gives the admin a
-- single place to manage the full list of pincodes the store delivers to,
-- with area names and active/inactive toggles per pincode.

create table if not exists public.serviceable_pincodes (
  id          uuid primary key default gen_random_uuid(),
  pincode     text not null,
  area_name   text,                              -- e.g. "Koramangala", "Whitefield"
  city        text not null default 'Bengaluru',
  state       text not null default 'Karnataka',
  is_active   boolean not null default true,
  delivery_estimate text default 'Same day / next day',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- One row per pincode, so lookups are instant.
create unique index if not exists serviceable_pincodes_code_idx
  on public.serviceable_pincodes (pincode);

create index if not exists serviceable_pincodes_active_idx
  on public.serviceable_pincodes (is_active, pincode);

-- Auto-update timestamp.
create trigger serviceable_pincodes_set_updated_at
  before update on public.serviceable_pincodes
  for each row execute function public.set_updated_at();

-- RLS: anyone can read (the storefront needs to check), only staff can write.
alter table public.serviceable_pincodes enable row level security;

create policy "Anyone can read serviceable pincodes"
  on public.serviceable_pincodes for select using (true);

create policy "Staff can manage serviceable pincodes"
  on public.serviceable_pincodes for all
  using (public.is_staff())
  with check (public.is_staff());
