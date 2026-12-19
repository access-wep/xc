-- Three-level admin permissions: every permission is 'none', 'read' or 'full'.
-- The existing `permissions` array stays as the list of keys that are not 'none'
-- (so older code keeps working), and `levels` is the source of truth.
alter table public.admin_permissions
  add column if not exists levels jsonb not null default '{}'::jsonb;

update public.admin_permissions
   set levels = coalesce(
         (select jsonb_object_agg(k, 'full') from unnest(permissions) as k),
         '{}'::jsonb)
 where levels = '{}'::jsonb;

-- Effective level for the calling user: the owner is always 'full'.
create or replace function public.admin_level(p_key text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when exists (select 1 from public.profiles where id = auth.uid() and role = 'super_admin') then 'full'
    else coalesce(
      (select ap.levels ->> p_key from public.admin_permissions ap where ap.user_id = auth.uid()),
      'none'
    )
  end;
$$;

grant execute on function public.admin_level(text) to authenticated;

-- Writes need 'full'. These are restrictive policies: they AND with the existing
-- permissive admin policies, so a 'read' admin keeps SELECT but loses every write.
drop policy if exists "Writes need full: motivational content" on public.motivational_content;
create policy "Writes need full: motivational content"
  on public.motivational_content as restrictive for all
  using (public.admin_level('content.motivation') = 'full')
  with check (public.admin_level('content.motivation') = 'full');

drop policy if exists "Writes need full: payment requests" on public.payment_requests;
create policy "Writes need full: payment requests"
  on public.payment_requests as restrictive for all
  using (public.admin_level('money.payments') = 'full')
  with check (public.admin_level('money.payments') = 'full');

drop policy if exists "Writes need full: subscription plans" on public.subscription_plans;
create policy "Writes need full: subscription plans"
  on public.subscription_plans as restrictive for all
  using (public.admin_level('money.plans') = 'full')
  with check (public.admin_level('money.plans') = 'full');

drop policy if exists "Writes need full: site settings" on public.site_settings;
create policy "Writes need full: site settings"
  on public.site_settings as restrictive for all
  using (
    public.admin_level('content.home') = 'full'
    or public.admin_level('settings.payment') = 'full'
    or public.admin_level('content.motivation') = 'full'
  )
  with check (
    public.admin_level('content.home') = 'full'
    or public.admin_level('settings.payment') = 'full'
    or public.admin_level('content.motivation') = 'full'
  );
