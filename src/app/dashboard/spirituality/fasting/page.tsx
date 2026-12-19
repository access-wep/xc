'use client'

import React, { useEffect, useMemo } from 'react'
import { Minus, Plus, Sun } from 'lucide-react'
import {
  addDays,
  dateKey,
  formatDateLong,
  hijriMonthName,
  hijriParts,
  useStoredState,
  WEEKDAYS_SHORT,
} from '@/lib/spiritualityStore'
import { useTr } from '@/contexts/LanguageContext'

type FastMark = 'done' | 'planned'

const RAWATIB = [
  { id: 'beforeDhuhr', label: '٤ قبل الظهر', rakaat: 4 },
  { id: 'afterDhuhr', label: '٢ بعد الظهر', rakaat: 2 },
  { id: 'afterMaghrib', label: '٢ بعد المغرب', rakaat: 2 },
  { id: 'afterIsha', label: '٢ بعد العشاء', rakaat: 2 },
  { id: 'beforeFajr', label: '٢ قبل الفجر', rakaat: 2 },
] as const

const RAWATIB_TOTAL = RAWATIB.reduce((sum, item) => sum + item.rakaat, 0)

const EXTRA = [
  { id: 'qiyam', label: 'قيام الليل', hint: 'ركعتين أو أكتر' },
  { id: 'witr', label: 'الوتر', hint: 'ختام صلاة الليل' },
] as const

interface FastingState {
  fasts: Record<string, FastMark>
  qada: number
  qadaTarget: number
  sunan: Record<string, Record<string, boolean>>
}

const EMPTY: FastingState = { fasts: {}, qada: 0, qadaTarget: 30, sunan: {} }

const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const n = (value: number) => digits.format(value)

export default function FastingPage() {
  const tr = useTr()
  const [state, setState, ready] = useStoredState<FastingState>('fasting', EMPTY)
  const today = dateKey()
  const todaySunan = state.sunan[today] ?? {}
  const todayMark = state.fasts[today]

  // ترحيل قديم: «السنن الرواتب» كانت مفتاح واحد، بقت خمس شرائح (١٢ ركعة)
  useEffect(() => {
    if (!ready) return
    setState((current) => {
      let changed = false
      const sunan = { ...current.sunan }
      Object.keys(sunan).forEach((key) => {
        const day = sunan[key]
        if (!day || !day.rawatib) return
        const next = { ...day }
        delete next.rawatib
        RAWATIB.forEach((item) => {
          next[item.id] = true
        })
        sunan[key] = next
        changed = true
      })
      return changed ? { ...current, sunan } : current
    })
  }, [ready, setState])

  const rakaatDone = RAWATIB.filter((item) => todaySunan[item.id]).reduce((sum, item) => sum + item.rakaat, 0)

  const whiteDays = useMemo(() => {
    const now = new Date()
    const hijri = hijriParts(now)
    const result: { key: string; day: number }[] = []
    for (let offset = -20; offset <= 40; offset += 1) {
      const date = addDays(now, offset)
      const parts = hijriParts(date)
      if (parts.month === hijri.month && parts.year === hijri.year && parts.day >= 13 && parts.day <= 15) {
        result.push({ key: dateKey(date), day: parts.day })
      }
    }
    return result
  }, [])

  const week = useMemo(() => {
    const now = new Date()
    const offsetFromSaturday = (now.getDay() + 1) % 7
    const start = addDays(now, -offsetFromSaturday)
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(start, index)
      const key = dateKey(date)
      const log = state.sunan[key] ?? {}
      const groups =
        (RAWATIB.every((item) => log[item.id]) ? 1 : 0) + (log.qiyam ? 1 : 0) + (log.witr ? 1 : 0)
      return {
        key,
        label: tr(WEEKDAYS_SHORT[date.getDay()]),
        mark: state.fasts[key],
        sunan: groups,
        isToday: key === today,
      }
    })
  }, [state.fasts, state.sunan, today])

  const hijri = hijriParts()
  const monthName = hijriMonthName(hijri.month)
  const fastsDone = Object.values(state.fasts).filter((mark) => mark === 'done').length
  const weekDone = week.filter((day) => day.mark === 'done').length
  const extraDone = EXTRA.filter((item) => todaySunan[item.id]).length

  const setFast = (key: string, mark?: FastMark) => {
    setState((current) => {
      const fasts = { ...current.fasts }
      if (!mark) delete fasts[key]
      else fasts[key] = mark
      return { ...current, fasts }
    })
  }

  const cycleFast = (key: string) => {
    setState((current) => {
      const fasts = { ...current.fasts }
      const mark = current.fasts[key]
      if (!mark) fasts[key] = 'planned'
      else if (mark === 'planned') fasts[key] = 'done'
      else delete fasts[key]
      return { ...current, fasts }
    })
  }

  const toggleSunan = (id: string) => {
    setState((current) => {
      const day = { ...(current.sunan[today] ?? {}) }
      if (day[id]) delete day[id]
      else day[id] = true
      return { ...current, sunan: { ...current.sunan, [today]: day } }
    })
  }

  const setQada = (delta: number) => {
    setState((current) => ({
      ...current,
      qada: Math.max(0, Math.min(999, current.qada + delta)),
    }))
  }

  const fastLabel = (mark?: FastMark) => (mark === 'done' ? tr('صمت') : mark === 'planned' ? tr('ناوي') : tr('لسه'))
  const daysLabel = (count: number) => (count === 1 ? tr('يوم') : tr('أيام'))

  return (
    <div className="pf4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="pf4-head">
        <span className="pf4-eyebrow">
          {hijri.day} {monthName} {hijri.year} {tr('هـ')}
        </span>
        <h1 className="pf4-title">
          <Sun className="w-5 h-5 text-cyan-400" />
          <span>{tr('الصيام والسنن')}</span>
        </h1>
      </header>

      <section className="pf4-today">
        <div className="pf4-line">
          <span className="pf4-cap">{tr('صيام النهارده')}</span>
          <span className="pf4-tag">{fastLabel(todayMark)}</span>
        </div>
        <div className="pf4-seg">
          <button
            type="button"
            onClick={() => setFast(today, 'done')}
            className={todayMark === 'done' ? 'on' : ''}
            aria-pressed={todayMark === 'done'}
          >
{tr('صمت')}
</button>
          <button
            type="button"
            onClick={() => setFast(today, 'planned')}
            className={todayMark === 'planned' ? 'on' : ''}
            aria-pressed={todayMark === 'planned'}
          >
{tr('ناوي أصوم')}
</button>
          <button
            type="button"
            onClick={() => setFast(today, undefined)}
            className={!todayMark ? 'on' : ''}
            aria-pressed={!todayMark}
          >
{tr('لسه')}
</button>
        </div>
      </section>

      <section className="pf4-sunan">
        <div className="pf4-line">
          <span className="pf4-cap">{tr('السنن الرواتب')}</span>
          <span className="pf4-val">
            {n(rakaatDone)} {tr('من')} {n(RAWATIB_TOTAL)} {tr('ركعة')}
          </span>
        </div>
        <div className="pf4-chips">
          {RAWATIB.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleSunan(item.id)}
              className={todaySunan[item.id] ? 'on' : ''}
              aria-pressed={Boolean(todaySunan[item.id])}
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      <details className="pf4-det">
        <summary>
          <span>{tr('أسبوع الصيام')}</span>
          <b>
            {n(weekDone)} {daysLabel(weekDone)}
          </b>
        </summary>
        <div className="pf4-week">
          {week.map((day) => (
            <button
              key={day.key}
              type="button"
              onClick={() => cycleFast(day.key)}
              className={`pf4-wd ${day.mark ?? 'none'} ${day.isToday ? 'today' : ''}`}
              aria-label={`${day.label} — ${fastLabel(day.mark)}`}
            >
              <span>{day.label}</span>
              <i className="pf4-fast" />
              <div className="pf4-dots">
                {[0, 1, 2].map((index) => (
                  <b key={index} className={index < day.sunan ? 'on' : ''} />
                ))}
              </div>
            </button>
          ))}
        </div>
        <p className="pf4-hint">
          {tr('إجمالي أيام الصيام المسجلة')} {n(fastsDone)} {daysLabel(fastsDone)}
        </p>
      </details>

      <details className="pf4-det">
        <summary>
          <span>{tr('قيام الليل والوتر')}</span>
          <b>{extraDone === EXTRA.length ? tr('خلصت') : `${n(extraDone)} ${tr('من')} ${n(EXTRA.length)}`}</b>
        </summary>
        <div className="pf4-rows">
          {EXTRA.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleSunan(item.id)}
              className={`pf4-srow ${todaySunan[item.id] ? 'on' : ''}`}
              aria-pressed={Boolean(todaySunan[item.id])}
            >
              <span className="pf4-box" />
              <span className="pf4-txt">
                <strong>{item.label}</strong>
                <em>{item.hint}</em>
              </span>
            </button>
          ))}
        </div>
      </details>

      <details className="pf4-det">
        <summary>
          <span>{tr('قضاء الصيام')}</span>
          <b>
            {n(state.qada)} {tr('من')} {n(state.qadaTarget)}
          </b>
        </summary>
        <section className="pf4-qada">
          <span className="pf4-bar">
            <i style={{ width: `${Math.min(100, (state.qada / Math.max(1, state.qadaTarget)) * 100)}%` }} />
          </span>
          <div className="pf4-qline">
            <button type="button" className="pf4-rnd accent" onClick={() => setQada(1)} aria-label={tr('زيد يوم قضاء')}>
              <Plus className="w-4 h-4" />
            </button>
            <p>
              {tr('فاضل')} {n(Math.max(0, state.qadaTarget - state.qada))}{' '}
              {daysLabel(Math.max(0, state.qadaTarget - state.qada))}
            </p>
            <button type="button" className="pf4-rnd" onClick={() => setQada(-1)} aria-label={tr('قلل يوم قضاء')}>
              <Minus className="w-4 h-4" />
            </button>
          </div>
          {state.qada > 0 ? (
            <button
              type="button"
              className="pf4-reset"
              onClick={() => setState((current) => ({ ...current, qada: 0 }))}
            >
{tr('صفّر')}
</button>
          ) : null}
        </section>
      </details>

      <details className="pf4-det">
        <summary>
          <span>{tr('الأيام البيض')}</span>
          <b>{whiteDays.length ? whiteDays.map((item) => n(item.day)).join(' · ') : '—'}</b>
        </summary>
        <div className="pf4-whites">
          {whiteDays.length === 0 ? (
            <p className="pf4-hint">{tr('مش ظاهرة دلوقتي')}</p>
          ) : (
            whiteDays.map((item) => {
              const mark = state.fasts[item.key]
              return (
                <div key={item.key} className="pf4-wrow">
                  <span>{formatDateLong(new Date(`${item.key}T00:00:00`))}</span>
                  <button
                    type="button"
                    onClick={() => cycleFast(item.key)}
                    className={`pf4-wbtn ${mark ?? ''}`}
                  >
                    {fastLabel(mark)}
                  </button>
                </div>
              )
            })
          )}
        </div>
      </details>
    </div>
  )
}

const CSS = `
.pf4{--line:#22344e;--soft:#a9bcd6;--cyan:#67e8f9;--jade:#a7f3d0;--ink:#f8fafc;
 color:var(--ink);font-family:'Cairo',system-ui,-apple-system,sans-serif}
.pf4 *{box-sizing:border-box}
.pf4 button{font-family:inherit;color:inherit;cursor:pointer}
.pf4-head{margin-bottom:10px}
.pf4-eyebrow{display:block;color:#b0e9fc;font-weight:700;font-size:11.5px;margin-bottom:2px}
.pf4-title{display:flex;align-items:center;gap:8px;margin:0;font-size:26px;font-weight:800;line-height:1.34}
.pf4-line{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pf4-cap{font-size:11.5px;font-weight:700;color:var(--soft)}
.pf4-val{font-size:12px;font-weight:800;color:var(--cyan);white-space:nowrap}
.pf4-tag{font-size:13px;font-weight:800;color:var(--cyan);border:1px solid #274e68;background:#0e2a3c;border-radius:7px;padding:4px 10px}
.pf4-today{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:11px 0 12px}
.pf4-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.pf4-seg button{min-height:44px;border-radius:10px;border:1px solid #2a4565;background:#0d1a2d;color:#bfd2e8;font-size:12px;font-weight:800}
.pf4-seg button.on{border-color:#3f7f9c;background:#0f2c40;color:var(--cyan)}
.pf4-sunan{padding:12px 0 8px;border-bottom:1px solid var(--line)}
.pf4-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.pf4-chips button{font-size:10.5px;font-weight:800;padding:7px 9px;border-radius:8px;border:1px solid #2a4565;background:#0d1a2d;color:#c3d6ec}
.pf4-chips button.on{border-color:#2c6b52;background:#0f2a24;color:var(--jade)}
.pf4-det{margin-top:2px;border-top:1px solid var(--line);padding-top:4px}
.pf4-det:first-of-type{border-top:0}
.pf4-det summary{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px;font-size:13.5px;font-weight:800;list-style:none;cursor:pointer}
.pf4-det summary::-webkit-details-marker{display:none}
.pf4-det summary b{font-size:11.5px;font-weight:800;color:var(--cyan)}
.pf4-det summary:after{content:'›';color:#8fa3bf;font-size:18px;line-height:1;transform:rotate(0deg)}
.pf4-det[open] summary:after{content:'⌄'}
.pf4-week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;padding-bottom:10px}
.pf4-wd{display:grid;justify-items:center;gap:3px;padding:6px 2px;border:1px solid transparent;border-radius:9px;background:none;font-size:9.5px;font-weight:700;color:#93a7c2}
.pf4-wd.today{border-color:#3f7f9c;background:#0b1f31}
.pf4-fast{width:100%;height:4px;border-radius:4px;background:#22344f;display:block}
.pf4-wd.done .pf4-fast{background:linear-gradient(90deg,#34d399,#6ee7b7)}
.pf4-wd.planned .pf4-fast{background:#3f7f9c}
.pf4-dots{display:flex;gap:3px;height:6px;align-items:center}
.pf4-dots b{width:4px;height:4px;border-radius:50%;background:#24374f;display:block}
.pf4-dots b.on{background:var(--jade)}
.pf4-hint{margin:2px 0 8px;font-size:11px;color:var(--soft);font-weight:600}
.pf4-rows{display:grid;gap:2px;padding-bottom:6px}
.pf4-srow{display:flex;align-items:center;gap:10px;min-height:44px;background:none;border:0;border-bottom:1px solid #1d2b41;text-align:start;padding:6px 0;width:100%}
.pf4-box{width:22px;height:22px;flex:none;border-radius:7px;border:1px solid #2f4767;background:#0b1728}
.pf4-srow.on .pf4-box{border-color:#2c6b52;background:#0f2a24;box-shadow:inset 0 0 0 4px #0f2a24,inset 0 0 0 8px #34d399}
.pf4-txt{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex:1;min-width:0}
.pf4-txt strong{font-size:13px;font-weight:800}
.pf4-txt em{font-style:normal;font-size:10px;color:#9fb2cb;white-space:nowrap}
.pf4-qada{padding-bottom:10px}
.pf4-bar{position:relative;display:block;height:6px;border-radius:8px;background:#22344f;overflow:hidden;margin-top:4px}
.pf4-bar i{position:absolute;top:0;right:0;height:100%;border-radius:8px;background:linear-gradient(270deg,#67e8f9,#6366f1)}
.pf4-qline{display:flex;align-items:center;gap:10px;margin-top:9px}
.pf4-qline p{flex:1;text-align:center;margin:0;font-size:11px;color:var(--soft);font-weight:600}
.pf4-rnd{width:42px;height:42px;flex:none;border-radius:12px;border:1px solid #2a4565;background:#0d1a2d;color:#c3d6ec;font-size:17px;font-weight:800;display:grid;place-items:center}
.pf4-rnd.accent{border-color:#3f7f9c;background:#0f2c40;color:var(--cyan)}
.pf4-reset{display:block;margin:2px 0 0 auto;background:none;border:0;font-size:10.5px;color:#7e93b0;font-weight:700;padding:4px 2px}
.pf4-whites{padding-bottom:8px}
.pf4-wrow{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:38px;border-bottom:1px solid #1d2b41}
.pf4-wrow span{font-size:11.5px;color:#c3d6ec;font-weight:600}
.pf4-wbtn{font-size:10.5px;font-weight:800;padding:6px 10px;border-radius:8px;border:1px solid #2a4565;background:#0d1a2d;color:#c3d6ec;white-space:nowrap}
.pf4-wbtn.planned{border-color:#3f7f9c;background:#0f2c40;color:var(--cyan)}
.pf4-wbtn.done{border-color:#2c6b52;background:#0f2a24;color:var(--jade)}
`
