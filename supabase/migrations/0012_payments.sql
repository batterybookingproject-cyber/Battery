-- Stage 5 / 0012 — payment confirmation and webhook idempotency (section 13.1).

-- ---------------------------------------------------------------------------
-- coupon_redemptions (section 11).
--
-- Missed in Stage 2: it belongs with the coupon tables in 0005, but it
-- references public.orders, which 0006 creates. It lands here instead, which
-- is the first migration that runs after both exist.
-- ---------------------------------------------------------------------------
create table public.coupon_redemptions (
  id              uuid primary key default gen_random_uuid(),
  coupon_id       uuid not null references public.coupons(id) on delete cascade,
  order_id        uuid not null references public.orders(id) on delete cascade,
  user_id         uuid references public.profiles(id) on delete set null,
  discount_amount numeric(12,2) not null check (discount_amount >= 0),
  redeemed_at     timestamptz not null default now()
);

create index coupon_redemptions_user_idx   on public.coupon_redemptions (user_id);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id);

alter table public.coupon_redemptions enable row level security;

-- Customers may see their own redemptions; staff see all. Writes happen
-- server side when a payment is confirmed.
create policy coupon_redemptions_select_own on public.coupon_redemptions
  for select using (user_id = auth.uid());
create policy coupon_redemptions_select_staff on public.coupon_redemptions
  for select using (public.is_staff());

grant select on public.coupon_redemptions to anon, authenticated;
grant all    on public.coupon_redemptions to service_role;

-- ---------------------------------------------------------------------------
-- Webhook replay protection.
--
-- Razorpay retries a webhook until it gets a 2xx, so the same event can arrive
-- several times. The unique event id makes reprocessing a no-op.
-- ---------------------------------------------------------------------------
create table public.webhook_events (
  id           uuid primary key default gen_random_uuid(),
  provider     text not null,
  event_id     text not null,
  event_type   text not null,
  payload      jsonb,
  processed_at timestamptz not null default now(),
  unique (provider, event_id)
);

create index webhook_events_type_idx on public.webhook_events (provider, event_type, processed_at desc);

alter table public.webhook_events enable row level security;
-- No policy: only the service role (which bypasses RLS) touches this table.

-- ---------------------------------------------------------------------------
-- Atomic payment confirmation.
--
-- Marking an order paid, drawing down stock, logging the movements and
-- counting the coupon must all succeed together — otherwise a crash midway
-- leaves stock that was never reserved or an order that was paid but never
-- confirmed. Doing it in one function keeps it in a single transaction.
--
-- Safe to call twice: if the order is already paid it returns false and
-- changes nothing, so a webhook and the browser callback can race harmlessly.
-- ---------------------------------------------------------------------------
create or replace function public.confirm_order_payment(
  p_order_id           uuid,
  p_gateway            text,
  p_gateway_payment_id text,
  p_amount             numeric
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_already boolean;
  v_item    record;
begin
  -- Lock the order so two concurrent confirmations serialise.
  select (payment_status = 'paid') into v_already
  from public.orders where id = p_order_id for update;

  if v_already is null then
    raise exception 'order % not found', p_order_id;
  end if;

  if v_already then
    return false;                       -- already confirmed, nothing to do
  end if;

  update public.orders
     set payment_status = 'paid',
         status         = 'confirmed',
         placed_at      = coalesce(placed_at, now())
   where id = p_order_id;

  update public.payments
     set status = 'paid'
   where order_id = p_order_id
     and gateway = p_gateway
     and (gateway_payment_id = p_gateway_payment_id or gateway_payment_id is null);

  -- Draw down stock and record why it moved.
  for v_item in
    select variant_id, quantity from public.order_items
    where order_id = p_order_id and variant_id is not null
  loop
    update public.product_variants
       set stock_quantity = greatest(0, stock_quantity - v_item.quantity)
     where id = v_item.variant_id;

    insert into public.inventory_movements (variant_id, change_qty, reason, reference_id)
    values (v_item.variant_id, -v_item.quantity, 'sale', p_order_id);
  end loop;

  -- Count the coupon only once the money actually arrived.
  update public.coupons c
     set times_used = c.times_used + 1
    from public.orders o
   where o.id = p_order_id
     and o.coupon_code is not null
     and upper(c.code) = upper(o.coupon_code);

  insert into public.coupon_redemptions (coupon_id, order_id, user_id, discount_amount)
  select c.id, o.id, o.user_id, o.discount_total
    from public.orders o
    join public.coupons c on upper(c.code) = upper(o.coupon_code)
   where o.id = p_order_id and o.coupon_code is not null
  on conflict do nothing;

  return true;
end;
$$;

-- Only trusted server-side code may confirm a payment.
revoke execute on function public.confirm_order_payment(uuid, text, text, numeric) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(uuid, text, text, numeric) to service_role;

-- ---------------------------------------------------------------------------
-- Marking a payment failed is a much smaller job.
-- ---------------------------------------------------------------------------
create or replace function public.fail_order_payment(p_order_id uuid, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.orders
     set payment_status = 'failed',
         internal_note  = coalesce(internal_note || E'\n', '') || coalesce(p_reason, 'payment failed')
   where id = p_order_id
     and payment_status <> 'paid';       -- never downgrade a paid order
end;
$$;

revoke execute on function public.fail_order_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.fail_order_payment(uuid, text) to service_role;

-- coupon_redemptions needs a uniqueness rule for the ON CONFLICT above.
create unique index coupon_redemptions_order_idx on public.coupon_redemptions (coupon_id, order_id);

-- ---------------------------------------------------------------------------
-- Give order_number a real column default.
--
-- It was previously supplied only by the assign_order_number trigger, which
-- works at runtime but leaves the column looking mandatory to anything reading
-- the schema — including generated TypeScript types, which then demand a value
-- callers should never provide. The trigger stays as a fallback.
-- ---------------------------------------------------------------------------
alter table public.orders
  alter column order_number set default ('VL-' || nextval('public.order_number_seq'));
