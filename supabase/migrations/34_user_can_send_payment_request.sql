-- Fix: ordinary users could not send their own subscription payment request.
--
-- 27_permission_read_access_fix.sql made payment_requests writes restrictive on
-- admin_level('money.payments') = 'full', which also covered INSERT. That is right
-- for reviewing a request, but it locked the one insert every customer must make.
-- The result was a plain RLS error on the subscription page for anyone who is not
-- an admin.
--
-- Now the insert check accepts either an admin with 'full', or the request's own
-- owner creating it in the 'pending' state. Status is pinned to 'pending', so a
-- client cannot approve itself; update and delete stay admin-only.

begin;

drop policy if exists "Writes need full (insert): payment_requests" on public.payment_requests;

create policy "Writes need full (insert): payment_requests"
  on public.payment_requests as restrictive for insert to authenticated
  with check (
    public.admin_level('money.payments') = 'full'
    or (user_id = (select auth.uid()) and status = 'pending')
  );

commit;
