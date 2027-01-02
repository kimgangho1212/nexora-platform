-- NEXORA · Row Level Security
-- Principles:
--  • Guests read only public company/expert/content data.
--  • Customers read/write only their own rows.
--  • Company members edit only companies owned by their approved organization.
--  • Admin access is decided by public.is_admin() (role stored server-side, never client-set).
--  • Internal memos, audit logs, marketing data: admin only.

-- Enable RLS on every table in public.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- ───────── profiles ─────────
create policy profiles_self_read on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy profiles_self_update on public.profiles for update using (id = auth.uid() or public.is_admin());
-- insert happens via handle_new_user() trigger (security definer)

-- ───────── organizations ─────────
create policy org_member_read on public.organizations for select using (
  public.is_admin() or exists (select 1 from public.organization_members m where m.organization_id = id and m.user_id = auth.uid()));
create policy org_owner_update on public.organizations for update using (
  public.is_admin() or exists (select 1 from public.organization_members m where m.organization_id = id and m.user_id = auth.uid() and m.member_role = 'owner'))
  with check (approval = (select o.approval from public.organizations o where o.id = id) or public.is_admin());
create policy org_admin_all on public.organizations for all using (public.is_admin()) with check (public.is_admin());
create policy orgm_self_read on public.organization_members for select using (user_id = auth.uid() or public.is_admin());
create policy orgm_admin_all on public.organization_members for all using (public.is_admin()) with check (public.is_admin());

-- ───────── reference (public read) ─────────
create policy categories_read on public.categories for select using (true);
create policy regions_read on public.regions for select using (true);
create policy categories_admin on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy regions_admin on public.regions for all using (public.is_admin()) with check (public.is_admin());

-- ───────── companies ─────────
create policy companies_public_read on public.companies for select using (is_public or public.is_admin()
  or exists (select 1 from public.organization_members m where m.organization_id = owner_organization_id and m.user_id = auth.uid()));
create policy companies_owner_update on public.companies for update
  using (exists (select 1 from public.organization_members m join public.organizations o on o.id = m.organization_id
                 where m.organization_id = owner_organization_id and m.user_id = auth.uid() and o.approval = 'approved'))
  with check (verification = 'unverified' or public.is_admin()); -- owners can't self-verify
create policy companies_admin_all on public.companies for all using (public.is_admin()) with check (public.is_admin());

create policy cc_read on public.company_categories for select using (exists (select 1 from public.companies c where c.id = company_id and (c.is_public or public.is_admin())));
create policy cc_admin on public.company_categories for all using (public.is_admin()) with check (public.is_admin());
create policy cp_read on public.company_products for select using (exists (select 1 from public.companies c where c.id = company_id and (c.is_public or public.is_admin())));
create policy cp_admin on public.company_products for all using (public.is_admin()) with check (public.is_admin());
create policy cv_read on public.company_verifications for select using (exists (select 1 from public.companies c where c.id = company_id and (c.is_public or public.is_admin())));
create policy cv_admin on public.company_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy cd_admin on public.company_documents for all using (public.is_admin()) with check (public.is_admin());
create policy cd_owner_read on public.company_documents for select using (exists (
  select 1 from public.companies c join public.organization_members m on m.organization_id = c.owner_organization_id
  where c.id = company_id and m.user_id = auth.uid()));

create policy cf_self on public.company_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────── experts ─────────
create policy experts_public_read on public.experts for select using (approved or user_id = auth.uid() or public.is_admin());
create policy experts_self_update on public.experts for update using (user_id = auth.uid())
  with check (user_id = auth.uid() and verification = 'unverified' and approved = false or public.is_admin());
create policy experts_self_insert on public.experts for insert with check (user_id = auth.uid() and approved = false and verification = 'unverified');
create policy experts_admin on public.experts for all using (public.is_admin()) with check (public.is_admin());
create policy ev_admin on public.expert_verifications for all using (public.is_admin()) with check (public.is_admin());
create policy ef_self on public.expert_favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ───────── service catalog / plans (public read) ─────────
create policy sc_read on public.service_catalog for select using (is_public or public.is_admin());
create policy sc_admin on public.service_catalog for all using (public.is_admin()) with check (public.is_admin());
create policy plans_read on public.subscription_plans for select using (is_public or public.is_admin());
create policy plans_admin on public.subscription_plans for all using (public.is_admin()) with check (public.is_admin());

-- ───────── consultations ─────────
-- Guests submit through a server route using the service role (with rate limiting + validation),
-- so there is no anon INSERT policy here.
create policy cons_self_read on public.consultations for select using (user_id = auth.uid() or public.is_admin());
create policy cons_self_insert on public.consultations for insert with check (user_id = auth.uid() and status = 'received');
create policy cons_admin on public.consultations for all using (public.is_admin()) with check (public.is_admin());
create policy memos_admin on public.consultation_memos for all using (public.is_admin()) with check (public.is_admin());
create policy sr_self_read on public.service_requests for select using (user_id = auth.uid() or public.is_admin());
create policy sr_admin on public.service_requests for all using (public.is_admin()) with check (public.is_admin());

-- ───────── projects ─────────
create or replace function public.can_view_project(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.is_admin()
      or exists (select 1 from public.projects where id = p and customer_id = auth.uid())
      or exists (select 1 from public.project_members where project_id = p and user_id = auth.uid());
$$;
create policy projects_read on public.projects for select using (public.can_view_project(id));
create policy projects_admin on public.projects for all using (public.is_admin()) with check (public.is_admin());
create policy pm_read on public.project_members for select using (public.can_view_project(project_id));
create policy pm_admin on public.project_members for all using (public.is_admin()) with check (public.is_admin());
create policy psh_read on public.project_status_history for select using (
  (project_id is not null and public.can_view_project(project_id))
  or (consultation_id is not null and exists (select 1 from public.consultations c where c.id = consultation_id and c.user_id = auth.uid()))
  or public.is_admin());
create policy psh_admin on public.project_status_history for all using (public.is_admin()) with check (public.is_admin());
create policy sup_read on public.supplier_candidates for select using (public.can_view_project(project_id));
create policy sup_admin on public.supplier_candidates for all using (public.is_admin()) with check (public.is_admin());

-- ───────── quotes ─────────
create policy quotes_read on public.quotes for select using ((customer_id = auth.uid() and status <> 'draft') or public.is_admin());
-- Customers approve / request revision through a server action that validates the transition.
create policy quotes_admin on public.quotes for all using (public.is_admin()) with check (public.is_admin());
create policy qi_read on public.quote_items for select using (exists (select 1 from public.quotes q where q.id = quote_id and ((q.customer_id = auth.uid() and q.status <> 'draft') or public.is_admin())));
create policy qi_admin on public.quote_items for all using (public.is_admin()) with check (public.is_admin());

-- ───────── payments / subscriptions (writes only via server with service role) ─────────
create policy pay_read on public.payments for select using (user_id = auth.uid() or public.is_admin());
create policy refunds_read on public.refunds for select using (public.is_admin() or exists (select 1 from public.payments p where p.id = payment_id and p.user_id = auth.uid()));
create policy subs_read on public.subscriptions for select using (user_id = auth.uid() or public.is_admin());
create policy usage_read on public.subscription_usage for select using (public.is_admin() or exists (select 1 from public.subscriptions s where s.id = subscription_id and s.user_id = auth.uid()));
create policy pay_admin on public.payments for all using (public.is_admin()) with check (public.is_admin());
create policy refunds_admin on public.refunds for all using (public.is_admin()) with check (public.is_admin());
create policy subs_admin on public.subscriptions for all using (public.is_admin()) with check (public.is_admin());
create policy usage_admin on public.subscription_usage for all using (public.is_admin()) with check (public.is_admin());

-- ───────── matching ─────────
create policy mp_read on public.matching_posts for select using (approved or author_id = auth.uid() or public.is_admin());
create policy mp_insert on public.matching_posts for insert with check (author_id = auth.uid() and approved = false);
create policy mp_update on public.matching_posts for update using (author_id = auth.uid()) with check (author_id = auth.uid() and approved = false);
create policy mp_delete on public.matching_posts for delete using (author_id = auth.uid() or public.is_admin());
create policy mp_admin on public.matching_posts for all using (public.is_admin()) with check (public.is_admin());
create policy mprop_read on public.matching_proposals for select using (
  proposer_id = auth.uid() or public.is_admin() or exists (select 1 from public.matching_posts p where p.id = post_id and p.author_id = auth.uid()));
create policy mprop_insert on public.matching_proposals for insert with check (proposer_id = auth.uid());

-- ───────── messages / notifications / files ─────────
create policy msg_read on public.messages for select using (sender_id = auth.uid() or recipient_id = auth.uid() or public.is_admin());
create policy msg_insert on public.messages for insert with check (sender_id = auth.uid());
create policy notif_self on public.notifications for select using (user_id = auth.uid());
create policy notif_mark on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_admin on public.notifications for all using (public.is_admin()) with check (public.is_admin());
create policy att_read on public.attachments for select using (
  owner_id = auth.uid() or public.is_admin() or (project_id is not null and public.can_view_project(project_id)));
create policy att_admin on public.attachments for all using (public.is_admin()) with check (public.is_admin());
create policy reports_read on public.reports for select using (public.can_view_project(project_id));
create policy reports_admin on public.reports for all using (public.is_admin()) with check (public.is_admin());

-- ───────── content (public read when published) ─────────
create policy bc_read on public.blog_categories for select using (true);
create policy bc_admin on public.blog_categories for all using (public.is_admin()) with check (public.is_admin());
create policy bp_read on public.blog_posts for select using (status = 'published' or public.is_admin());
create policy bp_admin on public.blog_posts for all using (public.is_admin()) with check (public.is_admin());
create policy tn_read on public.trade_news for select using (status = 'published' or public.is_admin());
create policy tn_admin on public.trade_news for all using (public.is_admin()) with check (public.is_admin());
create policy ex_read on public.exhibitions for select using (status = 'published' or public.is_admin());
create policy ex_admin on public.exhibitions for all using (public.is_admin()) with check (public.is_admin());
create policy faq_read on public.faq for select using (is_public or public.is_admin());
create policy faq_admin on public.faq for all using (public.is_admin()) with check (public.is_admin());
create policy banners_read on public.banners for select using (is_active or public.is_admin());
create policy banners_admin on public.banners for all using (public.is_admin()) with check (public.is_admin());
create policy seo_read on public.seo_metadata for select using (true);
create policy seo_admin on public.seo_metadata for all using (public.is_admin()) with check (public.is_admin());
-- site_settings: only whitelisted public keys are readable by everyone
create policy ss_public_read on public.site_settings for select using (key in ('company_profile', 'contact', 'business_info', 'search_verification') or public.is_admin());
create policy ss_admin on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- ───────── admin-only ─────────
create policy mk_admin on public.marketing_keywords for all using (public.is_admin()) with check (public.is_admin());
create policy mc_admin on public.marketing_campaigns for all using (public.is_admin()) with check (public.is_admin());
create policy ae_admin_read on public.analytics_events for select using (public.is_admin());
-- analytics inserts go through a server route (service role) after consent checks
create policy audit_admin_read on public.admin_audit_logs for select using (public.is_admin());

-- ───────── storage: private buckets ─────────
insert into storage.buckets (id, name, public) values
  ('attachments', 'attachments', false),
  ('reports', 'reports', false),
  ('company-docs', 'company-docs', false),
  ('public-assets', 'public-assets', true)
on conflict (id) do nothing;

-- Files are stored under "<user_id>/<uuid>-<filename>"; users read their own folder, admins read all.
-- Downloads are served with short-lived signed URLs created server-side after a permission check.
create policy "attachments owner read" on storage.objects for select
  using (bucket_id = 'attachments' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
create policy "attachments owner write" on storage.objects for insert
  with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "reports admin write" on storage.objects for insert with check (bucket_id = 'reports' and public.is_admin());
create policy "reports admin read" on storage.objects for select using (bucket_id = 'reports' and public.is_admin());
create policy "company-docs admin" on storage.objects for all using (bucket_id = 'company-docs' and public.is_admin()) with check (bucket_id = 'company-docs' and public.is_admin());
create policy "public assets read" on storage.objects for select using (bucket_id = 'public-assets');
create policy "public assets admin" on storage.objects for all using (bucket_id = 'public-assets' and public.is_admin()) with check (bucket_id = 'public-assets' and public.is_admin());
