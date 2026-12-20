-- Turn on the signup trial now that the UI and the copy are approved.
--
-- The trigger creates the one row that grants 7 days of Pro the moment a profile
-- is created, so a new account is Pro from its first second. The backfill after
-- it covers anyone who signed up between the schema landing and this switch.

begin;

drop trigger if exists start_plan_trial_after_signup on public.profiles;
create trigger start_plan_trial_after_signup
  after insert on public.profiles
  for each row execute function public.start_plan_trial();

insert into public.user_trials (user_id, started_at, ends_at)
select p.id, now(), now() + interval '7 days'
  from public.profiles p
 where p.role not in ('admin', 'super_admin')
on conflict (user_id) do nothing;

commit;
