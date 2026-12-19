-- One row per user for the admin users screen: profile, last login and the active plan.
-- SECURITY DEFINER because auth.users.last_sign_in_at is not readable from the client.
-- The caller must be an admin (is_admin), checked inside the function, not only in the UI.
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
  sub_end_date timestamp with time zone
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
      s.end_date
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
    order by p.created_at desc;
end;
$$;

revoke all on function public.admin_users_overview() from public;
grant execute on function public.admin_users_overview() to authenticated;
