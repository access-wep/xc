'use client'

import React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

export interface DayProgress {
  date: string // YYYY-MM-DD
  dayName: string
  formattedDate: string // e.g. "15 نوفمبر"
  totalTasks: number
  completedTasks: number
  rate: number // 0 to 100
}

interface DailyScheduleDaysBarProps {
  days: DayProgress[]
  selectedDate: string // YYYY-MM-DD
  onSelectDate: (date: string) => void
  onPrevWeek: () => void
  onNextWeek: () => void
}

export function DailyScheduleDaysBar({
  days,
  selectedDate,
  onSelectDate,
  onPrevWeek,
  onNextWeek,
}: DailyScheduleDaysBarProps) {
  const tr = useTr()
  return (
    <div className="relative w-full rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-slate-950/70 border border-cyan-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none">
        {/* Navigation arrow right (in RTL: goes to next week) */}
        <button
          onClick={onNextWeek}
          className="p-2 sm:p-2.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-slate-800 text-gray-400 hover:text-white transition-all flex-shrink-0"
          title={tr('الأسبوع التالي')}
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* 7 Days Grid */}
        <div className="flex-1 grid grid-cols-7 gap-2 min-w-[620px]">
          {days.map((d) => {
            const isSelected = d.date === selectedDate
            // Circular SVG calculations
            const radius = 18
            const circ = 2 * Math.PI * radius
            const strokeDashoffset = circ - (d.rate / 100) * circ

            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                className={`relative flex flex-col items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all duration-300 text-center ${
                  isSelected
                    ? 'border-cyan-400/80 bg-gradient-to-b from-cyan-950/60 via-slate-900/80 to-slate-950 shadow-[0_0_25px_rgba(34,211,238,0.3)] scale-[1.02]'
                    : 'border-white/10 bg-slate-900/40 hover:border-cyan-500/30 hover:bg-slate-900/70'
                }`}
              >
                {/* Day Name */}
                <span
                  className={`text-xs sm:text-sm font-black font-cairo ${
                    isSelected ? 'text-white' : 'text-gray-300'
                  }`}
                >
                  {d.dayName}
                </span>

                {/* Formatted Date */}
                <span className="text-[10px] text-gray-400 font-medium font-cairo my-0.5">
                  {d.formattedDate}
                </span>

                {/* Circular Gauge */}
                <div className="relative w-11 h-11 flex items-center justify-center mt-1">
                  <svg className="w-11 h-11 transform -rotate-90">
                    <circle
                      cx="22"
                      cy="22"
                      r={radius}
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="3.5"
                      fill="transparent"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r={radius}
                      stroke={
                        d.rate >= 100
                          ? '#10b981'
                          : d.rate >= 70
                          ? '#22d3ee'
                          : d.rate > 0
                          ? '#38bdf8'
                          : 'rgba(255,255,255,0.15)'
                      }
                      strokeWidth="3.5"
                      strokeDasharray={circ}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <span
                    className={`absolute text-[11px] font-black font-cairo ${
                      isSelected ? 'text-cyan-300' : 'text-gray-300'
                    }`}
                  >
                    {d.rate}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Navigation arrow left (in RTL: goes to previous week) */}
        <button
          onClick={onPrevWeek}
          className="p-2 sm:p-2.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-slate-800 text-gray-400 hover:text-white transition-all flex-shrink-0"
          title={tr('الأسبوع السابق')}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
