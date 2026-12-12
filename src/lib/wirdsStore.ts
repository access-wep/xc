'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { QURAN_PAGES_TOTAL } from './quran'
import {
  WEEKDAYS_SHORT,
  addDays,
  dateKey,
  formatDateLong,
  formatNumber,
  parseKey,
  readStore,
  writeStore,
} from './spiritualityStore'

export interface Wird {
  id: string
  name: string
  fromPage: number
  toPage: number
  pagesPerDay: number
  reminderOn: boolean
  reminderTime: string
  days: boolean[]
  startDate: string
  log: Record<string, number>
}

export interface WirdsState {
  items: Wird[]
  activeId: string | null
}

const STORAGE = 'wirds'
const LEGACY_STORAGE = 'wird'
const REMINDER_STORAGE = 'wird-reminders'
const EMPTY: WirdsState = { items: [], activeId: null }

export function clamp(value: number, min: number, max: number) {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

export function newWirdId() {
  return `wird-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function makeWird(partial: Partial<Wird> = {}): Wird {
  const fromPage = clamp(Number(partial.fromPage ?? 1), 1, QURAN_PAGES_TOTAL)
  const toPage = clamp(Number(partial.toPage ?? QURAN_PAGES_TOTAL), fromPage, QURAN_PAGES_TOTAL)
  const span = toPage - fromPage + 1
  return {
    id: partial.id ?? newWirdId(),
    name: (partial.name ?? 'ورد جديد').trim() || 'ورد جديد',
    fromPage,
    toPage,
    pagesPerDay: clamp(Number(partial.pagesPerDay ?? 21), 1, span),
    reminderOn: partial.reminderOn ?? false,
    reminderTime: partial.reminderTime ?? '05:30',
    days:
      partial.days?.length === 7
        ? partial.days.map(Boolean)
        : [true, true, true, true, true, true, true],
    startDate: partial.startDate ?? dateKey(),
    log: partial.log ?? {},
  }
}

export function wirdTotal(wird: Wird) {
  return wird.toPage - wird.fromPage + 1
}

export function wirdRead(wird: Wird) {
  return Object.values(wird.log).reduce((sum, pages) => sum + (Number(pages) || 0), 0)
}

export function wirdPercent(wird: Wird) {
  const total = wirdTotal(wird)
  if (total <= 0) return 0
  return Math.min(100, (wirdRead(wird) / total) * 100)
}

export function todayPages(wird: Wird, key = dateKey()) {
  return wird.log[key] ?? 0
}

export function wirdDaysLeft(wird: Wird) {
  const remaining = Math.max(0, wirdTotal(wird) - wirdRead(wird))
  return Math.ceil(remaining / Math.max(1, wird.pagesPerDay))
}

export function wirdKhatmaDate(wird: Wird) {
  const left = wirdDaysLeft(wird)
  if (left <= 0) return 'الورد خلص'
  return formatDateLong(addDays(parseKey(dateKey()), left - 1))
}

export function wirdDaysLabel(wird: Wird) {
  const count = wird.days.filter(Boolean).length
  if (count === 7) return 'كل يوم'
  if (count === 0) return 'مفيش أيام محددة'
  if (count === 1) {
    const index = wird.days.findIndex(Boolean)
    return WEEKDAYS_SHORT[index] ?? 'يوم واحد'
  }
  return `${formatNumber(count)} أيام`
}

export function formatTime(value: string) {
  const [hourValue, minuteValue] = value.split(':').map(Number)
  if (!Number.isFinite(hourValue) || !Number.isFinite(minuteValue)) return value
  const suffix = hourValue < 12 ? 'ص' : 'م'
  const hour = hourValue % 12 === 0 ? 12 : hourValue % 12
  return `${hour}:${String(minuteValue).padStart(2, '0')} ${suffix}`
}

export function wirdTimeLabel(wird: Wird) {
  if (!wird.reminderOn) return 'بدون تذكير'
  return formatTime(wird.reminderTime)
}

function migrateLegacy(state: WirdsState): WirdsState {
  if (state.items.length > 0) return state
  const legacy = readStore<{
    planDays?: number
    startDate?: string
    log?: Record<string, number>
  } | null>(LEGACY_STORAGE, null)
  if (!legacy || !legacy.log) return state
  const planDays = Number(legacy.planDays) || 30
  const item = makeWird({
    name: 'ورد الفجر',
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    pagesPerDay: Math.ceil(QURAN_PAGES_TOTAL / planDays),
    startDate: legacy.startDate || dateKey(),
    log: legacy.log,
  })
  return { items: [item], activeId: item.id }
}

export function useWirds() {
  const [state, setState] = useState<WirdsState>(EMPTY)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setState(migrateLegacy(readStore<WirdsState>(STORAGE, EMPTY)))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    writeStore(STORAGE, state)
  }, [state, ready])

  const upsert = useCallback((wird: Wird) => {
    setState((current) => {
      const exists = current.items.some((item) => item.id === wird.id)
      const items = exists
        ? current.items.map((item) => (item.id === wird.id ? wird : item))
        : [...current.items, wird]
      return { items, activeId: wird.id }
    })
  }, [])

  const remove = useCallback((id: string) => {
    setState((current) => {
      const items = current.items.filter((item) => item.id !== id)
      return { items, activeId: items[0]?.id ?? null }
    })
  }, [])

  const logPages = useCallback((id: string, pages: number) => {
    const key = dateKey()
    setState((current) => ({
      ...current,
      items: current.items.map((item) => {
        if (item.id !== id) return item
        const next = Math.max(0, (item.log[key] ?? 0) + pages)
        const log = { ...item.log }
        if (next === 0) delete log[key]
        else log[key] = next
        return { ...item, log }
      }),
    }))
  }, [])

  return { state, ready, upsert, remove, logPages }
}

export function useWirdReminders(wirds: Wird[]) {
  const latest = useRef(wirds)
  latest.current = wirds

  useEffect(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return

    const tick = () => {
      if (Notification.permission !== 'granted') return
      const now = new Date()
      const today = dateKey(now)
      const minutes = now.getHours() * 60 + now.getMinutes()
      const fired = readStore<Record<string, boolean>>(REMINDER_STORAGE, {})
      let changed = false

      latest.current.forEach((wird) => {
        if (!wird.reminderOn) return
        if (!wird.days[now.getDay()]) return
        const [hour, minute] = wird.reminderTime.split(':').map(Number)
        const target = (Number.isFinite(hour) ? hour : 0) * 60 + (Number.isFinite(minute) ? minute : 0)
        if (minutes < target) return
        const done = todayPages(wird, today)
        if (done >= wird.pagesPerDay) return
        const key = `${wird.id}:${today}`
        if (fired[key]) return
        fired[key] = true
        changed = true
        try {
          new Notification('فكرتو · ورد النهارده', {
            body: `${wird.name}: باقي لك ${formatNumber(wird.pagesPerDay - done)} صفحة`,
          })
        } catch {
          // بعض المتصفحات بترفض إنشاء الإشعار من غير service worker
        }
      })

      if (changed) writeStore(REMINDER_STORAGE, fired)
    }

    tick()
    const timer = window.setInterval(tick, 60000)
    return () => window.clearInterval(timer)
  }, [])
}
