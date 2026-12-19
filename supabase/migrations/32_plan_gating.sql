-- Plan gating: the Basic plan (30) keeps the daily schedule and monthly habits,
-- the Pro plan (50) gets everything else (spirituality, templates, analytics).
--
-- Two layers, because a client-side check alone can be skipped:
--   1. public.has_pro(uid) decides access from an active Pro subscription.
--   2. RLS on every spirituality table requires it, so a direct API call from a
--      Basic account is refused by the database, not by the screen.
--
-- Legacy subscriptions on the old professional plan (11111111-…) count as Pro:
-- those people paid for the higher tier, so they keep it.

begin;

-- 1. A plan knows which tier it grants.
alter table public.subscription_plans
  add column if not exists tier text not null default 'basic'
  check (tier in ('basic', 'pro'));

update public.subscription_plans set tier = 'basic' where id = 'be96865c-7c8d-4a62-8d38-8d07ce191e24';
update public.subscription_plans set tier = 'pro'   where id = '0239d087-e9f8-4735-8195-ae8c6852a4e5';
-- Legacy "الاشتراك الشهري الاحترافي" plan, kept only so old subscriptions still resolve.
update public.subscription_plans set tier = 'pro'   where id = '11111111-1111-1111-1111-111111111111';

-- 2. One question, one answer: does this account have Pro right now?
create or replace function public.has_pro(target_user uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if target_user is null then
    return false;
  end if;

  -- Admins keep full access to every screen they administer.
  if public.is_admin(target_user) then
    return true;
  end if;

  return exists (
    select 1
      from public.subscriptions s
      join public.subscription_plans p on p.id = s.plan_id
     where s.user_id = target_user
       and s.status = 'active'
       and s.end_date > now()
       and p.tier = 'pro'
  );
end;
$$;

revoke all on function public.has_pro(uuid) from public, anon;
grant execute on function public.has_pro(uuid) to authenticated, service_role;

-- 3. Spirituality data belongs to Pro. Ownership stays as it was; the plan is
--    now required on top of it, so an expired or Basic account cannot read or
--    write these rows even through a direct REST call.
do $$
declare
  tab text;
  pol record;
begin
  foreach tab in array array[
    'user_wirds', 'user_wird_progress', 'user_prayer_logs', 'user_fasting_logs',
    'user_charity_logs', 'user_adhkar_counts', 'user_spirituality_preferences',
    'user_adhkar', 'user_adhkar_days', 'user_ramadan_days', 'user_ramadan_tasks',
    'charity_locks'
  ] loop
    for pol in
      select policyname from pg_policies where schemaname = 'public' and tablename = tab
    loop
      execute format('drop policy if exists %I on public.%I', pol.policyname, tab);
    end loop;

    execute format(
      'create policy spirituality_pro_only on public.%I for all to authenticated
         using ((select auth.uid()) = user_id and public.has_pro((select auth.uid())))
         with check ((select auth.uid()) = user_id and public.has_pro((select auth.uid())))',
      tab
    );
  end loop;
end;
$$;

commit;
