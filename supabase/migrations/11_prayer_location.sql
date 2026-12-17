-- Supabase Migration: 11_prayer_location.sql
-- مكان مواقيت الصلاة لكل حساب: تلقائي من موقع الجهاز أو محافظة يدوية،
-- صف واحد لكل مستخدم، ومحجوز لصاحبه بس.

create table if not exists public.user_prayer_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mode text not null default 'auto' check (mode in ('auto', 'manual')),
  governorate_id text,
  place_label text not null default 'القاهرة' check (length(btrim(place_label)) between 1 and 80),
  latitude double precision not null default 30.0444 check (latitude between -90 and 90),
  longitude double precision not null default 31.2357 check (longitude between -180 and 180),
  method integer not null default 5 check (method between 0 and 25),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- عزل الحسابات: RLS مفعّل، وسياسة واحدة على صاحب الصف بس
alter table public.user_prayer_settings enable row level security;

drop policy if exists "Users can manage their own prayer settings" on public.user_prayer_settings;
create policy "Users can manage their own prayer settings"
  on public.user_prayer_settings for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- updated_at بيتحدث لوحده زي باقي الجداول
drop trigger if exists update_user_prayer_settings_updated_at on public.user_prayer_settings;
create trigger update_user_prayer_settings_updated_at before update on public.user_prayer_settings
  for each row execute function public.update_updated_at_column();
