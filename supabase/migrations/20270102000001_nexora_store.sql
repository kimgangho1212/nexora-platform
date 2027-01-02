-- NEXORA 데이터 저장소 (Supabase / PostgreSQL 15+)
-- 사용법: Supabase > SQL Editor에 전체를 붙여 넣고 Run. 여러 번 실행해도 안전합니다.
--
-- 구조: 종류별로 표가 하나씩 있고, 한 줄이 기록 하나입니다. 내용은 data(jsonb)에 있고, 자주 찾는 값은 읽기 전용 열로 따로 보입니다.
-- 보안: 모든 표에 RLS를 켜고 정책을 만들지 않습니다. 브라우저용 키(publishable/anon)로는 아무것도 읽거나 쓸 수 없고,
--       서버의 비밀 키(secret/service_role)만 접근합니다. 권한 확인(관리자, 직원, 본인)은 앱 서버가 합니다.

begin;

-- 표가 바뀔 때마다 번호가 올라갑니다. 서버는 번호가 바뀐 표만 다시 읽습니다.
create table if not exists public.collection_revisions (
  name text primary key,
  rev bigint not null default 1
);

create or replace function public.nexora_touch_row() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;

create or replace function public.nexora_bump_revision() returns trigger language plpgsql set search_path = '' as $$
begin
  update public.collection_revisions set rev = rev + 1 where name = tg_table_name;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'members', 'companies', 'experts', 'consultations', 'posts', 'exhibitions', 'faqs', 'plans', 'payments', 'subscriptions',
    'media', 'categories', 'nav_items', 'service_prices', 'notices', 'qr_campaigns', 'notifications', 'site_documents', 'audit_logs'
  ] loop
    execute format($f$
      create table if not exists public.%I (
        id text primary key,
        pos double precision not null default 0,
        data jsonb not null check (jsonb_typeof(data) = 'object'),
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )$f$, t);
    execute format('create index if not exists %I on public.%I (pos)', t || '_pos', t);
    insert into public.collection_revisions (name) values (t) on conflict do nothing;
    execute format('drop trigger if exists touch_row on public.%I', t);
    execute format('create trigger touch_row before update on public.%I for each row execute function public.nexora_touch_row()', t);
    execute format('drop trigger if exists bump_revision on public.%I', t);
    execute format('create trigger bump_revision after insert or update or delete or truncate on public.%I for each statement execute function public.nexora_bump_revision()', t);
  end loop;
end $$;

-- ───────── 표에서 바로 보이는 열 ─────────
alter table public.members
  add column if not exists email text generated always as (lower(data ->> 'email')) stored,
  add column if not exists name text generated always as (data ->> 'name') stored,
  add column if not exists role text generated always as (data ->> 'role') stored,
  add column if not exists company_name text generated always as (data ->> 'companyName') stored,
  add column if not exists approval text generated always as (data ->> 'approval') stored;
alter table public.companies
  add column if not exists slug text generated always as (data ->> 'slug') stored,
  add column if not exists name_ko text generated always as (data ->> 'nameKo') stored,
  add column if not exists name_zh text generated always as (data ->> 'nameZh') stored,
  add column if not exists category text generated always as (data ->> 'categorySlug') stored,
  add column if not exists region text generated always as (data ->> 'regionCode') stored,
  add column if not exists verification text generated always as (data ->> 'verification') stored,
  add column if not exists credit_code text generated always as (data ->> 'creditCode') stored,
  add column if not exists is_public boolean generated always as ((data ->> 'isPublic')::boolean) stored,
  add column if not exists is_demo boolean generated always as ((data ->> 'isDemo')::boolean) stored;
alter table public.consultations
  add column if not exists ticket text generated always as (data ->> 'ticket') stored,
  add column if not exists customer text generated always as (data ->> 'name') stored,
  add column if not exists service text generated always as (data ->> 'service') stored,
  add column if not exists status text generated always as (data ->> 'status') stored,
  add column if not exists member_id text generated always as (data ->> 'userId') stored;
alter table public.payments
  add column if not exists order_id text generated always as (data ->> 'orderId') stored,
  add column if not exists member_id text generated always as (data ->> 'userId') stored,
  add column if not exists amount bigint generated always as ((data ->> 'amount')::bigint) stored,
  add column if not exists status text generated always as (data ->> 'status') stored,
  add column if not exists is_test boolean generated always as ((data ->> 'isTest')::boolean) stored;
alter table public.subscriptions
  add column if not exists member_id text generated always as (data ->> 'userId') stored,
  add column if not exists plan_code text generated always as (data ->> 'planCode') stored,
  add column if not exists status text generated always as (data ->> 'status') stored;
alter table public.exhibitions
  add column if not exists name_ko text generated always as (data -> 'name' ->> 'ko') stored,
  add column if not exists start_date text generated always as (data ->> 'startDate') stored;
alter table public.posts
  add column if not exists title_ko text generated always as (data -> 'title' ->> 'ko') stored,
  add column if not exists status text generated always as (data ->> 'status') stored;
alter table public.qr_campaigns
  add column if not exists code text generated always as (data ->> 'code') stored;

create unique index if not exists members_email_key on public.members (email);
create unique index if not exists companies_slug_key on public.companies (slug);
create unique index if not exists consultations_ticket_key on public.consultations (ticket);
create unique index if not exists payments_order_id_key on public.payments (order_id);
create unique index if not exists qr_campaigns_code_key on public.qr_campaigns (code);

-- 결제나 구독 기록이 있는 회원은 실수로 지울 수 없습니다.
do $$
declare t text;
begin
  foreach t in array array['payments', 'subscriptions'] loop
    if not exists (select 1 from pg_catalog.pg_constraint where conname = t || '_member_fkey') then
      execute format('alter table public.%I add constraint %I foreign key (member_id) references public.members (id) deferrable initially deferred', t, t || '_member_fkey');
    end if;
  end loop;
end $$;

-- 접수번호, 주문번호용 일련번호
create table if not exists public.counters (
  name text primary key,
  value bigint not null default 0
);

-- ───────── 서버가 쓰는 함수 ─────────

-- 서버가 가진 번호(known)와 다른 표만 돌려줍니다. 활동 기록은 계속 늘어나므로 여기서 읽지 않습니다.
create or replace function public.nexora_load(known jsonb) returns jsonb language plpgsql stable set search_path = '' as $$
declare r record; part jsonb; revs jsonb := '{}'; out_rows jsonb := '{}';
begin
  for r in select name, rev from public.collection_revisions where name <> 'audit_logs' loop
    revs := revs || jsonb_build_object(r.name, r.rev);
    if (known ->> r.name)::bigint is distinct from r.rev then
      execute format('select coalesce(jsonb_agg(jsonb_build_array(id, pos, data) order by pos, id), ''[]''::jsonb) from public.%I', r.name) into part;
      out_rows := out_rows || jsonb_build_object(r.name, part);
    end if;
  end loop;
  return jsonb_build_object('revs', revs, 'rows', out_rows,
    'initialized', exists (select 1 from public.site_documents where id = 'settings'));
end $$;

-- 한 번의 저장을 통째로 처리합니다. 하나라도 실패하면 아무것도 저장되지 않습니다.
--   put: 새 기록들 {t, rows: [[id, pos, data], …]}
--   set: 바뀐 항목만 수정 {t, id, pos, set, unset, prev, absent}. 그 사이 다른 사람이 같은 항목을 바꿨으면 거절합니다.
--   del: 삭제 {t, ids}
create or replace function public.nexora_commit(ops jsonb) returns void language plpgsql set search_path = '' as $$
declare o jsonb; t text; cur jsonb;
begin
  for o in select value from jsonb_array_elements(ops) with ordinality order by ordinality loop
    t := o ->> 't';
    if not exists (select 1 from public.collection_revisions where name = t) then
      raise exception 'unknown collection %', t;
    end if;
    case o ->> 'op'
      when 'put' then
        execute format('insert into public.%I (id, pos, data) select r ->> 0, (r ->> 1)::double precision, r -> 2 from jsonb_array_elements($1) r', t)
          using o -> 'rows';
      when 'set' then
        -- 줄을 먼저 잠그고 최신 내용을 읽은 뒤 비교합니다. 동시에 온 두 저장 중 하나만 통과합니다.
        execute format('select data from public.%I where id = $1 for update', t) into cur using o ->> 'id';
        if cur is null
           or exists (select 1 from jsonb_each(o -> 'prev') p where (cur -> p.key) is distinct from p.value)
           or exists (select 1 from jsonb_array_elements_text(o -> 'absent') a where cur ? a) then
          raise exception 'conflict: % % was changed by someone else', t, o ->> 'id' using errcode = 'PT409';
        end if;
        execute format('update public.%I set data = $2, pos = coalesce($3, pos) where id = $1', t)
          using o ->> 'id', (cur || (o -> 'set')) - array(select jsonb_array_elements_text(o -> 'unset')), (o ->> 'pos')::double precision;
      when 'del' then
        execute format('delete from public.%I where id in (select jsonb_array_elements_text($1))', t) using o -> 'ids';
      else
        raise exception 'unknown operation';
    end case;
  end loop;
end $$;

-- 비어 있는 DB에 첫 데이터를 넣습니다. 서버 여러 대가 동시에 시작해도 한 번만 들어갑니다.
create or replace function public.nexora_init(ops jsonb, seqs jsonb) returns boolean language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext('nexora_init'));
  if exists (select 1 from public.site_documents where id = 'settings') then return false; end if;
  perform public.nexora_commit(ops);
  insert into public.counters (name, value) select key, value::bigint from jsonb_each_text(seqs)
    on conflict (name) do update set value = greatest(public.counters.value, excluded.value);
  return true;
end $$;

create or replace function public.nexora_next(counter text) returns bigint language sql set search_path = '' as $$
  insert into public.counters (name, value) values (counter, 1)
  on conflict (name) do update set value = public.counters.value + 1
  returning value;
$$;

-- 동시에 여러 명이 스캔해도 숫자가 빠지지 않게 더합니다.
create or replace function public.nexora_qr_scan(campaign text) returns void language sql set search_path = '' as $$
  update public.qr_campaigns set data = jsonb_set(data, '{scans}', to_jsonb(coalesce((data ->> 'scans')::bigint, 0) + 1)) where id = campaign;
$$;

-- ───────── 권한 (RLS) ─────────
do $$
declare t text; f text;
begin
  foreach t in array (select array_agg(name) from public.collection_revisions) || array['collection_revisions', 'counters'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
  foreach f in array array['nexora_load(jsonb)', 'nexora_commit(jsonb)', 'nexora_init(jsonb, jsonb)', 'nexora_next(text)', 'nexora_qr_scan(text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;

-- ───────── 파일 보관함 (모두 비공개, 앱 서버를 거쳐서만 열립니다) ─────────
insert into storage.buckets (id, name, public, file_size_limit) values
  ('nexora-media', 'nexora-media', false, 4194304),
  ('nexora-logos', 'nexora-logos', false, 2097152),
  ('nexora-consultations', 'nexora-consultations', false, 4194304)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

commit;

-- API가 새 표와 함수를 바로 알도록 합니다.
notify pgrst, 'reload schema';
