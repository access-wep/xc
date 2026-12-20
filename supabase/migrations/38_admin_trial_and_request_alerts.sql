-- Two admin-side additions from 21 Dec:
--
-- 1. The admin users screen shows each account's remaining free-trial days, so
--    the owner can see who is still inside the 7-day Pro trial and who dropped
--    into the free plan. The trial row lives in public.user_trials (RLS: owner
--    only), so the security-definer overview function is what exposes it.
-- 2. A subscription request (a new pending payment_requests row) notifies every
--    admin, so the owner sees the request in the bell and can activate the plan.

begin;

-- The overview function gains a column, and Postgres refuses to change the return
-- type of an existing function, so it is dropped first.
drop function if exists public.admin_users_overview();

-- 1. Admin users overview, now with the trial window.
create or replace function public.admin_users_overview()
returns table (
  id uuid,
  full_name text,
  email text,
  phone text,
  role text,
  is_active boolean,
  created_at timestamp with time zone,
  last_sign_in_at timestamp with time zone,
  plan_name text,
  plan_name_ar text,
  plan_is_yearly boolean,
  sub_status text,
  sub_end_date timestamp with time zone,
  trial_ends_at timestamp with time zone
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'not_authorized';
  end if;

  return query
    select
      p.id,
      p.full_name,
      p.email,
      p.phone,
      p.role,
      p.is_active,
      p.created_at,
      u.last_sign_in_at,
      sp.name,
      sp.name_ar,
      s.is_yearly,
      s.status,
      s.end_date,
      t.ends_at
    from public.profiles p
    left join auth.users u on u.id = p.id
    left join lateral (
      select s2.plan_id, s2.is_yearly, s2.status, s2.end_date
      from public.subscriptions s2
      where s2.user_id = p.id
        and s2.status = 'active'
        and s2.end_date > now()
      order by s2.end_date desc
      limit 1
    ) s on true
    left join public.subscription_plans sp on sp.id = s.plan_id
    left join public.user_trials t on t.user_id = p.id
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_users_overview() from public;
grant execute on function public.admin_users_overview() to authenticated;

-- 2. Tell the admins when someone asks for a subscription.
create or replace function public.notify_admins_new_payment_request()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_plan text;
  v_amount text;
begin
  select coalesce(nullif(btrim(p.full_name), ''), p.email, 'مستخدم')
    into v_name
    from public.profiles p
   where p.id = new.user_id;

  select coalesce(nullif(sp.name_ar, ''), sp.name, 'باقة')
    into v_plan
    from public.subscription_plans sp
   where sp.id = new.plan_id;

  -- المبلغ بالكلمات العربية للعملة، عشان السطر يقرا صح من اليمين للشمال
  -- (كود العملة اللاتيني جنب الرقم كان بيلخبط اتجاه السطر).
  v_amount := regexp_replace(trim(to_char(new.amount, 'FM9999999990.00')), '\.00$', '')
              || ' ' ||
              case upper(coalesce(new.currency, ''))
                when 'EGP' then 'جنيه'
                when 'SAR' then 'ريال'
                when 'USD' then 'دولار'
                when 'AED' then 'درهم'
                else coalesce(new.currency, '')
              end;

  insert into public.notifications (user_id, title, message, type, action_url)
  select pr.id,
         'طلب اشتراك جديد',
         coalesce(v_name, 'مستخدم') || ' طلب باقة ' || coalesce(v_plan, '') ||
           ' بـ ' || v_amount || '، ومحتاج تفعيل الاشتراك.',
         'payment',
         '/admin/payments'
    from public.profiles pr
   where pr.role in ('admin', 'super_admin');

  return new;
end;
$$;

revoke all on function public.notify_admins_new_payment_request() from public, anon, authenticated;

drop trigger if exists notify_admins_new_payment_request on public.payment_requests;
create trigger notify_admins_new_payment_request
after insert on public.payment_requests
for each row execute function public.notify_admins_new_payment_request();

commit;
