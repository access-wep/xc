-- Role changes happen here, never straight from the browser:
-- the profile row and the auth metadata stay in sync, so a later login cannot revert the role,
-- and only the owner account (super_admin) may appoint or remove an admin.
create or replace function public.admin_set_role(p_user_id uuid, p_role text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_role text;
  v_target_role text;
begin
  if p_role not in ('user', 'admin') then
    raise exception 'invalid_role';
  end if;

  select role into v_caller_role from public.profiles where id = auth.uid();
  if v_caller_role is distinct from 'super_admin' then
    raise exception 'not_authorized';
  end if;

  if p_user_id = auth.uid() then
    raise exception 'cannot_change_own_role';
  end if;

  select role into v_target_role from public.profiles where id = p_user_id;
  if v_target_role is null then
    raise exception 'user_not_found';
  end if;
  if v_target_role = 'super_admin' then
    raise exception 'cannot_change_owner';
  end if;

  update public.profiles
     set role = p_role,
         updated_at = now()
   where id = p_user_id;

  -- Keep the auth metadata in step: the app re-reads it on sign-in.
  update auth.users
     set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('role', p_role)
   where id = p_user_id;

  if p_role = 'user' then
    delete from public.admin_permissions where user_id = p_user_id;
  end if;

  return p_role;
end;
$$;

revoke all on function public.admin_set_role(uuid, text) from public;
grant execute on function public.admin_set_role(uuid, text) to authenticated;
