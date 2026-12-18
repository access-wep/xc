-- ============================================================================
-- 18 · استقبال إشعارات المحفظة من غير أي متغيرات بيئة
-- المفتاح السري بيتخزن في app_settings (مقفول بـ RLS: محدش يقراه غير service role)،
-- والدالة ingest_wallet_notification هي البوابة الوحيدة: بتقارن المفتاح،
-- وبتمنع التكرار وحد المعدل، وبتسجل الإشعار، وبتنادي المطابقة.
-- ============================================================================

create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
-- مفيش أي policy: anon و authenticated مايقدروش يقرأوا أو يكتبوا.
-- الوصول بس عن طريق service role أو من داخل دالة security definer.

create or replace function public.set_wallet_ingest_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_secret is null or length(p_secret) < 32 then
    raise exception 'secret must be at least 32 characters';
  end if;
  insert into public.app_settings (key, value, updated_at)
  values ('wallet_ingest_secret', encode(digest(p_secret, 'sha256'), 'hex'), now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end;
$$;

-- المقارنة ثابتة الوقت: بنقارن بصمات SHA-256 بايت بايت من غير ما نخرج من اللفة بدري
create or replace function public.wallet_secret_matches(p_provided text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_stored text;
  v_left text;
  v_right text;
  v_diff int := 0;
  i int;
begin
  select value into v_stored from public.app_settings where key = 'wallet_ingest_secret';
  if v_stored is null then
    return false;
  end if;
  -- القيمة المتخزنة هي بصمة SHA-256 للمفتاح، مش المفتاح نفسه
  if length(v_stored) <> 64 then
    return false;
  end if;
  v_left := encode(digest(coalesce(p_provided, ''), 'sha256'), 'hex');
  v_right := v_stored;
  for i in 1..length(v_left) loop
    if substr(v_left, i, 1) <> substr(v_right, i, 1) then
      v_diff := v_diff + 1;
    end if;
  end loop;
  return v_diff = 0;
end;
$$;

create or replace function public.ingest_wallet_notification(p_secret text, p_text text, p_ts timestamptz default now())
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_amount numeric;
  v_sender text;
  v_existing uuid;
  v_id uuid;
  v_matches int;
  v_received timestamptz;
  v_ref text;
begin
  if not public.wallet_secret_matches(p_secret) then
    return jsonb_build_object('ok', false, 'code', 'unauthorized');
  end if;

  if p_text is null or btrim(p_text) = '' then
    return jsonb_build_object('ok', false, 'code', 'empty_text');
  end if;
  if length(p_text) > 1000 then
    return jsonb_build_object('ok', false, 'code', 'text_too_long');
  end if;

  -- استخراج المبلغ والرقم من نص الإشعار (أرقام عربية أو إنجليزية)
  v_amount := nullif(
    substring(regexp_replace(translate(p_text, '٠١٢٣٤٥٦٧٨٩', '0123456789'), '(\d{11})', ' ', 'g')
      from '(\d{1,7}(?:[.,]\d{1,2})?)'), '')::numeric;
  v_sender := substring(translate(p_text, '٠١٢٣٤٥٦٧٨٩', '0123456789') from '\m(01\d{9})\M');

  if v_amount is null or v_amount <= 0 then
    return jsonb_build_object('ok', false, 'code', 'no_amount');
  end if;

  v_received := coalesce(p_ts, now());

  -- نفس الرسالة بالحرف أو نفس (الرقم + المبلغ + الدقيقة) = مكرر
  v_ref := md5(coalesce(v_sender, '') || '|' || to_char(v_amount, 'FM999999990.00') || '|' || to_char(v_received, 'YYYY-MM-DD"T"HH24:MI'));
  select id into v_existing from public.wallet_notifications where transaction_ref = v_ref or raw_text = p_text limit 1;
  if v_existing is not null then
    return jsonb_build_object('ok', false, 'code', 'duplicate', 'id', v_existing);
  end if;

  -- إشعار واحد كحد أقصى لنفس الرقم في الدقيقة
  if v_sender is not null then
    select id into v_existing from public.wallet_notifications
     where sender_number = v_sender and created_at >= now() - interval '1 minute' limit 1;
    if v_existing is not null then
      return jsonb_build_object('ok', false, 'code', 'rate_limited');
    end if;
  end if;

  insert into public.wallet_notifications (amount, sender_number, received_at, raw_text, transaction_ref)
  values (v_amount, v_sender, v_received, p_text, v_ref)
  returning id into v_id;

  select count(*) into v_matches from public.match_wallet_notifications();

  return jsonb_build_object('ok', true, 'id', v_id, 'amount', v_amount, 'sender', v_sender, 'matches', v_matches);
end;
$$;

grant execute on function public.ingest_wallet_notification(text, text, timestamptz) to anon, authenticated, service_role;
grant execute on function public.wallet_secret_matches(text) to service_role;
grant execute on function public.set_wallet_ingest_secret(text) to service_role;
