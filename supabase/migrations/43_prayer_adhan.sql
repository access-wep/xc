-- Prayer reminders that follow the real adhan, and the muezzin the user picked.
--
-- What this adds:
--   reminder_settings.adhan_*      the muezzin, whether the site plays the adhan
--                                  while it is open, and how loud.
--   reminders.prayer_key           when set, the reminder is not a fixed clock:
--                                  it fires at that prayer's own time that day
--                                  minus the lead the user picked, and it is
--                                  recomputed every day from the saved timings.
--   user_prayer_settings.timings   a small cache of the days the site already
--                                  fetched ({"2026-12-25":{"Fajr":"05:14",...}}),
--                                  so the database can place a prayer reminder
--                                  without calling anything at fire time.
--
-- Flow: the site writes today's and the next days' timings whenever it opens
-- (and the send-reminders function refreshes them for users who stay away), the
-- trigger on user_prayer_settings reschedules every prayer reminder of that
-- user, and claim_due_reminders rolls a prayer reminder to the next day's adhan
-- instead of to the same clock time tomorrow.

begin;

-- 1. The muezzin choice ------------------------------------------------------
alter table public.reminder_settings
  add column if not exists adhan_enabled boolean not null default true,
  add column if not exists adhan_reciter text not null default 'makkah',
  add column if not exists adhan_volume integer not null default 70;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reminder_settings_adhan_reciter_check'
  ) then
    alter table public.reminder_settings
      add constraint reminder_settings_adhan_reciter_check
      check (length(adhan_reciter) between 1 and 40);
  end if;
  if not exists (
    select 1 from pg_constraint where conname = 'reminder_settings_adhan_volume_check'
  ) then
    alter table public.reminder_settings
      add constraint reminder_settings_adhan_volume_check
      check (adhan_volume between 0 and 100);
  end if;
end $$;

grant insert (user_id, adhan_enabled, adhan_reciter, adhan_volume)
  on public.reminder_settings to authenticated;
grant update (adhan_enabled, adhan_reciter, adhan_volume)
  on public.reminder_settings to authenticated;

-- 2. A prayer reminder is tied to the prayer, not to a clock ------------------
alter table public.reminders
  add column if not exists prayer_key text;

-- «وقت الأذان» is a lead of zero minutes, so the range opens at 0.
alter table public.reminders drop constraint if exists reminders_lead_minutes_check;
alter table public.reminders
  add constraint reminders_lead_minutes_check
  check (lead_minutes is null or lead_minutes between 0 and 1440);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reminders_prayer_key_check'
  ) then
    alter table public.reminders
      add constraint reminders_prayer_key_check
      check (prayer_key is null or prayer_key in ('fajr', 'dhuhr', 'asr', 'maghrib', 'isha'));
  end if;
end $$;

create index if not exists reminders_prayer_idx
  on public.reminders (user_id, prayer_key)
  where prayer_key is not null;

grant insert (prayer_key) on public.reminders to authenticated;
grant update (prayer_key) on public.reminders to authenticated;

-- 3. The timings cache ------------------------------------------------------
alter table public.user_prayer_settings
  add column if not exists timings jsonb not null default '{}'::jsonb,
  add column if not exists timings_updated_at timestamptz;

grant select, insert, update on public.user_prayer_settings to authenticated;

-- 4. Reading a prayer time out of the cache ---------------------------------
-- "05:14" for one day and one prayer, or null when that day was never fetched.
create or replace function public.prayer_clock(p_timings jsonb, p_day date, p_prayer text)
returns time
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(coalesce(p_timings -> p_day::text ->> p_prayer, '')), '')::time;
$$;

-- The next moment a prayer reminder should fire: the prayer's own time that day
-- minus the lead, searched forward day by day in the cache.
create or replace function public.prayer_fire(
  p_timings jsonb,
  p_prayer text,
  p_lead integer,
  p_timezone text,
  p_after timestamptz,
  p_weekdays smallint[] default null,
  p_days integer default 14
)
returns timestamptz
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_zone text := coalesce(nullif(p_timezone, ''), 'Africa/Cairo');
  v_day date;
  v_clock time;
  v_fire timestamptz;
  v_i integer;
begin
  for v_i in 0 .. greatest(coalesce(p_days, 14), 1) loop
    v_day := (p_after at time zone v_zone)::date + v_i;
    continue when p_weekdays is not null
      and not (extract(dow from v_day)::smallint = any (p_weekdays));
    v_clock := public.prayer_clock(p_timings, v_day, p_prayer);
    continue when v_clock is null;
    v_fire := (v_day + v_clock) at time zone v_zone;
    v_fire := v_fire - make_interval(mins => coalesce(p_lead, 0));
    if v_fire > p_after then
      return v_fire;
    end if;
  end loop;
  return null;
end;
$$;

-- Same thing for one user, reading their own saved timings.
create or replace function public.user_prayer_fire(
  p_user uuid,
  p_prayer text,
  p_lead integer,
  p_timezone text,
  p_after timestamptz,
  p_weekdays smallint[] default null
)
returns timestamptz
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_timings jsonb;
begin
  -- a signed-in caller may only read their own row; the cron job (service role) may read any
  if (select auth.uid()) is not null and (select auth.uid()) <> p_user then
    return null;
  end if;
  select coalesce(timings, '{}'::jsonb) into v_timings
    from public.user_prayer_settings
   where user_id = p_user;
  return public.prayer_fire(
    coalesce(v_timings, '{}'::jsonb), p_prayer, p_lead, p_timezone, p_after, p_weekdays
  );
end;
$$;

revoke all on function public.user_prayer_fire(uuid, text, integer, text, timestamptz, smallint[]) from public, anon;
grant execute on function public.user_prayer_fire(uuid, text, integer, text, timestamptz, smallint[])
  to authenticated, service_role;

-- 5. Place (or move) every prayer reminder of one user -----------------------
create or replace function public.refresh_prayer_reminders(p_user uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_next timestamptz;
  v_count integer := 0;
begin
  if (select auth.uid()) is not null and (select auth.uid()) <> p_user then
    return 0;
  end if;

  for v_row in
    select id, prayer_key, lead_minutes, timezone, at_time, recurrence,
           weekdays, every_hours, anchor_date
      from public.reminders
     where user_id = p_user
       and prayer_key is not null
       and timing_kind = 'before'
  loop
    v_next := public.user_prayer_fire(
      p_user, v_row.prayer_key, coalesce(v_row.lead_minutes, 0), v_row.timezone, now(),
      case when v_row.recurrence = 'weekdays' then v_row.weekdays else null end
    );

    -- No saved timings yet: keep the clock we were given rather than firing now.
    if v_next is null then
      v_next := public.reminder_next_fire(
        v_row.at_time, v_row.recurrence, v_row.weekdays, v_row.every_hours,
        v_row.anchor_date, v_row.timezone, now()
      );
    end if;

    update public.reminders
       set next_fire_at = v_next,
           at_time = (v_next at time zone v_row.timezone)::time,
           anchor_time = (v_next at time zone v_row.timezone)::time + make_interval(mins => coalesce(v_row.lead_minutes, 0)),
           updated_at = now()
     where id = v_row.id;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke all on function public.refresh_prayer_reminders(uuid) from public, anon;
grant execute on function public.refresh_prayer_reminders(uuid) to authenticated, service_role;

-- 6. New timings -> the prayer reminders of that user move with them ---------
create or replace function public.prayer_timings_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refresh_prayer_reminders(new.user_id);
  return new;
end;
$$;

drop trigger if exists prayer_timings_saved on public.user_prayer_settings;
create trigger prayer_timings_saved
  after insert or update of timings on public.user_prayer_settings
  for each row execute function public.prayer_timings_saved();

-- 7. Creating or editing a reminder ------------------------------------------
create or replace function public.reminders_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_prayer_next timestamptz;
begin
  if tg_op = 'INSERT' or (
    new.at_time is distinct from old.at_time
    or new.recurrence is distinct from old.recurrence
    or new.weekdays is distinct from old.weekdays
    or new.every_hours is distinct from old.every_hours
    or new.anchor_date is distinct from old.anchor_date
    or new.timezone is distinct from old.timezone
    or new.prayer_key is distinct from old.prayer_key
    or new.lead_minutes is distinct from old.lead_minutes
    or (new.enabled and not old.enabled)
  ) then
    if new.prayer_key is not null and new.timing_kind = 'before' then
      v_prayer_next := public.user_prayer_fire(
        new.user_id, new.prayer_key, coalesce(new.lead_minutes, 0), new.timezone, now(),
        case when new.recurrence = 'weekdays' then new.weekdays else null end
      );
      if v_prayer_next is not null then
        new.next_fire_at := v_prayer_next;
        new.at_time := (v_prayer_next at time zone new.timezone)::time;
      else
        new.next_fire_at := public.reminder_next_fire(
          new.at_time, new.recurrence, new.weekdays, new.every_hours,
          new.anchor_date, new.timezone, now()
        );
      end if;
    else
      new.next_fire_at := public.reminder_next_fire(
        new.at_time, new.recurrence, new.weekdays, new.every_hours,
        new.anchor_date, new.timezone, now()
      );
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

-- 8. Claim what is due — now prayer-aware -----------------------------------
drop function if exists public.claim_due_reminders(integer);

create or replace function public.claim_due_reminders(p_limit integer default 200)
returns table (
  inbox_id uuid,
  reminder_id uuid,
  user_id uuid,
  section text,
  target_label text,
  timing_kind text,
  lead_minutes integer,
  prayer_key text,
  fire_at timestamptz,
  adhan_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_inbox uuid;
  v_next timestamptz;
  v_adhan timestamptz;
begin
  for v_row in
    select r.*,
           s.master_enabled,
           coalesce((s.sections ->> r.section)::boolean, true) as section_enabled
      from public.reminders r
      join public.reminder_settings s on s.user_id = r.user_id
     where r.enabled
       and r.next_fire_at <= now()
     order by r.next_fire_at
     for update of r skip locked
     limit greatest(1, least(coalesce(p_limit, 200), 1000))
  loop
    -- Always roll forward, even when the section is muted, so a reminder that
    -- was off does not fire late the moment it is switched back on.
    if v_row.prayer_key is not null and v_row.timing_kind = 'before' then
      v_next := public.user_prayer_fire(
        v_row.user_id, v_row.prayer_key, coalesce(v_row.lead_minutes, 0), v_row.timezone, now(),
        case when v_row.recurrence = 'weekdays' then v_row.weekdays else null end
      );
      if v_next is null then
        v_next := public.reminder_next_fire(
          v_row.at_time, v_row.recurrence, v_row.weekdays, v_row.every_hours,
          v_row.anchor_date, v_row.timezone, now()
        );
      end if;
    else
      v_next := public.reminder_next_fire(
        v_row.at_time, v_row.recurrence, v_row.weekdays, v_row.every_hours,
        v_row.anchor_date, v_row.timezone, now()
      );
    end if;

    update public.reminders
       set last_fired_at = now(),
           next_fire_at = v_next,
           at_time = case when v_row.prayer_key is not null
                          then (v_next at time zone v_row.timezone)::time
                          else at_time end
     where id = v_row.id;

    continue when not v_row.master_enabled or not v_row.section_enabled;

    v_adhan := case when v_row.prayer_key is not null
                    then v_row.next_fire_at + make_interval(mins => coalesce(v_row.lead_minutes, 0))
                    else null end;

    insert into public.reminder_inbox (user_id, reminder_id, section, title, body, href, fire_at)
    values (
      v_row.user_id,
      v_row.id,
      v_row.section,
      case
        when v_row.timing_kind = 'before'
          then v_row.target_label || ' ' || public.reminder_lead_phrase(v_row.lead_minutes)
        else v_row.target_label || ' دلوقتي'
      end,
      case
        when v_row.prayer_key is not null then
          'الأذان ' || to_char(v_adhan at time zone v_row.timezone, 'HH24:MI')
          || ' · جهّز نفسك للصلاة.'
        else
          public.reminder_section_label(v_row.section) || ' · '
          || to_char(v_next at time zone v_row.timezone, 'HH24:MI')
          || ' · افتح نظامي وشوف تذكيرك.'
      end,
      case
        when v_row.section = 'prayers' then '/dashboard/spirituality/prayers'
        else '/dashboard/profile/notifications/' || v_row.section
      end,
      v_row.next_fire_at
    )
    returning id into v_inbox;

    inbox_id := v_inbox;
    reminder_id := v_row.id;
    user_id := v_row.user_id;
    section := v_row.section;
    target_label := v_row.target_label;
    timing_kind := v_row.timing_kind;
    lead_minutes := v_row.lead_minutes;
    prayer_key := v_row.prayer_key;
    fire_at := v_row.next_fire_at;
    adhan_at := v_adhan;
    return next;
  end loop;
end;
$$;

revoke all on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;

commit;
