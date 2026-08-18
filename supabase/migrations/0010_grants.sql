-- Stage 2 / 0010 — explicit privilege grants.
--
-- Supabase configures default privileges for new objects in `public`, but this
-- migration states them explicitly so the schema is self-contained and the
-- permission surface is reviewable in one place.
--
-- Table privileges are the coarse gate; RLS (0008) is the real authorisation
-- layer. A role with SELECT but no matching policy still reads zero rows.

grant usage on schema public to anon, authenticated, service_role;

-- Read access is filtered by the SELECT policies in 0008.
grant select on all tables in schema public to anon, authenticated;

-- Write access is filtered by the INSERT/UPDATE/DELETE policies in 0008.
-- Tables with no write policy for customers (orders, payments, refunds,
-- inventory_movements, audit_logs, ...) remain closed regardless of this grant.
grant insert, update, delete on all tables in schema public to authenticated;

-- Server-side code uses the service role and bypasses RLS entirely.
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- Keep the same shape for anything added by later migrations.
alter default privileges in schema public
  grant select on tables to anon, authenticated;
alter default privileges in schema public
  grant insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to anon, authenticated, service_role;
alter default privileges in schema public
  grant execute on functions to anon, authenticated, service_role;
