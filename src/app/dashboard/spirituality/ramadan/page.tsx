'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, Check, ChevronLeft, ChevronRight, Link2, Minus, Pencil, Plus, Trash2 } from 'lucide-react'
import { chapters } from '../adhkar/adhkar-data'
import { useTr } from '@/contexts/LanguageContext'
import { dateKey, useStoredState } from '@/lib/spiritualityStore'
import { useWirds } from '@/lib/wirdsStore'
import { usePrayerPlace, usePrayerTimings } from '@/lib/prayerLocation'
import { ramadanDays, ramadanHijriYear, ramadanStart, useRamadanLog, useRamadanTasks } from '@/lib/ramadanStore'

type FastMark = 'done' | 'planned'

interface FastingState {
  fasts: Record<string, FastMark>
  qada: number
  qadaTarget: number
  sunan: Record<string, Record<string, boolean>>
}

interface CharityEntry {
  id: string
  date: string
  amount: number
  note: string
}

interface CharityState {
  entries: CharityEntry[]
}

type AdhkarCounts = Record<string, Record<string, number>>

const EMPTY_FASTING: FastingState = { fasts: {}, qada: 0, qadaTarget: 30, sunan: {} }
const EMPTY_CHARITY: CharityState = { entries: [] }
const EMPTY_COUNTS: AdhkarCounts = {}

// نفس شرائح السنن الرواتب اللي في صفحة الصيام والسنن (٥ شرائح = ١٢ ركعة)
const RAWATIB = [
  { id: 'beforeDhuhr', label: '٤ قبل الظهر', rakaat: 4 },
  { id: 'afterDhuhr', label: '٢ بعد الظهر', rakaat: 2 },
  { id: 'afterMaghrib', label: '٢ بعد المغرب', rakaat: 2 },
  { id: 'afterIsha', label: '٢ بعد العشاء', rakaat: 2 },
  { id: 'beforeFajr', label: '٢ قبل الفجر', rakaat: 2 },
] as const

const SUNAN_TOTAL = RAWATIB.reduce((sum, slot) => sum + slot.rakaat, 0)
const ITEM_TOTAL = 6
const MONTH_TOTAL = 30 * ITEM_TOTAL

const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const n = (value: number) => digits.format(value)
const percent = (value: number, total: number) => (total > 0 ? Math.round((value / total) * 100) : 0)

function clock(value?: string | null) {
  if (!value) return '—'
  const [hour, minute] = value.split(':')
  const hours = Number(hour)
  const minutes = Number(minute ?? 0)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return '—'
  const padded = minutes < 10 ? `${n(0)}${n(minutes)}` : n(minutes)
  return `${n(hours)}:${padded}`
}

const GROUPS = [
  { title: 'الصيام والقيام', items: ['fast', 'tarawih'] as const },
  { title: 'القرآن والأذكار', items: ['adhkar', 'wird'] as const },
  { title: 'الصدقة والسنن', items: ['charity', 'sunan'] as const },
]

export default function RamadanPage() {
  const tr = useTr()
  const [fasting, setFasting, fastingReady] = useStoredState<FastingState>('fasting', EMPTY_FASTING)
  const [charity, setCharity, charityReady] = useStoredState<CharityState>('charity', EMPTY_CHARITY)
  const [counts, setCounts, countsReady] = useStoredState<AdhkarCounts>('adhkar', EMPTY_COUNTS)
  const wirds = useWirds()
  const { entry: dayLog, patch: patchDay, ready: logReady } = useRamadanLog()
  const { place } = usePrayerPlace()
  const { tasks: allTasks, tasksOn, addTask, updateTask, removeTask, ready: tasksReady } = useRamadanTasks()

  const start = useMemo(() => ramadanStart(), [])
  const days = useMemo(() => ramadanDays(start), [start])
  const hijriYear = useMemo(() => ramadanHijriYear(start), [start])

  const todayKey = dateKey()
  const todayIndex = days.findIndex((day) => day.key === todayKey)
  const [dayNumber, setDayNumber] = useState(() => (todayIndex >= 0 ? todayIndex + 1 : 1))
  const [view, setView] = useState<'day' | 'month'>('day')

  const selected = days[dayNumber - 1]
  const key = selected.key
  const { times } = usePrayerTimings(place, key)

  const [noteDraft, setNoteDraft] = useState<string | null>(null)
  const [amountDraft, setAmountDraft] = useState('')
  const [addingAmount, setAddingAmount] = useState(false)
  const [taskDraft, setTaskDraft] = useState<{ id: string | null; title: string; time: string } | null>(null)

  useEffect(() => {
    setNoteDraft(null)
    setAmountDraft('')
    setAddingAmount(false)
    setTaskDraft(null)
  }, [key])

  const activeWird = useMemo(() => {
    const items = wirds.state.items
    if (items.length === 0) return null
    return items.find((item) => item.id === wirds.state.activeId) ?? items[0]
  }, [wirds.state])

  const morningChapter = useMemo(() => chapters.find((chapter) => chapter.id === 'morning') ?? null, [])
  const eveningChapter = useMemo(() => chapters.find((chapter) => chapter.id === 'evening') ?? null, [])

  const chapterProgress = (chapterId: 'morning' | 'evening', dayKey: string) => {
    const chapter = chapterId === 'morning' ? morningChapter : eveningChapter
    if (!chapter) return { done: false, complete: 0, total: 0 }
    const bucket = counts[`${dayKey}-${chapterId}`] ?? {}
    const complete = chapter.items.filter((item) => (bucket[item.id] ?? 0) >= (item.repeat ?? 1)).length
    return { done: complete === chapter.items.length, complete, total: chapter.items.length }
  }

  const setChapter = (chapterId: 'morning' | 'evening', done: boolean) => {
    const chapter = chapterId === 'morning' ? morningChapter : eveningChapter
    if (!chapter) return
    setCounts((current) => {
      const bucketKey = `${key}-${chapterId}`
      const next = { ...current }
      if (!done) {
        delete next[bucketKey]
        return next
      }
      const bucket: Record<string, number> = { ...(current[bucketKey] ?? {}) }
      chapter.items.forEach((item) => {
        bucket[item.id] = item.repeat ?? 1
      })
      next[bucketKey] = bucket
      return next
    })
  }

  const setAllSunan = (done: boolean) => {
    setFasting((current) => {
      const day = { ...(current.sunan[key] ?? {}) }
      RAWATIB.forEach((slot) => {
        if (done) day[slot.id] = true
        else delete day[slot.id]
      })
      return { ...current, sunan: { ...current.sunan, [key]: day } }
    })
  }

  const setWirdPages = (pages: number) => {
    if (!activeWird) return
    const log = { ...activeWird.log }
    if (pages <= 0) delete log[key]
    else log[key] = pages
    wirds.upsert({ ...activeWird, log })
  }

  const setFast = (mark: FastMark | null) => {
    setFasting((current) => {
      const fasts = { ...current.fasts }
      if (mark) fasts[key] = mark
      else delete fasts[key]
      return { ...current, fasts }
    })
  }

  const addCharity = () => {
    const value = Number(amountDraft)
    if (!Number.isFinite(value) || value <= 0) return
    const entry: CharityEntry = {
      id: `charity-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: key,
      amount: value,
      note: 'من جدول رمضان',
    }
    setCharity((current) => ({ entries: [...current.entries, entry] }))
    setAmountDraft('')
    setAddingAmount(false)
  }

  const sunanRakaatOf = (dayKey: string) => {
    const day = fasting.sunan[dayKey] ?? {}
    return RAWATIB.filter((slot) => day[slot.id]).reduce((sum, slot) => sum + slot.rakaat, 0)
  }

  const charityToday = charity.entries.filter((entry) => entry.date === key)
  const lastCharity = useMemo(
    () => [...charity.entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0))[0] ?? null,
    [charity.entries]
  )

  const pagesOnDay = activeWird ? activeWird.log[key] ?? 0 : 0
  const wirdTarget = activeWird?.pagesPerDay ?? 0
  const wirdPagesDone = activeWird ? Math.min(pagesOnDay, wirdTarget) : 0
  const wirdPage = activeWird
    ? (() => {
        const cumulative = Object.entries(activeWird.log)
          .filter(([logKey]) => logKey <= key)
          .reduce((sum, [, pages]) => sum + Number(pages || 0), 0)
        if (cumulative <= 0) return activeWird.fromPage
        return Math.min(activeWird.toPage, Math.max(activeWird.fromPage, activeWird.fromPage + cumulative - 1))
      })()
    : 0
  const wirdJuz = wirdPage > 0 ? Math.floor((wirdPage - 1) / 20) + 1 : 0

  const morning = chapterProgress('morning', key)
  const evening = chapterProgress('evening', key)
  const sunanRakaat = sunanRakaatOf(key)
  const tarawih = dayLog(key).tarawih

  const flags = {
    fast: fasting.fasts[key] === 'done',
    tarawih: tarawih > 0,
    adhkar: morning.done && evening.done,
    wird: Boolean(activeWird) && pagesOnDay >= Math.max(1, wirdTarget),
    charity: charityToday.length > 0,
    sunan: sunanRakaat >= SUNAN_TOTAL,
  }

  const dayTasks = tasksOn(key)
  const tasksDone = dayTasks.filter((task) => task.done).length
  const dayTotal = ITEM_TOTAL + dayTasks.length
  const doneCount = Object.values(flags).filter(Boolean).length + tasksDone

  const minutesOf = (value?: string | null) => {
    if (!value) return 0
    const [hour, minute] = value.split(':')
    const hours = Number(hour)
    const mins = Number(minute)
    if (!Number.isFinite(hours) || !Number.isFinite(mins)) return 0
    return hours * 60 + mins
  }
  const ready = fastingReady && charityReady && countsReady && wirds.ready && logReady && tasksReady

  const dayDoneOn = (dayKey: string) => {
    const dayFast = fasting.fasts[dayKey] === 'done'
    const dayTarawih = (dayLog(dayKey).tarawih ?? 0) > 0
    const dayMorning = chapterProgress('morning', dayKey).done
    const dayEvening = chapterProgress('evening', dayKey).done
    const dayWird = activeWird ? (activeWird.log[dayKey] ?? 0) >= Math.max(1, activeWird.pagesPerDay) : false
    const dayCharity = charity.entries.some((entry) => entry.date === dayKey)
    const daySunan = sunanRakaatOf(dayKey) >= SUNAN_TOTAL
    return { fast: dayFast, tarawih: dayTarawih, adhkar: dayMorning && dayEvening, wird: dayWird, charity: dayCharity, sunan: daySunan }
  }

  const monthTotal = MONTH_TOTAL + allTasks.length
  const monthDone = useMemo(() => {
    let total = 0
    days.forEach((day) => {
      const dayFlags = dayDoneOn(day.key)
      total += Object.values(dayFlags).filter(Boolean).length
      total += allTasks.filter((task) => task.day === day.key && task.done).length
    })
    return total
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [days, fasting, charity, counts, activeWird, dayLog, allTasks])

  const monthRowCount = (groupIndex: number) => {
    const group = GROUPS[groupIndex]
    let full = 0
    let partial = 0
    days.forEach((day) => {
      const dayFlags = dayDoneOn(day.key)
      const score = group.items.filter((item) => dayFlags[item]).length
      if (score === group.items.length) full += 1
      else if (score > 0) partial += 1
    })
    return { full, partial }
  }

  const rowStyle = 'rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl'
  const chip = 'inline-flex items-center justify-center rounded-lg border px-2.5 py-1 text-[10.5px] font-bold font-cairo transition-colors'
  const chipOn = 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
  const chipOff = 'border-white/10 bg-slate-950/60 text-slate-400 hover:border-white/25'

  const stepButton = 'flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-950/60 text-cyan-200 hover:border-cyan-400/40'
  const iconButton = 'flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-950/60 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200'

  const items = [
    {
      id: 'fast' as const,
      label: tr('صيام اليوم'),
      time: times?.Fajr,
      detail: flags.fast
        ? `${tr('صمت لحد المغرب')} ${clock(times?.Maghrib)}`
        : `${tr('لسه — الفجر')} ${clock(times?.Fajr)} ${tr('والمغرب')} ${clock(times?.Maghrib)}`,
      control: (
        <div className="flex gap-1">
          <button type="button" onClick={() => setFast('done')} aria-pressed={flags.fast} className={`${chip} ${flags.fast ? chipOn : chipOff}`}>
            {tr('صمت')}
          </button>
          <button type="button" onClick={() => setFast(null)} aria-pressed={!flags.fast} className={`${chip} ${!flags.fast ? chipOn : chipOff}`}>
            {tr('فطر')}
          </button>
        </div>
      ),
    },
    {
      id: 'adhkar' as const,
      label: 'أذكار الصباح والمساء',
      time: times?.Fajr,
      detail: `${n(morning.complete)}/${n(morning.total)} ${tr('صباح')} · ${n(evening.complete)}/${n(evening.total)} ${tr('مساء')}`,
      control: (
        <div className="flex gap-1">
          <button type="button" onClick={() => setChapter('morning', !morning.done)} aria-pressed={morning.done} className={`${chip} ${morning.done ? chipOn : chipOff}`}>
            {tr('صباح')}
          </button>
          <button type="button" onClick={() => setChapter('evening', !evening.done)} aria-pressed={evening.done} className={`${chip} ${evening.done ? chipOn : chipOff}`}>
            {tr('مساء')}
          </button>
        </div>
      ),
    },
    {
      id: 'sunan' as const,
      label: 'سنن رواتب',
      time: times?.Dhuhr,
      detail: `${n(sunanRakaat)} ${tr('من')} ${n(SUNAN_TOTAL)} ${tr('ركعة')} · ${n(4)}+${n(2)}+${n(2)}+${n(2)}+${n(2)}`,
      control: (
        <button
          type="button"
          onClick={() => setAllSunan(!flags.sunan)}
          aria-pressed={flags.sunan}
          className={`${chip} ${flags.sunan ? chipOn : chipOff}`}
        >
          {flags.sunan ? tr('كل السنن') : tr('علّم الكل')}
        </button>
      ),
    },
    {
      id: 'wird' as const,
      label: tr('ورد القرآن'),
      time: times?.Asr,
      detail: activeWird
        ? `${tr('الجزء')} ${n(wirdJuz)} · ${tr('صفحة')} ${n(wirdPage)} · ${n(wirdPagesDone)}/${n(Math.max(1, wirdTarget))} ${tr('صفحة النهاردة')}`
        : tr('لسه مفيش ورد — اعمله من «وردي»'),
      control: activeWird ? (
        <button
          type="button"
          onClick={() => setWirdPages(pagesOnDay >= wirdTarget ? 0 : Math.max(1, wirdTarget))}
          aria-pressed={flags.wird}
          className={`${chip} ${flags.wird ? chipOn : chipOff}`}
        >
          {flags.wird ? tr('تم') : tr('علّم')}
        </button>
      ) : (
        <Link href="/dashboard/spirituality/wird" className={`${chip} ${chipOff}`}>
          {tr('وردي')}
        </Link>
      ),
    },
    {
      id: 'charity' as const,
      label: tr('الصدقة'),
      time: times?.Maghrib,
      detail:
        charityToday.length > 0
          ? `${tr('آخر صدقة')} ${n(charityToday.reduce((sum, entry) => sum + entry.amount, 0))} ${tr('ج')} · ${tr('النهاردة')}`
          : lastCharity
            ? `${tr('آخر صدقة')} ${n(lastCharity.amount)} ${tr('ج')} · ${lastCharity.date}`
            : tr('لسه مفيش صدقة مسجلة'),
      control: flags.charity ? (
        <Link href="/dashboard/spirituality/charity" className={`${chip} ${chipOn}`}>
          {tr('مسجلة')}
        </Link>
      ) : addingAmount ? (
        <div className="flex items-center gap-1">
          <input
            value={amountDraft}
            onChange={(event) => setAmountDraft(event.target.value)}
            inputMode="numeric"
            aria-label={tr('مبلغ الصدقة')}
            placeholder={tr('المبلغ')}
            className="h-7 w-16 rounded-lg border border-white/15 bg-slate-950/70 px-2 text-[11px] font-cairo text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
          />
          <button type="button" onClick={addCharity} className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/15 text-emerald-200">
            <Check className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <button type="button" onClick={() => setAddingAmount(true)} className={`${chip} ${chipOff}`}>
          <Plus className="me-1 h-3 w-3" /> {tr('سجّل')}
        </button>
      ),
    },
    {
      id: 'tarawih' as const,
      label: 'تراويح / قيام',
      time: times?.Isha,
      detail: tarawih > 0 ? `${n(tarawih)} ${tr('ركعة')}` : tr('لسه — عدّاد الركعات'),
      control: (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => patchDay(key, { tarawih: Math.max(0, tarawih - 2) })} aria-label={tr('ركعتين أقل')} className={stepButton}>
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-6 text-center text-[12px] font-black text-white font-cairo">{n(tarawih)}</span>
          <button type="button" onClick={() => patchDay(key, { tarawih: Math.min(40, tarawih + 2) })} aria-label={tr('ركعتين أكتر')} className={stepButton}>
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ]

  const rows = [
    ...items.map((item) => ({
      id: item.id,
      kind: 'spiritual' as const,
      label: item.label,
      detail: item.detail,
      time: item.time,
      minutes: minutesOf(item.time),
      done: flags[item.id],
      control: item.control,
      onToggle: null as null | (() => void),
    })),
    ...dayTasks.map((task) => ({
      id: `task-${task.id}`,
      kind: 'task' as const,
      label: task.title,
      detail: task.time ? '' : tr('من غير وقت'),
      time: task.time ?? undefined,
      minutes: task.time ? minutesOf(task.time) : 24 * 60 + 1,
      done: task.done,
      control: (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTaskDraft({ id: task.id, title: task.title, time: task.time ?? '' })}
            aria-label={`${tr('تعديل')} ${task.title}`}
            className={iconButton}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => removeTask(task.id)}
            aria-label={`${tr('حذف')} ${task.title}`}
            className={iconButton}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
      onToggle: () => updateTask(task.id, { done: !task.done }),
    })),
  ].sort((a, b) => a.minutes - b.minutes)

  return (
    <div className="mx-auto max-w-3xl space-y-3 pb-16 animate-in fade-in duration-300">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/spirituality"
          className="inline-flex items-center gap-1 text-[11px] font-cairo text-slate-400 transition-colors hover:text-cyan-300"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          {tr('الروحانيات')}
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-slate-900/60 px-2 py-1 text-[10.5px] font-bold text-slate-300 font-cairo">
          <CalendarDays className="h-3.5 w-3.5 text-cyan-400" />
          {tr('رمضان')} {n(hijriYear)}{tr('هـ')}
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-black text-white font-cairo">{tr('جدول رمضان')}</h1>
        <p className="mt-1 text-[11px] text-slate-400 font-cairo sm:text-xs">
          {tr('٣٠ يوم من غير تواريخ — كل علامة بتتكتب على تاريخ اليوم نفسه، فبتظهر في صفحته في الروحانيات على طول')}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-slate-900/40 p-1">
        <button
          type="button"
          onClick={() => setView('day')}
          aria-pressed={view === 'day'}
          className={`h-9 rounded-xl text-[12px] font-black font-cairo transition-colors ${
            view === 'day' ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {tr('اليوم')}
        </button>
        <button
          type="button"
          onClick={() => setView('month')}
          aria-pressed={view === 'month'}
          className={`h-9 rounded-xl text-[12px] font-black font-cairo transition-colors ${
            view === 'month' ? 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/40' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {tr('الشهر')}
        </button>
      </div>

      {!ready ? (
        <div className="h-40 animate-pulse rounded-2xl border border-white/10 bg-slate-900/30" />
      ) : view === 'day' ? (
        <>
          <section className={`${rowStyle} p-4`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDayNumber((current) => Math.max(1, current - 1))}
                  disabled={dayNumber === 1}
                  aria-label={tr('اليوم اللي قبله')}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-950/60 text-slate-300 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <p className="text-[11px] font-bold text-slate-400 font-cairo">{tr('يوم')} {n(dayNumber)}</p>
                <button
                  type="button"
                  onClick={() => setDayNumber((current) => Math.min(30, current + 1))}
                  disabled={dayNumber === 30}
                  aria-label={tr('اليوم اللي بعده')}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-slate-950/60 text-slate-300 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              </div>
              <p className="text-[12.5px] font-black text-cyan-300 font-cairo">
                {n(doneCount)} {tr('من')} {n(dayTotal)} · {n(percent(doneCount, dayTotal))}%
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
                style={{ width: `${percent(doneCount, dayTotal)}%` }}
              />
            </div>
          </section>

          <div className="grid grid-cols-3 gap-1.5">
            {GROUPS.map((group) => {
              const done = group.items.filter((item) => flags[item]).length
              return (
                <div key={group.title} className="rounded-xl border border-white/10 bg-slate-900/40 p-2">
                  <p className="truncate text-[9.5px] font-bold text-slate-400 font-cairo">{tr(group.title)}</p>
                  <p className="mt-0.5 text-[11.5px] font-black text-cyan-300 font-cairo">
                    {n(done)}/{n(group.items.length)}
                  </p>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-950/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500"
                      style={{ width: `${percent(done, group.items.length)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex items-start gap-2 rounded-xl border border-cyan-400/20 bg-cyan-500/5 px-3 py-2">
            <Link2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300" />
            <p className="text-[10.5px] font-cairo leading-relaxed text-slate-300">
              {tr('مربوط بالروحانيات في الاتجاهين — نفس السجل: علّم من هنا يبان هناك، واللي تسجله هناك يبان هنا.')}
            </p>
          </div>

          <section className={`${rowStyle} divide-y divide-white/5`}>
            {rows.map((row) => (
              <div key={row.id} className="flex items-center gap-2.5 px-3 py-2.5">
                <div className="w-9 shrink-0 text-center">
                  <p dir="ltr" className="text-[10px] font-bold text-cyan-300 font-cairo">
                    {clock(row.time)}
                  </p>
                  {row.onToggle ? (
                    <button
                      type="button"
                      onClick={row.onToggle}
                      aria-pressed={row.done}
                      aria-label={`${tr('تعليم')} ${row.label}`}
                      className={`mx-auto mt-1 block h-3 w-3 rounded-full border transition-colors ${
                        row.done ? 'border-emerald-400 bg-emerald-400' : 'border-white/25 bg-slate-950 hover:border-emerald-400/60'
                      }`}
                    />
                  ) : (
                    <span
                      className={`mx-auto mt-1 block h-2.5 w-2.5 rounded-full border ${
                        row.done ? 'border-emerald-400 bg-emerald-400' : 'border-white/20 bg-slate-950'
                      }`}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-bold text-white font-cairo">
                    {row.label}
                    {row.kind === 'task' && (
                      <span className="ms-1.5 inline-flex items-center rounded-md border border-violet-400/40 bg-violet-500/10 px-1.5 py-[1px] align-middle text-[9px] font-extrabold text-violet-200 font-cairo">
                        {tr('مهمة')}
                      </span>
                    )}
                  </p>
                  {row.detail ? (
                    <p className="mt-0.5 text-[10.5px] font-cairo text-slate-400">{row.detail}</p>
                  ) : null}
                </div>
                <div className="shrink-0">{row.control}</div>
              </div>
            ))}
            {taskDraft ? (
              <div className="flex items-center gap-1.5 px-3 py-2.5">
                <input
                  value={taskDraft.title}
                  onChange={(event) => setTaskDraft((current) => (current ? { ...current, title: event.target.value } : current))}
                  placeholder={tr('اسم المهمة')}
                  aria-label={tr('اسم المهمة')}
                  className="h-8 min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-950/70 px-2.5 text-[11.5px] font-cairo text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
                />
                <input
                  value={taskDraft.time}
                  onChange={(event) => setTaskDraft((current) => (current ? { ...current, time: event.target.value } : current))}
                  type="time"
                  aria-label={tr('وقت المهمة (اختياري)')}
                  className="h-8 w-[92px] shrink-0 rounded-lg border border-white/15 bg-slate-950/70 px-1.5 text-[11px] font-cairo text-cyan-200 focus:border-cyan-400/50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!taskDraft.title.trim()) return
                    if (taskDraft.id) {
                      updateTask(taskDraft.id, { title: taskDraft.title.trim(), time: taskDraft.time || null })
                    } else {
                      addTask(key, taskDraft.title, taskDraft.time || null)
                    }
                    setTaskDraft(null)
                  }}
                  className="h-8 shrink-0 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-3 text-[11px] font-extrabold text-emerald-200 font-cairo"
                >
                  {tr('حفظ')}
                </button>
                <button
                  type="button"
                  onClick={() => setTaskDraft(null)}
                  aria-label={tr('إلغاء')}
                  className="h-8 shrink-0 rounded-lg border border-white/10 bg-slate-950/60 px-2 text-[11px] font-bold text-slate-400 font-cairo"
                >
                  {tr('إلغاء')}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center px-3 py-2">
                <button
                  type="button"
                  onClick={() => setTaskDraft({ id: null, title: '', time: '' })}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-cyan-400/30 bg-cyan-500/5 px-3 py-1.5 text-[11px] font-extrabold text-cyan-200 font-cairo hover:border-cyan-400/60"
                >
                  <Plus className="h-3.5 w-3.5" /> {tr('مهمة')}
                </button>
              </div>
            )}
          </section>

          <section className={`${rowStyle} p-3`}>
            <label htmlFor="ramadan-note" className="text-[10px] font-bold text-cyan-300 font-cairo">
              {tr('ملاحظة اليوم')}
            </label>
            <textarea
              id="ramadan-note"
              value={noteDraft ?? dayLog(key).note}
              onChange={(event) => setNoteDraft(event.target.value)}
              onBlur={() => {
                if (noteDraft === null) return
                patchDay(key, { note: noteDraft.trim() })
                setNoteDraft(null)
              }}
              rows={2}
              maxLength={500}
              placeholder={tr('وقفت عند الجزء ٣ صفحة ٤٥ — بكرة أكمل من ٤٦')}
              className="mt-1.5 w-full resize-none rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-[11.5px] font-cairo leading-relaxed text-white placeholder:text-slate-500 focus:border-cyan-400/50 focus:outline-none"
            />
          </section>
        </>
      ) : (
        <>
          <section className={`${rowStyle} p-4`}>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-slate-400 font-cairo">الشهر</p>
              <p className="text-[12.5px] font-black text-cyan-300 font-cairo">
                {n(monthDone)} {tr('من')} {n(monthTotal)} · {n(percent(monthDone, monthTotal))}%
              </p>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
                style={{ width: `${percent(monthDone, monthTotal)}%` }}
              />
            </div>
          </section>

          <section className={`${rowStyle} space-y-3 p-3`}>
            {GROUPS.map((group, groupIndex) => {
              const { full, partial } = monthRowCount(groupIndex)
              return (
                <div key={group.title}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <p className="text-[10.5px] font-bold text-slate-200 font-cairo">{tr(group.title)}</p>
                    <p className="text-[10px] font-bold text-cyan-300 font-cairo">
                      {n(full)} {tr('يوم من')} {n(30)}
                      {partial > 0 ? ` · ${n(partial)} ${tr('جزء منه')}` : ''}
                    </p>
                  </div>
                  <div className="grid gap-1" style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}>
                    {days.map((day) => {
                      const dayFlags = dayDoneOn(day.key)
                      const score = group.items.filter((item) => dayFlags[item]).length
                      const state = score === group.items.length ? 'on' : score > 0 ? 'half' : 'off'
                      return (
                        <button
                          key={`${group.title}-${day.day}`}
                          type="button"
                          onClick={() => {
                            setDayNumber(day.day)
                            setView('day')
                          }}
                          aria-label={`${tr('يوم')} ${n(day.day)} — ${group.title}`}
                          title={`${tr('يوم')} ${n(day.day)}`}
                          className={`h-3 rounded-sm border transition-colors ${
                            state === 'on'
                              ? 'border-emerald-400 bg-emerald-400'
                              : state === 'half'
                                ? 'border-emerald-500/60 bg-emerald-900/60'
                                : 'border-white/10 bg-slate-950/60 hover:border-white/25'
                          } ${day.day === dayNumber ? 'ring-1 ring-cyan-400/70' : ''}`}
                        />
                      )
                    })}
                  </div>
                </div>
              )
            })}
            <div className="grid gap-1 pt-0.5" style={{ gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}>
              {days.map((day) => (
                <span key={`axis-${day.day}`} className="text-center text-[8px] font-bold text-slate-500 font-cairo">
                  {[1, 5, 10, 15, 20, 25, 30].includes(day.day) ? n(day.day) : ''}
                </span>
              ))}
            </div>
          </section>

          <div className="flex items-center gap-4 px-1">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 font-cairo">
              <i className="block h-2.5 w-2.5 rounded-sm border border-emerald-400 bg-emerald-400" /> {tr('خلصت')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 font-cairo">
              <i className="block h-2.5 w-2.5 rounded-sm border border-emerald-500/60 bg-emerald-900/60" /> {tr('جزء منه')}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-400 font-cairo">
              <i className="block h-2.5 w-2.5 rounded-sm border border-white/15 bg-slate-950/60" /> {tr('فاضي')}
            </span>
          </div>

          <p className="px-1 text-[10px] font-cairo text-slate-500">
            {tr('دوس على أي يوم في الشبكة يفتح تفاصيله.')}
          </p>
        </>
      )}
    </div>
  )
}
