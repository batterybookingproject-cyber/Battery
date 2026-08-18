-- Stage 4 / 0011 — merchandising fields the storefront renders.
--
-- `tone` drives the product card artwork colour and `badge` is the ribbon
-- ("Best seller", "Top rated", "New"). Both are editorial choices that belong
-- to whoever curates the catalogue, so they are columns rather than something
-- derived in the UI.

create type public.product_tone as enum ('olive', 'blue', 'orange', 'violet', 'teal', 'yellow');

alter table public.products
  add column tone  public.product_tone not null default 'olive',
  add column badge text;

comment on column public.products.tone  is 'Card artwork colour used by the storefront.';
comment on column public.products.badge is 'Optional ribbon shown on the product card.';

-- Featured products are listed by badge on the home page; index the lookup.
create index products_badge_idx on public.products (badge) where badge is not null;
