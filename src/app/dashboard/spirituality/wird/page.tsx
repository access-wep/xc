'use client'

import React from 'react'
import Link from 'next/link'
import { ChevronLeft, Moon, Pencil, Plus, Sun, Sunrise } from 'lucide-react'
import { formatNumber } from '@/lib/spiritualityStore'
import {
  todayPages,
  useWirdReminders,
  useWirds,
  wirdDaysLabel,
  wirdPercent,
  wirdRead,
  wirdTimeLabel,
  wirdTotal,
} from '@/lib/wirdsStore'

const ROW_ICONS = [Sunrise, Moon, Sun]

export default function MyWirdsPage() {
  const { state, ready } = useWirds()
  useWirdReminders(state.items)

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/spirituality"
          className="inline-flex items-center gap-1 text-[11px] font-cairo text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          الروحانيات
        </Link>
        <Link
          href="/dashboard/spirituality/wird/edit"
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          ورد جديد
        </Link>
      </div>

      <div>
        <h1 className="text-2xl font-black text-white font-cairo">وردي</h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          كل ورد بوقته وأيامه، وإنت اللي بتحدده
        </p>
      </div>

      {!ready ? (
        <div className="h-24 rounded-2xl border border-white/10 bg-slate-900/30 animate-pulse" />
      ) : state.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
          <p className="text-sm font-bold text-white font-cairo">لسه مفيش ورد</p>
          <p className="mt-1 text-[11px] text-slate-400 font-cairo">
            اعمل وردك الأول وحدد الصفحات والوقت
          </p>
          <Link
            href="/dashboard/spirituality/wird/edit"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/20 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            ابدأ ورد
          </Link>
        </div>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2">
          {state.items.map((wird, index) => {
            const Icon = ROW_ICONS[index % ROW_ICONS.length]
            const percent = wirdPercent(wird)
            const done = todayPages(wird)
            const finished = done >= wird.pagesPerDay
            const isActive = state.activeId === wird.id

            return (
              <Link
                key={wird.id}
                href={`/dashboard/spirituality/wird/edit?wird=${wird.id}`}
                className={`group relative flex items-center gap-3 rounded-2xl border p-3 transition-colors ${
                  isActive
                    ? 'border-cyan-400/30 bg-gradient-to-b from-cyan-500/10 to-slate-900/40'
                    : 'border-white/10 bg-slate-900/40 hover:border-white/20'
                } backdrop-blur-xl`}
              >
                {isActive && (
                  <span className="absolute end-0 top-3 bottom-3 w-0.5 rounded-full bg-gradient-to-b from-cyan-400 to-emerald-500" />
                )}
                <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-white/10 bg-slate-950/50 text-cyan-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-white font-cairo truncate">
                    {wird.name}
                  </span>
                  <span className="block text-[10px] text-slate-400 font-cairo mt-0.5">
                    {formatNumber(wird.pagesPerDay)} صفحة · {wirdTimeLabel(wird)} · {wirdDaysLabel(wird)}
                  </span>
                  <span
                    className={`block text-[10px] font-cairo mt-1 ${
                      finished ? 'text-emerald-300' : 'text-slate-300'
                    }`}
                  >
                    النهارده {formatNumber(done)} من {formatNumber(wird.pagesPerDay)} صفحة
                  </span>
                  <span className="mt-1.5 block h-0.5 rounded-full bg-white/10 overflow-hidden">
                    <span
                      className="block h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-500"
                      style={{ width: `${percent}%` }}
                    />
                  </span>
                  <span className="sr-only">
                    {formatNumber(wirdRead(wird))} من {formatNumber(wirdTotal(wird))} صفحة
                  </span>
                </span>

                <span className="w-8 h-8 flex-shrink-0 rounded-lg border border-white/12 bg-white/5 text-slate-300 flex items-center justify-center group-hover:text-cyan-200 group-hover:border-cyan-400/30 transition-colors">
                  <Pencil className="w-3.5 h-3.5" />
                </span>
              </Link>
            )
          })}

          <Link
            href="/dashboard/spirituality/wird/edit"
            className="sm:col-span-2 flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/15 text-[11px] font-bold text-slate-400 font-cairo hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            ضيف ورد تاني (مثلاً ورد التهجد)
          </Link>
        </div>
      )}
    </div>
  )
}
