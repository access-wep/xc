-- Supabase Migration: 13_ramadan_day_log.sql
-- تفاصيل يوم رمضان اللي مالهاش مكان في أي صفحة تانية في الروحانيات:
-- عدد ركعات التراويح + ملاحظة اليوم.
-- صف واحد لكل مستخدم لكل تاريخ، وRLS بيمنع أي حد يقرا أو يكتب صف حد تاني.

create table if not exists public.user_ramadan_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  tarawih_rakaat smallint not null default 0 check (tarawih_rakaat between 0 and 40),
  note text check (note is null or length(note) <= 500),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (user_id, day)
);

alter table public.user_ramadan_days enable row level security;

drop policy if exists "Users manage their own ramadan days" on public.user_ramadan_days;
create policy "Users manage their own ramadan days"
  on public.user_ramadan_days for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create index if not exists user_ramadan_days_user_day_idx
  on public.user_ramadan_days (user_id, day);
