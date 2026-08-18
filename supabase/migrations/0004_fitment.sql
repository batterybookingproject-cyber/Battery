-- Stage 2 / 0004 — vehicle fitment and part-number cross references (section 10).
-- This is the table set behind the Type -> Make -> Model finder already built
-- into the storefront.

create table public.vehicles (
  id            uuid primary key default gen_random_uuid(),
  vehicle_type  public.vehicle_type not null,
  make          text not null,
  model         text not null,
  variant       text,                       -- fuel for vehicles, load profile for equipment
  year_from     integer check (year_from between 1900 and 2100),
  year_to       integer check (year_to between 1900 and 2100),
  -- the fitment group the storefront matches on, e.g. B20, DIN50, TW9, INV150
  fitment_group text not null,
  created_at    timestamptz not null default now(),
  constraint vehicles_year_range check (year_from is null or year_to is null or year_to >= year_from)
);

create unique index vehicles_identity_idx
  on public.vehicles (vehicle_type, make, model, coalesce(variant, ''), coalesce(year_from, 0));

create index vehicles_type_make_idx on public.vehicles (vehicle_type, make);
create index vehicles_group_idx     on public.vehicles (fitment_group);

-- Many-to-many compatibility mapping.
create table public.product_fitment (
  product_id  uuid not null references public.products(id) on delete cascade,
  vehicle_id  uuid not null references public.vehicles(id) on delete cascade,
  notes       text,
  created_at  timestamptz not null default now(),
  primary key (product_id, vehicle_id)
);

create index product_fitment_vehicle_idx on public.product_fitment (vehicle_id);

-- OEM / competitor part number lookup (section 10, "Part Number Cross-Reference").
create table public.cross_references (
  id                    uuid primary key default gen_random_uuid(),
  product_id            uuid not null references public.products(id) on delete cascade,
  reference_type        text not null,     -- 'oem', 'competitor', 'legacy'
  reference_part_number text not null,
  created_at            timestamptz not null default now(),
  unique (product_id, reference_type, reference_part_number)
);

create index cross_references_part_idx
  on public.cross_references (lower(reference_part_number));
