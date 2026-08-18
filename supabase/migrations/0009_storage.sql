-- Stage 2 / 0009 — storage buckets and their access policies (section 4.1).
--
-- Buckets are created idempotently so re-running this migration is safe.
-- Product media is public-read; invoices and anything customer-specific is
-- private and must be served through a signed URL.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('product-images', 'product-images', true,  5242880,
     array['image/png', 'image/jpeg', 'image/webp', 'image/avif']),
  ('brand-logos',    'brand-logos',    true,  2097152,
     array['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('banners',        'banners',        true,  8388608,
     array['image/png', 'image/jpeg', 'image/webp', 'image/avif']),
  ('documents',      'documents',      true,  20971520,
     array['application/pdf']),
  ('invoices',       'invoices',       false, 10485760,
     array['application/pdf'])
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Public buckets: anyone may read, catalogue editors may write.
-- ---------------------------------------------------------------------------
create policy "public read of catalogue media"
  on storage.objects for select
  using (bucket_id in ('product-images', 'brand-logos', 'banners', 'documents'));

create policy "catalogue editors upload media"
  on storage.objects for insert
  with check (
    bucket_id in ('product-images', 'brand-logos', 'banners', 'documents')
    and public.can_edit_catalogue()
  );

create policy "catalogue editors update media"
  on storage.objects for update
  using (
    bucket_id in ('product-images', 'brand-logos', 'banners', 'documents')
    and public.can_edit_catalogue()
  );

create policy "catalogue editors delete media"
  on storage.objects for delete
  using (
    bucket_id in ('product-images', 'brand-logos', 'banners', 'documents')
    and public.can_edit_catalogue()
  );

-- ---------------------------------------------------------------------------
-- Invoices are private. Files are stored under a "<user_id>/..." prefix so a
-- customer can only reach their own; staff may read all.
-- Writes happen server side with the service role.
-- ---------------------------------------------------------------------------
create policy "customers read own invoices"
  on storage.objects for select
  using (
    bucket_id = 'invoices'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_staff()
    )
  );
