'use client'

import React, { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Bell, Check, ChevronLeft, Minus, Plus } from 'lucide-react'
import { dateKey, formatNumber } from '@/lib/spiritualityStore'
import { QURAN_PAGES_TOTAL } from '@/lib/quran'
import {
  clamp,
  formatTime,
  makeWird,
  todayPages,
  useWirds,
  wirdDaysLeft,
  wirdKhatmaDate,
  wirdPercent,
  wirdRead,
  wirdTotal,
  type Wird,
} from '@/lib/wirdsStore'

// ترتيب الأسبوع زي باقي الموقع: السبت الأول
const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5]
const DAY_LETTERS: Record<number, string> = {
  0: 'ح',
  1: 'ن',
  2: 'ث',
  3: 'ر',
  4: 'خ',
  5: 'ج',
  6: 'س',
}
const DAY_NAMES: Record<number, string> = {
  0: 'الأحد',
  1: 'الاثنين',
  2: 'الثلاثاء',
  3: 'الأربعاء',
  4: 'الخميس',
  5: 'الجمعة',
  6: 'السبت',
}

function WirdEditor() {
  const router = useRouter()
  const params = useSearchParams()
  const id = params.get('wird')
  const { state, ready, upsert, remove, logPages } = useWirds()

  const [draft, setDraft] = useState<Wird | null>(null)
  const [goalMode, setGoalMode] = useState<'full' | 'custom'>('full')
  const [note, setNote] = useState('')
  const started = useRef(false)

  useEffect(() => {
    if (!ready || started.current) return
    started.current = true
    const existing = id ? state.items.find((item) => item.id === id) : undefined
    if (existing) {
      setDraft({ ...existing, days: [...existing.days], log: { ...existing.log } })
      setGoalMode(existing.fromPage === 1 && existing.toPage === QURAN_PAGES_TOTAL ? 'full' : 'custom')
    } else {
      setDraft(makeWird())
    }
  }, [ready, id, state.items])

  const isNew = !draft || !state.items.some((item) => item.id === draft.id)
  const total = draft ? wirdTotal(draft) : 0
  const read = draft ? wirdRead(draft) : 0
  const percent = draft ? wirdPercent(draft) : 0
  const today = draft ? todayPages(draft) : 0
  const daysLeft = draft ? wirdDaysLeft(draft) : 0
  const khatma = draft ? wirdKhatmaDate(draft) : ''

  const patch = (changes: Partial<Wird>) => {
    setDraft((current) => {
      if (!current) return current
      const next = { ...current, ...changes }
      const fromPage = clamp(Number(next.fromPage) || 1, 1, QURAN_PAGES_TOTAL)
      const toPage = clamp(Number(next.toPage) || fromPage, fromPage, QURAN_PAGES_TOTAL)
      const span = toPage - fromPage + 1
      return {
        ...next,
        fromPage,
        toPage,
        pagesPerDay: clamp(Number(next.pagesPerDay) || 1, 1, span),
      }
    })
  }

  const chooseGoal = (mode: 'full' | 'custom') => {
    setGoalMode(mode)
    if (mode === 'full') patch({ fromPage: 1, toPage: QURAN_PAGES_TOTAL })
  }

  const toggleDay = (index: number) => {
    if (!draft) return
    const days = draft.days.map((value, position) => (position === index ? !value : value))
    patch({ days })
  }

  const toggleReminder = async () => {
    if (!draft) return
    if (!draft.reminderOn && typeof window !== 'undefined' && 'Notification' in window) {
      const permission = await Notification.requestPermission()
      if (permission === 'denied') {
        setNote('المتصفح رافض الإشعارات، اسمح بيها من إعدادات الموقع عشان التذكير يشتغل.')
        return
      }
    }
    setNote('')
    patch({ reminderOn: !draft.reminderOn })
  }

  const logToday = (pages: number) => {
    if (!draft || isNew) return
    const key = dateKey()
    setDraft((current) => {
      if (!current) return current
      const next = Math.max(0, (current.log[key] ?? 0) + pages)
      const log = { ...current.log }
      if (next === 0) delete log[key]
      else log[key] = next
      return { ...current, log }
    })
    logPages(draft.id, pages)
  }

  const save = () => {
    if (!draft) return
    upsert({ ...draft, name: draft.name.trim() || 'ورد جديد' })
    router.push('/dashboard/spirituality/wird')
  }

  const handleDelete = () => {
    if (!draft || isNew) return
    if (typeof window !== 'undefined' && !window.confirm('تحذف الورد ده؟ التقدم اللي فيه هيتمسح.')) return
    remove(draft.id)
    router.push('/dashboard/spirituality/wird')
  }

  if (!draft) {
    return (
      <div className="max-w-3xl mx-auto space-y-3">
        <div className="h-8 w-40 rounded-lg bg-slate-900/50 animate-pulse" />
        <div className="h-40 rounded-2xl border border-white/10 bg-slate-900/30 animate-pulse" />
      </div>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-in fade-in duration-300 pb-28">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/spirituality/wird"
          className="inline-flex items-center gap-1 text-[11px] font-cairo text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          وردي
        </Link>
        {!isNew && (
          <button
            type="button"
            onClick={handleDelete}
            className="text-[11px] font-bold font-cairo text-rose-300/80 hover:text-rose-200 transition-colors"
          >
            حذف الورد
          </button>
        )}
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-black text-white font-cairo">
          {isNew ? 'ورد جديد' : 'تعديل الورد'}
        </h1>
        <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-cairo">
          إنت اللي تحدد الصفحات والوقت والأيام
        </p>
      </div>

      {!isNew && (
        <div className="border-b border-white/10 pb-3">
          <div className="flex items-baseline justify-between gap-3 font-cairo">
            <p className="text-[11px] text-slate-400">
              خلّصت <span className="font-bold text-white">{formatNumber(read)}</span> من{' '}
              {formatNumber(total)} صفحة
            </p>
            <p className="text-[12px] font-black text-cyan-300">{percent.toFixed(1)}%</p>
          </div>
          <div className="mt-2 h-0.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-l from-cyan-400 to-emerald-500"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      )}

      {!isNew && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold text-slate-300 font-cairo">ورد النهارده</p>
            <span
              className={`text-[11px] font-bold font-cairo ${
                today >= draft.pagesPerDay ? 'text-emerald-300' : 'text-cyan-300'
              }`}
            >
              {formatNumber(today)} / {formatNumber(draft.pagesPerDay)} صفحة
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="button"
              onClick={() => logToday(1)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors font-cairo"
            >
              <Plus className="w-3.5 h-3.5" />
              صفحة
            </button>
            <button
              type="button"
              onClick={() => logToday(-1)}
              disabled={today === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2 text-xs font-bold text-slate-200 hover:border-rose-400/40 hover:text-rose-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
            >
              <Minus className="w-3.5 h-3.5" />
              صفحة
            </button>
            <button
              type="button"
              onClick={() => logToday(draft.pagesPerDay - today)}
              disabled={today >= draft.pagesPerDay}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-cairo"
            >
              <Check className="w-4 h-4" />
              خلّصت ورد النهارده
            </button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4 space-y-4">
        <div>
          <label className="block text-[10px] font-bold tracking-wider text-slate-400 font-cairo mb-1.5">
            اسم الورد
          </label>
          <input
            value={draft.name}
            onChange={(event) => patch({ name: event.target.value })}
            placeholder="ورد الفجر"
            className="w-full rounded-xl border border-white/10 bg-slate-950/60 px-3 py-2.5 text-sm font-bold text-white font-cairo outline-none focus:border-cyan-400/40"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 font-cairo">الهدف</span>
            <span className="text-[10px] text-slate-500 font-cairo">
              {formatNumber(total)} صفحة
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => chooseGoal('full')}
              className={`rounded-xl border py-2.5 text-[11px] font-bold font-cairo transition-colors ${
                goalMode === 'full'
                  ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-cyan-400/30'
              }`}
            >
              ختمة كاملة
            </button>
            <button
              type="button"
              onClick={() => chooseGoal('custom')}
              className={`rounded-xl border py-2.5 text-[11px] font-bold font-cairo transition-colors ${
                goalMode === 'custom'
                  ? 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-white/10 bg-slate-950/50 text-slate-300 hover:border-cyan-400/30'
              }`}
            >
              نطاق مخصص
            </button>
          </div>
        </div>

        {goalMode === 'custom' && (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-white/10 bg-slate-950/45 px-3 py-2">
            <label className="block text-[9px] text-slate-400 font-cairo">من صفحة</label>
            <input
              type="number"
              min={1}
              max={QURAN_PAGES_TOTAL}
              value={draft.fromPage}
              onChange={(event) => patch({ fromPage: Number(event.target.value) })}
              className="mt-1 w-full bg-transparent text-base font-black text-white font-cairo outline-none"
            />
          </div>
          <div className="rounded-xl border border-white/10 bg-slate-950/45 px-3 py-2">
            <label className="block text-[9px] text-slate-400 font-cairo">لصفحة</label>
            <input
              type="number"
              min={1}
              max={QURAN_PAGES_TOTAL}
              value={draft.toPage}
              onChange={(event) => patch({ toPage: Number(event.target.value) })}
              className="mt-1 w-full bg-transparent text-base font-black text-white font-cairo outline-none"
            />
          </div>
        </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 font-cairo">
              صفحات في اليوم
            </span>
            <span className="text-[10px] text-slate-500 font-cairo">
              الختمة {khatma}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => patch({ pagesPerDay: draft.pagesPerDay + 1 })}
              className="w-10 h-10 rounded-xl border border-cyan-400/35 bg-cyan-500/10 text-cyan-200 flex items-center justify-center hover:bg-cyan-500/20 transition-colors"
              aria-label="زيادة صفحة"
            >
              <Plus className="w-4 h-4" />
            </button>
            <div className="flex-1 text-center">
              <span className="block text-4xl font-light text-white font-cairo leading-none">
                {formatNumber(draft.pagesPerDay)}
              </span>
              <span className="block mt-1 text-[9px] text-slate-400 font-cairo">
                صفحة في اليوم · باقي {formatNumber(daysLeft)} يوم
              </span>
            </div>
            <button
              type="button"
              onClick={() => patch({ pagesPerDay: draft.pagesPerDay - 1 })}
              className="w-10 h-10 rounded-xl border border-white/12 bg-white/5 text-slate-300 flex items-center justify-center hover:bg-white/10 transition-colors"
              aria-label="تقليل صفحة"
            >
              <Minus className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2.5">
            <span className="w-8 h-8 rounded-lg border border-cyan-500/25 bg-cyan-500/10 text-cyan-300 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[11px] font-bold text-white font-cairo">تذكير يومي</span>
              <span className="block text-[9px] text-slate-400 font-cairo">
                {draft.reminderOn ? `الساعة ${formatTime(draft.reminderTime)}` : 'مقفول'}
              </span>
            </span>
            <input
              type="time"
              value={draft.reminderTime}
              onChange={(event) => patch({ reminderTime: event.target.value })}
              className="[color-scheme:dark] rounded-lg border border-white/12 bg-slate-950/60 px-2 py-1 text-[12px] font-bold text-white font-cairo outline-none focus:border-cyan-400/40"
            />
            <button
              type="button"
              onClick={toggleReminder}
              aria-pressed={draft.reminderOn}
              className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${
                draft.reminderOn ? 'bg-gradient-to-l from-cyan-500 to-emerald-500' : 'bg-white/10'
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
                  draft.reminderOn ? 'left-0.5' : 'right-0.5'
                }`}
              />
            </button>
          </div>
          {note && <p className="mt-1.5 text-[10px] text-amber-300 font-cairo">{note}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold tracking-wider text-slate-400 font-cairo">الأيام</span>
            <span className="text-[10px] text-slate-500 font-cairo">
              {formatNumber(draft.days.filter(Boolean).length)} أيام
            </span>
          </div>
          <div className="flex gap-1.5">
            {DAY_ORDER.map((index) => (
              <button
                key={index}
                type="button"
                onClick={() => toggleDay(index)}
                aria-pressed={draft.days[index]}
                title={DAY_NAMES[index]}
                className={`flex-1 h-8 rounded-lg border text-[11px] font-bold font-cairo transition-colors ${
                  draft.days[index]
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                    : 'border-white/10 bg-slate-950/50 text-slate-400 hover:border-white/20'
                }`}
              >
                {DAY_LETTERS[index]}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#020617] via-[#020617]/95 to-transparent px-4 pb-4 pt-3">
        <div className="max-w-3xl mx-auto flex items-center gap-2">
          <button
            type="button"
            onClick={save}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/35 bg-gradient-to-b from-cyan-500/20 to-emerald-500/10 px-4 py-3 text-[12px] font-bold text-cyan-50 font-cairo hover:from-cyan-500/30 transition-colors"
          >
            <Check className="w-4 h-4" />
            احفظ الورد
          </button>
          <Link
            href="/dashboard/spirituality/wird"
            className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-[12px] font-bold text-slate-300 font-cairo hover:bg-white/10 transition-colors"
          >
            إلغاء
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function WirdEditPage() {
  return (
    <Suspense fallback={<div className="max-w-3xl mx-auto h-40 rounded-2xl border border-white/10 bg-slate-900/30 animate-pulse" />}>
      <WirdEditor />
    </Suspense>
  )
}
