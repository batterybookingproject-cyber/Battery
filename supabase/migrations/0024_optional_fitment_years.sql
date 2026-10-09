-- Both year bounds are optional. Keep nulls for unknown years and include
-- year_to in identity so end-only ranges do not collide with undated vehicles.
begin;

alter table public.vehicles
  alter column year_from drop not null,
  alter column year_to drop not null;

drop index if exists public.vehicles_identity_idx;
create unique index vehicles_identity_idx on public.vehicles (
  vehicle_type, make, model, coalesce(variant, ''),
  coalesce(year_from, 0), coalesce(year_to, 0), fitment_group
);

-- One statement keeps imports atomic. No conflict target is intentional:
-- PostgREST upsert targets the primary key and cannot handle this expression
-- index; DO NOTHING skips exact identities including those with null years.
-- SECURITY INVOKER retains the existing catalogue-editor RLS policies.
create or replace function public.import_fitment_vehicles(p_rows jsonb)
returns integer
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  inserted_count integer;
begin
  if not public.can_edit_catalogue() then
    raise exception 'Your role cannot import fitment data.' using errcode = '42501';
  end if;

  insert into public.vehicles (
    vehicle_type, make, model, variant, year_from, year_to, fitment_group
  )
  select vehicle_type, make, model, variant, year_from, year_to, fitment_group
  from jsonb_to_recordset(p_rows) as incoming (
    vehicle_type public.vehicle_type, make text, model text, variant text,
    year_from integer, year_to integer, fitment_group text
  )
  on conflict do nothing;

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

revoke execute on function public.import_fitment_vehicles(jsonb) from public, anon;
grant execute on function public.import_fitment_vehicles(jsonb) to authenticated;

notify pgrst, 'reload schema';
commit;
