-- Stage 2 / 0006 — orders and everything hanging off them (sections 11, 13.1).

create sequence public.order_number_seq start 10001;

create table public.orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique,
  user_id         uuid references public.profiles(id) on delete set null,
  email           text not null,
  phone           text,
  gst_number      text,
  status          public.order_status  not null default 'pending',
  payment_status  public.payment_status not null default 'pending',
  payment_method  public.payment_method,
  shipping_address jsonb not null,
  billing_address  jsonb,
  subtotal        numeric(12,2) not null default 0 check (subtotal >= 0),
  discount_total  numeric(12,2) not null default 0 check (discount_total >= 0),
  shipping_total  numeric(12,2) not null default 0 check (shipping_total >= 0),
  tax_total       numeric(12,2) not null default 0 check (tax_total >= 0),
  grand_total     numeric(12,2) not null default 0 check (grand_total >= 0),
  coupon_code     text,
  customer_note   text,
  internal_note   text,
  placed_at       timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index orders_user_idx    on public.orders (user_id, created_at desc);
create index orders_status_idx  on public.orders (status, created_at desc);
create index orders_payment_idx on public.orders (payment_status);
create index orders_email_idx   on public.orders (lower(email));
create index orders_placed_idx  on public.orders (placed_at desc);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Human-facing order number, assigned once on insert.
create or replace function public.assign_order_number()
returns trigger
language plpgsql
as $$
begin
  if new.order_number is null or new.order_number = '' then
    new.order_number := 'VL-' || nextval('public.order_number_seq')::text;
  end if;
  return new;
end;
$$;

create trigger orders_assign_number
  before insert on public.orders
  for each row execute function public.assign_order_number();

-- ---------------------------------------------------------------------------
-- Line items keep a snapshot of what was bought, so later catalogue edits
-- never rewrite order history.
-- ---------------------------------------------------------------------------
create table public.order_items (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  product_id    uuid references public.products(id) on delete set null,
  variant_id    uuid references public.product_variants(id) on delete set null,
  title         text not null,
  sku           text not null,
  variant_name  text,
  unit_price    numeric(12,2) not null check (unit_price >= 0),
  quantity      integer not null check (quantity > 0),
  tax_rate      numeric(5,2) not null default 0 check (tax_rate >= 0),
  core_charge   numeric(12,2) not null default 0 check (core_charge >= 0),
  line_total    numeric(12,2) not null check (line_total >= 0),
  warranty_months integer not null default 0 check (warranty_months >= 0),
  created_at    timestamptz not null default now()
);

create index order_items_order_idx   on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_status_history (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  from_status public.order_status,
  to_status   public.order_status not null,
  note        text,
  changed_by  uuid references public.profiles(id) on delete set null,
  changed_at  timestamptz not null default now()
);

create index order_status_history_order_idx on public.order_status_history (order_id, changed_at desc);

-- Record every status transition automatically.
create or replace function public.log_order_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  elsif tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status, changed_by)
    values (new.id, null, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_log_status
  after insert or update of status on public.orders
  for each row execute function public.log_order_status_change();

-- ---------------------------------------------------------------------------
-- Fulfilment and money
-- ---------------------------------------------------------------------------
create table public.shipments (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  courier_name  text not null,
  awb_number    text,
  tracking_url  text,
  shipped_at    timestamptz,
  delivered_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint shipments_delivery_after_dispatch
    check (shipped_at is null or delivered_at is null or delivered_at >= shipped_at)
);

create index shipments_order_idx on public.shipments (order_id);
create index shipments_awb_idx   on public.shipments (awb_number);

create table public.payments (
  id                 uuid primary key default gen_random_uuid(),
  order_id           uuid not null references public.orders(id) on delete cascade,
  gateway            text not null,             -- 'razorpay' | 'stripe' | 'cod'
  gateway_order_id   text,
  gateway_payment_id text,
  gateway_signature  text,
  amount             numeric(12,2) not null check (amount >= 0),
  status             public.payment_status not null default 'pending',
  raw_response       jsonb,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id);
-- Idempotent webhook handling (section 13.1): the same gateway payment can
-- only ever be recorded once.
create unique index payments_gateway_payment_idx
  on public.payments (gateway, gateway_payment_id)
  where gateway_payment_id is not null;

create trigger payments_set_updated_at
  before update on public.payments
  for each row execute function public.set_updated_at();

create table public.refunds (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  payment_id   uuid references public.payments(id) on delete set null,
  amount       numeric(12,2) not null check (amount > 0),
  reason       text,
  status       public.refund_status not null default 'pending',
  gateway_refund_id text,
  processed_by uuid references public.profiles(id) on delete set null,
  processed_at timestamptz,
  created_at   timestamptz not null default now()
);

create index refunds_order_idx on public.refunds (order_id);

create table public.returns (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete cascade,
  order_item_id uuid references public.order_items(id) on delete set null,
  user_id       uuid references public.profiles(id) on delete set null,
  reason        text not null,
  status        public.return_status not null default 'requested',
  resolution    text,
  refund_id     uuid references public.refunds(id) on delete set null,
  restock       boolean not null default true,
  requested_at  timestamptz not null default now(),
  resolved_at   timestamptz
);

create index returns_order_idx  on public.returns (order_id);
create index returns_status_idx on public.returns (status, requested_at desc);

-- ---------------------------------------------------------------------------
-- Warranty registration (section 10)
-- ---------------------------------------------------------------------------
create table public.warranty_registrations (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  order_item_id uuid not null references public.order_items(id) on delete cascade,
  serial_number text,
  registered_at timestamptz not null default now(),
  expires_at    timestamptz not null,
  unique (order_item_id)
);

create index warranty_registrations_user_idx on public.warranty_registrations (user_id, expires_at);
