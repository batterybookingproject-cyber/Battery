-- Stage 2 / 0005 — inventory, carts, promotions, shipping (sections 11, 13.2).

-- ---------------------------------------------------------------------------
-- Inventory movements: every stock change is recorded with a reason.
-- ---------------------------------------------------------------------------
create table public.inventory_movements (
  id           uuid primary key default gen_random_uuid(),
  variant_id   uuid not null references public.product_variants(id) on delete cascade,
  change_qty   integer not null check (change_qty <> 0),
  reason       public.movement_reason not null,
  note         text,
  reference_id uuid,                        -- order id, return id, etc.
  created_by   uuid references public.profiles(id) on delete set null,
  created_at   timestamptz not null default now()
);

create index inventory_movements_variant_idx on public.inventory_movements (variant_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Persistent cart: bound to a user when signed in, to a session token for
-- guests, and merged on login (section 8.3).
-- ---------------------------------------------------------------------------
create table public.carts (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid references public.profiles(id) on delete cascade,
  session_token  text,
  coupon_code    text,
  abandoned_email_sent_at timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint carts_owner_present check (user_id is not null or session_token is not null)
);

create unique index carts_user_idx    on public.carts (user_id)       where user_id is not null;
create unique index carts_session_idx on public.carts (session_token) where session_token is not null;
create index carts_abandoned_idx on public.carts (updated_at) where user_id is not null;

create trigger carts_set_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

create table public.cart_items (
  id          uuid primary key default gen_random_uuid(),
  cart_id     uuid not null references public.carts(id) on delete cascade,
  variant_id  uuid not null references public.product_variants(id) on delete cascade,
  quantity    integer not null check (quantity > 0),
  -- price captured when added, so a later price change does not silently move
  unit_price  numeric(12,2) not null check (unit_price >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create index cart_items_cart_idx on public.cart_items (cart_id);

create trigger cart_items_set_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Coupons (section 9, "Promotion engine")
-- ---------------------------------------------------------------------------
create table public.coupons (
  id               uuid primary key default gen_random_uuid(),
  code             text not null,
  description      text,
  type             public.coupon_type not null,
  value            numeric(12,2) not null check (value >= 0),
  min_order_value  numeric(12,2) not null default 0 check (min_order_value >= 0),
  max_discount     numeric(12,2) check (max_discount >= 0),
  usage_limit      integer check (usage_limit > 0),
  per_user_limit   integer check (per_user_limit > 0),
  times_used       integer not null default 0 check (times_used >= 0),
  auto_apply       boolean not null default false,
  starts_at        timestamptz,
  ends_at          timestamptz,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint coupons_window check (starts_at is null or ends_at is null or ends_at > starts_at),
  -- a percentage coupon cannot exceed 100%
  constraint coupons_percentage_range check (type <> 'percentage' or value <= 100)
);

create unique index coupons_code_idx on public.coupons (upper(code));
create index coupons_active_idx on public.coupons (is_active, starts_at, ends_at);

create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- Restrict a coupon to specific products or categories (optional rows).
create table public.coupon_restrictions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.coupons(id) on delete cascade,
  product_id  uuid references public.products(id) on delete cascade,
  category_id uuid references public.categories(id) on delete cascade,
  constraint coupon_restrictions_target
    check (num_nonnulls(product_id, category_id) = 1)
);

create index coupon_restrictions_coupon_idx on public.coupon_restrictions (coupon_id);

-- ---------------------------------------------------------------------------
-- Shipping zones and rates (section 13.2)
-- ---------------------------------------------------------------------------
create table public.shipping_zones (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  country     text not null default 'India',
  states      text[] not null default '{}',
  pincodes    text[] not null default '{}',
  is_active   boolean not null default true,
  sort_order  integer not null default 0,
  created_at  timestamptz not null default now()
);

create table public.shipping_rates (
  id                uuid primary key default gen_random_uuid(),
  zone_id           uuid not null references public.shipping_zones(id) on delete cascade,
  name              text not null,
  kind              public.shipping_rate_kind not null default 'flat',
  amount            numeric(12,2) not null default 0 check (amount >= 0),
  min_weight_kg     numeric(8,3) check (min_weight_kg >= 0),
  max_weight_kg     numeric(8,3) check (max_weight_kg >= 0),
  free_above_value  numeric(12,2) check (free_above_value >= 0),
  hazmat_surcharge  numeric(12,2) not null default 0 check (hazmat_surcharge >= 0),
  delivery_estimate text,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  constraint shipping_rates_weight_range
    check (min_weight_kg is null or max_weight_kg is null or max_weight_kg >= min_weight_kg),
  -- one named rate per zone, so seeding and imports stay idempotent
  unique (zone_id, name)
);

create index shipping_rates_zone_idx on public.shipping_rates (zone_id, is_active);
