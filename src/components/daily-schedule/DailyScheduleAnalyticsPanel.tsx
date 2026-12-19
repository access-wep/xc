'use client'

import React from 'react'
import {
  Clock,
  Compass,
  Flame,
  CheckCircle2,
  Calendar,
  Star,
  Sparkles,
} from 'lucide-react'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { useTr } from '@/contexts/LanguageContext'

interface DailyScheduleAnalyticsPanelProps {
  todayRate: number
  todayCompleted: number
  todayTotal: number
  timeSpentFormatted: string
  timeRemainingFormatted: string
  highestPriorityLabel: string
  weeklyCompleted: number
  weeklyRemaining: number
  weeklyTotalHours: number
}

export function DailyScheduleAnalyticsPanel({
  todayRate,
  todayCompleted,
  todayTotal,
  timeSpentFormatted,
  timeRemainingFormatted,
  highestPriorityLabel,
  weeklyCompleted,
  weeklyRemaining,
  weeklyTotalHours,
}: DailyScheduleAnalyticsPanelProps) {
  const tr = useTr()
  const brand = useSiteBrand()
  const brandName = (typeof document !== 'undefined' && document.documentElement.lang === 'en') ? brand.en : brand.ar
  const radius = 38
  const circ = 2 * Math.PI * radius
  const strokeDashoffset = circ - (todayRate / 100) * circ

  return (
    <div className="w-full flex flex-col gap-4 font-cairo">
      {/* 1. Daily Overview Card (نظرة عامة على اليوم) */}
      <div className="p-5 rounded-2xl sm:rounded-3xl bg-slate-950/70 border border-cyan-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] space-y-4">
        <h3 className="text-xs font-bold text-gray-400 text-center">
{tr('نظرة عامة على اليوم')}
</h3>

        {/* Circular SVG Gauge */}
        <div className="relative w-28 h-28 mx-auto flex items-center justify-center">
          <svg className="w-28 h-28 transform -rotate-90">
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="7"
              fill="transparent"
            />
            <circle
              cx="56"
              cy="56"
              r={radius}
              stroke="url(#cyanEmeraldGradient)"
              strokeWidth="7"
              strokeDasharray={circ}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              fill="transparent"
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient
                id="cyanEmeraldGradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#22d3ee" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
          </svg>

          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-black text-cyan-300 drop-shadow-[0_0_12px_rgba(34,211,238,0.4)]">
              {todayRate}%
            </span>
            <span className="text-[10px] text-gray-400 font-bold">{tr('مكتملة')}</span>
          </div>
        </div>

        <p className="text-center text-xs text-gray-300 font-bold">
          {tr('{done} مهام من {total} مكتملة').replace('{done}', String(todayCompleted)).replace('{total}', String(todayTotal))}
        </p>

        {/* 3 Metric Rows */}
        <div className="space-y-2 pt-2 border-t border-white/5">
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
                <Clock className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-gray-400 font-medium">{tr('الوقت المستغرق')}</span>
            </div>
            <span className="text-xs font-bold text-white font-mono">
              {timeSpentFormatted}
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-blue-500/15 border border-blue-400/30 flex items-center justify-center text-blue-400">
                <Compass className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-gray-400 font-medium">{tr('المتبقي')}</span>
            </div>
            <span className="text-xs font-bold text-white font-mono">
              {timeRemainingFormatted}
            </span>
          </div>

          <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/60 border border-white/5">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-pink-500/15 border border-pink-400/30 flex items-center justify-center text-pink-400">
                <Flame className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs text-gray-400 font-medium">{tr('أعلى أولوية')}</span>
            </div>
            <span className="text-xs font-bold text-pink-300">
              {highestPriorityLabel}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Weekly Stats Card (إحصائيات الأسبوع) */}
      <div className="p-5 rounded-2xl sm:rounded-3xl bg-slate-950/70 border border-purple-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] space-y-3">
        <h3 className="text-xs font-bold text-purple-300">{tr('إحصائيات الأسبوع')}</h3>

        <div className="space-y-2 text-xs">
          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">{tr('المهام المكتملة')}</span>
            <div className="flex items-center gap-1.5 font-bold text-emerald-400 font-mono">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{weeklyCompleted}</span>
            </div>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">{tr('المهام المتبقية')}</span>
            <div className="flex items-center gap-1.5 font-bold text-cyan-400 font-mono">
              <Clock className="w-3.5 h-3.5" />
              <span>{weeklyRemaining}</span>
            </div>
          </div>

          <div className="flex items-center justify-between py-1 border-b border-white/5">
            <span className="text-gray-400">{tr('إجمالي الوقت')}</span>
            <div className="flex items-center gap-1.5 font-bold text-purple-300 font-mono">
              <Calendar className="w-3.5 h-3.5" />
              <span>{weeklyTotalHours} {tr('س')}</span>
            </div>
          </div>

          <div className="flex items-center justify-between py-1">
            <span className="text-gray-400">{tr('التميز والالتزام')}</span>
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-300" />
              <span>{tr('نجم متألق')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Inspirational Wisdom Card */}
      <div className="relative p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-indigo-950/40 via-slate-950/80 to-slate-950 border border-white/10 overflow-hidden shadow-lg group">
        <div className="absolute top-2 left-2 text-cyan-400/20 group-hover:text-cyan-400/40 transition-colors">
          <Sparkles className="w-8 h-8" />
        </div>

        <div className="relative z-10 space-y-2">
          <span className="text-[11px] font-bold text-cyan-300 block">
{tr('الانضباط اليوم هو الحرية غداً')}
</span>
          <p className="text-[10px] text-gray-400 italic">
{tr('«خطواتك المنظمة اليوم تمهد لك طريق النجاح المستقبلي»')}
</p>
          <span className="text-[9px] text-gray-500 block font-mono">
            {tr('منصة {brand} v2.0').replace('{brand}', brandName)}
          </span>
        </div>
      </div>
    </div>
  )
}
