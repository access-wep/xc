-- ============================================================================
-- 20 · مبلغ التفعيل المتوقع: نفس سعر الدولة اللي المستخدم شايفه في صفحة الأسعار
-- السعر بيتحسب في الداتابيز (مش من العميل) عشان محدش يقدر يزوّر المبلغ.
-- ============================================================================

create table if not exists public.country_prices (
  code text primary key,
  monthly numeric(10,2) not null,
  yearly numeric(10,2) not null
);

insert into public.country_prices (code, monthly, yearly) values
  ('SA', 29, 199),
  ('EG', 290, 1990),
  ('AE', 29, 199),
  ('KW', 2.5, 16.5),
  ('QA', 29, 199),
  ('BH', 3, 20),
  ('OM', 3, 20),
  ('JO', 5.5, 38),
  ('IQ', 10000, 70000),
  ('MA', 79, 540),
  ('DZ', 1200, 8500),
  ('TN', 25, 170),
  ('LY', 39, 270),
  ('SD', 5000, 35000),
  ('LB', 7.99, 54.99),
  ('PS', 7.99, 54.99),
  ('YE', 7.99, 54.99),
  ('ER', 7.99, 54.99)
on conflict (code) do nothing;

alter table public.country_prices enable row level security;
drop policy if exists "Anyone can read country prices" on public.country_prices;
create policy "Anyone can read country prices"
  on public.country_prices for select using (true);

alter table public.activation_requests
  add column if not exists country_code text,
  add column if not exists expected_amount numeric(12,2);

-- المبلغ المتوقع = سعر الدولة الأساسي × (سعر الباقة ÷ سعر السعودية الأساسي)
create or replace function public.set_activation_expected_amount()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_country public.country_prices;
  v_plan public.subscription_plans;
  v_base_monthly numeric := 29;
  v_base_yearly numeric := 199;
begin
  select * into v_country from public.country_prices where code = coalesce(new.country_code, 'SA');
  select * into v_plan from public.subscription_plans where id = new.plan_id;

  if v_country.code is null or v_plan.id is null then
    return new;
  end if;

  if new.is_yearly then
    new.expected_amount := round(v_country.yearly * (v_plan.price_yearly / v_base_yearly));
  else
    new.expected_amount := round(v_country.monthly * (v_plan.price_monthly / v_base_monthly));
  end if;

  return new;
end;
$$;

drop trigger if exists trg_set_activation_expected_amount on public.activation_requests;
create trigger trg_set_activation_expected_amount
  before insert or update of amount, plan_id, is_yearly, country_code on public.activation_requests
  for each row execute function public.set_activation_expected_amount();

-- المطابقة بقت تقارن بالمبلغ المتوقع المحفوظ على الطلب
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

  loop
    select r.id, n.id into v_request, v_notification
      from public.activation_requests r
      join public.wallet_notifications n
        on n.status = 'unmatched'
       and abs(n.amount - coalesce(r.expected_amount, r.amount)) < 0.01
       and abs(r.amount - coalesce(r.expected_amount, r.amount)) < 0.01
       and regexp_replace(coalesce(n.sender_number, ''), '\D', '', 'g') = regexp_replace(r.wallet_number, '\D', '', 'g')
       and n.received_at between r.created_at - interval '48 hours' and r.created_at + interval '48 hours'
     where r.status = 'pending'
       and r.expected_amount is not null
       and regexp_replace(r.wallet_number, '\D', '', 'g') <> ''
     order by r.created_at asc, n.received_at asc
     limit 1;

    exit when v_request is null;

    perform public.approve_activation_request(v_request, v_reviewer, null);

    update public.wallet_notifications set status = 'matched', matched_request_id = v_request where id = v_notification;
    update public.activation_requests set matched_notification_id = v_notification where id = v_request;

    matched_request := v_request;
    matched_notification := v_notification;
    return next;
  end loop;
end;
$$;
