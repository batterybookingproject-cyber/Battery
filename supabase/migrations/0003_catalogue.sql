-- Stage 2 / 0003 — catalogue: taxonomy, tax classes, products and their detail
-- tables (sections 10, 11).

create table public.tax_classes (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  hsn_code      text,
  rate_percent  numeric(5,2) not null check (rate_percent >= 0 and rate_percent <= 100),
  is_inclusive  boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.categories (
  id            uuid primary key default gen_random_uuid(),
  parent_id     uuid references public.categories(id) on delete set null,
  name          text not null,
  slug          text not null unique,
  description   text,
  image_url     text,
  sort_order    integer not null default 0,
  is_active     boolean not null default true,
  meta_title    text,
  meta_description text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- a category cannot be its own parent
  constraint categories_no_self_parent check (parent_id is null or parent_id <> id)
);

create index categories_parent_idx on public.categories (parent_id);
create index categories_active_idx on public.categories (is_active, sort_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

create table public.brands (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  logo_url      text,
  description   text,
  is_featured   boolean not null default false,
  sort_order    integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index brands_featured_idx on public.brands (is_featured, sort_order);

create trigger brands_set_updated_at
  before update on public.brands
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------
create table public.products (
  id                uuid primary key default gen_random_uuid(),
  title             text not null,
  slug              text not null unique,
  sku               text not null unique,
  description       text,
  short_description text,
  brand_id          uuid references public.brands(id) on delete set null,
  category_id       uuid references public.categories(id) on delete set null,
  tax_class_id      uuid references public.tax_classes(id) on delete set null,
  price             numeric(12,2) not null check (price >= 0),
  compare_at_price  numeric(12,2) check (compare_at_price >= 0),
  cost              numeric(12,2) check (cost >= 0),
  weight_kg         numeric(8,3) check (weight_kg >= 0),
  length_mm         integer check (length_mm >= 0),
  width_mm          integer check (width_mm >= 0),
  height_mm         integer check (height_mm >= 0),
  is_hazmat         boolean not null default false,
  core_charge       numeric(12,2) not null default 0 check (core_charge >= 0),
  warranty_months   integer not null default 0 check (warranty_months >= 0),
  status            public.product_status not null default 'draft',
  is_featured       boolean not null default false,
  meta_title        text,
  meta_description  text,
  published_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  -- MRP must not sit below the selling price
  constraint products_compare_price_sane
    check (compare_at_price is null or compare_at_price >= price)
);

create index products_status_idx      on public.products (status);
create index products_brand_idx       on public.products (brand_id);
create index products_category_idx    on public.products (category_id);
create index products_price_idx       on public.products (price);
create index products_featured_idx    on public.products (is_featured) where status = 'active';

-- Full-text search over name, SKU and description (section 4.2).
alter table public.products
  add column search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(sku, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(short_description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'C')
  ) stored;

create index products_search_idx on public.products using gin (search_vector);

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Variants — capacity / terminal / case size, each with its own stock
-- ---------------------------------------------------------------------------
create table public.product_variants (
  id                  uuid primary key default gen_random_uuid(),
  product_id          uuid not null references public.products(id) on delete cascade,
  variant_name        text not null,
  sku                 text not null unique,
  price               numeric(12,2) not null check (price >= 0),
  compare_at_price    numeric(12,2) check (compare_at_price >= 0),
  stock_quantity      integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  image_url           text,
  is_default          boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index product_variants_product_idx on public.product_variants (product_id);
create index product_variants_low_stock_idx
  on public.product_variants (stock_quantity)
  where stock_quantity <= low_stock_threshold;

create unique index product_variants_one_default
  on public.product_variants (product_id)
  where is_default;

create trigger product_variants_set_updated_at
  before update on public.product_variants
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Images, specifications, documents
-- ---------------------------------------------------------------------------
create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  url         text not null,
  alt_text    text not null default '',
  sort_order  integer not null default 0,
  is_primary  boolean not null default false,
  created_at  timestamptz not null default now()
);

create index product_images_product_idx on public.product_images (product_id, sort_order);
create unique index product_images_one_primary
  on public.product_images (product_id)
  where is_primary;

-- Typed attributes rather than free text, so filters and comparison work
-- (section 10, "Structured Specification Model").
create table public.product_specifications (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products(id) on delete cascade,
  spec_key      text not null,
  spec_value    text not null,
  spec_unit     text,
  display_order integer not null default 0,
  is_filterable boolean not null default false,
  unique (product_id, spec_key)
);

create index product_specifications_product_idx on public.product_specifications (product_id, display_order);
create index product_specifications_filter_idx
  on public.product_specifications (spec_key, spec_value)
  where is_filterable;

create table public.product_documents (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  title       text not null,
  file_url    text not null,
  file_type   public.document_type not null default 'datasheet',
  created_at  timestamptz not null default now()
);

create index product_documents_product_idx on public.product_documents (product_id);
