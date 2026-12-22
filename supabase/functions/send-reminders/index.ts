/**
 * send-reminders — the sender behind every reminder.
 *
 * Called once a minute (pg_cron -> net.http_post, or a Supabase schedule).
 * It claims the reminders that are due, writes each one into reminder_inbox,
 * and pushes it to every browser the user subscribed on. A phone that is off,
 * or a browser that refused notifications, still finds the reminder in the
 * bell inside the site, because the inbox row is written before the push.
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
  fire_at: string
}

interface Subscription {
  id: string
  endpoint: string
  p256dh: string
  auth: string
}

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

  const { data, error } = await supabase.rpc('claim_due_reminders', { p_limit: 200 })
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  const due = (data ?? []) as Claimed[]
  if (due.length === 0) return new Response(JSON.stringify({ sent: 0, due: 0 }))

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
        title: row.target_label,
        body: bodyFor(row),
        url: `/dashboard/profile/notifications/${row.section}`,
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

  return new Response(JSON.stringify({ due: due.length, sent, failed }), {
    headers: { 'content-type': 'application/json' },
  })
})

function bodyFor(row: Claimed): string {
  const when = new Date(row.fire_at).toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Africa/Cairo',
  })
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
