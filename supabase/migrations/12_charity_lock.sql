-- Supabase Migration: 12_charity_lock.sql
-- قفل صفحة الصدقة: كلمة مرور يحددها المستخدم بنفسه (مخزنة hashed بـ PBKDF2) + تلميح يكتبه للتذكير.
-- الصف واحد لكل مستخدم، ومحدش يقدر يقرا صف حد تاني بفضل RLS.

create table if not exists public.charity_locks (
  user_id uuid primary key references auth.users(id) on delete cascade,
  password_hash text not null check (length(password_hash) between 20 and 400),
  hint text check (hint is null or length(btrim(hint)) <= 140),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

alter table public.charity_locks enable row level security;

drop policy if exists "Users manage their own charity lock" on public.charity_locks;
create policy "Users manage their own charity lock"
  on public.charity_locks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
