'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell, Check, ChevronDown, LocateFixed, Moon, MapPin, Sun, Sunrise, Sunset, X } from 'lucide-react'
import { addDays, dateKey, useStoredState, WEEKDAYS_SHORT } from '@/lib/spiritualityStore'
import { EGYPT_GOVERNORATES, usePrayerPlace, usePrayerTimings, type Timings } from '@/lib/prayerLocation'
import { useLanguage, useTr } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { loadReminders, shiftClock, type Reminder } from '@/lib/remindersApi'
import { clockText } from '@/lib/reminderFormat'
import { AdhanBar } from '@/components/spirituality/AdhanBar'

type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
type PrayerStatus = 'jamaa' | 'ontime' | 'missed'

const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const number = (n: number) => digits.format(n)

const PRAYERS: { id: PrayerId; label: string; timeKey: keyof Timings; Icon: typeof Sun }[] = [
  { id: 'fajr', label: 'الفجر', timeKey: 'Fajr', Icon: Sunrise },
  { id: 'dhuhr', label: 'الظهر', timeKey: 'Dhuhr', Icon: Sun },
  { id: 'asr', label: 'العصر', timeKey: 'Asr', Icon: Sun },
  { id: 'maghrib', label: 'المغرب', timeKey: 'Maghrib', Icon: Sunset },
  { id: 'isha', label: 'العشاء', timeKey: 'Isha', Icon: Moon },
]

const STATUS_OPTIONS: { id: PrayerStatus; label: string }[] = [
  { id: 'jamaa', label: 'جماعة' },
  { id: 'ontime', label: 'في وقتها' },
  { id: 'missed', label: 'فايتة' },
]

const TAG: Record<string, { text: string; className: string }> = {
  jamaa: { text: 'جماعة', className: 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200' },
  ontime: { text: 'في وقتها', className: 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200' },
  missed: { text: 'فايتة', className: 'border-rose-500/40 bg-rose-500/10 text-rose-300' },
  none: { text: 'سجّل', className: 'border-white/10 bg-white/5 text-slate-400' },
}

const DOT: Record<string, string> = {
  jamaa: 'border-cyan-400/60 bg-cyan-500/10 text-cyan-200',
  ontime: 'border-emerald-400/50 bg-emerald-500/10 text-emerald-200',
  missed: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  none: 'border-white/15 bg-slate-950/60 text-slate-400',
}

type Days = Record<string, Partial<Record<PrayerId, PrayerStatus>>>

export default function PrayersPage() {
  const tr = useTr()
  const [days, setDays] = useStoredState<Days>('prayers', {})
  const [open, setOpen] = useState<PrayerId | null>(null)
  const [picker, setPicker] = useState(false)
  const { place, status: geoStatus, requestAuto, setManual } = usePrayerPlace()
  const { times, loading: timesLoading } = usePrayerTimings(place)
  const { user } = useAuth()
  const { locale, t } = useLanguage()
  const supabase = useMemo(() => createClient(), [])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const today = dateKey()
  const todayLog = days[today] ?? {}

  // التذكيرات اللي على الصلوات، عشان كل صلاة تبان جنبها ساعة التنبيه
  useEffect(() => {
    if (!user) {
      setReminders([])
      return
    }
    let active = true
    void loadReminders(supabase, user.id, 'prayers').then(rows => {
      if (active) setReminders(rows)
    })
    return () => {
      active = false
    }
  }, [supabase, user])

  const geoHint =
    geoStatus === 'denied'
      ? tr('المتصفح رفض صلاحية الموقع، اختار محافظتك من القايمة.')
      : geoStatus === 'error'
        ? tr('معرفناش نجيب موقعك دلوقتي، اختار محافظتك من القايمة.')
        : geoStatus === 'asking'
          ? tr('بندور على موقعك…')
          : null

  const setStatus = (id: PrayerId, status: PrayerStatus) => {
    setDays((all) => {
      const day = { ...(all[today] ?? {}) }
      if (day[id] === status) delete day[id]
      else day[id] = status
      return { ...all, [today]: day }
    })
    setOpen(null)
  }

  const doneToday = PRAYERS.filter((prayer) => {
    const status = todayLog[prayer.id]
    return status === 'jamaa' || status === 'ontime'
  }).length

  const week = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(new Date(), index - 6)
        const key = dateKey(date)
        const log = days[key] ?? {}
        const done = PRAYERS.filter((prayer) => log[prayer.id] === 'jamaa' || log[prayer.id] === 'ontime').length
        return { key, label: tr(WEEKDAYS_SHORT[date.getDay()]), done }
      }),
    [days]
  )

  const weekDone = week.reduce((sum, day) => sum + day.done, 0)
  const weekPercent = Math.round((weekDone / 35) * 100)
  const fullDays = week.filter((day) => day.done === 5).length

  return (
    <div className="animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto font-cairo">
      <header className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-white">{tr('الصلوات')}</h1>
          <p className="mt-0.5 text-[11px] text-slate-400">{tr('من الفجر لحد العشاء')}</p>
        </div>
        <button
          type="button"
          onClick={() => setPicker((value) => !value)}
          aria-expanded={picker}
          className="inline-flex items-center gap-1 pb-1 text-[10px] font-bold text-slate-400 transition-colors hover:text-slate-200"
        >
          <MapPin className="h-3 w-3 text-cyan-300" aria-hidden="true" />
          {tr('مواقيت')} {place.label}
          <ChevronDown className={`h-3 w-3 transition-transform ${picker ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </header>

      {picker ? (
        <div className="mt-4 border-t border-white/10 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => requestAuto()}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-[11px] font-bold transition-colors ${
                place.mode === 'auto'
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                  : 'border-white/10 bg-white/[0.04] text-slate-300 hover:border-white/25'
              }`}
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
{tr('موقعي تلقائي')}
</button>
            <select
              value={place.mode === 'manual' ? place.governorateId ?? '' : ''}
              onChange={(event) => setManual(event.target.value)}
              aria-label={tr('المحافظة')}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-bold text-slate-200 outline-none focus:border-cyan-400/50"
            >
              <option value="">{tr('اختار محافظة')}</option>
              {EGYPT_GOVERNORATES.map((gov) => (
                <option key={gov.id} value={gov.id} className="bg-slate-900">
                  {gov.name}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-2 text-[10px] text-slate-500">
            {geoHint ?? (place.mode === 'auto' ? tr('المواقيت محسوبة على موقعك الحالي.') : tr('المواقيت محسوبة على المحافظة اللي اخترتها.'))}
          </p>
        </div>
      ) : null}

      <AdhanBar />

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-[12px] text-slate-300">
          <b className={`font-black ${doneToday === 5 ? 'text-emerald-300' : 'text-cyan-300'}`}>{number(doneToday)}</b> {tr('من ٥')}
          {tr('اتسجلوا جماعة أو في وقتها')}
        </p>
        <div className="flex flex-none gap-1" aria-hidden="true">
          {PRAYERS.map((prayer) => {
            const status = todayLog[prayer.id]
            const tone =
              status === 'jamaa'
                ? 'bg-cyan-400'
                : status === 'ontime'
                  ? 'bg-emerald-400'
                  : status === 'missed'
                    ? 'bg-rose-400'
                    : 'bg-white/15'
            return <span key={prayer.id} className={`h-[3px] w-6 rounded-full ${tone}`} />
          })}
        </div>
      </div>

      <ol className="mt-6">
        {PRAYERS.map((prayer, index) => {
          const status = todayLog[prayer.id]
          const tag = TAG[status ?? 'none']
          const isOpen = open === prayer.id
          const { Icon } = prayer
          const reminderRow = reminders.find(row => row.enabled && row.prayer_key === prayer.id && row.lead_minutes)
          const prayerReminder = reminderRow ? Number(reminderRow.lead_minutes) : null
          const prayerClock = times?.[prayer.timeKey] ?? null
          return (
            <li key={prayer.id} className="grid grid-cols-[62px_34px_minmax(0,1fr)] items-stretch gap-3">
              <time
                dir="ltr"
                className={`pt-2 text-center text-[12px] font-bold ${status === 'missed' ? 'text-rose-300/80' : 'text-slate-300'}`}
              >
                {times?.[prayer.timeKey] ?? (timesLoading ? '···' : '—')}
              </time>
              <div className="relative flex justify-center pt-0.5">
                <span className={`grid h-[34px] w-[34px] place-items-center rounded-full border ${DOT[status ?? 'none']}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                {index < PRAYERS.length - 1 ? (
                  <span className="absolute bottom-0 top-[38px] w-px bg-gradient-to-b from-cyan-400/40 via-indigo-400/20 to-slate-700/20" aria-hidden="true" />
                ) : null}
              </div>
              <div className="min-w-0 border-b border-white/[0.07] pb-2.5 pt-0.5">
                <div className="flex w-full items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : prayer.id)}
                    aria-expanded={isOpen}
                    className="min-w-0 flex-1 text-start"
                  >
                    <span className="text-[15px] font-bold text-white">{prayer.label}</span>
                  </button>
                  <div className="flex flex-none items-center gap-1.5">
                    {prayerReminder !== null && prayerClock ? (
                      <Link
                        href="/dashboard/profile/notifications/prayers"
                        className="inline-flex items-center gap-1 rounded-md border border-cyan-400/30 bg-cyan-500/10 px-1.5 py-1 text-[10px] font-bold text-cyan-200"
                      >
                        <Bell className="h-2.5 w-2.5" aria-hidden="true" />
                        {t('adhan.reminderChip')} {clockText(shiftClock(prayerClock, prayerReminder), locale)}
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => setOpen(isOpen ? null : prayer.id)}
                      aria-expanded={isOpen}
                      className={`inline-flex min-w-[72px] items-center justify-center gap-1 rounded-md border px-2 py-1 text-[11px] font-bold ${tag.className}`}
                    >
                      {status === 'jamaa' || status === 'ontime' ? <Check className="h-3 w-3" aria-hidden="true" /> : null}
                      {status === 'missed' ? <X className="h-3 w-3" aria-hidden="true" /> : null}
                      {tr(tag.text)}
                    </button>
                  </div>
                </div>
                {isOpen ? (
                  <div className="mt-2 grid grid-cols-3 gap-1.5 sm:max-w-[320px]">
                    {STATUS_OPTIONS.map((option) => {
                      const active = status === option.id
                      const tone =
                        option.id === 'jamaa'
                          ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-100'
                          : option.id === 'ontime'
                            ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100'
                            : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() => setStatus(prayer.id, option.id)}
                          className={`rounded-lg border px-2 py-2 text-[11px] font-bold transition-colors ${
                            active ? tone : 'border-white/10 bg-white/[0.04] text-slate-400 hover:border-white/25'
                          }`}
                        >
                          {option.label}
                        </button>
                      )
                    })}
                  </div>
                ) : null}
              </div>
            </li>
          )
        })}
      </ol>

      <section className="mt-7 border-t border-white/10 pt-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[13px] font-bold text-slate-200">{tr('آخر ٧ أيام')}</h2>
          <span className="text-[12px] font-black text-cyan-300">{number(weekPercent)}{tr('٪')}</span>
        </div>
        <div className="mt-3 grid max-w-[440px] grid-cols-7 gap-2">
          {week.map((day, index) => (
            <div key={day.key} className="text-center">
              <p className={`text-[10px] font-bold leading-none ${index === week.length - 1 ? 'text-cyan-300' : 'text-slate-400'}`}>
                {number(day.done)}
              </p>
              <div className="mx-auto mt-1.5 flex h-16 w-full max-w-[26px] items-end overflow-hidden rounded-[4px] bg-white/[0.05]">
                <span
                  className={`block w-full rounded-[3px] ${
                    index === week.length - 1
                      ? 'bg-gradient-to-t from-cyan-500 to-cyan-300'
                      : 'bg-gradient-to-t from-indigo-500 to-cyan-400/80'
                  }`}
                  style={{ height: `${day.done * 20}%` }}
                />
              </div>
              <p className={`mt-1.5 text-[10px] ${index === week.length - 1 ? 'text-cyan-300' : 'text-slate-400'}`}>{day.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          {number(weekDone)} {tr('من ٣٥ فرض')} · {number(fullDays)} {tr('يوم كامل')}
        </p>
      </section>
    </div>
  )
}
