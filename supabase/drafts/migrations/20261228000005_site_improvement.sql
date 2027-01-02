-- Four-step company verification, new company fields, price list, notices, QR codes, trade-show schedule status,
-- guest consultations with phone or email only. Additive: no table or row is removed.

-- ───────── Company verification: 미검증 / 기본 정보 확인 / 상세 조사 완료 / 현장 실사 완료 ─────────
create type public.company_verification as enum ('unverified', 'basic', 'detailed', 'onsite');
create function public.to_company_verification(v public.verification_status) returns public.company_verification language sql immutable as $$
  select case v when 'verified' then 'basic' else 'unverified' end::public.company_verification;
$$;
-- The policy names the column, so it is dropped and put back unchanged around the type change.
drop policy companies_owner_update on public.companies;
alter table public.companies alter column verification drop default;
alter table public.companies alter column verification type public.company_verification using public.to_company_verification(verification);
alter table public.companies alter column verification set default 'unverified';
alter table public.company_verifications alter column status type public.company_verification using public.to_company_verification(status);
drop function public.to_company_verification(public.verification_status);
create policy companies_owner_update on public.companies for update
  using (exists (select 1 from public.organization_members m join public.organizations o on o.id = m.organization_id
                 where m.organization_id = owner_organization_id and m.user_id = auth.uid() and o.approval = 'approved'))
  with check (verification = 'unverified' or public.is_admin());

-- Fictional companies can never carry a verification mark.
update public.companies set verification = 'unverified', verified_at = null, verified_by = null where is_demo;
alter table public.companies add constraint companies_demo_unverified check (not is_demo or verification = 'unverified');

alter table public.companies
  add column sample_available boolean,                   -- null = 확인 필요
  add column capacity_zh text,
  add column moq_unit_zh text,
  add column export_experience_ko text,
  add column export_experience_zh text,
  add column photos text[] not null default '{}',
  add column product_photos text[] not null default '{}';

-- ───────── Consultations ─────────
alter table public.consultations alter column phone drop not null;
alter table public.consultations alter column email drop not null;
alter table public.consultations add constraint consultations_contact check (coalesce(phone, '') <> '' or coalesce(email, '') <> '');
alter table public.consultations
  add column channel text not null default 'web' check (channel in ('web', 'expo', 'qr')),
  add column campaign text;

-- Quote and contract progress. Admin-only table, so it can never leak through a customer's SELECT.
create table public.consultation_deals (
  consultation_id uuid primary key references public.consultations(id) on delete cascade,
  stage text not null default 'none' check (stage in ('none', 'quote_preparing', 'quote_sent', 'negotiating', 'contract_review', 'contracted', 'lost')),
  contract_date date,
  note text,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

-- ───────── Prices and contract terms ─────────
alter table public.service_catalog
  add column price_is_from boolean not null default true,
  add column note_ko text,
  add column note_zh text,
  add column service_key text,
  add column buyable boolean not null default false,
  add column sort_order int not null default 0;
alter table public.subscription_plans add column terms jsonb not null default '{}';  -- empty = 협의 후 확정

-- ───────── Trade shows ─────────
alter table public.exhibitions
  add column country text not null default 'CN' check (country in ('KR', 'CN')),
  add column schedule_status text not null default 'unconfirmed' check (schedule_status in ('confirmed', 'unconfirmed')),
  add constraint exhibitions_confirmed_needs_source check (schedule_status = 'unconfirmed' or (starts_on is not null and url is not null));

-- ───────── Notices and QR codes ─────────
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  title_ko text not null, title_zh text, body_ko text not null, body_zh text,
  pinned boolean not null default false,
  is_public boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.qr_campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  scans integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.consultation_deals enable row level security;
alter table public.notices enable row level security;
alter table public.qr_campaigns enable row level security;
create policy deals_admin on public.consultation_deals for all using (public.is_admin()) with check (public.is_admin());
create policy notices_read on public.notices for select using (is_public or public.is_admin());
create policy notices_admin on public.notices for all using (public.is_admin()) with check (public.is_admin());
create policy qr_admin on public.qr_campaigns for all using (public.is_admin()) with check (public.is_admin());

-- The company introduction ("about") and the operation mode live in site_settings; visitors may read the introduction only.
drop policy ss_public_read on public.site_settings;
create policy ss_public_read on public.site_settings for select using (key in ('company_profile', 'contact', 'business_info', 'search_verification', 'about') or public.is_admin());
