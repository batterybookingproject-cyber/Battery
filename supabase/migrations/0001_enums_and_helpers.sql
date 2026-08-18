-- Stage 2 / 0001 — enum types and the shared updated_at trigger function.
-- Reference: client documentation sections 11 (database design) and 12 (roles & RLS).

-- ---------------------------------------------------------------------------
-- Enum types
-- ---------------------------------------------------------------------------
create type public.user_role as enum (
  'customer', 'support', 'order_processor', 'catalogue_editor', 'manager', 'super_admin'
);
create type public.user_status      as enum ('active', 'blocked');
create type public.product_status   as enum ('draft', 'active', 'archived');
create type public.document_type    as enum ('datasheet', 'manual', 'warranty_card');
-- "vehicles" also carries inverter and solar equipment, which use the same
-- make / model / compatibility shape as vehicles do.
create type public.vehicle_type     as enum ('car', 'two_wheeler', 'inverter', 'solar', 'commercial', 'marine');
create type public.movement_reason  as enum ('initial', 'purchase', 'sale', 'adjustment', 'return', 'damage');
create type public.order_status     as enum ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled');
create type public.payment_status   as enum ('pending', 'paid', 'failed', 'refunded', 'partially_refunded');
create type public.payment_method   as enum ('upi', 'card', 'netbanking', 'wallet', 'emi', 'cod');
create type public.refund_status    as enum ('pending', 'processing', 'completed', 'failed');
create type public.return_status    as enum ('requested', 'approved', 'rejected', 'received', 'refunded');
create type public.coupon_type      as enum ('percentage', 'fixed', 'free_shipping');
create type public.review_status    as enum ('pending', 'approved', 'rejected');
create type public.address_type     as enum ('shipping', 'billing');
create type public.banner_placement as enum ('home_hero', 'home_promo', 'category', 'checkout');
create type public.enquiry_status   as enum ('new', 'in_progress', 'handled', 'closed');
create type public.shipping_rate_kind as enum ('flat', 'weight_slab', 'free_above');

-- ---------------------------------------------------------------------------
-- updated_at maintenance
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
