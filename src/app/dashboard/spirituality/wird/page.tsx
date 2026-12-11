'use client'

import React, { useMemo } from 'react'
import {
  BookMarked,
  Check,
  ChevronLeft,
  Minus,
  Plus,
  RotateCcw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import Link from 'next/link'
import { QURAN_PAGES_TOTAL } from '@/lib/quran'
import {
  addDays,
  dateKey,
  daysBetween,
  formatDateLong,
  formatNumber,
  parseKey,
  useStoredState,
  WEEKDAYS_SHORT,
} from '@/lib/spiritualityStore'

type PlanDays = 30 | 60 | 90

interface WirdState {
  planDays: PlanDays
  startDate: string
  log: Record<string, number>
}

const PLANS: PlanDays[] = [30, 60, 90]
const EMPTY: WirdState = { planDays: 30, startDate: '', log: {} }

export default function WirdPage() {
  const [state, setState] = useStoredState<WirdState>('wird', EMPTY)
  const today = dateKey()
  const startDate = state.startDate || today
  const dailyTarget = Math.ceil(QURAN_PAGES_TOTAL / state.planDays)

  const totalRead = useMemo(
    () =>
      Math.min(
        QURAN_PAGES_TOTAL,
        Object.values(state.log).reduce((sum, pages) => sum + (Number(pages) || 0), 0)
      ),
    [state.log]
  )

  const todayRead = state.log[today] ?? 0
  const todayDone = todayRead >= dailyTarget
  const percent = (totalRead / QURAN_PAGES_TOTAL) * 100
  const daysElapsed = Math.max(1, daysBetween(startDate, today) + 1)
  const expected = Math.min(QURAN_PAGES_TOTAL, daysElapsed * dailyTarget)
  const diff = totalRead - expected
  const fromPage = Math.min(QURAN_PAGES_TOTAL, totalRead + 1)
  const toPage = Math.min(QURAN_PAGES_TOTAL, totalRead + dailyTarget)
  const khatmaDate = formatDateLong(addDays(parseKey(startDate), state.planDays - 1))

  const streak = useMemo(() => {
    let count = 0
    for (let index = 0; index < 365; index += 1) {
      const key = dateKey(addDays(new Date(), -index))
      const pages = state.log[key] ?? 0
      if (pages >= dailyTarget) count += 1
      else if (index > 0) break
    }
    return count
  }, [state.log, dailyTarget])

  const lastSeven = useMemo(
    () =>
      Array.from({ length: 7 }, (_, index) => {
        const date = addDays(new Date(), index - 6)
        const key = dateKey(date)
        return { key, label: WEEKDAYS_SHORT[date.getDay()], pages: state.log[key] ?? 0 }
      }),
    [state.log]
  )

  const addPages = (count: number) => {
    setState((current) => {
      const log = { ...current.log }
      const next = Math.max(0, (log[today] ?? 0) + count)
      if (next === 0) delete log[today]
      else log[today] = next
      return { ...current, startDate: current.startDate || today, log }
    })
  }

  const changePlan = (planDays: PlanDays) => {
    setState((current) => ({ ...current, planDays, startDate: current.startDate || today }))
  }

  const reset = () => {
    setState({ planDays: state.planDays, startDate: today, log: {} })
  }

  const statusChip =
    diff > 0
      ? { label: `متقدم ${formatNumber(diff)} صفحة`, tone: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10', Icon: TrendingUp }
      : diff < 0
        ? { label: `متأخر ${formatNumber(Math.abs(diff))} صفحة`, tone: 'text-amber-300 border-amber-500/30 bg-amber-500/10', Icon: TrendingDown }
        : { label: 'ماشي في الخطة', tone: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10', Icon: Check }

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <BookMarked className="w-6 h-6 text-cyan-400" />
          <span>الورد والختمة</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          خطة ختمة القرآن — وردك اليومي وقد إيه باقي
        </p>
      </div>

      {/* Progress */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-400 font-cairo">خلّصت</p>
            <p className="text-xl font-black text-white font-cairo">
              {formatNumber(totalRead)}
              <span className="text-sm font-bold text-slate-400"> / {formatNumber(QURAN_PAGES_TOTAL)} صفحة</span>
            </p>
          </div>
          <p className="text-2xl font-black text-cyan-300 font-cairo">{formatNumber(percent, 1)}%</p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-slate-950/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-cairo">
          <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 ${statusChip.tone}`}>
            <statusChip.Icon className="w-3.5 h-3.5" />
            {statusChip.label}
          </span>
          <span className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-slate-300">
            يوم {formatNumber(daysElapsed)} من {formatNumber(state.planDays)}
          </span>
          <span className="rounded-lg border border-white/10 bg-slate-950/60 px-2 py-1 text-slate-300">
            متواصل {formatNumber(streak)} يوم
          </span>
        </div>
      </div>

      {/* Plan */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <p className="text-xs font-bold text-slate-300 font-cairo">خطة الختمة</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {PLANS.map((plan) => {
            const active = state.planDays === plan
            const pages = Math.ceil(QURAN_PAGES_TOTAL / plan)
            return (
              <button
                key={plan}
                type="button"
                onClick={() => changePlan(plan)}
                className={`rounded-xl border px-2 py-2.5 text-center transition-colors font-cairo ${
                  active
                    ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                    : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-cyan-400/30'
                }`}
              >
                <span className="block text-sm font-black">{formatNumber(plan)} يوم</span>
                <span className="block text-[10px] text-slate-400 mt-0.5">
                  {formatNumber(pages)} صفحة/يوم
                </span>
              </button>
            )
          })}
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-cairo">
          على الخطة دي الختمة تكون {khatmaDate}
        </p>
      </div>

      {/* Today */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-bold text-slate-300 font-cairo">ورد النهارده</p>
          <span className={`text-[11px] font-bold font-cairo ${todayDone ? 'text-emerald-300' : 'text-cyan-300'}`}>
            {formatNumber(todayRead)} / {formatNumber(dailyTarget)} صفحة
          </span>
        </div>

        <div className="mt-2 rounded-xl border border-white/10 bg-slate-950/50 px-3 py-2.5">
          <p className="text-sm font-bold text-white font-cairo">
            من صفحة {formatNumber(fromPage)} لصفحة {formatNumber(toPage)}
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5 font-cairo">
            {todayDone ? 'خلّصت ورد النهارده — ربنا يتقبل' : 'اقرا الورد وبعدها علّم عليه'}
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => addPages(1)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors font-cairo"
          >
            <Plus className="w-3.5 h-3.5" />
            صفحة
          </button>
          <button
            type="button"
            onClick={() => addPages(-1)}
            disabled={todayRead === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-bold text-slate-200 hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
          >
            <Minus className="w-3.5 h-3.5" />
            صفحة
          </button>
          <button
            type="button"
            onClick={() => addPages(Math.max(0, dailyTarget - todayRead))}
            disabled={todayDone}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors font-cairo"
          >
            <Check className="w-4 h-4" />
            خلّصت ورد النهارده
          </button>
        </div>

        <div className="mt-2 flex items-center justify-between gap-2">
          <Link
            href="/dashboard/spirituality/quran"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-cyan-300 hover:text-cyan-200 font-cairo"
          >
            افتح المصحف على صفحة {formatNumber(fromPage)}
            <ChevronLeft className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-300 transition-colors font-cairo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            ابدأ من جديد
          </button>
        </div>
      </div>

      {/* Last 7 days */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden">
        <p className="px-4 py-2.5 text-xs font-bold text-slate-300 font-cairo border-b border-white/10">
          آخر ٧ أيام
        </p>
        <div className="divide-y divide-white/10">
          {lastSeven.map((day) => {
            const done = day.pages >= dailyTarget
            return (
              <div key={day.key} className="flex items-center gap-3 px-4 py-2.5">
                <span className="w-14 text-[11px] text-slate-400 font-cairo">{day.label}</span>
                <span className="flex-1 text-[11px] text-slate-300 font-cairo">
                  {day.pages ? `${formatNumber(day.pages)} صفحة` : 'مفيش ورد'}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold font-cairo ${
                    done
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : day.pages > 0
                        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                        : 'border-white/10 bg-slate-950/60 text-slate-500'
                  }`}
                >
                  {done ? 'كامل' : day.pages > 0 ? 'ناقص' : '—'}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
