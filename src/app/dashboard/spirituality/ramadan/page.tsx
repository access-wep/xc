'use client'

import React, { useMemo } from 'react'
import { CalendarDays, Check } from 'lucide-react'
import { formatNumber, useStoredState } from '@/lib/spiritualityStore'

type ColumnId = 'fast' | 'tarawih' | 'wird' | 'qiyam' | 'sadaqa'

interface DayPlan {
  fast?: boolean
  tarawih?: boolean
  wird?: boolean
  qiyam?: boolean
  sadaqa?: boolean
}

const COLUMNS: { id: ColumnId; label: string }[] = [
  { id: 'fast', label: 'صيام' },
  { id: 'tarawih', label: 'تراويح' },
  { id: 'wird', label: 'ورد' },
  { id: 'qiyam', label: 'قيام' },
  { id: 'sadaqa', label: 'صدقة' },
]

const DAYS = Array.from({ length: 30 }, (_, index) => index + 1)

export default function RamadanPage() {
  const [plan, setPlan] = useStoredState<Record<string, DayPlan>>('ramadan', {})

  const totals = useMemo(() => {
    const perColumn: Record<ColumnId, number> = { fast: 0, tarawih: 0, wird: 0, qiyam: 0, sadaqa: 0 }
    let checked = 0
    DAYS.forEach((day) => {
      const row = plan[String(day)] ?? {}
      COLUMNS.forEach((column) => {
        if (row[column.id]) {
          perColumn[column.id] += 1
          checked += 1
        }
      })
    })
    return { perColumn, checked }
  }, [plan])

  const percent = (totals.checked / (DAYS.length * COLUMNS.length)) * 100

  const toggle = (day: number, column: ColumnId) => {
    setPlan((current) => {
      const row = { ...(current[String(day)] ?? {}) }
      if (row[column]) delete row[column]
      else row[column] = true
      return { ...current, [String(day)]: row }
    })
  }

  const fullDays = DAYS.filter((day) => {
    const row = plan[String(day)] ?? {}
    return COLUMNS.every((column) => row[column.id])
  }).length

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <CalendarDays className="w-6 h-6 text-cyan-400" />
          <span>جدول رمضان</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          ٣٠ يوم — علّم كل يوم خلّصت فيه صيام وتراويح وورد وقيام وصدقة
        </p>
      </div>

      {/* Month progress */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] text-slate-400 font-cairo">إنجاز الشهر</p>
            <p className="text-xl font-black text-white font-cairo">
              {formatNumber(totals.checked)}
              <span className="text-sm font-bold text-slate-400"> / {formatNumber(DAYS.length * COLUMNS.length)}</span>
            </p>
          </div>
          <p className="text-2xl font-black text-cyan-300 font-cairo">{formatNumber(percent)}%</p>
        </div>
        <div className="mt-3 h-2 rounded-full bg-slate-950/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] text-slate-500 font-cairo">
          {formatNumber(fullDays)} يوم كامل من ٣٠
        </p>
      </div>

      {/* Grid */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden">
        <div className="grid grid-cols-[2.25rem_repeat(5,minmax(0,1fr))] gap-1 px-2 py-2 border-b border-white/10 text-[10px] text-slate-400 font-cairo">
          <span className="text-center">يوم</span>
          {COLUMNS.map((column) => (
            <span key={column.id} className="text-center truncate">
              {column.label}
            </span>
          ))}
        </div>
        <div className="divide-y divide-white/5">
          {DAYS.map((day) => {
            const row = plan[String(day)] ?? {}
            const dayDone = COLUMNS.filter((column) => row[column.id]).length
            return (
              <div
                key={day}
                className="grid grid-cols-[2.25rem_repeat(5,minmax(0,1fr))] gap-1 px-2 py-0.5 items-center"
              >
                <span
                  className={`text-center text-[11px] font-bold font-cairo ${
                    dayDone === 5 ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {formatNumber(day)}
                </span>
                {COLUMNS.map((column) => {
                  const active = Boolean(row[column.id])
                  return (
                    <button
                      key={column.id}
                      type="button"
                      onClick={() => toggle(day, column.id)}
                      aria-label={`يوم ${day} — ${column.label}`}
                      aria-pressed={active}
                      className={`mx-auto flex h-6 w-full max-w-[2.6rem] items-center justify-center rounded-lg border transition-colors ${
                        active
                          ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                          : 'border-white/10 bg-slate-950/50 text-transparent hover:border-white/25'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
        <div className="grid grid-cols-[2.25rem_repeat(5,minmax(0,1fr))] gap-1 px-2 py-2 border-t border-white/10 text-[10px] font-cairo">
          <span className="text-center text-slate-500">المجموع</span>
          {COLUMNS.map((column) => (
            <span key={column.id} className="text-center text-cyan-300 font-bold">
              {formatNumber(totals.perColumn[column.id])}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
