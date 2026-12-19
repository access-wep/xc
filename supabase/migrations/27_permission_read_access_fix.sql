-- Fix for 25_admin_permission_levels.sql.
--
-- Those policies were `for all`, and a restrictive policy applies to SELECT as
-- well: ordinary users lost their own payment_requests, subscription plans,
-- motivational content and site settings, and a 'read' admin lost the same.
--
-- Writes stay locked behind 'full'; each table gets separate insert/update/delete
-- policies so the original permissive read policies keep working.

-- payment_requests
drop policy if exists "Writes need full: payment requests" on public.payment_requests;
drop policy if exists "Writes need full: payment_requests" on public.payment_requests;
drop policy if exists "Writes need full (insert): payment_requests" on public.payment_requests;
drop policy if exists "Writes need full (update): payment_requests" on public.payment_requests;
drop policy if exists "Writes need full (delete): payment_requests" on public.payment_requests;

create policy "Writes need full (insert): payment_requests"
  on public.payment_requests as restrictive for insert
  with check (public.admin_level('money.payments') = 'full');

create policy "Writes need full (update): payment_requests"
  on public.payment_requests as restrictive for update
  using (public.admin_level('money.payments') = 'full')
  with check (public.admin_level('money.payments') = 'full');

create policy "Writes need full (delete): payment_requests"
  on public.payment_requests as restrictive for delete
  using (public.admin_level('money.payments') = 'full');

-- subscription_plans
drop policy if exists "Writes need full: subscription plans" on public.subscription_plans;
drop policy if exists "Writes need full: subscription_plans" on public.subscription_plans;
drop policy if exists "Writes need full (insert): subscription_plans" on public.subscription_plans;
drop policy if exists "Writes need full (update): subscription_plans" on public.subscription_plans;
drop policy if exists "Writes need full (delete): subscription_plans" on public.subscription_plans;

create policy "Writes need full (insert): subscription_plans"
  on public.subscription_plans as restrictive for insert
  with check (public.admin_level('money.plans') = 'full');

create policy "Writes need full (update): subscription_plans"
  on public.subscription_plans as restrictive for update
  using (public.admin_level('money.plans') = 'full')
  with check (public.admin_level('money.plans') = 'full');

create policy "Writes need full (delete): subscription_plans"
  on public.subscription_plans as restrictive for delete
  using (public.admin_level('money.plans') = 'full');

-- motivational_content
drop policy if exists "Writes need full: motivational content" on public.motivational_content;
drop policy if exists "Writes need full: motivational_content" on public.motivational_content;
drop policy if exists "Writes need full (insert): motivational_content" on public.motivational_content;
drop policy if exists "Writes need full (update): motivational_content" on public.motivational_content;
drop policy if exists "Writes need full (delete): motivational_content" on public.motivational_content;

create policy "Writes need full (insert): motivational_content"
  on public.motivational_content as restrictive for insert
  with check (public.admin_level('content.motivation') = 'full');

create policy "Writes need full (update): motivational_content"
  on public.motivational_content as restrictive for update
  using (public.admin_level('content.motivation') = 'full')
  with check (public.admin_level('content.motivation') = 'full');

create policy "Writes need full (delete): motivational_content"
  on public.motivational_content as restrictive for delete
  using (public.admin_level('content.motivation') = 'full');

-- site_settings
drop policy if exists "Writes need full: site settings" on public.site_settings;
drop policy if exists "Writes need full: site_settings" on public.site_settings;
drop policy if exists "Writes need full (insert): site_settings" on public.site_settings;
drop policy if exists "Writes need full (update): site_settings" on public.site_settings;
drop policy if exists "Writes need full (delete): site_settings" on public.site_settings;

create policy "Writes need full (insert): site_settings"
  on public.site_settings as restrictive for insert
  with check (
    public.admin_level('content.home') = 'full'
    or public.admin_level('settings.payment') = 'full'
    or public.admin_level('content.motivation') = 'full'
  );

create policy "Writes need full (update): site_settings"
  on public.site_settings as restrictive for update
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

create policy "Writes need full (delete): site_settings"
  on public.site_settings as restrictive for delete
  using (
    public.admin_level('content.home') = 'full'
    or public.admin_level('settings.payment') = 'full'
    or public.admin_level('content.motivation') = 'full'
  );
