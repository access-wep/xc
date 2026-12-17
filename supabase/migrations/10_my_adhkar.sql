-- Supabase Migration: 10_my_adhkar.sql
-- «أذكاري»: أذكار المستخدم الخاصة + عدّها اليومي، مربوطة بحسابه وبعيدة عن بيانات أي حساب تاني.

-- 1. الأذكار نفسها (id من العميل عشان الأجهزة تتشارك نفس الصف)
create table if not exists public.user_adhkar (
  id text primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  body text not null check (length(btrim(body)) between 1 and 1000),
  repeat_count integer not null default 1 check (repeat_count between 1 and 1000),
  note text check (note is null or length(note) <= 120),
  deleted_at timestamp with time zone,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  unique (id, user_id)
);

create index if not exists user_adhkar_user_id_idx on public.user_adhkar(user_id);

-- 2. عدّ كل يوم لكل ذكر (صف واحد لكل ذكر في اليوم، والدمج بياخد الرقم الأعلى)
create table if not exists public.user_adhkar_days (
  adhkar_id text not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  day date not null,
  count integer not null default 0 check (count between 0 and 1000),
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
  primary key (adhkar_id, day),
  foreign key (adhkar_id, user_id) references public.user_adhkar(id, user_id) on delete cascade
);

create index if not exists user_adhkar_days_user_day_idx on public.user_adhkar_days(user_id, day);

-- 3. عزل الحسابات: RLS مفعّل، وسياسة واحدة على صاحب الصف بس
alter table public.user_adhkar enable row level security;
alter table public.user_adhkar_days enable row level security;

drop policy if exists "Users can manage their own adhkar" on public.user_adhkar;
create policy "Users can manage their own adhkar"
  on public.user_adhkar for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can manage their own adhkar days" on public.user_adhkar_days;
create policy "Users can manage their own adhkar days"
  on public.user_adhkar_days for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 4. updated_at بيتحدث لوحده زي باقي الجداول
drop trigger if exists update_user_adhkar_updated_at on public.user_adhkar;
create trigger update_user_adhkar_updated_at before update on public.user_adhkar
  for each row execute function public.update_updated_at_column();

drop trigger if exists update_user_adhkar_days_updated_at on public.user_adhkar_days;
create trigger update_user_adhkar_days_updated_at before update on public.user_adhkar_days
  for each row execute function public.update_updated_at_column();
