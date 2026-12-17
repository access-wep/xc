-- Account-owned spirituality records. No changes to existing tables or subscription rules.
begin;

create function public.spirituality_touch_record()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id or new.record_key is distinct from old.record_key then
    raise exception 'Spirituality record identity is immutable';
  end if;
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;

do $$
declare
  tab text;
  dated boolean;
begin
  foreach tab in array array[
    'user_wirds', 'user_wird_progress', 'user_prayer_logs', 'user_fasting_logs',
    'user_charity_logs', 'user_adhkar_counts', 'user_spirituality_preferences'
  ] loop
    dated := tab not in ('user_wirds', 'user_spirituality_preferences');
    execute format('create table public.%I (
      user_id uuid not null references auth.users(id) on delete cascade,
      record_key text not null check (length(record_key) between 1 and 320),
      day date %s,
      payload jsonb check (payload is null or octet_length(payload::text) <= 32768),
      revision integer not null default 1 check (revision > 0),
      updated_at timestamptz not null default now(),
      primary key (user_id, record_key)
    )', tab, case when dated then 'not null' else 'check (day is null)' end);
    if dated then
      execute format('create index on public.%I (user_id, day)', tab);
    end if;
    execute format('alter table public.%I enable row level security', tab);
    execute format('revoke all on public.%I from public, anon, authenticated', tab);
    execute format('grant select on public.%I to authenticated', tab);
    execute format('grant insert (user_id, record_key, day, payload), update (day, payload) on public.%I to authenticated', tab);
    execute format('create policy spirituality_owner_read on public.%I for select to authenticated using ((select auth.uid()) = user_id)', tab);
    execute format('create policy spirituality_owner_insert on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', tab);
    execute format('create policy spirituality_owner_update on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', tab);
    execute format('create trigger spirituality_touch_record before update on public.%I for each row execute function public.spirituality_touch_record()', tab);
    execute format('comment on column public.%I.payload is %L', tab,
      'SQL NULL marks an explicit deletion, so a stale device or a legacy import cannot revive this row.');
  end loop;
end;
$$;

commit;
