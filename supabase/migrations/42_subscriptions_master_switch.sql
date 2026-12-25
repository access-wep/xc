-- The admin's subscription master switch.
--
-- One row in site_settings ('subscriptions_master') turns the whole subscription
-- system on or off:
--   * on  = everything behaves exactly as before.
--   * off = the site is free for everyone: every account gets the Pro limits and
--           the database stops refusing writes from accounts with no active plan.
--           Wallet transfers are still recorded, but they never activate a
--           subscription while the switch is off.
--
-- Nobody loses days: switching it off records paused_at, and switching it back on
-- moves the end date of every subscription (and trial) that was still running at
-- that moment forward by the paused duration.

begin;

-- 1) Is the subscription system on? Missing row = on.
create or replace function public.subscriptions_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select (value ->> 'enabled')::boolean
       from public.site_settings
      where key = 'subscriptions_master'),
    true
  );
$$;

grant execute on function public.subscriptions_enabled() to authenticated, anon, service_role;

-- 2) While the switch is off, everybody has a working plan and Pro features.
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

  if public.subscriptions_enabled() then
    null; -- normal gating below
  else
    return true; -- free for everyone
  end if;

  if public.is_admin(target_user) then
    return true;
  end if;

  if exists (
    select 1 from public.user_trials t
     where t.user_id = target_user and t.ends_at > now()
  ) then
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

  if not public.subscriptions_enabled() then
    return true; -- everything is free, so everything is Pro
  end if;

  if public.is_admin(target_user) then
    return true;
  end if;

  if exists (
    select 1 from public.user_trials t
     where t.user_id = target_user and t.ends_at > now()
  ) then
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

-- 3) The switch itself. Only a full "money.plans" admin may flip it.
create or replace function public.set_subscriptions_enabled(p_enabled boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_prev jsonb;
  v_was_on boolean;
  v_paused timestamptz;
  v_shift interval;
  v_subs int := 0;
  v_trials int := 0;
begin
  if coalesce(public.admin_level('money.plans'), 'none') <> 'full' then
    raise exception 'not allowed';
  end if;

  select value into v_prev
    from public.site_settings
   where key = 'subscriptions_master'
     for update;

  v_was_on := coalesce((v_prev ->> 'enabled')::boolean, true);
  v_paused := case
                when v_prev ? 'paused_at' and nullif(v_prev ->> 'paused_at', '') is not null
                  then (v_prev ->> 'paused_at')::timestamptz
                else null
              end;

  -- Switching off: remember the moment and stop counting subscription days.
  if p_enabled is false then
    if v_was_on is false and v_paused is not null then
      return jsonb_build_object('ok', true, 'enabled', false, 'paused_at', v_paused,
                                'shifted_subscriptions', 0, 'shifted_trials', 0, 'shifted_days', 0);
    end if;

    insert into public.site_settings (key, value, description)
    values ('subscriptions_master',
            jsonb_build_object('enabled', false, 'paused_at', v_now),
            'زرار تشغيل/إلغاء الاشتراكات في المنصة')
    on conflict (key) do update set value = excluded.value;

    return jsonb_build_object('ok', true, 'enabled', false, 'paused_at', v_now,
                              'shifted_subscriptions', 0, 'shifted_trials', 0, 'shifted_days', 0);
  end if;

  -- Switching on again: give back the paused time to whoever was still running.
  if v_paused is null then
    insert into public.site_settings (key, value, description)
    values ('subscriptions_master',
            jsonb_build_object('enabled', true, 'paused_at', null),
            'زرار تشغيل/إلغاء الاشتراكات في المنصة')
    on conflict (key) do update set value = excluded.value;

    return jsonb_build_object('ok', true, 'enabled', true, 'paused_at', null,
                              'shifted_subscriptions', 0, 'shifted_trials', 0, 'shifted_days', 0);
  end if;

  v_shift := greatest(v_now - v_paused, interval '0');

  update public.subscriptions
     set end_date = end_date + v_shift
   where status = 'active'
     and end_date > v_paused;
  get diagnostics v_subs = row_count;

  update public.user_trials
     set ends_at = ends_at + v_shift
   where ends_at > v_paused;
  get diagnostics v_trials = row_count;

  update public.site_settings
     set value = jsonb_build_object('enabled', true, 'paused_at', null)
   where key = 'subscriptions_master';

  return jsonb_build_object(
    'ok', true,
    'enabled', true,
    'paused_at', null,
    'shifted_subscriptions', v_subs,
    'shifted_trials', v_trials,
    'shifted_days', round(extract(epoch from v_shift) / 86400.0, 2)
  );
end;
$$;

revoke all on function public.set_subscriptions_enabled(boolean) from public, anon;
grant execute on function public.set_subscriptions_enabled(boolean) to authenticated;

-- 4) Wallet transfers are recorded but never activate anything while it is off.
create or replace function public.match_wallet_notifications()
returns table (matched_request uuid, matched_notification uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request uuid;
  v_notification uuid;
  v_reviewer uuid;
begin
  if not public.subscriptions_enabled() then
    return; -- free for everyone: nothing to activate
  end if;

  select id into v_reviewer from public.profiles where role = 'super_admin' order by created_at asc limit 1;

  loop
    select r.id, n.id into v_request, v_notification
      from public.activation_requests r
      join public.wallet_notifications n
        on n.status = 'unmatched'
       and abs(n.amount - coalesce(r.expected_amount, r.amount)) < 0.01
       and abs(r.amount - coalesce(r.expected_amount, r.amount)) < 0.01
       and regexp_replace(coalesce(n.sender_number, ''), '\D', '', 'g') = regexp_replace(r.wallet_number, '\D', '', 'g')
       and n.received_at between r.created_at - interval '48 hours' and r.created_at + interval '48 hours'
     where r.status = 'pending'
       and r.expected_amount is not null
       and regexp_replace(r.wallet_number, '\D', '', 'g') <> ''
     order by r.created_at asc, n.received_at asc
     limit 1;

    exit when v_request is null;

    perform public.approve_activation_request(v_request, v_reviewer, null);

    update public.wallet_notifications set status = 'matched', matched_request_id = v_request where id = v_notification;
    update public.activation_requests set matched_notification_id = v_notification where id = v_request;

    matched_request := v_request;
    matched_notification := v_notification;
    return next;
  end loop;
end;
$$;

revoke all on function public.match_wallet_notifications() from public, anon, authenticated;
grant execute on function public.match_wallet_notifications() to service_role;

-- 5) Only a money admin may flip the switch row. site_settings writes are
--    otherwise open to content admins too, which is fine for copy but not for
--    something that controls money.
drop policy if exists "Money only (insert): subscriptions switch" on public.site_settings;
drop policy if exists "Money only (update): subscriptions switch" on public.site_settings;
drop policy if exists "Money only (delete): subscriptions switch" on public.site_settings;

create policy "Money only (insert): subscriptions switch"
  on public.site_settings as restrictive for insert
  with check (key <> 'subscriptions_master' or public.admin_level('money.plans') = 'full');

create policy "Money only (update): subscriptions switch"
  on public.site_settings as restrictive for update
  using (key <> 'subscriptions_master' or public.admin_level('money.plans') = 'full')
  with check (key <> 'subscriptions_master' or public.admin_level('money.plans') = 'full');

create policy "Money only (delete): subscriptions switch"
  on public.site_settings as restrictive for delete
  using (key <> 'subscriptions_master' or public.admin_level('money.plans') = 'full');

-- 6) Seed the row switched on, so the panel has something to read from day one.
insert into public.site_settings (key, value, description)
values ('subscriptions_master',
        jsonb_build_object('enabled', true, 'paused_at', null),
        'زرار تشغيل/إلغاء الاشتراكات في المنصة')
on conflict (key) do nothing;

commit;
