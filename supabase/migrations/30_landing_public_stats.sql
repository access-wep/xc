-- The landing page needs real totals, but row-level security hides other people's
-- rows from an anonymous visitor, so a plain count always came back 0 and the page
-- fell back to invented numbers. This function returns aggregates only.

create or replace function public.landing_public_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'completed_tasks', (select count(*) from public.tasks where is_completed = true),
    'tracked_habits', (select count(*) from public.habits where is_active = true),
    'active_subscriptions', (select count(*) from public.subscriptions where status = 'active' and end_date > now()),
    'available_templates', (select count(*) from public.schedule_templates)
  );
$$;

revoke all on function public.landing_public_stats() from public;
grant execute on function public.landing_public_stats() to anon, authenticated;
