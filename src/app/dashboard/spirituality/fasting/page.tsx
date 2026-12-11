'use client'

import React, { useMemo } from 'react'
import { Check, Minus, Plus, Sun } from 'lucide-react'
import {
  addDays,
  dateKey,
  formatDateLong,
  formatNumber,
  hijriMonthName,
  hijriParts,
  useStoredState,
  WEEKDAYS_SHORT,
} from '@/lib/spiritualityStore'

type FastMark = 'done' | 'planned'
type SunanId = 'rawatib' | 'qiyam' | 'witr'

interface FastingState {
  fasts: Record<string, FastMark>
  qada: number
  qadaTarget: number
  sunan: Record<string, Partial<Record<SunanId, boolean>>>
}

const EMPTY: FastingState = { fasts: {}, qada: 0, qadaTarget: 30, sunan: {} }

const SUNAN: { id: SunanId; label: string; hint: string }[] = [
  { id: 'rawatib', label: 'السنن الرواتب', hint: '١٢ ركعة في اليوم' },
  { id: 'qiyam', label: 'قيام الليل', hint: 'ركعتين أو أكتر' },
  { id: 'witr', label: 'الوتر', hint: 'ختام صلاة الليل' },
]

export default function FastingPage() {
  const [state, setState] = useStoredState<FastingState>('fasting', EMPTY)
  const today = dateKey()
  const todaySunan = state.sunan[today] ?? {}

  const whiteDays = useMemo(() => {
    const now = new Date()
    const hijri = hijriParts(now)
    const result: string[] = []
    for (let offset = -20; offset <= 40; offset += 1) {
      const date = addDays(now, offset)
      const parts = hijriParts(date)
      if (parts.month === hijri.month && parts.year === hijri.year && parts.day >= 13 && parts.day <= 15) {
        result.push(dateKey(date))
      }
    }
    return result
  }, [])

  const week = useMemo(() => {
    const now = new Date()
    const offsetFromSaturday = (now.getDay() + 1) % 7
    const start = addDays(now, -offsetFromSaturday)
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index)
      const key = dateKey(date)
      const weekday = date.getDay()
      const hijri = hijriParts(date)
      return {
        key,
        label: WEEKDAYS_SHORT[weekday],
        recommended: weekday === 1 || weekday === 4 || (hijri.day >= 13 && hijri.day <= 15),
        isWhite: hijri.day >= 13 && hijri.day <= 15,
        mark: state.fasts[key],
        isToday: key === today,
      }
    })
  }, [state.fasts, today])

  const monthName = hijriMonthName(hijriParts().month)
  const todayMark = state.fasts[today]

  const cycleFast = (key: string) => {
    setState((current) => {
      const fasts = { ...current.fasts }
      if (fasts[key] === 'done') delete fasts[key]
      else if (fasts[key] === 'planned') fasts[key] = 'done'
      else fasts[key] = 'planned'
      return { ...current, fasts }
    })
  }

  const toggleSunan = (id: SunanId) => {
    setState((current) => {
      const day = { ...(current.sunan[today] ?? {}) }
      if (day[id]) delete day[id]
      else day[id] = true
      return { ...current, sunan: { ...current.sunan, [today]: day } }
    })
  }

  const setQada = (delta: number) => {
    setState((current) => ({
      ...current,
      qada: Math.max(0, Math.min(999, current.qada + delta)),
    }))
  }

  const sunanDone = SUNAN.filter((item) => todaySunan[item.id]).length
  const qadaPercent = state.qadaTarget ? (state.qada / state.qadaTarget) * 100 : 0
  const fastsThisMonth = Object.values(state.fasts).filter((mark) => mark === 'done').length

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <Sun className="w-6 h-6 text-cyan-400" />
          <span>الصيام والسنن</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          صيام النوافل والأيام البيض والقضاء والسنن اليومية
        </p>
      </div>

      {/* Today fast */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold text-slate-300 font-cairo">صيام النهارده</p>
            <p className="text-[11px] text-slate-500 mt-0.5 font-cairo">
              {hijriParts().day} {monthName} {hijriParts().year} هـ
            </p>
          </div>
          <button
            type="button"
            onClick={() => cycleFast(today)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors font-cairo ${
              todayMark === 'done'
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : todayMark === 'planned'
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-slate-950/60 text-slate-300 hover:border-cyan-400/40'
            }`}
          >
            {todayMark === 'done' ? <Check className="w-3.5 h-3.5" /> : null}
            {todayMark === 'done' ? 'صمت' : todayMark === 'planned' ? 'ناوي أصوم' : 'علّم صيام'}
          </button>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-cairo">
          إجمالي أيام الصيام المسجلة: {formatNumber(fastsThisMonth)}
        </p>
      </div>

      {/* Week */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <p className="text-xs font-bold text-slate-300 font-cairo">أسبوع الصيام</p>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {week.map((day) => (
            <button
              key={day.key}
              type="button"
              onClick={() => cycleFast(day.key)}
              className={`rounded-xl border px-1 py-1.5 text-center transition-colors ${
                day.mark === 'done'
                  ? 'border-emerald-400/50 bg-emerald-500/15'
                  : day.mark === 'planned'
                    ? 'border-cyan-400/50 bg-cyan-500/10'
                    : 'border-white/10 bg-slate-950/50'
              } ${day.isToday ? 'ring-1 ring-cyan-400/40' : ''}`}
            >
              <span className="block text-[10px] text-slate-400 font-cairo">{day.label}</span>
              <span
                className={`block mt-0.5 text-[11px] font-bold font-cairo ${
                  day.mark === 'done' ? 'text-emerald-300' : day.mark === 'planned' ? 'text-cyan-300' : 'text-slate-500'
                }`}
              >
                {day.mark === 'done' ? 'صمت' : day.mark === 'planned' ? 'ناوي' : day.recommended ? 'سُنة' : '—'}
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-cairo">
          الاثنين والخميس والأيام البيض (١٣ • ١٤ • ١٥ هـ) — دوس على اليوم تعلمه
        </p>
      </div>

      {/* Qada */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-300 font-cairo">قضاء الصيام</p>
          <p className="text-[11px] text-slate-400 font-cairo">
            {formatNumber(state.qada)} من {formatNumber(state.qadaTarget)} يوم
          </p>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-slate-950/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
            style={{ width: `${Math.min(100, qadaPercent)}%` }}
          />
        </div>
        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setQada(-1)}
            disabled={state.qada === 0}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-white/10 bg-slate-950/60 text-slate-200 hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40 transition-colors"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className="flex-1 text-center text-sm font-black text-white font-cairo">
            {formatNumber(state.qada)} يوم متبقي
          </span>
          <button
            type="button"
            onClick={() => setQada(1)}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-cyan-500/30 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[11px] text-slate-500 font-cairo">كل ما تقضي يوم زوّد العداد</p>
          <button
            type="button"
            onClick={() => setState((current) => ({ ...current, qada: 0 }))}
            className="text-[11px] text-slate-500 hover:text-cyan-300 transition-colors font-cairo"
          >
            صفّر
          </button>
        </div>
      </div>

      {/* Sunan */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <p className="text-xs font-bold text-slate-300 font-cairo">سنن النهارده</p>
          <span className="text-[11px] font-bold text-cyan-300 font-cairo">
            {formatNumber(sunanDone)} من ٣
          </span>
        </div>
        <div className="divide-y divide-white/10">
          {SUNAN.map((item) => {
            const done = Boolean(todaySunan[item.id])
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleSunan(item.id)}
                className="w-full flex items-center gap-3 px-4 py-3 text-right hover:bg-white/5 transition-colors"
              >
                <span
                  className={`w-5 h-5 flex-shrink-0 rounded-md border flex items-center justify-center ${
                    done ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300' : 'border-white/20 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-white font-cairo">{item.label}</span>
                  <span className="block text-[11px] text-slate-500 font-cairo">{item.hint}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* White days */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <p className="text-xs font-bold text-slate-300 font-cairo">الأيام البيض الشهر ده</p>
        <div className="mt-2 space-y-1.5">
          {whiteDays.length === 0 ? (
            <p className="text-[11px] text-slate-500 font-cairo">مش ظاهرة دلوقتي</p>
          ) : (
            whiteDays.map((key) => {
              const date = new Date(`${key}T00:00:00`)
              const mark = state.fasts[key]
              return (
                <div key={key} className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-300 font-cairo">{formatDateLong(date)}</span>
                  <button
                    type="button"
                    onClick={() => cycleFast(key)}
                    className={`rounded-lg border px-2 py-0.5 text-[10px] font-bold font-cairo ${
                      mark === 'done'
                        ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                        : mark === 'planned'
                          ? 'border-cyan-400/50 bg-cyan-500/10 text-cyan-300'
                          : 'border-white/10 bg-slate-950/60 text-slate-500'
                    }`}
                  >
                    {mark === 'done' ? 'صمت' : mark === 'planned' ? 'ناوي' : 'علّم'}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
