-- Stage 7 / 0013 — transactional email log and rate limiting
-- (documentation sections 14 and 16).

-- ---------------------------------------------------------------------------
-- Email log.
--
-- Records every transactional send so a missing order confirmation can be
-- traced, and so the admin can see what a customer was actually told.
-- ---------------------------------------------------------------------------
create type public.email_status as enum ('sent', 'failed', 'skipped');

create table public.email_log (
  id           uuid primary key default gen_random_uuid(),
  to_email     text not null,
  template     text not null,
  subject      text not null,
  status       public.email_status not null default 'sent',
  error        text,
  related_type text,
  related_id   uuid,
  created_at   timestamptz not null default now()
);

create index email_log_related_idx on public.email_log (related_type, related_id, created_at desc);
create index email_log_template_idx on public.email_log (template, created_at desc);

alter table public.email_log enable row level security;

-- Staff may read the log; only the service role writes it.
create policy email_log_select_staff on public.email_log
  for select using (public.is_staff());

grant select on public.email_log to authenticated;
grant all    on public.email_log to service_role;

-- ---------------------------------------------------------------------------
-- Rate limiting (section 16).
--
-- Kept in the database rather than in process memory because serverless
-- instances are short-lived and not shared — an in-memory counter would reset
-- constantly and be trivial to walk around.
-- ---------------------------------------------------------------------------
create table public.rate_limits (
  bucket       text not null,
  window_start timestamptz not null,
  hits         integer not null default 0,
  primary key (bucket, window_start)
);

create index rate_limits_window_idx on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;
-- No policy: service role only.

/**
 * Records a hit and reports whether the caller is still under the limit.
 *
 * Returns true when the request is allowed. The insert-then-increment is done
 * with ON CONFLICT so two concurrent requests cannot both read a stale count.
 */
create or replace function public.check_rate_limit(
  p_bucket          text,
  p_max_hits        integer,
  p_window_seconds  integer
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_window timestamptz;
  v_hits   integer;
begin
  -- Fixed window: floor the clock to the start of the current bucket.
  v_window := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);

  insert into public.rate_limits (bucket, window_start, hits)
  values (p_bucket, v_window, 1)
  on conflict (bucket, window_start)
  do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;

  return v_hits <= p_max_hits;
end;
$$;

revoke execute on function public.check_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, integer, integer) to service_role;

/** Housekeeping: drop windows older than a day. Call from a scheduled job. */
create or replace function public.prune_rate_limits()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_deleted integer;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';
  get diagnostics v_deleted = row_count;
  return v_deleted;
end;
$$;

revoke execute on function public.prune_rate_limits() from public, anon, authenticated;
grant execute on function public.prune_rate_limits() to service_role;
