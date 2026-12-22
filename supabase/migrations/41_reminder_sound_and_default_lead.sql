-- The two controls that used to live only in the browser now live on the account:
-- whether a reminder arrives with sound, and how early a new reminder defaults to.
begin;

alter table public.reminder_settings
  add column if not exists sound_enabled boolean not null default true;
alter table public.reminder_settings
  add column if not exists default_lead_minutes integer not null default 60;

grant insert (user_id, master_enabled, sections, timezone, sound_enabled, default_lead_minutes)
  on public.reminder_settings to authenticated;
grant update (user_id, master_enabled, sections, timezone, sound_enabled, default_lead_minutes)
  on public.reminder_settings to authenticated;

commit;
