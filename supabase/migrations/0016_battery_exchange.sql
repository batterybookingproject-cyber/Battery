-- Stage 8 / 0016 — record whether the customer is returning an old battery.
--
-- Indian battery retail quotes two prices: the headline assumes the old
-- battery comes back, and a core charge is added when it does not. The cart
-- was always charging the core charge, so every basket was priced as though no
-- old battery was being returned, with no way to say otherwise.
--
-- The flag lives on the cart rather than the line because the storefront asks
-- the question once for the whole basket. order_items.core_charge already
-- exists, so an exchanged line records a zero core charge and the order needs
-- no new column of its own.

alter table public.carts
  add column if not exists exchange_old_battery boolean not null default false;

comment on column public.carts.exchange_old_battery is
  'Customer is returning an old battery, so the core charge is waived.';
