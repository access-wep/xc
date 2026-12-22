-- The browser writes both tables with an upsert, and an upsert rewrites every
-- column it sends — including the conflict column and the owner column. Only
-- those two were missing from the column grants in 39, so every subscribe and
-- every settings save was refused with 42501 (permission denied for table).
-- Row ownership is still enforced by RLS: with check ((select auth.uid()) = user_id).
begin;

grant update (user_id, endpoint) on public.push_subscriptions to authenticated;
grant update (user_id) on public.reminder_settings to authenticated;

commit;
