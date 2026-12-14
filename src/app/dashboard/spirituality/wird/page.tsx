'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Minus,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Sunrise,
  Trash2,
} from 'lucide-react'
import { formatNumber } from '@/lib/spiritualityStore'
import { QURAN_PAGES_TOTAL } from '@/lib/quran'
import {
  clamp,
  todayPages,
  useWirdReminders,
  useWirds,
  wirdDaysLabel,
  wirdPercent,
  wirdRead,
  wirdTotal,
  type Wird,
} from '@/lib/wirdsStore'

const ROW_ICONS = [Sunrise, Moon, Sun]

export default function MyWirdsPage() {
  const { state, ready, upsert, logPages, remove } = useWirds()
  useWirdReminders(state.items)

  const [pendingDelete, setPendingDelete] = useState<Wird | null>(null)

  // undefined = المستخدم لسه ما اختارش (بنفتح الورد النشط)، null = قفل كل الكروت
  const [overrideId, setOverrideId] = useState<string | null | undefined>(undefined)
  const [modes, setModes] = useState<Record<string, 'full' | 'custom'>>({})

  const currentId =
    overrideId === undefined ? state.activeId ?? state.items[0]?.id ?? null : overrideId

  const patch = (wird: Wird, changes: Partial<Wird>) => {
    const next = { ...wird, ...changes }
    const fromPage = clamp(Number(next.fromPage) || 1, 1, QURAN_PAGES_TOTAL)
    const toPage = clamp(Number(next.toPage) || fromPage, fromPage, QURAN_PAGES_TOTAL)
    const span = toPage - fromPage + 1
    upsert({
      ...next,
      fromPage,
      toPage,
      pagesPerDay: clamp(Number(next.pagesPerDay) || 1, 1, span),
    })
  }

  const setMode = (id: string, mode: 'full' | 'custom') => {
    setModes((current) => ({ ...current, [id]: mode }))
  }

  return (
    <div className="space-y-3 animate-in fade-in duration-300 pb-16 max-w-4xl mx-auto">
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
        <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-cairo">
          كل التحكم جوه الصفحة، من غير ما تنقل
        </p>
      </div>

      {!ready ? (
        <div className="h-24 rounded-2xl border border-white/10 bg-slate-900/30 animate-pulse" />
      ) : state.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-5 py-10 text-center">
          <p className="text-sm font-bold text-white font-cairo">لسه مفيش ورد</p>
          <p className="mt-1 text-[11px] text-slate-400 font-cairo">
            اعمل وردك الأول وحدد الصفحات والهدف
          </p>
          <Link
            href="/dashboard/spirituality/wird/edit"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/20 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            ورد جديد
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {state.items.map((wird, index) => {
            const Icon = ROW_ICONS[index % ROW_ICONS.length]
            const done = todayPages(wird)
            const finished = done >= wird.pagesPerDay
            const todayPercent = Math.min(100, (done / Math.max(1, wird.pagesPerDay)) * 100)
            const mode =
              modes[wird.id] ??
              (wird.fromPage === 1 && wird.toPage === QURAN_PAGES_TOTAL ? 'full' : 'custom')
            const open = currentId === wird.id

            if (!open) {
              return (
                <div
                  key={wird.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-3"
                >
                  <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-white/10 bg-slate-950/50 text-cyan-300 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <button
                    type="button"
                    onClick={() => setOverrideId(wird.id)}
                    className="min-w-0 flex-1 text-start"
                  >
                    <span className="block text-[13px] font-bold text-white font-cairo truncate">
                      {wird.name}
                    </span>
                    <span className="block text-[10px] text-slate-400 font-cairo mt-0.5">
                      {formatNumber(wird.pagesPerDay)} صفحات في اليوم · من{' '}
                      {formatNumber(wird.fromPage)} لـ {formatNumber(wird.toPage)}
                    </span>
                  </button>
                  <span className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setPendingDelete(wird)}
                      aria-label={`حذف ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      href={`/dashboard/spirituality/wird/edit?wird=${wird.id}`}
                      aria-label={`تعديل ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setOverrideId(wird.id)}
                      aria-label={`افتح ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </span>
                </div>
              )
            }

            return (
              <div
                key={wird.id}
                className="rounded-2xl border border-cyan-400/30 bg-gradient-to-b from-cyan-500/10 to-slate-900/40 backdrop-blur-xl p-4"
              >
                <div className="flex items-start gap-3">
                  <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold text-white font-cairo truncate">
                      {wird.name}
                    </p>
                    <p className="text-[10px] text-slate-400 font-cairo mt-0.5">
                      من صفحة {formatNumber(wird.fromPage)} لصفحة {formatNumber(wird.toPage)} ·{' '}
                      {wirdDaysLabel(wird)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => setOverrideId(null)}
                      aria-label={`اقفل ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-cyan-400/30 bg-cyan-500/15 text-cyan-200 flex items-center justify-center hover:bg-cyan-500/25 transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(wird)}
                      aria-label={`حذف ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <Link
                      href={`/dashboard/spirituality/wird/edit?wird=${wird.id}`}
                      aria-label={`تعديل ${wird.name}`}
                      className="w-8 h-8 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>

                <div className="mt-3 border-t border-white/10 pt-3 space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => patch(wird, { pagesPerDay: wird.pagesPerDay + 1 })}
                      aria-label="زيادة صفحة"
                      className="w-11 h-11 rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-200 flex items-center justify-center hover:bg-cyan-500/20 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <div className="flex-1 text-center">
                      <span className="block text-4xl font-light text-white font-cairo leading-none">
                        {formatNumber(wird.pagesPerDay)}
                      </span>
                      <span className="block mt-1 text-[9px] text-slate-400 font-cairo">
                        صفحة في اليوم
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => patch(wird, { pagesPerDay: wird.pagesPerDay - 1 })}
                      aria-label="تقليل صفحة"
                      className="w-11 h-11 rounded-xl border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center hover:bg-white/10 transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <p className="text-[10px] font-bold tracking-wider text-slate-400 font-cairo mb-1.5">
                      الهدف
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMode(wird.id, 'full')
                          patch(wird, { fromPage: 1, toPage: QURAN_PAGES_TOTAL })
                        }}
                        className={`rounded-xl border py-2.5 text-[11px] font-bold font-cairo transition-colors ${
                          mode === 'full'
                            ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                            : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-cyan-400/30'
                        }`}
                      >
                        ختمة كاملة
                      </button>
                      <button
                        type="button"
                        onClick={() => setMode(wird.id, 'custom')}
                        className={`rounded-xl border py-2.5 text-[11px] font-bold font-cairo transition-colors ${
                          mode === 'custom'
                            ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                            : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-cyan-400/30'
                        }`}
                      >
                        نطاق مخصص
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl border border-white/10 bg-slate-950/45 px-3 py-2">
                      <label className="block text-[9px] text-slate-400 font-cairo">من صفحة</label>
                      <input
                        type="number"
                        min={1}
                        max={QURAN_PAGES_TOTAL}
                        value={wird.fromPage}
                        onChange={(event) => {
                          setMode(wird.id, 'custom')
                          patch(wird, { fromPage: Number(event.target.value) })
                        }}
                        className="mt-1 w-full bg-transparent text-base font-black text-white font-cairo outline-none"
                      />
                    </div>
                    <div className="rounded-xl border border-white/10 bg-slate-950/45 px-3 py-2">
                      <label className="block text-[9px] text-slate-400 font-cairo">لصفحة</label>
                      <input
                        type="number"
                        min={1}
                        max={QURAN_PAGES_TOTAL}
                        value={wird.toPage}
                        onChange={(event) => {
                          setMode(wird.id, 'custom')
                          patch(wird, { toPage: Number(event.target.value) })
                        }}
                        className="mt-1 w-full bg-transparent text-base font-black text-white font-cairo outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <p className="text-[11px] font-cairo text-slate-400 whitespace-nowrap">
                      النهارده <span className="font-bold text-white">{formatNumber(done)}</span> من{' '}
                      <span className="font-bold text-white">{formatNumber(wird.pagesPerDay)}</span>
                    </p>
                    <span className="flex-1 h-0.5 rounded-full bg-white/10 overflow-hidden">
                      <span
                        className="block h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-500"
                        style={{ width: `${todayPercent}%` }}
                      />
                    </span>
                    <button
                      type="button"
                      onClick={() => logPages(wird.id, 1)}
                      className="rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-1.5 text-[10px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
                    >
                      + صفحة
                    </button>
                    <button
                      type="button"
                      onClick={() => logPages(wird.id, wird.pagesPerDay - done)}
                      disabled={finished}
                      className={`rounded-xl border px-2.5 py-1.5 text-[10px] font-bold font-cairo transition-colors whitespace-nowrap ${
                        finished
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                          : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        خلّصت
                      </span>
                    </button>
                  </div>
                  <span className="sr-only">
                    {formatNumber(wirdRead(wird))} من {formatNumber(wirdTotal(wird))} صفحة ·{' '}
                    {wirdPercent(wird).toFixed(1)}%
                  </span>
                </div>
              </div>
            )
          })}

          <Link
            href="/dashboard/spirituality/wird/edit"
            className="flex h-11 items-center justify-center gap-1.5 rounded-2xl border border-dashed border-white/15 text-[11px] font-bold text-slate-400 font-cairo hover:text-cyan-200 hover:border-cyan-400/30 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            ضيف ورد تاني
          </Link>
        </div>
      )}

      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          onClick={() => setPendingDelete(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-wird-title"
            className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900 p-5 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="delete-wird-title" className="text-base font-bold text-white font-cairo">
              متأكد؟
            </h2>
            <p className="mt-2 text-sm text-slate-400 font-cairo">
              هيتحذف «{pendingDelete.name}» وسجل تقدمه.
            </p>
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="flex-1 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-bold text-slate-300 font-cairo hover:bg-white/10 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  remove(pendingDelete.id)
                  setPendingDelete(null)
                  setOverrideId(undefined)
                }}
                className="flex-1 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2.5 text-sm font-bold text-cyan-200 font-cairo hover:bg-cyan-500/25 transition-colors"
              >
                حذف الورد
              </button>
            </div>
          </div>
        </div>
      )}

      <Link
        href="/dashboard/spirituality/wird/templates"
        className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-3 hover:border-indigo-400/30 transition-colors"
      >
        <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300 flex items-center justify-center">
          <Sparkles className="w-4 h-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-bold text-white font-cairo">قوالب جاهزة</span>
          <span className="block text-[10px] text-slate-400 font-cairo mt-0.5">
            ختمة 30 يوم · 60 يوم · جزء كل أسبوع
          </span>
        </span>
        <span className="w-8 h-8 flex-shrink-0 rounded-lg border border-white/10 bg-white/5 text-slate-300 flex items-center justify-center">
          <ChevronLeft className="w-3.5 h-3.5" />
        </span>
      </Link>
    </div>
  )
}
