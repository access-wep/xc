'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bell, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAdhanPrefs } from '@/lib/adhanSettings'
import { adhanPlayer } from '@/lib/adhanPlayer'
import { adhanTrack } from '@/lib/adhan'
import { dayKeyOffset, fetchPrayerTimings, usePrayerPlace, usePrayerTimings, type Timings } from '@/lib/prayerLocation'
import { savePrayerTimings } from '@/lib/prayerTimesSync'
import { loadReminders, type Reminder } from '@/lib/remindersApi'
import { clockText, num } from '@/lib/reminderFormat'

const PRAYERS: { key: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'; timeKey: keyof Timings; ar: string; en: string }[] = [
  { key: 'fajr', timeKey: 'Fajr', ar: 'الفجر', en: 'Fajr' },
  { key: 'dhuhr', timeKey: 'Dhuhr', ar: 'الظهر', en: 'Dhuhr' },
  { key: 'asr', timeKey: 'Asr', ar: 'العصر', en: 'Asr' },
  { key: 'maghrib', timeKey: 'Maghrib', ar: 'المغرب', en: 'Maghrib' },
  { key: 'isha', timeKey: 'Isha', ar: 'العشاء', en: 'Isha' },
]

/** How late a moment may be noticed and still count (the tab may sleep). */
const WINDOW_SECONDS = 120

function readFired(day: string): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(`adhan-fired-${day}`) || '[]') as string[]
  } catch {
    return []
  }
}

function writeFired(day: string, list: string[]) {
  try {
    window.localStorage.setItem(`adhan-fired-${day}`, JSON.stringify(list.slice(-40)))
  } catch {
    /* private mode */
  }
}

/**
 * Plays the adhan inside the site when a prayer's time comes, shows the prayer
 * reminder as it approaches, and keeps the account's prayer times fresh so the
 * server can send the same reminder when the site is closed.
 *
 * The sound only works while a tab is open — a browser cannot play a custom
 * sound from a push notification. Outside the site the reminder arrives with
 * the phone's normal notification sound.
 */
export function AdhanRunner() {
  const { user } = useAuth()
  const { locale } = useLanguage()
  const supabase = useMemo(() => createClient(), [])
  const { prefs } = useAdhanPrefs()
  const { place, ready } = usePrayerPlace({ ask: false })
  const { times } = usePrayerTimings({ lat: place.lat, lon: place.lon, method: place.method })

  const [toast, setToast] = useState<{ title: string; body: string } | null>(null)
  const reminders = useRef<Reminder[]>([])
  const fired = useRef<Set<string>>(new Set())
  const day = useRef(dayKeyOffset(0))

  // 1) Hand today's and tomorrow's times to the account once a day, so a prayer
  //    reminder keeps its real adhan time even when the site stays closed.
  useEffect(() => {
    if (!user || !ready) return
    const key = `adhan-synced-${dayKeyOffset(0)}-${place.lat.toFixed(2)}-${place.lon.toFixed(2)}-${place.method}`
    try {
      if (window.localStorage.getItem(key)) return
    } catch {
      return
    }
    let active = true
    void (async () => {
      const [today, tomorrow] = await Promise.all([
        fetchPrayerTimings(place, dayKeyOffset(0)),
        fetchPrayerTimings(place, dayKeyOffset(1)),
      ])
      if (!active) return
      const payload: Record<string, Timings> = {}
      if (today) payload[dayKeyOffset(0)] = today
      if (tomorrow) payload[dayKeyOffset(1)] = tomorrow
      if (Object.keys(payload).length === 0) return
      const saved = await savePrayerTimings(supabase, user.id, payload)
      if (saved) {
        try {
          window.localStorage.setItem(key, '1')
        } catch {
          /* private mode */
        }
      }
    })()
    return () => {
      active = false
    }
  }, [ready, user, supabase, place.lat, place.lon, place.method])

  // 2) The prayer reminders the user set, so the toast can say «بعد ١٥ دقيقة».
  useEffect(() => {
    if (!user) {
      reminders.current = []
      return
    }
    let active = true
    void loadReminders(supabase, user.id, 'prayers').then(rows => {
      if (active) reminders.current = rows
    })
    return () => {
      active = false
    }
  }, [supabase, user])

  useEffect(() => {
    fired.current = new Set(readFired(day.current))
  }, [])

  const remember = useCallback((key: string) => {
    fired.current.add(key)
    writeFired(day.current, Array.from(fired.current))
  }, [])

  const show = useCallback((title: string, body: string) => {
    setToast({ title, body })
  }, [])

  // 3) The clock: adhan at the prayer's time, a toast at the reminder's lead.
  useEffect(() => {
    if (!times) return

    const tick = () => {
      const today = dayKeyOffset(0)
      if (today !== day.current) {
        day.current = today
        fired.current = new Set(readFired(today))
      }

      const now = new Date()
      for (const prayer of PRAYERS) {
        const value = times[prayer.timeKey]
        if (!value) continue
        const [hours, minutes] = value.split(':').map(Number)
        if (!Number.isFinite(hours) || !Number.isFinite(minutes)) continue
        const at = new Date(now)
        at.setHours(hours, minutes, 0, 0)
        const passed = (now.getTime() - at.getTime()) / 1000
        if (passed < 0 || passed > WINDOW_SECONDS) continue

        const label = locale === 'en' ? prayer.en : prayer.ar
        const clock = clockText(value, locale)

        const adhanKey = `${today}-adhan-${prayer.key}`
        if (!fired.current.has(adhanKey)) {
          remember(adhanKey)
          if (prefs.enabled) {
            const track = adhanTrack(prefs.reciter)
            void adhanPlayer.play(prefs.reciter, prefs.volume)
            show(
              locale === 'en' ? `${label} — the adhan` : `الأذان الآن — ${label}`,
              track
                ? locale === 'en'
                  ? `${clock} · ${track.nameEn}`
                  : `${clock} · ${track.nameAr}`
                : clock
            )
          }
        }

        const reminder = reminders.current.find(
          row => row.enabled && row.prayer_key === prayer.key && row.timing_kind === 'before' && row.lead_minutes
        )
        if (!reminder?.lead_minutes) continue
        const leadAt = new Date(at.getTime() - reminder.lead_minutes * 60 * 1000)
        const leadPassed = (now.getTime() - leadAt.getTime()) / 1000
        if (leadPassed < 0 || leadPassed > WINDOW_SECONDS) continue
        const leadKey = `${today}-lead-${prayer.key}`
        if (fired.current.has(leadKey)) continue
        remember(leadKey)
        show(
          locale === 'en'
            ? `${label} in ${reminder.lead_minutes} minutes`
            : `${label} بعد ${num(reminder.lead_minutes, locale)} دقيقة`,
          locale === 'en' ? `Adhan at ${clock} · get ready` : `الأذان ${clock} · جهّز نفسك للصلاة`
        )
      }
    }

    tick()
    const id = window.setInterval(tick, 20000)
    return () => window.clearInterval(id)
  }, [times, prefs.enabled, prefs.reciter, prefs.volume, locale, remember, show])

  // 4) A tab that was asleep catches up the moment it comes back: the tick
  //    compares against the clock, so it does not need a stored timestamp.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') setToast(current => current)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 15000)
    return () => window.clearTimeout(id)
  }, [toast])

  if (!toast) return null

  return (
    <div className="fixed bottom-4 start-4 z-[70] max-w-[calc(100vw-2rem)] sm:max-w-sm">
      <div className="flex items-start gap-2 rounded-2xl border border-cyan-400/25 bg-[#071022]/95 p-3 shadow-[0_18px_50px_rgba(0,0,0,0.55)] backdrop-blur">
        <span className="mt-0.5 grid h-7 w-7 flex-none place-items-center rounded-full bg-cyan-500/15 text-cyan-300">
          <Bell className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12px] font-black text-white">{toast.title}</p>
          <p className="mt-0.5 text-[11px] leading-5 text-slate-300">{toast.body}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            adhanPlayer.stop()
            setToast(null)
          }}
          aria-label={locale === 'en' ? 'Close' : 'إغلاق'}
          className="rounded-lg p-1 text-slate-500 transition-colors hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
