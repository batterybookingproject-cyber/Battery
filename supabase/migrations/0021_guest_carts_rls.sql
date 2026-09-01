-- Allow anonymous users to insert and manage their guest carts
create policy carts_guest_insert on public.carts
  for insert with check (user_id is null and session_token is not null);

create policy carts_guest_read on public.carts
  for select using (user_id is null and session_token is not null);

create policy carts_guest_update on public.carts
  for update using (user_id is null and session_token is not null);

create policy carts_guest_delete on public.carts
  for delete using (user_id is null and session_token is not null);

create policy cart_items_guest_insert on public.cart_items
  for insert with check (
    exists (select 1 from public.carts c where c.id = cart_id and c.session_token is not null and c.user_id is null)
  );

create policy cart_items_guest_select on public.cart_items
  for select using (
    exists (select 1 from public.carts c where c.id = cart_id and c.session_token is not null and c.user_id is null)
  );

create policy cart_items_guest_update on public.cart_items
  for update using (
    exists (select 1 from public.carts c where c.id = cart_id and c.session_token is not null and c.user_id is null)
  );

create policy cart_items_guest_delete on public.cart_items
  for delete using (
    exists (select 1 from public.carts c where c.id = cart_id and c.session_token is not null and c.user_id is null)
  );

-- Allow anonymous users to read active coupons for validation
create policy coupons_read_anon on public.coupons
  for select using (is_active = true);
