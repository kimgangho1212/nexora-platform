-- NEXORA · initial schema
-- Postgres 15 / Supabase. Run with `supabase db push` or paste into the SQL editor.
-- Conventions: uuid PKs, created_at/updated_at on every table, explicit FK delete rules.

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ───────────────────────── enums ─────────────────────────
create type public.member_role as enum ('individual', 'kr_company', 'cn_company', 'expert', 'admin');
create type public.approval_status as enum ('none', 'pending', 'approved', 'rejected');
create type public.verification_status as enum ('verified', 'pending', 'unverified');
create type public.company_type as enum ('manufacturer', 'trading', 'wholesale');
create type public.work_status as enum ('received', 'reviewing', 'quoting', 'approved', 'awaiting_payment', 'in_progress', 'result_review', 'completed', 'cancelled');
create type public.quote_status as enum ('draft', 'sent', 'approved', 'revision_requested', 'expired', 'cancelled');
create type public.payment_status as enum ('pending', 'test', 'paid', 'failed', 'cancelled', 'refunded');
create type public.payment_kind as enum ('one_off', 'monthly', 'yearly', 'custom_quote', 'manual');
create type public.subscription_status as enum ('active', 'past_due', 'cancelled', 'expired');
create type public.content_status as enum ('draft', 'review', 'published');
create type public.project_kind as enum ('investigation', 'sourcing', 'oem_odm', 'trade', 'inspection', 'matching');

-- ───────────────────────── helpers ─────────────────────────
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

-- ───────────────────────── identity ─────────────────────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null,
  phone text,
  country text not null default 'KR',
  role public.member_role not null default 'individual',
  approval public.approval_status not null default 'none',
  industry text,
  suspended boolean not null default false,
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Role is read via SECURITY DEFINER to avoid RLS recursion.
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin' and not suspended);
$$;

-- Users may update their own profile but never role/approval/suspended.
create or replace function public.protect_profile_privileged_columns() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() and auth.role() <> 'service_role' then
    if new.role is distinct from old.role or new.approval is distinct from old.approval or new.suspended is distinct from old.suspended then
      raise exception 'not allowed to change role/approval/suspended';
    end if;
  end if;
  return new;
end $$;

-- New auth user → profile. Requested role is sanitized: 'admin' is never accepted from sign-up metadata.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare r public.member_role;
begin
  r := case coalesce(new.raw_user_meta_data->>'role', 'individual')
         when 'kr_company' then 'kr_company' when 'cn_company' then 'cn_company' when 'expert' then 'expert'
         else 'individual' end;
  insert into public.profiles (id, email, name, phone, country, role, approval, industry)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', ''), new.raw_user_meta_data->>'phone',
          coalesce(new.raw_user_meta_data->>'country', 'KR'), r,
          (case when r in ('kr_company', 'cn_company', 'expert') then 'pending' else 'none' end)::public.approval_status,
          new.raw_user_meta_data->>'industry');
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null default 'KR',
  biz_reg_no text,
  industry text,
  approval public.approval_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.organization_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_role text not null default 'member' check (member_role in ('owner', 'member')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, user_id)
);

-- ───────────────────────── reference ─────────────────────────
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ko text not null,
  name_zh text not null,
  icon text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.regions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_ko text not null,
  name_zh text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── companies ─────────────────────────
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ko text not null,
  name_zh text not null,
  name_en text,
  region_id uuid references public.regions(id) on delete set null,
  city_ko text, city_zh text,
  company_type public.company_type not null default 'manufacturer',
  intro_ko text, intro_zh text,
  oem boolean, odm boolean, exportable boolean,         -- null = 미확인
  moq integer, moq_unit text,
  credit_code text,                                      -- 统一社会信用代码
  established_at date,
  registered_capital text,
  legal_representative text,
  capacity text,
  certifications text[] not null default '{}',
  website text,
  verification public.verification_status not null default 'unverified',
  featured boolean not null default false,
  is_public boolean not null default false,
  is_demo boolean not null default false,
  owner_organization_id uuid references public.organizations(id) on delete set null,
  source text not null,
  collected_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references public.profiles(id) on delete set null,
  last_checked_at timestamptz,
  search_tsv tsvector generated always as (
    to_tsvector('simple', coalesce(name_ko,'') || ' ' || coalesce(name_zh,'') || ' ' || coalesce(name_en,''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index companies_credit_code_uniq on public.companies (credit_code) where credit_code is not null;
create index companies_dup_name_region on public.companies (name_zh, region_id);
create index companies_tsv on public.companies using gin (search_tsv);
create index companies_trgm_ko on public.companies using gin (name_ko gin_trgm_ops);
create index companies_trgm_zh on public.companies using gin (name_zh gin_trgm_ops);
create index companies_filters on public.companies (is_public, verification, company_type, region_id);

create table public.company_categories (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, category_id)
);

create table public.company_products (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  name_ko text not null,
  name_zh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index company_products_trgm on public.company_products using gin (name_ko gin_trgm_ops);

create table public.company_verifications (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  status public.verification_status not null,
  checked_items text[] not null default '{}',
  note text,
  verified_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_documents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  storage_path text not null,           -- private bucket 'company-docs'
  doc_type text not null,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  company_id uuid not null references public.companies(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, company_id)
);

-- ───────────────────────── experts ─────────────────────────
create table public.experts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references public.profiles(id) on delete cascade,
  slug text not null unique,
  display_name text not null,
  fields text[] not null default '{}',
  career_years int,
  qualifications text,
  languages text[] not null default '{}',
  regions text,
  intro_ko text, intro_zh text,
  available boolean not null default true,
  price_from integer,
  verification public.verification_status not null default 'unverified',
  approved boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.expert_verifications (
  id uuid primary key default gen_random_uuid(),
  expert_id uuid not null references public.experts(id) on delete cascade,
  status public.verification_status not null,
  note text,
  verified_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.expert_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  expert_id uuid not null references public.experts(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, expert_id)
);

-- ───────────────────────── services, consultations, projects ─────────────────────────
create table public.service_catalog (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name_ko text not null, name_zh text not null,
  price_from integer,                    -- null = 별도 견적
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.consultations (
  id uuid primary key default gen_random_uuid(),
  ticket text not null unique,
  user_id uuid references public.profiles(id) on delete set null,   -- null = 비회원
  name text not null, company text, phone text not null, email text not null,
  service_key text not null,
  budget text, schedule text,
  message text not null,
  details jsonb not null default '{}',
  related_company_id uuid references public.companies(id) on delete set null,
  status public.work_status not null default 'received',
  assignee_id uuid references public.profiles(id) on delete set null,
  utm jsonb,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index consultations_user on public.consultations (user_id);
create index consultations_status on public.consultations (status, created_at desc);

-- Internal memos are a separate admin-only table so they can never leak via customer SELECT.
create table public.consultation_memos (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  author_id uuid references public.profiles(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.service_requests (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid references public.consultations(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  kind public.project_kind not null,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  kind public.project_kind not null,
  title text not null,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  consultation_id uuid references public.consultations(id) on delete set null,
  status public.work_status not null default 'received',
  due_date date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_customer on public.projects (customer_id);

create table public.project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'viewer' check (role in ('owner', 'viewer', 'manager')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, user_id)
);

create table public.project_status_history (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  consultation_id uuid references public.consultations(id) on delete cascade,
  status public.work_status not null,
  note text,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (project_id is not null or consultation_id is not null)
);

create table public.supplier_candidates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  company_id uuid references public.companies(id) on delete set null,
  company_name text not null,
  unit_price numeric(14,2), currency text default 'CNY',
  moq integer, sample_cost numeric(14,2), lead_time_days int,
  certified boolean, verification public.verification_status not null default 'unverified',
  pros text, to_confirm text,
  selected boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── quotes & payments ─────────────────────────
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  consultation_id uuid references public.consultations(id) on delete set null,
  customer_id uuid not null references public.profiles(id) on delete restrict,
  service_name text not null,
  scope text,
  supply_amount integer not null check (supply_amount >= 0),
  vat_amount integer not null check (vat_amount >= 0),
  total_amount integer generated always as (supply_amount + vat_amount) stored,
  expected_period text, extra_costs text, valid_until date, notes text,
  status public.quote_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  monthly_price integer not null,
  yearly_price integer,
  monthly_quota int not null default 0,
  features_ko text[] not null default '{}',
  features_zh text[] not null default '{}',
  discount_rate numeric(5,2) not null default 0,
  vat_included boolean not null default false,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id) on delete restrict,
  status public.subscription_status not null default 'active',
  current_period_start timestamptz not null default now(),
  current_period_end timestamptz not null,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.subscription_usage (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  period_start timestamptz not null,
  used int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (subscription_id, period_start)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  kind public.payment_kind not null,
  quote_id uuid references public.quotes(id) on delete set null,
  subscription_id uuid references public.subscriptions(id) on delete set null,
  amount integer not null check (amount >= 0),     -- verified server-side against quote/plan
  currency text not null default 'KRW',
  status public.payment_status not null default 'pending',
  provider text not null default 'test',
  provider_tx_id text unique,                       -- idempotency for webhooks
  -- card data is NEVER stored
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete restrict,
  amount integer not null check (amount > 0),
  reason text,
  processed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── matching & messaging ─────────────────────────
create table public.matching_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  post_type text not null,
  title text not null,
  company_name text, country text, industry text, deal_type text, deal_size text,
  body text not null,
  recruit_until date,
  contact_visible boolean not null default false,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.matching_proposals (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.matching_posts(id) on delete cascade,
  proposer_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  status text not null default 'sent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null, body text, link text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles(id) on delete set null,
  consultation_id uuid references public.consultations(id) on delete cascade,
  project_id uuid references public.projects(id) on delete cascade,
  storage_path text not null,                   -- private bucket 'attachments'
  file_name text not null, mime_type text not null,
  size_bytes int not null check (size_bytes <= 10485760),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  storage_path text not null,                   -- private bucket 'reports', served via signed URL
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── content & settings ─────────────────────────
create table public.blog_categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique, name_ko text not null, name_zh text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid references public.blog_categories(id) on delete set null,
  title_ko text not null, title_zh text,
  excerpt_ko text, excerpt_zh text,
  body_ko text, body_zh text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  author_id uuid references public.profiles(id) on delete set null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.trade_news (
  id uuid primary key default gen_random_uuid(),
  title_ko text not null, title_zh text, body_ko text, body_zh text, source_url text,
  status public.content_status not null default 'draft', published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exhibitions (
  id uuid primary key default gen_random_uuid(),
  name_ko text not null, name_zh text, city text, starts_on date, ends_on date, url text,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.faq (
  id uuid primary key default gen_random_uuid(),
  group_key text not null default 'general',
  q_ko text not null, q_zh text, a_ko text not null, a_zh text,
  sort_order int not null default 0, is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.banners (
  id uuid primary key default gen_random_uuid(),
  title_ko text, title_zh text, image_path text, link text,
  is_active boolean not null default false, sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  value jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seo_metadata (
  id uuid primary key default gen_random_uuid(),
  path text not null, locale text not null default 'ko',
  title text, description text, og_image text, noindex boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (path, locale)
);

-- ───────────────────────── marketing & analytics ─────────────────────────
create table public.marketing_keywords (
  id uuid primary key default gen_random_uuid(),
  keyword text not null, pc_volume int, mobile_volume int,
  landing_path text, source text not null, researched_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null, channel text not null, utm_campaign text,
  ad_spend integer not null default 0,          -- 광고비 (매출과 별도)
  starts_on date, ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  user_id uuid references public.profiles(id) on delete set null,
  session_id text, path text, utm jsonb, props jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index analytics_events_name_time on public.analytics_events (event_name, created_at desc);

create table public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null, target text, meta jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ───────────────────────── updated_at triggers ─────────────────────────
do $$
declare t text;
begin
  for t in select table_name from information_schema.columns
           where table_schema = 'public' and column_name = 'updated_at' loop
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

create trigger protect_profile before update on public.profiles for each row execute function public.protect_profile_privileged_columns();
