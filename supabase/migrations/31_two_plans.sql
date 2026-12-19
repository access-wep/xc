-- Two plans only: Basic (daily schedule + monthly habits) and Pro (+ full spirituality).
-- Prices are the Egypt base in EGP; every other country is priced from the
-- per-country table in the app. The old plan is only switched off, never deleted,
-- so subscriptions that already point at it keep working.

update public.subscription_plans
   set is_active = false
 where coalesce(name_ar, name) not in ('الباقة الأساسية', 'باقة برو');

insert into public.subscription_plans (name, name_ar, description, price_monthly, price_yearly, features, is_active)
select 'Basic', 'الباقة الأساسية', 'الجدول اليومي والعادات الشهرية', 30, 300,
       '["الجدول اليومي الكامل","العادات الشهرية","إحصائيات الأداء"]'::jsonb, true
where not exists (select 1 from public.subscription_plans where name_ar = 'الباقة الأساسية');

insert into public.subscription_plans (name, name_ar, description, price_monthly, price_yearly, features, is_active)
select 'Pro', 'باقة برو', 'كل المميزات مع الروحانيات كاملة', 50, 500,
       '["كل مميزات الأساسية","الروحانيات كاملة","أولوية الدعم"]'::jsonb, true
where not exists (select 1 from public.subscription_plans where name_ar = 'باقة برو');

update public.subscription_plans set price_monthly = 30, price_yearly = 300, is_active = true where name_ar = 'الباقة الأساسية';
update public.subscription_plans set price_monthly = 50, price_yearly = 500, is_active = true where name_ar = 'باقة برو';
