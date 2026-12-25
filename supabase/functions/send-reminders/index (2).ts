/**
 * send-reminders — the sender behind every reminder.
 *
 * Called once a minute (pg_cron -> net.http_post, or a Supabase schedule).
 * It claims the reminders that are due, writes each one into reminder_inbox,
 * and pushes it to every browser the user subscribed on. A phone that is off,
 * or a browser that refused notifications, still finds the reminder in the bell
 * inside the site, because the inbox row is written before the push.
 *
 * Prayer reminders are different: their time is the prayer's own adhan time
 * that day. The database places them from the timings the site cached, so this
 * function also tops that cache up for anyone who has not opened the site for a
 * few days (otherwise a prayer reminder would fall back to a fixed clock).
 *
 * Secrets (set in the project's Edge Function secrets):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET
 * SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided by the platform.
 */
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'

const VAPID_PUBLIC = Deno.env.get('VAPID_PUBLIC_KEY') ?? ''
const VAPID_PRIVATE = Deno.env.get('VAPID_PRIVATE_KEY') ?? ''
const VAPID_SUBJECT = Deno.env.get('VAPID_SUBJECT') ?? 'mailto:support@nezami.app'
const CRON_SECRET = Deno.env.get('CRON_SECRET') ?? ''

const PRAYER_KEYS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const
/** How many days ahead the cache should always hold. */
const DAYS_AHEAD = 8

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE)
}

interface Claimed {
  inbox_id: string
  reminder_id: string
  user_id: string
  section: string
  target_label: string
  timing_kind: string
  lead_minutes: number | null
  prayer_key: string | null
  fire_at: string
  adhan_at: string | null
}

interface Subscription {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

type Supabase = ReturnType<typeof createClient>

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: { 'access-control-allow-origin': '*' } })
  if (CRON_SECRET && req.headers.get('x-cron-secret') !== CRON_SECRET) {
    return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403 })
  }
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return new Response(JSON.stringify({ error: 'vapid keys missing' }), { status: 500 })
  }

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  )

  // A prayer reminder can only be placed while the cache holds that day.
  const refreshed = await refreshPrayerTimings(supabase)

  const { data, error } = await supabase.rpc('claim_due_reminders', { p_limit: 200 })
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const due = (data ?? []) as Claimed[]
  if (due.length === 0) return new Response(JSON.stringify({ sent: 0, due: 0, refreshed }))

  // One lookup per user, not per reminder.
  const byUser = new Map<string, Claimed[]>()
  for (const row of due) {
    const list = byUser.get(row.user_id) ?? []
    list.push(row)
    byUser.set(row.user_id, list)
  }

  let sent = 0
  let failed = 0

  for (const [userId, rows] of byUser) {
    const { data: subs } = await supabase
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
      .eq('user_id', userId)

    const subscriptions = (subs ?? []) as Subscription[]
    if (subscriptions.length === 0) continue

    // «الصوت» in the profile card: off means the notification arrives silently.
    const { data: settingsRow } = await supabase
      .from('reminder_settings')
      .select('sound_enabled')
      .eq('user_id', userId)
      .maybeSingle()
    const withSound = (settingsRow as { sound_enabled?: boolean } | null)?.sound_enabled !== false

    for (const row of rows) {
      const payload = JSON.stringify({
        title: titleFor(row),
        body: bodyFor(row),
        url: row.section === 'prayers' ? '/dashboard/spirituality/prayers' : `/dashboard/profile/notifications/${row.section}`,
        tag: row.reminder_id,
        inboxId: row.inbox_id,
        section: row.section,
        silent: !withSound,
      })

      let delivered = false
      for (const sub of subscriptions) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload,
            { TTL: 60 * 60 * 6, urgency: 'high' }
          )
          delivered = true
          sent += 1
        } catch (err) {
          const status = (err as { statusCode?: number }).statusCode ?? 0
          if (status === 404 || status === 410) {
            // The browser dropped this subscription; forget it.
            await supabase.from('push_subscriptions').delete().eq('id', sub.id)
          } else {
            failed += 1
            await supabase.rpc('bump_push_failure', { p_subscription: sub.id })
          }
        }
      }

      if (delivered) {
        await supabase.from('reminder_inbox').update({ pushed: true }).eq('id', row.inbox_id)
      }
    }
  }

  return new Response(JSON.stringify({ due: due.length, sent, failed, refreshed }), {
    headers: { 'content-type': 'application/json' },
  })
})

function clockText(iso: string | null): string {
  if (!iso) return ''
  return new Date(iso).toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Cairo',
  })
}

function titleFor(row: Claimed): string {
  if (row.prayer_key) {
    const lead = row.lead_minutes ?? 0
    return lead > 0 ? `${row.target_label} بعد ${lead} دقيقة` : `الأذان الآن · ${row.target_label}`
  }
  return row.target_label
}

function bodyFor(row: Claimed): string {
  // A prayer reminder is read against the adhan itself.
  if (row.prayer_key) {
    const adhan = clockText(row.adhan_at ?? row.fire_at)
    return adhan ? `الأذان ${adhan} · جهّز نفسك للصلاة.` : 'جهّز نفسك للصلاة.'
  }
  const when = clockText(row.fire_at)
  const section = SECTION_LABEL[row.section] ?? 'نظامي'
  return `${when} · ${section} · افتح نظامي وشوف تذكيرك.`
}

const SECTION_LABEL: Record<string, string> = {
  daily_schedule: 'الجدول اليومي',
  monthly_habits: 'متابعة العادات الشهرية',
  schedules: 'إدارة الجداول',
  templates: 'القوالب الجاهزة',
  quran: 'المصحف',
  wird: 'الورد والختمة',
  adhkar: 'الأذكار',
  prayers: 'الصلوات',
  fasting: 'الصيام والسنن',
  charity: 'الصدقة',
  ramadan: 'جدول رمضان',
}

/* ---------------------------------------------------------------------------
 * The prayer-time cache.
 *
 * The site writes today's and tomorrow's timings whenever it opens; this keeps
 * the same cache full for a user who stays away, so a prayer reminder never
 * has to guess a fixed clock. Only users who actually have a prayer reminder
 * are touched, and only the days that are missing are fetched.
 * ------------------------------------------------------------------------- */
function dayKey(offset: number): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return date.toISOString().slice(0, 10)
}

function apiDate(key: string): string {
  const [year, month, day] = key.split('-')
  return `${day}-${month}-${year}`
}

async function fetchDay(
  latitude: number,
  longitude: number,
  method: number,
  key: string
): Promise<Record<string, string> | null> {
  try {
    const response = await fetch(
      `https://api.aladhan.com/v1/timings?latitude=${latitude}&longitude=${longitude}` +
        `&method=${method}&date=${apiDate(key)}`
    )
    if (!response.ok) return null
    const json = await response.json()
    const timings = json?.data?.timings
    if (!timings) return null
    const out: Record<string, string> = {}
    for (const prayer of PRAYER_KEYS) out[prayer] = String(timings[prayer] ?? '').split(' ')[0]
    return out
  } catch {
    return null
  }
}

async function refreshPrayerTimings(supabase: Supabase): Promise<number> {
  const { data: reminders } = await supabase
    .from('reminders')
    .select('user_id')
    .not('prayer_key', 'is', null)
    .eq('enabled', true)
    .limit(2000)

  const userIds = Array.from(new Set(((reminders ?? []) as { user_id: string }[]).map(row => row.user_id)))
  if (userIds.length === 0) return 0

  const { data: settings } = await supabase
    .from('user_prayer_settings')
    .select('user_id, latitude, longitude, method, timings')
    .in('user_id', userIds)

  const rows = (settings ?? []) as {
    user_id: string
    latitude: number
    longitude: number
    method: number
    timings: Record<string, Record<string, string>> | null
  }[]

  let refreshed = 0
  for (const row of rows) {
    const timings = row.timings ?? {}
    const missing: string[] = []
    for (let index = 0; index < DAYS_AHEAD; index += 1) {
      const key = dayKey(index)
      if (!timings[key]) missing.push(key)
    }
    if (missing.length === 0) continue

    const next = { ...timings }
    for (const key of missing) {
      const day = await fetchDay(row.latitude, row.longitude, row.method, key)
      if (day) next[key] = day
    }
    if (Object.keys(next).length === Object.keys(timings).length) continue

    const { error } = await supabase
      .from('user_prayer_settings')
      .update({ timings: next, timings_updated_at: new Date().toISOString() })
      .eq('user_id', row.user_id)

    if (!error) refreshed += 1
  }

  return refreshed
}
