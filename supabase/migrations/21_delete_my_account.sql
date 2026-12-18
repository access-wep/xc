-- ============================================================================
-- 21 · حذف الحساب نهائياً من داخل الموقع
-- الدالة بتشتغل بصلاحية المالك وبتحذف صاحب الجلسة الحالية فقط (auth.uid())،
-- وبعد التأكد من كلمة المرور. الحذف من auth.users بيمسح كل الصفوف المرتبطة
-- لأن كل الجداول معرّفة on delete cascade.
-- ============================================================================

create or replace function public.delete_my_account(p_password text)
returns void
language plpgsql
security definer
set search_path = public, extensions, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select u.encrypted_password into v_hash from auth.users u where u.id = v_uid;

  if v_hash is null or v_hash = '' then
    raise exception 'password not available for this account';
  end if;

  if extensions.crypt(p_password, v_hash) <> v_hash then
    raise exception 'wrong password';
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

revoke all on function public.delete_my_account(text) from public;
revoke all on function public.delete_my_account(text) from anon;
grant execute on function public.delete_my_account(text) to authenticated;
