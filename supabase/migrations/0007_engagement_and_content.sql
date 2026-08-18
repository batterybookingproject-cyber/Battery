-- Stage 2 / 0007 — reviews, wishlists, CMS content, enquiries, audit log
-- (sections 11, 9).

create table public.reviews (
  id                   uuid primary key default gen_random_uuid(),
  product_id           uuid not null references public.products(id) on delete cascade,
  user_id              uuid references public.profiles(id) on delete set null,
  order_id             uuid references public.orders(id) on delete set null,
  rating               integer not null check (rating between 1 and 5),
  title                text,
  body                 text,
  status               public.review_status not null default 'pending',
  is_verified_purchase boolean not null default false,
  staff_reply          text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index reviews_product_idx on public.reviews (product_id, status);
create index reviews_user_idx    on public.reviews (user_id);
-- one review per customer per product
create unique index reviews_one_per_user_product
  on public.reviews (product_id, user_id)
  where user_id is not null;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

create table public.wishlists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  added_at   timestamptz not null default now(),
  unique (user_id, product_id)
);

create index wishlists_user_idx on public.wishlists (user_id);

-- Back-in-stock notification subscriptions (section 8.2).
create table public.stock_notifications (
  id         uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  email      text not null,
  user_id    uuid references public.profiles(id) on delete set null,
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (variant_id, email)
);

-- ---------------------------------------------------------------------------
-- Editable content (section 7, modules 17 and 18)
-- ---------------------------------------------------------------------------
create table public.banners (
  id          uuid primary key default gen_random_uuid(),
  placement   public.banner_placement not null,
  image_url   text,
  heading     text,
  subheading  text,
  cta_text    text,
  cta_link    text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  starts_at   timestamptz,
  ends_at     timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index banners_placement_idx on public.banners (placement, is_active, sort_order);

create trigger banners_set_updated_at
  before update on public.banners
  for each row execute function public.set_updated_at();

create table public.cms_pages (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  title            text not null,
  content          text,
  meta_title       text,
  meta_description text,
  is_published     boolean not null default false,
  updated_by       uuid references public.profiles(id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create trigger cms_pages_set_updated_at
  before update on public.cms_pages
  for each row execute function public.set_updated_at();

create table public.faqs (
  id         uuid primary key default gen_random_uuid(),
  category   text not null default 'General',
  question   text not null,
  answer     text not null,
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create index faqs_category_idx on public.faqs (category, sort_order) where is_active;
-- the same question is never listed twice; also keeps seeding idempotent
create unique index faqs_question_idx on public.faqs (lower(question));

create table public.enquiries (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  phone       text,
  subject     text,
  message     text not null,
  status      public.enquiry_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index enquiries_status_idx on public.enquiries (status, created_at desc);

create trigger enquiries_set_updated_at
  before update on public.enquiries
  for each row execute function public.set_updated_at();

create table public.newsletter_subscribers (
  id            uuid primary key default gen_random_uuid(),
  email         text not null,
  is_subscribed boolean not null default true,
  subscribed_at timestamptz not null default now(),
  unsubscribed_at timestamptz
);

create unique index newsletter_subscribers_email_idx
  on public.newsletter_subscribers (lower(email));

-- ---------------------------------------------------------------------------
-- Audit log — immutable record of administrative actions (section 16).
-- Append-only is enforced by RLS in 0008: no update or delete policy exists.
-- ---------------------------------------------------------------------------
create table public.audit_logs (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references public.profiles(id) on delete set null,
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  old_value   jsonb,
  new_value   jsonb,
  ip_address  inet,
  created_at  timestamptz not null default now()
);

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id, created_at desc);
create index audit_logs_actor_idx  on public.audit_logs (actor_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Store settings — single-row key/value config (section 7, module 27)
-- ---------------------------------------------------------------------------
create table public.store_settings (
  key         text primary key,
  value       jsonb not null,
  updated_by  uuid references public.profiles(id) on delete set null,
  updated_at  timestamptz not null default now()
);

create trigger store_settings_set_updated_at
  before update on public.store_settings
  for each row execute function public.set_updated_at();
