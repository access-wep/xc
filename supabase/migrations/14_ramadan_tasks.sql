-- Supabase Migration: 14_ramadan_tasks.sql
-- مهام المستخدم في جدول رمضان: عنوان + وقت اختياري + خلصت ولا لأ.
-- مهام حرة، مش مربوطة بأي صفحة تانية، وبتتحسب في عدّاد يوم رمضان بس.
-- RLS: كل مستخدم بيشوف ويعدّل مهامه هو بس.

create table if not exists public.user_ramadan_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  title text not null check (length(btrim(title)) between 1 and 120),
  time time,
  done boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.user_ramadan_tasks enable row level security;

drop policy if exists "Users manage their own ramadan tasks" on public.user_ramadan_tasks;
create policy "Users manage their own ramadan tasks"
  on public.user_ramadan_tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists user_ramadan_tasks_user_day_idx
  on public.user_ramadan_tasks (user_id, day);
