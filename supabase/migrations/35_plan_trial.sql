-- A new account gets 7 days of Pro, once, automatically.
--
-- The trial is a row in public.user_trials keyed by user id, so the primary key
-- itself makes it impossible to grant a second one to the same account: signing
-- up again, subscribing and cancelling, or coming back later never creates a new
-- row. No IP address, device fingerprint or network block is used anywhere.
--
-- While the row is live, has_pro() and has_active_plan() both answer true, so the
-- whole app behaves as Pro. When ends_at passes, both answer false and the account
-- drops into the same "no plan" state as someone who never subscribed. Nothing
-- renews and nothing is charged.
--
-- Existing accounts are not backfilled: the trial starts with the next signup.

begin;

create table if not exists public.user_trials (
  user_id uuid primary key references auth.users(id) on delete cascade,
  started_at timestamptz not null default now(),
  ends_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint user_trials_window check (ends_at > started_at)
);

alter table public.user_trials enable row level security;
revoke all on public.user_trials from public, anon, authenticated;
grant select on public.user_trials to authenticated;

drop policy if exists user_trials_owner_read on public.user_trials;
create policy user_trials_owner_read on public.user_trials
  for select to authenticated using ((select auth.uid()) = user_id);

-- Grant the trial exactly once, when the profile row is created at signup.
create or replace function public.start_plan_trial()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_trials (user_id, started_at, ends_at)
  values (new.id, now(), now() + interval '7 days')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.start_plan_trial() from public, anon, authenticated;

drop trigger if exists start_plan_trial_after_signup on public.profiles;
create trigger start_plan_trial_after_signup
  after insert on public.profiles
  for each row execute function public.start_plan_trial();

-- Pro = admin, an active Pro subscription, or a trial that has not run out.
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

-- Any working plan = admin, a live trial, or an active subscription of any tier.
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

commit;
