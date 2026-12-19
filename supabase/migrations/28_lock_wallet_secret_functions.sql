-- Security: the wallet ingest secret could be rotated by anyone.
--
-- set_wallet_ingest_secret had no authorization check at all and EXECUTE was
-- open to anon, so an anonymous request with a 32+ character string could
-- replace the secret the owner's phone automation sends. match_wallet_notifications
-- was also callable by anon.
--
-- Now: only the service role (or the owner from the dashboard) can set the
-- secret, and only the service role can run the matcher.

create or replace function public.set_wallet_ingest_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Service role calls and dashboard/service SQL sessions carry no end-user JWT.
  if auth.uid() is not null or auth.role() is not null then
    if auth.role() <> 'service_role' and not public.is_super_admin(auth.uid()) then
      raise exception 'not_authorized';
    end if;
  end if;

  if p_secret is null or length(p_secret) < 32 then
    raise exception 'secret must be at least 32 characters';
  end if;

  insert into public.app_settings (key, value, updated_at)
  values ('wallet_ingest_secret', encode(digest(p_secret, 'sha256'), 'hex'), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end;
$$;

revoke all on function public.set_wallet_ingest_secret(text) from public;
revoke all on function public.set_wallet_ingest_secret(text) from anon;
revoke all on function public.set_wallet_ingest_secret(text) from authenticated;
grant execute on function public.set_wallet_ingest_secret(text) to service_role;

revoke all on function public.match_wallet_notifications() from public;
revoke all on function public.match_wallet_notifications() from anon;
revoke all on function public.match_wallet_notifications() from authenticated;
grant execute on function public.match_wallet_notifications() to service_role;

revoke all on function public.wallet_secret_matches(text) from public;
revoke all on function public.wallet_secret_matches(text) from anon;
revoke all on function public.wallet_secret_matches(text) from authenticated;
grant execute on function public.wallet_secret_matches(text) to service_role;
