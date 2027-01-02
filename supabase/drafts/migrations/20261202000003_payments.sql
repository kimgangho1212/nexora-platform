-- NEXORA Phase 2: payments, subscriptions and quota deduction.
-- Mapping from the app: kind subscription → 'monthly' | 'yearly', quote → 'custom_quote'.
-- status 'test' = approved in test mode; it is never counted as revenue.
-- Card data is never stored. Only the PG's payment key (provider_tx_id) is kept.

alter table public.payments
  add column if not exists order_id text unique,
  add column if not exists order_name text,
  add column if not exists item_key text,
  add column if not exists supply_amount integer check (supply_amount >= 0),
  add column if not exists vat_amount integer check (vat_amount >= 0),
  add column if not exists method text,
  add column if not exists consultation_id uuid references public.consultations(id) on delete set null,
  add column if not exists request_note text,
  add column if not exists refunded_amount integer not null default 0 check (refunded_amount >= 0),
  add column if not exists failure_reason text,
  add column if not exists is_test boolean not null default true,
  add column if not exists paid_at timestamptz,
  add column if not exists cancelled_at timestamptz;

alter table public.payments
  add constraint payments_refund_le_amount check (refunded_amount <= amount),
  add constraint payments_total_matches check (supply_amount is null or vat_amount is null or supply_amount + vat_amount = amount);

create index if not exists payments_user_idx on public.payments (user_id, created_at desc);
create index if not exists payments_status_idx on public.payments (status);

alter table public.subscriptions
  add column if not exists billing_cycle text not null default 'monthly' check (billing_cycle in ('monthly', 'yearly')),
  add column if not exists monthly_quota int not null default 0,
  add column if not exists next_billing_at timestamptz,
  add column if not exists is_test boolean not null default true,
  add column if not exists payment_id uuid references public.payments(id) on delete set null;

-- At most one live subscription per member.
create unique index if not exists subscriptions_one_active
  on public.subscriptions (user_id) where status = 'active';

create table if not exists public.subscription_usage_log (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.subscriptions(id) on delete cascade,
  consultation_id uuid references public.consultations(id) on delete set null,
  delta int not null check (delta between -10 and 10 and delta <> 0),
  actor uuid references public.profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.subscription_usage_log enable row level security;
create policy usage_log_read on public.subscription_usage_log for select using (
  public.is_admin() or exists (select 1 from public.subscriptions s where s.id = subscription_id and s.user_id = auth.uid())
);
create policy usage_log_admin on public.subscription_usage_log for all using (public.is_admin()) with check (public.is_admin());

-- Server-side quota deduction. Locks the usage row so two requests cannot both take the last use.
-- Callable only by the signed-in owner of an active subscription; returns false when nothing is left.
create or replace function public.consume_subscription_quota(p_consultation uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  s public.subscriptions%rowtype;
  u public.subscription_usage%rowtype;
begin
  select * into s from public.subscriptions
   where user_id = auth.uid() and status = 'active' and now() < coalesce(next_billing_at, current_period_end)
   for update;
  if not found then return false; end if;

  -- roll the monthly window forward
  while now() >= s.current_period_end loop
    s.current_period_start := s.current_period_end;
    s.current_period_end := s.current_period_end + interval '1 month';
  end loop;
  update public.subscriptions set current_period_start = s.current_period_start, current_period_end = s.current_period_end where id = s.id;

  insert into public.subscription_usage (subscription_id, period_start, used)
  values (s.id, s.current_period_start, 0)
  on conflict (subscription_id, period_start) do nothing;

  select * into u from public.subscription_usage
   where subscription_id = s.id and period_start = s.current_period_start
   for update;
  if u.used >= s.monthly_quota then return false; end if;

  update public.subscription_usage set used = used + 1, updated_at = now() where id = u.id;
  insert into public.subscription_usage_log (subscription_id, consultation_id, delta, actor)
  values (s.id, p_consultation, 1, auth.uid());
  return true;
end $$;

revoke all on function public.consume_subscription_quota(uuid) from public;
grant execute on function public.consume_subscription_quota(uuid) to authenticated;

create trigger set_updated_at before update on public.subscription_usage_log
  for each row execute function public.set_updated_at();
