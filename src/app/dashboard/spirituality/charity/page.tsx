'use client'

import React, { useMemo, useState } from 'react'
import { Heart, Plus, Trash2 } from 'lucide-react'
import { dateKey, formatDateLong, formatNumber, useStoredState } from '@/lib/spiritualityStore'

interface CharityEntry {
  id: string
  date: string
  amount: number
  note: string
}

interface CharityState {
  entries: CharityEntry[]
}

export default function CharityPage() {
  const [state, setState] = useStoredState<CharityState>('charity', { entries: [] })
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateKey())
  const today = dateKey()

  const totals = useMemo(() => {
    const monthPrefix = today.slice(0, 7)
    let day = 0
    let month = 0
    let all = 0
    state.entries.forEach((entry) => {
      const value = Number(entry.amount) || 0
      all += value
      if (entry.date === today) day += value
      if (entry.date.slice(0, 7) === monthPrefix) month += value
    })
    return { day, month, all }
  }, [state.entries, today])

  const addEntry = (event: React.FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0) return
    const entry: CharityEntry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: date || today,
      amount: value,
      note: note.trim(),
    }
    setState((current) => ({ entries: [entry, ...current.entries] }))
    setAmount('')
    setNote('')
  }

  const removeEntry = (id: string) => {
    setState((current) => ({ entries: current.entries.filter((entry) => entry.id !== id) }))
  }

  const sorted = useMemo(
    () => [...state.entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [state.entries]
  )

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <Heart className="w-6 h-6 text-cyan-400" />
          <span>الصدقة</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
          سجّل صدقاتك اليومية والشهرية وتابع إجمالي الشهر
        </p>
      </div>

      {/* Totals */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl divide-y divide-white/10">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-bold text-slate-300 font-cairo">صدقة النهارده</span>
          <span className="text-sm font-black text-cyan-300 font-cairo">{formatNumber(totals.day)} ج.م</span>
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-bold text-slate-300 font-cairo">إجمالي الشهر</span>
          <span className="text-sm font-black text-white font-cairo">{formatNumber(totals.month)} ج.م</span>
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-xs font-bold text-slate-300 font-cairo">الإجمالي كله</span>
          <span className="text-sm font-black text-emerald-300 font-cairo">{formatNumber(totals.all)} ج.م</span>
        </div>
      </div>

      {/* Add form */}
      <form onSubmit={addEntry} className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-4 space-y-2">
        <p className="text-xs font-bold text-slate-300 font-cairo">أضف صدقة</p>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[10px] text-slate-500 mb-1 font-cairo" htmlFor="charity-amount">
              المبلغ (ج.م)
            </label>
            <input
              id="charity-amount"
              type="number"
              min={1}
              step="0.5"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="0"
              className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-400/60"
            />
          </div>
          <div>
            <label className="block text-[10px] text-slate-500 mb-1 font-cairo" htmlFor="charity-date">
              التاريخ
            </label>
            <input
              id="charity-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-400/60"
            />
          </div>
        </div>
        <input
          type="text"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="ملاحظة (اختياري) — مثلاً: صدقة على نية الشفاء"
          className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-cyan-400/60 font-cairo"
        />
        <button
          type="submit"
          disabled={!Number(amount)}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors font-cairo"
        >
          <Plus className="w-4 h-4" />
          سجّل الصدقة
        </button>
      </form>

      {/* Entries */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10">
          <p className="text-xs font-bold text-slate-300 font-cairo">آخر الصدقات</p>
          <span className="text-[11px] text-slate-500 font-cairo">
            {formatNumber(state.entries.length)} صدقة
          </span>
        </div>
        {sorted.length === 0 ? (
          <p className="px-4 py-8 text-center text-[11px] text-slate-500 font-cairo">
            مفيش صدقات مسجلة — ابدأ بأول واحدة
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {sorted.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white font-cairo">{formatNumber(entry.amount)} ج.م</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 font-cairo">
                    {formatDateLong(new Date(`${entry.date}T00:00:00`))}
                    {entry.note ? ` • ${entry.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeEntry(entry.id)}
                  aria-label="حذف الصدقة"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
