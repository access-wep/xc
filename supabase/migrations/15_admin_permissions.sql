-- ============================================================================
-- 15 · صلاحيات الأدمن التفصيلية (Admin permissions)
-- المسؤول الأعلى هو اللي بيحدد كل مشرف يتحكم في إيه، والصلاحيات متخزنة هنا
-- ومتحققة في السيرفر (middleware) وفي قاعدة البيانات (RLS + triggers).
-- ============================================================================

create table if not exists public.admin_permissions (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  permissions text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id)
);

alter table public.admin_permissions enable row level security;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin(uid uuid)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = uid and role = 'super_admin'
  );
$$;

create or replace function public.has_admin_permission(uid uuid, perm text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select case
    when uid is null then false
    when exists (select 1 from public.profiles where id = uid and role = 'super_admin') then true
    when not exists (select 1 from public.profiles where id = uid and role = 'admin') then false
    else exists (
      select 1 from public.admin_permissions ap
      where ap.user_id = uid and perm = any (ap.permissions)
    )
  end;
$$;

grant execute on function public.is_super_admin(uuid) to authenticated, anon;
grant execute on function public.has_admin_permission(uuid, text) to authenticated, anon;

-- ---------------------------------------------------------------------------
-- RLS: المشرف بيقرأ صلاحياته بس، والمسؤول الأعلى بيقرأ ويكتب الكل
-- ---------------------------------------------------------------------------
drop policy if exists "Admins read own permissions" on public.admin_permissions;
create policy "Admins read own permissions"
  on public.admin_permissions
  for select
  using (auth.uid() = user_id or public.is_super_admin(auth.uid()));

drop policy if exists "Super admins manage permissions" on public.admin_permissions;
create policy "Super admins manage permissions"
  on public.admin_permissions
  for all
  using (public.is_super_admin(auth.uid()))
  with check (public.is_super_admin(auth.uid()));

-- ---------------------------------------------------------------------------
-- صلاحيات المسؤول الأعلى مقفولة: مفيش حد يقدر يعدلها
-- ---------------------------------------------------------------------------
create or replace function public.protect_super_admin_permissions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid;
begin
  target := coalesce(new.user_id, old.user_id);
  if public.is_super_admin(target) then
    raise exception 'لا يمكن تعديل صلاحيات المسؤول الأعلى';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_super_admin_permissions on public.admin_permissions;
create trigger trg_protect_super_admin_permissions
  before insert or update or delete on public.admin_permissions
  for each row execute function public.protect_super_admin_permissions();

-- ---------------------------------------------------------------------------
-- دور المسؤول الأعلى نفسه مقفول: مفيش تنزيل أو سحب منه
-- ---------------------------------------------------------------------------
create or replace function public.protect_super_admin_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.role = 'super_admin' and new.role is distinct from old.role then
    raise exception 'لا يمكن تغيير دور المسؤول الأعلى';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_super_admin_role on public.profiles;
create trigger trg_protect_super_admin_role
  before update on public.profiles
  for each row execute function public.protect_super_admin_role();
