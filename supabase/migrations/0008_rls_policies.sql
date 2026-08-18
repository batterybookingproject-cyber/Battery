-- Stage 2 / 0008 — Row Level Security (section 12.3).
--
-- Model:
--   * RLS is enabled on every table. A table with no matching policy denies all
--     access to anon/authenticated by default.
--   * Public read is limited to published catalogue and published CMS content.
--   * Customers reach only their own rows, scoped by auth.uid().
--   * Staff reach is decided by the role helpers from 0001.
--   * Money and stock (orders, payments, refunds, inventory) have NO customer
--     write policy. Those writes go through server actions using the service
--     role key, which bypasses RLS and is never exposed to the browser.

alter table public.profiles               enable row level security;
alter table public.addresses              enable row level security;
alter table public.tax_classes            enable row level security;
alter table public.categories             enable row level security;
alter table public.brands                 enable row level security;
alter table public.products               enable row level security;
alter table public.product_variants       enable row level security;
alter table public.product_images         enable row level security;
alter table public.product_specifications enable row level security;
alter table public.product_documents      enable row level security;
alter table public.vehicles               enable row level security;
alter table public.product_fitment        enable row level security;
alter table public.cross_references       enable row level security;
alter table public.inventory_movements    enable row level security;
alter table public.carts                  enable row level security;
alter table public.cart_items             enable row level security;
alter table public.coupons                enable row level security;
alter table public.coupon_restrictions    enable row level security;
alter table public.shipping_zones         enable row level security;
alter table public.shipping_rates         enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.order_status_history   enable row level security;
alter table public.shipments              enable row level security;
alter table public.payments               enable row level security;
alter table public.refunds                enable row level security;
alter table public.returns                enable row level security;
alter table public.warranty_registrations enable row level security;
alter table public.reviews                enable row level security;
alter table public.wishlists              enable row level security;
alter table public.stock_notifications    enable row level security;
alter table public.banners                enable row level security;
alter table public.cms_pages              enable row level security;
alter table public.faqs                   enable row level security;
alter table public.enquiries              enable row level security;
alter table public.newsletter_subscribers enable row level security;
alter table public.audit_logs             enable row level security;
alter table public.store_settings         enable row level security;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create policy profiles_select_own on public.profiles
  for select using (id = auth.uid());
create policy profiles_update_own on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_select_staff on public.profiles
  for select using (public.is_staff());
-- Only a super admin can change roles or block accounts.
create policy profiles_write_super_admin on public.profiles
  for all using (public.is_super_admin()) with check (public.is_super_admin());

-- ---------------------------------------------------------------------------
-- Addresses — strictly the owner, plus staff read for order support
-- ---------------------------------------------------------------------------
create policy addresses_own on public.addresses
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy addresses_select_staff on public.addresses
  for select using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Catalogue — public read of live rows, catalogue editors write
-- ---------------------------------------------------------------------------
create policy categories_select_public on public.categories
  for select using (is_active or public.is_staff());
create policy categories_write_staff on public.categories
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy brands_select_public on public.brands
  for select using (true);
create policy brands_write_staff on public.brands
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy tax_classes_select_public on public.tax_classes
  for select using (true);
create policy tax_classes_write_admin on public.tax_classes
  for all using (public.is_admin()) with check (public.is_admin());

create policy products_select_public on public.products
  for select using (status = 'active' or public.is_staff());
create policy products_write_staff on public.products
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

-- Child tables inherit visibility from their parent product.
create policy product_variants_select_public on public.product_variants
  for select using (
    exists (select 1 from public.products p
            where p.id = product_id and (p.status = 'active' or public.is_staff()))
  );
create policy product_variants_write_staff on public.product_variants
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy product_images_select_public on public.product_images
  for select using (
    exists (select 1 from public.products p
            where p.id = product_id and (p.status = 'active' or public.is_staff()))
  );
create policy product_images_write_staff on public.product_images
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy product_specifications_select_public on public.product_specifications
  for select using (
    exists (select 1 from public.products p
            where p.id = product_id and (p.status = 'active' or public.is_staff()))
  );
create policy product_specifications_write_staff on public.product_specifications
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy product_documents_select_public on public.product_documents
  for select using (
    exists (select 1 from public.products p
            where p.id = product_id and (p.status = 'active' or public.is_staff()))
  );
create policy product_documents_write_staff on public.product_documents
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

-- ---------------------------------------------------------------------------
-- Fitment — public read, catalogue editors write
-- ---------------------------------------------------------------------------
create policy vehicles_select_public on public.vehicles
  for select using (true);
create policy vehicles_write_staff on public.vehicles
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy product_fitment_select_public on public.product_fitment
  for select using (true);
create policy product_fitment_write_staff on public.product_fitment
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy cross_references_select_public on public.cross_references
  for select using (true);
create policy cross_references_write_staff on public.cross_references
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

-- ---------------------------------------------------------------------------
-- Inventory — staff only. No customer policy at all.
-- ---------------------------------------------------------------------------
create policy inventory_movements_select_staff on public.inventory_movements
  for select using (public.is_staff());
create policy inventory_movements_write_staff on public.inventory_movements
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

-- ---------------------------------------------------------------------------
-- Carts — a signed-in user owns their cart. Guest carts are keyed by an
-- unguessable session token and are handled server side, so they get no
-- anon policy here.
-- ---------------------------------------------------------------------------
create policy carts_own on public.carts
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy cart_items_own on public.cart_items
  for all using (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Coupons — customers never read the coupon table directly; validation happens
-- server side so codes and limits cannot be enumerated.
-- ---------------------------------------------------------------------------
create policy coupons_read_staff on public.coupons
  for select using (public.is_staff());
create policy coupons_write_admin on public.coupons
  for all using (public.is_admin()) with check (public.is_admin());

create policy coupon_restrictions_read_staff on public.coupon_restrictions
  for select using (public.is_staff());
create policy coupon_restrictions_write_admin on public.coupon_restrictions
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Shipping configuration — public read (needed to quote at checkout)
-- ---------------------------------------------------------------------------
create policy shipping_zones_select_public on public.shipping_zones
  for select using (is_active or public.is_staff());
create policy shipping_zones_write_admin on public.shipping_zones
  for all using (public.is_admin()) with check (public.is_admin());

create policy shipping_rates_select_public on public.shipping_rates
  for select using (is_active or public.is_staff());
create policy shipping_rates_write_admin on public.shipping_rates
  for all using (public.is_admin()) with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- Orders — customers read their own; only staff may change them. Order
-- creation runs server side with the service role.
-- ---------------------------------------------------------------------------
create policy orders_select_own on public.orders
  for select using (user_id = auth.uid());
create policy orders_select_staff on public.orders
  for select using (public.is_staff());
create policy orders_update_staff on public.orders
  for update using (public.can_process_orders()) with check (public.can_process_orders());

create policy order_items_select_own on public.order_items
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy order_items_select_staff on public.order_items
  for select using (public.is_staff());

create policy order_status_history_select_own on public.order_status_history
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy order_status_history_select_staff on public.order_status_history
  for select using (public.is_staff());

create policy shipments_select_own on public.shipments
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy shipments_staff on public.shipments
  for all using (public.can_process_orders()) with check (public.can_process_orders());

-- Payments and refunds: customers may look, never touch.
create policy payments_select_own on public.payments
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy payments_select_staff on public.payments
  for select using (public.is_staff());

create policy refunds_select_own on public.refunds
  for select using (
    exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy refunds_select_staff on public.refunds
  for select using (public.is_staff());
create policy refunds_write_admin on public.refunds
  for all using (public.is_admin()) with check (public.is_admin());

-- Returns: a customer may raise one against their own order and read it back.
create policy returns_select_own on public.returns
  for select using (user_id = auth.uid());
create policy returns_insert_own on public.returns
  for insert with check (
    user_id = auth.uid()
    and exists (select 1 from public.orders o where o.id = order_id and o.user_id = auth.uid())
  );
create policy returns_staff on public.returns
  for all using (public.can_process_orders()) with check (public.can_process_orders());

create policy warranty_registrations_own on public.warranty_registrations
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy warranty_registrations_select_staff on public.warranty_registrations
  for select using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Reviews — approved reviews are public; a customer manages their own.
-- Moderation status is staff-controlled.
-- ---------------------------------------------------------------------------
create policy reviews_select_public on public.reviews
  for select using (status = 'approved' or user_id = auth.uid() or public.is_staff());
create policy reviews_insert_own on public.reviews
  for insert with check (user_id = auth.uid());
create policy reviews_update_own on public.reviews
  for update using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status = 'pending');
create policy reviews_delete_own on public.reviews
  for delete using (user_id = auth.uid());
create policy reviews_moderate_staff on public.reviews
  for all using (public.is_staff()) with check (public.is_staff());

create policy wishlists_own on public.wishlists
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy stock_notifications_own on public.stock_notifications
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy stock_notifications_staff on public.stock_notifications
  for select using (public.is_staff());

-- ---------------------------------------------------------------------------
-- Content — public read of live rows, catalogue editors write
-- ---------------------------------------------------------------------------
create policy banners_select_public on public.banners
  for select using (
    (is_active
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at > now()))
    or public.is_staff()
  );
create policy banners_write_staff on public.banners
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy cms_pages_select_public on public.cms_pages
  for select using (is_published or public.is_staff());
create policy cms_pages_write_staff on public.cms_pages
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

create policy faqs_select_public on public.faqs
  for select using (is_active or public.is_staff());
create policy faqs_write_staff on public.faqs
  for all using (public.can_edit_catalogue()) with check (public.can_edit_catalogue());

-- Anyone may submit the contact form; only staff may read the inbox.
create policy enquiries_insert_public on public.enquiries
  for insert with check (true);
create policy enquiries_select_staff on public.enquiries
  for select using (public.is_staff());
create policy enquiries_update_staff on public.enquiries
  for update using (public.is_staff()) with check (public.is_staff());

create policy newsletter_insert_public on public.newsletter_subscribers
  for insert with check (true);
create policy newsletter_select_staff on public.newsletter_subscribers
  for select using (public.is_staff());
create policy newsletter_update_staff on public.newsletter_subscribers
  for update using (public.is_staff()) with check (public.is_staff());

-- ---------------------------------------------------------------------------
-- Audit log — readable by admins, append-only, never editable.
-- Deliberately no UPDATE or DELETE policy: even a super admin cannot rewrite
-- history through the API. Inserts happen server side.
-- ---------------------------------------------------------------------------
create policy audit_logs_select_admin on public.audit_logs
  for select using (public.is_admin());

create policy store_settings_select_staff on public.store_settings
  for select using (public.is_staff());
create policy store_settings_write_super_admin on public.store_settings
  for all using (public.is_super_admin()) with check (public.is_super_admin());
