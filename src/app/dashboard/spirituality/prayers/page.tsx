'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Check, Clock, X } from 'lucide-react'
import {
  addDays,
  dateKey,
  formatNumber,
  useStoredState,
  WEEKDAYS_SHORT,
} from '@/lib/spiritualityStore'

type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'
type PrayerStatus = 'jamaa' | 'ontime' | 'missed'

const PRAYERS: { id: PrayerId; label: string; timeKey: string }[] = [
  { id: 'fajr', label: 'الفجر', timeKey: 'Fajr' },
  { id: 'dhuhr', label: 'الظهر', timeKey: 'Dhuhr' },
  { id: 'asr', label: 'العصر', timeKey: 'Asr' },
  { id: 'maghrib', label: 'المغرب', timeKey: 'Maghrib' },
  { id: 'isha', label: 'العشاء', timeKey: 'Isha' },
]

const STATUS_OPTIONS: { id: PrayerStatus; label: string }[] = [
  { id: 'jamaa', label: 'جماعة' },
  { id: 'ontime', label: 'في وقتها' },
  { id: 'missed', label: 'فايتة' },
]

type Days = Record<string, Partial<Record<PrayerId, PrayerStatus>>>

export default function PrayersPage() {
  const [days, setDays] = useStoredState<Days>('prayers', {})
  const [times, setTimes] = useState<Record<string, string> | null>(null)
  const today = dateKey()
  const todayLog = days[today] ?? {}

  useEffect(() => {
    let active = true
    fetch('https://api.aladhan.com/v1/timingsByCity?city=Cairo&country=Egypt&method=5')
      .then((response) => response.json())
      .then((json) => {
        const timings = json?.data?.timings
        if (!active || !timings) return
        setTimes({
          Fajr: String(timings.Fajr).split(' ')[0],
          Dhuhr: String(timings.Dhuhr).split(' ')[0],
          Asr: String(timings.Asr).split(' ')[0],
          Maghrib: String(timings.Maghrib).split(' ')[0],
          Isha: String(timings.Isha).split(' ')[0],
        })
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const setStatus = (id: PrayerId, status: PrayerStatus) => {
    setDays((all) => {
      const day = { ...(all[today] ?? {}) }
      if (day[id] === status) delete day[id]
      else day[id] = status
      return { ...all, [today]: day }
    })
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
        const missed = PRAYERS.filter((prayer) => log[prayer.id] === 'missed').length
        return { key, label: WEEKDAYS_SHORT[date.getDay()], done, missed }
      }),
    [days]
  )

  const weekDone = week.reduce((sum, day) => sum + day.done, 0)
  const weekPercent = (weekDone / 35) * 100
  const fullDays = week.filter((day) => day.done === 5).length

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <Clock className="w-6 h-6 text-cyan-400" />
          <span>الصلوات</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          متابعة الفروض الخمسة والالتزام الأسبوعي
        </p>
      </div>

      {/* Today summary */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-300 font-cairo">النهارده</p>
          <span className={`text-xs font-black font-cairo ${doneToday === 5 ? 'text-emerald-300' : 'text-cyan-300'}`}>
            {formatNumber(doneToday)} من ٥
          </span>
        </div>
        <div className="mt-2 flex items-center gap-1.5">
          {PRAYERS.map((prayer) => {
            const status = todayLog[prayer.id]
            const tone =
              status === 'jamaa'
                ? 'border-cyan-400/50 bg-cyan-500/20 text-cyan-200'
                : status === 'ontime'
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : status === 'missed'
                    ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                    : 'border-white/10 bg-slate-950/60 text-slate-500'
            return (
              <span
                key={prayer.id}
                className={`flex-1 rounded-lg border px-1 py-1.5 text-center text-[10px] font-bold font-cairo ${tone}`}
              >
                {prayer.label}
              </span>
            )
          })}
        </div>
      </div>

      {/* Prayers list */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden divide-y divide-white/10">
        {PRAYERS.map((prayer) => {
          const status = todayLog[prayer.id]
          const time = times?.[prayer.timeKey]
          return (
            <div key={prayer.id} className="px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-white font-cairo">{prayer.label}</p>
                <span className="text-[11px] text-slate-400 font-mono">{time ?? '—'}</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {STATUS_OPTIONS.map((option) => {
                  const active = status === option.id
                  const tone =
                    option.id === 'jamaa'
                      ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                      : option.id === 'ontime'
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                        : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setStatus(prayer.id, option.id)}
                      className={`rounded-xl border px-2 py-1.5 text-[11px] font-bold transition-colors font-cairo ${
                        active ? tone : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        {active ? (
                          option.id === 'missed' ? (
                            <X className="w-3 h-3" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )
                        ) : null}
                        {option.label}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Weekly */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-300 font-cairo">التزام آخر ٧ أيام</p>
          <p className="text-sm font-black text-cyan-300 font-cairo">{formatNumber(weekPercent)}%</p>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-slate-950/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
            style={{ width: `${Math.min(100, weekPercent)}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-cairo">
          {formatNumber(weekDone)} من ٣٥ فرض • {formatNumber(fullDays)} يوم كامل
        </p>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {week.map((day) => (
            <div key={day.key} className="text-center">
              <p className="text-[10px] text-slate-500 font-cairo">{day.label}</p>
              <p
                className={`mt-1 rounded-lg border py-1 text-[11px] font-bold font-cairo ${
                  day.done === 5
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : day.done > 0
                      ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                      : 'border-white/10 bg-slate-950/60 text-slate-500'
                }`}
              >
                {formatNumber(day.done)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
