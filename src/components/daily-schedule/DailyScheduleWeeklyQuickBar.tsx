'use client'

import React from 'react'
import { DayProgress } from './DailyScheduleDaysBar'
import { Sparkles, ArrowLeft, Layers } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

interface DailyScheduleWeeklyQuickBarProps {
  days: DayProgress[]
  selectedDate: string
  onSelectDate: (date: string) => void
  onOpenDetails?: () => void
}

export function DailyScheduleWeeklyQuickBar({
  days,
  selectedDate,
  onSelectDate,
  onOpenDetails,
}: DailyScheduleWeeklyQuickBarProps) {
  const tr = useTr()
  return (
    <div className="w-full rounded-2xl sm:rounded-3xl p-5 bg-slate-950/70 border border-cyan-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] font-cairo space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-base font-black text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            <span>{tr('الجدول الأسبوعي السريع')}</span>
          </h3>
          <p className="text-xs text-gray-400 mt-0.5">
{tr('لمحة سريعة عن أهم مهام كل يوم في أسبوعك')}
</p>
        </div>

        {onOpenDetails && (
          <button
            type="button"
            onClick={onOpenDetails}
            className="self-end sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-slate-800 text-xs font-bold text-gray-300 hover:text-white transition-all shadow-sm"
          >
            <span>{tr('عرض التفاصيل')}</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 7 Days Progress Bars Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
        {days.map((d) => {
          const isSelected = d.date === selectedDate

          return (
            <button
              key={d.date}
              type="button"
              onClick={() => onSelectDate(d.date)}
              className={`p-3 rounded-2xl border text-right transition-all flex flex-col justify-between space-y-2.5 ${
                isSelected
                  ? 'border-cyan-400 bg-gradient-to-b from-cyan-950/50 to-slate-900/80 shadow-[0_0_15px_rgba(34,211,238,0.25)]'
                  : 'border-white/10 bg-slate-900/40 hover:border-cyan-500/30 hover:bg-slate-900/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold ${isSelected ? 'text-white' : 'text-gray-300'}`}>
                  {d.dayName}
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {d.completedTasks}/{d.totalTasks}
                </span>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${
                    d.rate >= 100
                      ? 'bg-emerald-400'
                      : d.rate >= 70
                      ? 'bg-cyan-400'
                      : d.rate > 0
                      ? 'bg-sky-400'
                      : 'bg-transparent'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, d.rate))}%` }}
                />
              </div>

              <div className="text-left">
                <span className={`text-[11px] font-black font-mono ${isSelected ? 'text-cyan-300' : 'text-gray-400'}`}>
                  {d.rate}%
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
