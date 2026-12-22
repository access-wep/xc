-- Real reminders for every section, and the push plumbing behind them.
--
-- What this adds:
--   reminder_settings    one row per user: the master switch, the per-section
--                        switches and the timezone the clocks are read in.
--   reminders            one row per reminder: which section, which task/habit/
--                        wird/prayer, "before" with a lead time or "at" a fixed
--                        time, and how it repeats (daily, chosen weekdays,
--                        weekly, monthly, every N hours). No daily cap: the
--                        user's own list is the limit.
--   push_subscriptions   the browser push endpoints (one row per device).
--   reminder_inbox       every reminder that fired, so the bell inside the site
--                        still has it when push is blocked or the phone was off.
--
-- Sending: pg_cron calls the send-reminders edge function once a minute; the
-- function calls public.claim_due_reminders(), which locks the due rows, writes
-- the inbox copy and rolls each reminder to its next time, then pushes to every
-- subscription of that user.

begin;

-- 1. Settings ---------------------------------------------------------------
create table if not exists public.reminder_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  master_enabled boolean not null default true,
  -- {"daily_schedule": true, "wird": false, ...}; a section missing here is on.
  sections jsonb not null default '{}'::jsonb,
  timezone text not null default 'Africa/Cairo' check (length(timezone) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Reminders --------------------------------------------------------------
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  section text not null check (section in (
    'daily_schedule', 'monthly_habits', 'schedules', 'templates',
    'quran', 'wird', 'adhkar', 'prayers', 'fasting', 'charity', 'ramadan'
  )),
  target_kind text not null default 'custom' check (target_kind in (
    'task', 'habit', 'schedule', 'template', 'wird', 'prayer', 'adhkar', 'custom'
  )),
  target_id text check (target_id is null or length(target_id) between 1 and 120),
  target_label text not null check (length(target_label) between 1 and 120),
  -- 'before' needs the item's own time; 'at' is the clock time the user picked.
  timing_kind text not null default 'at' check (timing_kind in ('before', 'at')),
  lead_minutes integer check (lead_minutes is null or lead_minutes between 1 and 1440),
  -- The clock time the reminder itself fires at, in the row's timezone.
  at_time time not null,
  -- The item's own start time when timing_kind = 'before' (for the label).
  anchor_time time,
  anchor_date date not null default current_date,
  recurrence text not null default 'daily' check (recurrence in (
    'daily', 'weekdays', 'weekly', 'monthly', 'hours'
  )),
  weekdays smallint[] check (
    weekdays is null or (
      array_length(weekdays, 1) between 1 and 7
      and weekdays <@ array[0,1,2,3,4,5,6]::smallint[]
    )
  ),
  every_hours integer check (every_hours is null or every_hours between 1 and 24),
  timezone text not null default 'Africa/Cairo' check (length(timezone) between 1 and 64),
  enabled boolean not null default true,
  next_fire_at timestamptz not null default now(),
  last_fired_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reminders_weekdays_needed check (recurrence <> 'weekdays' or weekdays is not null),
  constraint reminders_hours_needed check (recurrence <> 'hours' or every_hours is not null),
  constraint reminders_before_needs_lead check (timing_kind <> 'before' or lead_minutes is not null)
);

create index if not exists reminders_due_idx on public.reminders (next_fire_at) where enabled;
create index if not exists reminders_user_idx on public.reminders (user_id, section);

-- 3. Push subscriptions -----------------------------------------------------
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null check (length(endpoint) between 10 and 2000),
  p256dh text not null check (length(p256dh) between 10 and 400),
  auth text not null check (length(auth) between 4 and 200),
  user_agent text check (user_agent is null or length(user_agent) <= 400),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  failed_count integer not null default 0,
  unique (endpoint)
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- 4. Inbox ------------------------------------------------------------------
create table if not exists public.reminder_inbox (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_id uuid references public.reminders(id) on delete set null,
  section text not null,
  title text not null check (length(title) between 1 and 160),
  body text not null check (length(body) between 1 and 500),
  href text check (href is null or length(href) <= 200),
  fire_at timestamptz not null default now(),
  read_at timestamptz,
  pushed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists reminder_inbox_user_idx on public.reminder_inbox (user_id, fire_at desc);

-- 5. When does a reminder next fire? ---------------------------------------
create or replace function public.reminder_next_fire(
  p_at_time time,
  p_recurrence text,
  p_weekdays smallint[],
  p_every_hours integer,
  p_anchor_date date,
  p_timezone text,
  p_after timestamptz default now()
)
returns timestamptz
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_zone text := coalesce(nullif(p_timezone, ''), 'Africa/Cairo');
  v_local timestamp := p_after at time zone v_zone;
  v_day date := v_local::date;
  v_cand timestamp;
  v_i integer;
  v_anchor_day integer := extract(day from coalesce(p_anchor_date, v_local::date))::integer;
  v_month date;
  v_days_in_month integer;
begin
  if p_recurrence = 'hours' then
    return p_after + make_interval(hours => coalesce(p_every_hours, 4));
  end if;

  v_cand := v_day + p_at_time;
  if v_cand <= v_local then
    v_cand := (v_day + 1) + p_at_time;
  end if;

  if p_recurrence = 'weekdays' then
    for v_i in 1..8 loop
      exit when extract(dow from v_cand)::smallint = any (coalesce(p_weekdays, array[0,1,2,3,4,5,6]::smallint[]));
      v_cand := v_cand + interval '1 day';
    end loop;
  elsif p_recurrence = 'weekly' then
    for v_i in 1..8 loop
      exit when extract(dow from v_cand)::smallint
        = extract(dow from coalesce(p_anchor_date, v_local::date))::smallint;
      v_cand := v_cand + interval '1 day';
    end loop;
  elsif p_recurrence = 'monthly' then
    v_month := date_trunc('month', v_cand)::date;
    for v_i in 1..14 loop
      v_days_in_month := extract(day from (v_month + interval '1 month - 1 day'))::integer;
      v_cand := v_month + (least(v_anchor_day, v_days_in_month) - 1) + p_at_time;
      exit when v_cand > v_local;
      v_month := (v_month + interval '1 month')::date;
    end loop;
  end if;

  return v_cand at time zone v_zone;
end;
$$;

-- Recompute the next fire whenever a reminder is created or rescheduled.
create or replace function public.reminders_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or (
    new.at_time is distinct from old.at_time
    or new.recurrence is distinct from old.recurrence
    or new.weekdays is distinct from old.weekdays
    or new.every_hours is distinct from old.every_hours
    or new.anchor_date is distinct from old.anchor_date
    or new.timezone is distinct from old.timezone
    or (new.enabled and not old.enabled)
  ) then
    new.next_fire_at := public.reminder_next_fire(
      new.at_time, new.recurrence, new.weekdays, new.every_hours,
      new.anchor_date, new.timezone, now()
    );
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists reminders_touch on public.reminders;
create trigger reminders_touch before insert or update on public.reminders
  for each row execute function public.reminders_touch();

-- Arabic labels used in the notification text, so the inbox and the phone
-- notification say the same thing.
create or replace function public.reminder_section_label(p_section text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_section
    when 'daily_schedule' then 'الجدول اليومي'
    when 'monthly_habits' then 'متابعة العادات الشهرية'
    when 'schedules' then 'إدارة الجداول'
    when 'templates' then 'القوالب الجاهزة'
    when 'quran' then 'المصحف'
    when 'wird' then 'الورد والختمة'
    when 'adhkar' then 'الأذكار'
    when 'prayers' then 'الصلوات'
    when 'fasting' then 'الصيام والسنن'
    when 'charity' then 'الصدقة'
    when 'ramadan' then 'جدول رمضان'
    else 'نظامي'
  end;
$$;

create or replace function public.reminder_lead_phrase(p_minutes integer)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_minutes is null then 'دلوقتي'
    when p_minutes = 60 then 'بعد ساعة'
    when p_minutes = 120 then 'بعد ساعتين'
    when p_minutes = 30 then 'بعد ٣٠ دقيقة'
    when p_minutes = 10 then 'بعد ١٠ دقايق'
    when p_minutes % 60 = 0 then 'بعد ' || (p_minutes / 60) || ' ساعات'
    else 'بعد ' || p_minutes || ' دقيقة'
  end;
$$;

-- 6. Claim what is due ------------------------------------------------------
-- Called once a minute by the send-reminders function with the service role.
-- Rows are locked so two overlapping runs can never send the same reminder.
create or replace function public.claim_due_reminders(p_limit integer default 200)
returns table (
  inbox_id uuid,
  reminder_id uuid,
  user_id uuid,
  section text,
  target_label text,
  timing_kind text,
  lead_minutes integer,
  fire_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row record;
  v_inbox uuid;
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
    update public.reminders
       set last_fired_at = now(),
           next_fire_at = public.reminder_next_fire(
             v_row.at_time, v_row.recurrence, v_row.weekdays, v_row.every_hours,
             v_row.anchor_date, v_row.timezone, now()
           )
     where id = v_row.id;

    continue when not v_row.master_enabled or not v_row.section_enabled;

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
      public.reminder_section_label(v_row.section) || ' · '
        || to_char(v_row.next_fire_at at time zone v_row.timezone, 'HH24:MI')
        || ' · افتح نظامي وشوف تذكيرك.',
      '/dashboard/profile/notifications/' || v_row.section,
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
    fire_at := v_row.next_fire_at;
    return next;
  end loop;
end;
$$;

revoke all on function public.claim_due_reminders(integer) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(integer) to service_role;


-- Count a failed send so a dead endpoint can be spotted instead of retried forever.
create or replace function public.bump_push_failure(p_subscription uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.push_subscriptions
     set failed_count = failed_count + 1
   where id = p_subscription;
$$;

revoke all on function public.bump_push_failure(uuid) from public, anon, authenticated;
grant execute on function public.bump_push_failure(uuid) to service_role;

-- 7. RLS --------------------------------------------------------------------
alter table public.reminder_settings enable row level security;
alter table public.reminders enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_inbox enable row level security;

revoke all on public.reminder_settings from public, anon, authenticated;
revoke all on public.reminders from public, anon, authenticated;
revoke all on public.push_subscriptions from public, anon, authenticated;
revoke all on public.reminder_inbox from public, anon, authenticated;

grant select on public.reminder_settings to authenticated;
grant insert (user_id, master_enabled, sections, timezone) on public.reminder_settings to authenticated;
grant update (master_enabled, sections, timezone) on public.reminder_settings to authenticated;

grant select on public.reminders to authenticated;
grant insert (user_id, section, target_kind, target_id, target_label, timing_kind,
  lead_minutes, at_time, anchor_time, anchor_date, recurrence, weekdays, every_hours,
  timezone, enabled) on public.reminders to authenticated;
grant update (section, target_kind, target_id, target_label, timing_kind, lead_minutes,
  at_time, anchor_time, anchor_date, recurrence, weekdays, every_hours, timezone,
  enabled) on public.reminders to authenticated;
grant delete on public.reminders to authenticated;

grant select on public.push_subscriptions to authenticated;
grant insert (user_id, endpoint, p256dh, auth, user_agent, last_seen_at) on public.push_subscriptions to authenticated;
-- An upsert on `endpoint` re-writes these columns, so update needs them too.
grant update (p256dh, auth, user_agent, last_seen_at) on public.push_subscriptions to authenticated;
grant delete on public.push_subscriptions to authenticated;

grant select on public.reminder_inbox to authenticated;
grant update (read_at) on public.reminder_inbox to authenticated;
grant delete on public.reminder_inbox to authenticated;

drop policy if exists reminder_settings_owner on public.reminder_settings;
create policy reminder_settings_owner on public.reminder_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists reminders_owner on public.reminders;
create policy reminders_owner on public.reminders
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists push_subscriptions_owner on public.push_subscriptions;
create policy push_subscriptions_owner on public.push_subscriptions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists reminder_inbox_owner_read on public.reminder_inbox;
create policy reminder_inbox_owner_read on public.reminder_inbox
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists reminder_inbox_owner_update on public.reminder_inbox;
create policy reminder_inbox_owner_update on public.reminder_inbox
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists reminder_inbox_owner_delete on public.reminder_inbox;
create policy reminder_inbox_owner_delete on public.reminder_inbox
  for delete to authenticated
  using ((select auth.uid()) = user_id);

commit;
