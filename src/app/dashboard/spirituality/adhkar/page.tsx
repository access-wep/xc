'use client'

import React, { useMemo, useState } from 'react'
import { Check, RotateCcw, Sparkles } from 'lucide-react'
import { ADHKAR_TOTAL, MORNING_EVENING_ADHKAR } from '@/lib/adhkar'
import { dateKey, formatNumber, useStoredState } from '@/lib/spiritualityStore'

type Period = 'morning' | 'evening'
type Counts = Record<string, Record<string, number>>

const TABS: { id: Period; label: string }[] = [
  { id: 'morning', label: 'أذكار الصباح' },
  { id: 'evening', label: 'أذكار المساء' },
]

export default function AdhkarPage() {
  const [period, setPeriod] = useState<Period>('morning')
  const [counts, setCounts] = useStoredState<Counts>('adhkar', {})
  const today = dateKey()
  const key = `${today}-${period}`
  const current = counts[key] ?? {}

  const doneCount = useMemo(
    () => MORNING_EVENING_ADHKAR.filter((item) => (current[String(item.id)] ?? 0) >= item.repeat).length,
    [current]
  )

  const tap = (id: number, repeat: number) => {
    setCounts((all) => {
      const bucket = { ...(all[key] ?? {}) }
      const count = bucket[String(id)] ?? 0
      if (count >= repeat) delete bucket[String(id)]
      else bucket[String(id)] = count + 1
      return { ...all, [key]: bucket }
    })
  }

  const reset = () => {
    setCounts((all) => ({ ...all, [key]: {} }))
  }

  const percent = (doneCount / ADHKAR_TOTAL) * 100

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <Sparkles className="w-6 h-6 text-cyan-400" />
          <span>الأذكار</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          أذكار الصباح والمساء — دوس على الذكر كل مرة تقوله
        </p>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-1.5">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPeriod(tab.id)}
            className={`rounded-xl px-3 py-2 text-xs font-bold transition-colors font-cairo ${
              period === tab.id
                ? 'bg-cyan-500/15 border border-cyan-400/40 text-cyan-200'
                : 'border border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Progress */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] text-slate-400 font-cairo">
            خلّصت {formatNumber(doneCount)} من {formatNumber(ADHKAR_TOTAL)}
          </p>
          <p className="text-sm font-black text-cyan-300 font-cairo">{formatNumber(percent)}%</p>
        </div>
        <div className="mt-2 h-1.5 rounded-full bg-slate-950/70 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-indigo-500 transition-all"
            style={{ width: `${Math.min(100, percent)}%` }}
          />
        </div>
        <div className="mt-2 flex items-center justify-between">
          <p className="text-[10px] text-slate-500 font-cairo">
            النص فيه صيغة المساء بين الأقواس المربعة لو بتقرا بالليل
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-300 transition-colors font-cairo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            صفّر
          </button>
        </div>
      </div>

      {/* Items */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden divide-y divide-white/10">
        {MORNING_EVENING_ADHKAR.map((item) => {
          const count = current[String(item.id)] ?? 0
          const done = count >= item.repeat
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => tap(item.id, item.repeat)}
              className={`w-full text-right px-4 py-3.5 transition-colors ${done ? 'bg-emerald-500/5' : 'hover:bg-white/5'}`}
            >
              <p className="text-[13px] sm:text-sm leading-7 text-slate-100 font-cairo">{item.text}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-500 font-cairo">
                  {item.repeat > 1 ? `يتقال ${formatNumber(item.repeat)} مرات` : 'مرة واحدة'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold font-cairo ${
                    done
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : count > 0
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : 'border-white/10 bg-slate-950/60 text-slate-400'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : null}
                  {formatNumber(Math.min(count, item.repeat))} / {formatNumber(item.repeat)}
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
