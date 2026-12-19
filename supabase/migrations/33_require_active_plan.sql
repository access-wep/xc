-- Nothing runs without a subscription: an account with no active plan (or an
-- expired one) cannot create or change schedules, tasks, categories or habits.
-- The daily schedule and the monthly habits are included in every plan, so the
-- Basic tier keeps them; this only stops accounts that never paid.
--
-- Read access is left alone on purpose: someone whose plan lapsed can still see
-- the work they already have, they just cannot add or change anything.
--
-- Admins are exempt through has_active_plan(), the same way has_pro() exempts them.

begin;

create or replace function public.has_active_plan(target_user uuid)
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

  if public.is_admin(target_user) then
    return true;
  end if;

  return exists (
    select 1
      from public.subscriptions s
     where s.user_id = target_user
       and s.status = 'active'
       and s.end_date > now()
  );
end;
$$;

revoke all on function public.has_active_plan(uuid) from public, anon;
grant execute on function public.has_active_plan(uuid) to authenticated, service_role;

-- Restrictive policies stack on top of the existing owner policies: the row must
-- belong to the caller AND the caller must have an active plan.
do $$
declare
  tab text;
begin
  foreach tab in array array[
    'schedules', 'schedule_days', 'tasks', 'task_categories',
    'habits', 'habit_logs', 'monthly_habit_settings'
  ] loop
    if to_regclass('public.' || tab) is null then
      continue;
    end if;

    execute format('drop policy if exists plan_required_insert on public.%I', tab);
    execute format('drop policy if exists plan_required_update on public.%I', tab);
    execute format('drop policy if exists plan_required_delete on public.%I', tab);

    execute format(
      'create policy plan_required_insert on public.%I as restrictive for insert to authenticated
         with check (public.has_active_plan((select auth.uid())))', tab);
    execute format(
      'create policy plan_required_update on public.%I as restrictive for update to authenticated
         using (public.has_active_plan((select auth.uid())))
         with check (public.has_active_plan((select auth.uid())))', tab);
    execute format(
      'create policy plan_required_delete on public.%I as restrictive for delete to authenticated
         using (public.has_active_plan((select auth.uid())))', tab);
  end loop;
end;
$$;

commit;
