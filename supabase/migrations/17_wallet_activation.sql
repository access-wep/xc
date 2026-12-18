-- ============================================================================
-- 17 · تفعيل الاشتراكات عن طريق المحفظة (Wallet activation)
-- المستخدم بيبعت طلب فيه رقم المحفظة والمبلغ وتاريخ التحويل، وإشعارات المحفظة
-- اللي بتوصل من تليفون الأدمن بتتخزن هنا، والمطابقة الآلية بتم بس لما الرقم
-- والمبلغ يطابقوا خلال 48 ساعة. أي حالة مش متطابقة بتروح لقايمة الأدمن.
-- ============================================================================

create table if not exists public.activation_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wallet_number text not null check (length(btrim(wallet_number)) between 6 and 30),
  amount numeric(12,2) not null check (amount > 0),
  transfer_date date not null,
  plan_id uuid references public.subscription_plans(id) on delete set null,
  is_yearly boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  matched_notification_id uuid,
  admin_note text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists activation_requests_user_idx on public.activation_requests (user_id, created_at desc);
create index if not exists activation_requests_status_idx on public.activation_requests (status, created_at desc);

create table if not exists public.wallet_notifications (
  id uuid primary key default gen_random_uuid(),
  provider text,
  amount numeric(12,2) not null check (amount > 0),
  sender_number text,
  received_at timestamptz not null default now(),
  raw_text text not null,
  transaction_ref text,
  status text not null default 'unmatched' check (status in ('unmatched', 'matched', 'ignored')),
  matched_request_id uuid references public.activation_requests(id) on delete set null,
  created_at timestamptz not null default now()
);

-- منع تكرار نفس الإشعار (نفس رقم العملية) لو الـconnector بعت مرتين
create unique index if not exists wallet_notifications_ref_uniq
  on public.wallet_notifications (transaction_ref)
  where transaction_ref is not null;

create index if not exists wallet_notifications_status_idx on public.wallet_notifications (status, received_at desc);

alter table public.activation_requests enable row level security;
alter table public.wallet_notifications enable row level security;

drop policy if exists "Users read their activation requests" on public.activation_requests;
create policy "Users read their activation requests"
  on public.activation_requests for select
  using (auth.uid() = user_id or public.has_admin_permission(auth.uid(), 'payments'));

drop policy if exists "Users create their activation requests" on public.activation_requests;
create policy "Users create their activation requests"
  on public.activation_requests for insert
  with check (auth.uid() = user_id and status = 'pending');

drop policy if exists "Admins review activation requests" on public.activation_requests;
create policy "Admins review activation requests"
  on public.activation_requests for update
  using (public.has_admin_permission(auth.uid(), 'payments'))
  with check (public.has_admin_permission(auth.uid(), 'payments'));

-- الإشعارات: الأدمن بس اللي يقراها. الكتابة بتحصل من الـAPI بمفتاح سري (service role).
drop policy if exists "Admins read wallet notifications" on public.wallet_notifications;
create policy "Admins read wallet notifications"
  on public.wallet_notifications for select
  using (public.has_admin_permission(auth.uid(), 'payments'));

drop policy if exists "Admins update wallet notifications" on public.wallet_notifications;
create policy "Admins update wallet notifications"
  on public.wallet_notifications for update
  using (public.has_admin_permission(auth.uid(), 'payments'))
  with check (public.has_admin_permission(auth.uid(), 'payments'));

-- ---------------------------------------------------------------------------
-- تفعيل طلب: يمد الاشتراك شهر (أو سنة) ويسجل المراجعة
-- ---------------------------------------------------------------------------
create or replace function public.approve_activation_request(p_request_id uuid, p_reviewer uuid, p_note text default null)
returns public.activation_requests
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request public.activation_requests;
  v_sub public.subscriptions;
  v_start timestamptz;
  v_end timestamptz;
  v_plan uuid;
begin
  if not public.has_admin_permission(p_reviewer, 'payments') then
    raise exception 'not allowed';
  end if;

  select * into v_request from public.activation_requests where id = p_request_id for update;
  if not found then
    raise exception 'request not found';
  end if;
  if v_request.status = 'approved' then
    return v_request;  -- التكرار لا يمد الاشتراك تاني
  end if;

  select * into v_sub from public.subscriptions
   where user_id = v_request.user_id
   order by end_date desc nulls last
   limit 1;

  v_plan := coalesce(v_request.plan_id, v_sub.plan_id);
  if v_plan is null then
    select id into v_plan from public.subscription_plans order by price_monthly asc limit 1;
  end if;

  if v_sub.id is not null and v_sub.end_date is not null and v_sub.end_date >= now() then
    v_start := v_sub.start_date;
    v_end := v_sub.end_date + (case when v_request.is_yearly then interval '1 year' else interval '1 month' end);
    update public.subscriptions
       set end_date = v_end,
           status = 'active',
           amount_paid = coalesce(amount_paid, 0) + v_request.amount,
           updated_at = now()
     where id = v_sub.id;
  else
    v_start := now();
    v_end := now() + (case when v_request.is_yearly then interval '1 year' else interval '1 month' end);
    if v_sub.id is not null then
      update public.subscriptions
         set plan_id = v_plan,
             status = 'active',
             start_date = v_start,
             end_date = v_end,
             is_yearly = v_request.is_yearly,
             amount_paid = v_request.amount,
             updated_at = now()
       where id = v_sub.id;
    else
      insert into public.subscriptions (user_id, plan_id, status, start_date, end_date, is_yearly, amount_paid)
      values (v_request.user_id, v_plan, 'active', v_start, v_end, v_request.is_yearly, v_request.amount);
    end if;
  end if;

  update public.activation_requests
     set status = 'approved',
         reviewed_by = p_reviewer,
         reviewed_at = now(),
         admin_note = coalesce(p_note, admin_note),
         updated_at = now()
   where id = p_request_id
   returning * into v_request;

  return v_request;
end;
$$;

grant execute on function public.approve_activation_request(uuid, uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- المطابقة الآلية: نفس رقم المحفظة + المبلغ يساوي سعر الباقة + خلال 48 ساعة
-- أي مبلغ مختلف عن سعر الباقة مايتطابقش أبدًا، بيروح لقايمة الأدمن.
-- ---------------------------------------------------------------------------
create or replace function public.match_wallet_notifications()
returns table (matched_request uuid, matched_notification uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request uuid;
  v_notification uuid;
  v_reviewer uuid;
begin
  select id into v_reviewer from public.profiles where role = 'super_admin' order by created_at asc limit 1;

  -- صف واحد في كل لفة: كل إشعار يطابق طلب واحد، وكل طلب يتنفذ مرة واحدة
  loop
    select r.id, n.id into v_request, v_notification
      from public.activation_requests r
      join public.subscription_plans p on p.id = r.plan_id
      join public.wallet_notifications n
        on n.status = 'unmatched'
       and abs(n.amount - r.amount) < 0.01
       and abs(r.amount - (case when r.is_yearly then p.price_yearly else p.price_monthly end)) < 0.01
       and regexp_replace(coalesce(n.sender_number, ''), '\D', '', 'g') = regexp_replace(r.wallet_number, '\D', '', 'g')
       and n.received_at between r.created_at - interval '48 hours' and r.created_at + interval '48 hours'
     where r.status = 'pending'
       and r.plan_id is not null
       and regexp_replace(r.wallet_number, '\D', '', 'g') <> ''
     order by r.created_at asc, n.received_at asc
     limit 1;

    exit when v_request is null;

    perform public.approve_activation_request(v_request, v_reviewer, null);

    update public.wallet_notifications
       set status = 'matched', matched_request_id = v_request
     where id = v_notification;

    update public.activation_requests
       set matched_notification_id = v_notification
     where id = v_request;

    matched_request := v_request;
    matched_notification := v_notification;
    return next;
  end loop;
end;
$$;

grant execute on function public.match_wallet_notifications() to service_role;
