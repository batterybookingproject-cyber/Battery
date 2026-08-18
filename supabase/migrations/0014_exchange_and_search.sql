-- Stage 8 / 0014 — old-battery exchange and catalogue filtering
-- (documentation sections 10 and 8.1).

-- ---------------------------------------------------------------------------
-- Old-battery exchange.
--
-- Indian battery retail quotes two prices: "with old battery" (the headline
-- price, assuming you hand the dead one back) and "without old battery"
-- (headline + core charge). products.core_charge already holds the difference;
-- this records which way the customer went.
--
-- It is one decision per basket rather than per line, because the exchange is
-- handled as a single pickup at delivery.
-- ---------------------------------------------------------------------------
alter table public.carts
  add column exchange_old_battery boolean not null default true;

alter table public.orders
  add column exchange_old_battery boolean not null default true;

comment on column public.carts.exchange_old_battery is
  'true = customer returns the old battery, so no core charge is added.';

-- Seeded products carry no core charge yet; give the automotive and inverter
-- ranges a realistic one scaled to capacity.
update public.products p
   set core_charge = case
     when s.spec_value::numeric >= 150 then 2000
     when s.spec_value::numeric >= 100 then 1500
     when s.spec_value::numeric >=  60 then 1200
     when s.spec_value::numeric >=  40 then  800
     when s.spec_value::numeric >=  20 then  400
     else 150
   end
  from public.product_specifications s
 where s.product_id = p.id
   and s.spec_key = 'Capacity'
   and s.spec_value ~ '^[0-9]+$'
   -- solar banks are not part of the exchange scheme
   and p.category_id <> (select id from public.categories where slug = 'solar-batteries');

-- ---------------------------------------------------------------------------
-- Filter and sort support (section 8.1).
--
-- Faceted filtering hits specifications hard, so index the lookup used by the
-- catalogue: "products whose Capacity is 45".
-- ---------------------------------------------------------------------------
create index if not exists product_specifications_key_value_idx
  on public.product_specifications (spec_key, spec_value);

-- Price and title sorting on the active catalogue.
create index if not exists products_active_price_idx
  on public.products (price) where status = 'active';
create index if not exists products_active_title_idx
  on public.products (title) where status = 'active';
create index if not exists products_active_created_idx
  on public.products (created_at desc) where status = 'active';
