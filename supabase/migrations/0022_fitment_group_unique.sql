-- 0022 — Allow the same vehicle (type, make, model, variant, year) to appear
-- with different fitment groups.
--
-- Previously the unique index was:
--   (vehicle_type, make, model, coalesce(variant,''), coalesce(year_from,0))
--
-- That blocked adding e.g. "maruti suzuki ritz petrol 2016" in group 38B20R
-- when it already existed in group ML38B20R.  Including fitment_group in the
-- index lets a single vehicle map to multiple battery sizes.

drop index if exists public.vehicles_identity_idx;

create unique index vehicles_identity_idx
  on public.vehicles (
    vehicle_type,
    make,
    model,
    coalesce(variant, ''),
    coalesce(year_from, 0),
    fitment_group
  );
