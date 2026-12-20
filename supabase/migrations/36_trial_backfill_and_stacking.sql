-- Two decisions from 20 Dec:
--
-- 1. Accounts that existed before the trial shipped get their 7 days too. Only
--    ordinary accounts are backfilled; admins already see everything.
-- 2. Trial days sit on top of a paid period instead of being swallowed by it.
--    When someone pays while a trial is still running, the paid month or year
--    starts the day the trial ends, so nothing they were promised is lost.
--
-- The client paths that create a subscription (admin approval, manual grant)
-- apply the same rule in TypeScript; this covers the wallet activation path.

begin;

-- 1. Backfill: everyone who is not an admin and has no trial row yet.
insert into public.user_trials (user_id, started_at, ends_at)
select p.id, now(), now() + interval '7 days'
  from public.profiles p
 where p.role not in ('admin', 'super_admin')
on conflict (user_id) do nothing;

-- 2. Wallet activation: start the paid period after the trial.
create or replace function public.approve_activation_request(p_request_id uuid, p_reviewer uuid, p_note text default null)
returns public.activation_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.activation_requests;
  v_sub public.subscriptions;
  v_start timestamptz;
  v_end timestamptz;
  v_plan uuid;
begin
  if not public.has_admin_permission(p_reviewer, 'payments') then
    raise exception 'not allowed';
  end if;

  select * into v_request from public.activation_requests where id = p_request_id for update;
  if not found then
    raise exception 'request not found';
  end if;
  if v_request.status = 'approved' then
    return v_request;  -- التكرار لا يمد الاشتراك تاني
  end if;

  select * into v_sub from public.subscriptions
   where user_id = v_request.user_id
   order by end_date desc nulls last
   limit 1;

  v_plan := coalesce(v_request.plan_id, v_sub.plan_id);
  if v_plan is null then
    select id into v_plan from public.subscription_plans order by price_monthly asc limit 1;
  end if;

  if v_sub.id is not null and v_sub.end_date is not null and v_sub.end_date >= now() then
    v_start := v_sub.start_date;
    v_end := v_sub.end_date + (case when v_request.is_yearly then interval '1 year' else interval '1 month' end);
    update public.subscriptions
       set end_date = v_end,
           status = 'active',
           amount_paid = coalesce(amount_paid, 0) + v_request.amount,
           updated_at = now()
     where id = v_sub.id;
  else
    -- Trial days are a gift on top, never a discount on what was paid: a paid
    -- period starts when the remaining trial ends (or now if there is none).
    select greatest(now(), coalesce(max(t.ends_at), now())) into v_start
      from public.user_trials t
     where t.user_id = v_request.user_id;
    v_end := v_start + (case when v_request.is_yearly then interval '1 year' else interval '1 month' end);
    if v_sub.id is not null then
      update public.subscriptions
         set plan_id = v_plan,
             status = 'active',
             start_date = v_start,
             end_date = v_end,
             is_yearly = v_request.is_yearly,
             amount_paid = v_request.amount,
             updated_at = now()
       where id = v_sub.id;
    else
      insert into public.subscriptions (user_id, plan_id, status, start_date, end_date, is_yearly, amount_paid)
      values (v_request.user_id, v_plan, 'active', v_start, v_end, v_request.is_yearly, v_request.amount);
    end if;
  end if;

  update public.activation_requests
     set status = 'approved',
         reviewed_by = p_reviewer,
         reviewed_at = now(),
         admin_note = coalesce(p_note, admin_note),
         updated_at = now()
   where id = p_request_id
   returning * into v_request;

  return v_request;
end;
$$;

commit;
