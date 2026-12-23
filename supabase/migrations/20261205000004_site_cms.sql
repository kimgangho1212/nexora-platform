-- Admin site editor (CMS): home content, backgrounds, buttons, ad banners, uploaded images.
-- Demo Mode keeps the same data in .demo-data/db.json; this is the production shape.

create table if not exists public.site_content (
  id smallint primary key default 1 check (id = 1),      -- single row
  content jsonb not null,                                -- SiteContent (src/lib/site/types.ts), validated by the server before saving
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id)
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,                     -- key in the "site-media" bucket
  original_name text not null,
  mime text not null check (mime in ('image/png', 'image/jpeg', 'image/webp', 'image/gif')),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 4194304),
  width integer,
  height integer,
  uploaded_by uuid references auth.users(id),
  uploaded_at timestamptz not null default now()
);

alter table public.site_content enable row level security;
alter table public.media enable row level security;

-- Everyone may read what the public site shows; only admins may change it.
create policy site_content_read on public.site_content for select using (true);
create policy site_content_admin on public.site_content for all using (public.is_admin()) with check (public.is_admin());
create policy media_read on public.media for select using (true);
create policy media_admin on public.media for all using (public.is_admin()) with check (public.is_admin());

-- Public bucket for site images; uploads and deletes are admin-only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 4194304, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy site_media_admin_write on storage.objects for insert with check (bucket_id = 'site-media' and public.is_admin());
create policy site_media_admin_update on storage.objects for update using (bucket_id = 'site-media' and public.is_admin());
create policy site_media_admin_delete on storage.objects for delete using (bucket_id = 'site-media' and public.is_admin());
