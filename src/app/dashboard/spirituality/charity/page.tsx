'use client'

import React, { useMemo, useState } from 'react'
import { Heart, Plus, Trash2 } from 'lucide-react'
import { dateKey, formatDateLong, hijriMonthName, hijriParts, useStoredState } from '@/lib/spiritualityStore'

interface CharityEntry {
  id: string
  date: string
  amount: number
  note: string
}

interface CharityState {
  entries: CharityEntry[]
}

const digits = new Intl.NumberFormat('ar-EG-u-nu-arab')
const n = (value: number) => digits.format(value)

export default function CharityPage() {
  const [state, setState, ready] = useStoredState<CharityState>('charity', { entries: [] })
  const [formOpen, setFormOpen] = useState<boolean | null>(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateKey())
  const today = dateKey()

  const entries = state.entries
  const showForm = formOpen ?? (ready && entries.length === 0)

  const sorted = useMemo(
    () => [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [entries]
  )

  const hijri = hijriParts()
  const monthName = hijriMonthName(hijri.month)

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
    setFormOpen(false)
  }

  const removeEntry = (id: string) => {
    setState((current) => ({ entries: current.entries.filter((entry) => entry.id !== id) }))
  }

  return (
    <div className="ch4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="ch4-head">
        <span className="ch4-eyebrow">
          {hijri.day} {monthName} {hijri.year} هـ
        </span>
        <h1 className="ch4-title">
          <Heart className="w-5 h-5 text-cyan-400" />
          <span>الصدقة</span>
        </h1>
      </header>

      {showForm ? (
        <form className="ch4-form" onSubmit={addEntry}>
          <label className="ch4-flabel" htmlFor="charity-amount">
            المبلغ (ج.م)
          </label>
          <input
            id="charity-amount"
            className="ch4-field ch4-amount"
            type="number"
            min={1}
            step="0.5"
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="٠"
            autoComplete="off"
          />
          <div className="ch4-two">
            <input
              className="ch4-field ch4-small"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              aria-label="التاريخ"
            />
            <input
              className="ch4-field ch4-small"
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="ملاحظة (اختياري)"
              aria-label="ملاحظة"
            />
          </div>
          <button type="submit" className="ch4-btn ch4-full" disabled={!Number(amount)}>
            <Plus className="w-4 h-4" />
            سجّل الصدقة
          </button>
          {entries.length > 0 ? (
            <button type="button" className="ch4-cancel" onClick={() => setFormOpen(false)}>
              إلغاء
            </button>
          ) : null}
        </form>
      ) : (
        <button type="button" className="ch4-btn ch4-full ch4-hero" onClick={() => setFormOpen(true)}>
          <Plus className="w-4 h-4" />
          سجل صدقة
        </button>
      )}

      <div className="ch4-stitle">
        <h2>آخر الصدقات</h2>
        {entries.length > 0 ? <span>{n(entries.length)} صدقة</span> : null}
      </div>

      {sorted.length === 0 ? (
        <p className="ch4-empty">لسه مفيش صدقات مسجلة — أول صدقة تبدأ من فوق</p>
      ) : (
        <div className="ch4-rows">
          {sorted.map((entry) => (
            <div key={entry.id} className="ch4-row">
              <span className="ch4-txt">
                <strong>{n(entry.amount)} ج.م</strong>
                <em>
                  {formatDateLong(new Date(`${entry.date}T00:00:00`))}
                  {entry.note ? ` • ${entry.note}` : ''}
                </em>
              </span>
              <button
                type="button"
                className="ch4-del"
                onClick={() => removeEntry(entry.id)}
                aria-label="حذف الصدقة"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

const CSS = `
.ch4{--line:#22344e;--soft:#a9bcd6;--cyan:#67e8f9;--ink:#f8fafc;
 color:var(--ink);font-family:'Cairo',system-ui,-apple-system,sans-serif}
.ch4 *{box-sizing:border-box}
.ch4 button{font-family:inherit;color:inherit;cursor:pointer}
.ch4-head{margin-bottom:16px}
.ch4-eyebrow{display:block;color:#b0e9fc;font-weight:700;font-size:11.5px;margin-bottom:2px}
.ch4-title{display:flex;align-items:center;gap:8px;margin:0;font-size:28px;font-weight:800;line-height:1.34}
.ch4-btn{display:flex;align-items:center;justify-content:center;gap:7px;height:48px;border-radius:11px;border:1px solid #3f7f9c;background:#0f2c40;color:#a5f3fc;font-size:13px;font-weight:800}
.ch4-btn.ch4-full{width:100%}
.ch4-hero{height:52px;font-size:13.5px;margin-bottom:4px}
.ch4-btn:disabled{opacity:.45}
.ch4-form{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:13px 0 15px;margin-bottom:6px}
.ch4-flabel{display:block;font-size:11px;font-weight:700;color:var(--soft);margin-bottom:6px}
.ch4-field{width:100%;height:48px;border-radius:10px;border:1px solid #2a4565;background:#0d1a2d;padding:0 12px;color:var(--ink);font-family:inherit;font-size:13px;font-weight:700}
.ch4-field:focus{outline:none;border-color:#3f7f9c}
.ch4-field::placeholder{color:#7e93b0;font-weight:700}
.ch4-amount{font-size:15px;font-weight:800}
.ch4-two{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:7px}
.ch4-small{height:44px;font-size:11.5px;font-weight:700;color:#c3d6ec}
.ch4-form .ch4-btn{margin-top:9px}
.ch4-cancel{display:block;margin:8px auto 0;background:none;border:0;font-size:11px;color:#7e93b0;font-weight:700;padding:4px 10px}
.ch4-stitle{display:flex;align-items:center;justify-content:space-between;margin:20px 0 6px}
.ch4-stitle h2{margin:0;font-size:15px;font-weight:800}
.ch4-stitle span{font-size:11.5px;color:var(--cyan);font-weight:800}
.ch4-empty{padding:18px 0 20px;text-align:center;font-size:11.5px;color:#7e93b0;font-weight:700}
.ch4-row{display:flex;align-items:center;gap:10px;min-height:58px;border-bottom:1px solid #1d2b41;padding:6px 0}
.ch4-txt{flex:1;min-width:0}
.ch4-txt strong{display:block;font-size:14px;font-weight:800}
.ch4-txt em{display:block;font-style:normal;font-size:10.5px;color:#93a7c2;margin-top:2px;font-weight:600}
.ch4-del{width:32px;height:32px;flex:none;display:grid;place-items:center;border-radius:9px;border:1px solid #2a4565;background:#0d1a2d;color:#93a7c2}
.ch4-del:hover{color:#fda4af;border-color:#7f1d3a}
`
