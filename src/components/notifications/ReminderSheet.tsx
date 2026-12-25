'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, CalendarDays, Check, Clock3, Repeat, Trash2 } from 'lucide-react'
import { Sheet } from '@/components/notifications/Sheet'
import { useLanguage } from '@/contexts/LanguageContext'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { cn } from '@/lib/utils'
import type { ReminderTarget } from '@/lib/reminderTargets'
import { clockValue, shiftClock, type NewReminder, type Reminder, type Recurrence } from '@/lib/remindersApi'
import { clockText, num, summaryText, WEEKDAY_LETTER, WEEKDAY_SHORT } from '@/lib/reminderFormat'
import { usePrayerPlace } from '@/lib/prayerLocation'
import type { SectionDef } from '@/lib/reminderSections'

interface ReminderSheetProps {
  open: boolean
  onClose: () => void
  section: SectionDef
  targets: ReminderTarget[]
  loadingTargets: boolean
  initial?: Reminder | null
  /** The lead a new reminder starts with, from the account's settings. */
  defaultLead?: number
  onSave: (input: NewReminder, id?: string) => Promise<void>
  onDelete?: (id: string) => Promise<void>
}

const LEADS = [10, 30, 60, 120]
/** A prayer reminder is read against the adhan: ١٥ دقيقة is the one everybody picks. */
const PRAYER_LEADS = [10, 15, 30, 60]
const HOURS = [3, 6, 12]

type PrayerMode = 'before' | 'at' | 'custom'

function todayInput(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function Chip({
  active,
  onClick,
  children,
  disabled,
}: {
  active?: boolean
  onClick: () => void
  children: React.ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'rounded-xl border px-3 py-1.5 text-[11px] font-bold transition-colors',
        active
          ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
          : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25',
        disabled && 'cursor-not-allowed opacity-40'
      )}
    >
      {children}
    </button>
  )
}

export function ReminderSheet({
  open,
  onClose,
  section,
  targets,
  loadingTargets,
  initial,
  defaultLead,
  onSave,
  onDelete,
}: ReminderSheetProps) {
  const { t, locale } = useLanguage()
  const { fmtDate, fmtClock } = useDateFormat()
  const { place } = usePrayerPlace({ ask: false })
  const lang = locale === 'en' ? 'en' : 'ar'
  const isPrayer = section.key === 'prayers'

  const [targetId, setTargetId] = useState<string | null>(null)
  const [timing, setTiming] = useState<'before' | 'at'>('at')
  const [prayerMode, setPrayerMode] = useState<PrayerMode>('before')
  const [lead, setLead] = useState(defaultLead ?? 60)
  const [atTime, setAtTime] = useState('08:00')
  const [atDate, setAtDate] = useState(todayInput())
  const [recurrence, setRecurrence] = useState<Recurrence>('daily')
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4])
  const [everyHours, setEveryHours] = useState(6)
  const [busy, setBusy] = useState(false)

  const target = useMemo(
    () => targets.find(item => item.id === targetId) ?? targets[0] ?? null,
    [targets, targetId]
  )

  // Prefill from an existing reminder, or reset for a new one.
  useEffect(() => {
    if (!open) return
    if (initial) {
      setTargetId(initial.target_id)
      setTiming(initial.timing_kind)
      setLead(initial.lead_minutes ?? 60)
      setAtTime(clockValue(initial.at_time))
      setAtDate(initial.anchor_date || todayInput())
      setRecurrence(initial.recurrence)
      setWeekdays(initial.weekdays && initial.weekdays.length > 0 ? initial.weekdays : [0, 1, 2, 3, 4])
      setEveryHours(initial.every_hours ?? 6)
      setPrayerMode(
        initial.timing_kind === 'at'
          ? 'custom'
          : (initial.lead_minutes ?? 0) > 0
            ? 'before'
            : 'at'
      )
      return
    }
    setTargetId(targets[0]?.id ?? null)
    const first = targets[0]
    setTiming(first?.time ? 'before' : 'at')
    setLead(isPrayer ? 15 : 60)
    setAtTime(first?.time ?? '08:00')
    setAtDate(todayInput())
    setRecurrence('daily')
    setWeekdays([0, 1, 2, 3, 4])
    setEveryHours(6)
    setPrayerMode('before')
  }, [open, initial, targets, isPrayer])

  const targetHasTime = Boolean(target?.time)
  const needsWarning = timing === 'at' && !targetHasTime && section.targetKind !== 'prayer'

  /** A prayer reminder is counted back from the adhan itself. */
  const prayerLead = prayerMode === 'before' ? lead : 0
  const fireTime = isPrayer
    ? prayerMode === 'custom'
      ? atTime
      : target?.time
        ? shiftClock(target.time, prayerLead)
        : atTime
    : timing === 'before' && target?.time
      ? shiftClock(target.time, lead)
      : atTime

  const draftTiming: 'before' | 'at' = isPrayer ? (prayerMode === 'custom' ? 'at' : 'before') : timing
  const draftLead = isPrayer ? (prayerMode === 'custom' ? null : prayerLead) : timing === 'before' ? lead : null

  const draft: Reminder = {
    id: initial?.id ?? 'draft',
    section: section.key,
    target_kind: target?.kind ?? section.targetKind,
    target_id: target?.id ?? null,
    target_label: target?.label ?? section.ar,
    timing_kind: draftTiming,
    lead_minutes: draftLead,
    at_time: fireTime,
    anchor_time: target?.time ?? null,
    anchor_date: isPrayer ? (prayerMode === 'custom' ? atDate : todayInput()) : timing === 'at' ? atDate : todayInput(),
    prayer_key: isPrayer && prayerMode !== 'custom' ? target?.prayerKey ?? null : null,
    recurrence,
    weekdays: recurrence === 'weekdays' ? weekdays : null,
    every_hours: recurrence === 'hours' ? everyHours : null,
    timezone: 'local',
    enabled: true,
    next_fire_at: new Date().toISOString(),
    last_fired_at: null,
    created_at: new Date().toISOString(),
  }

  const save = async () => {
    if (!target) return
    setBusy(true)
    try {
      const followsAdhan = isPrayer && prayerMode !== 'custom'
      const input: NewReminder = {
        section: section.key,
        target_kind: target.kind,
        target_id: target.id,
        target_label: target.label,
        timing_kind: draftTiming,
        lead_minutes: draftLead,
        at_time: fireTime,
        anchor_time: target.time,
        anchor_date: isPrayer ? (prayerMode === 'custom' ? atDate : todayInput()) : timing === 'at' ? atDate : todayInput(),
        prayer_key: followsAdhan ? target.prayerKey ?? null : null,
        recurrence,
        weekdays: recurrence === 'weekdays' ? weekdays : null,
        every_hours: recurrence === 'hours' ? everyHours : null,
      }
      await onSave(input, initial?.id)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const prayerLeadChip = (minutes: number) =>
    minutes === 60 ? t('adhan.oneHour') : t('notif.minutesShort', { count: num(minutes, locale) })

  return (
    <Sheet open={open} onClose={onClose} title={t('notif.newTitle')} subtitle={section.ar}>
      <div className="space-y-6 pb-2">
        {/* 1. the subject */}
        <section>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-200">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] text-cyan-200">١</span>
            {isPrayer ? t('adhan.stepPrayer') : t('notif.stepTarget')}
          </p>
          {loadingTargets ? (
            <p className="text-xs text-slate-500">{t('common.loading')}</p>
          ) : targets.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-400">
              {t('notif.noTargets')}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {targets.map(item => (
                <Chip
                  key={item.id ?? item.label}
                  active={target?.id === item.id}
                  onClick={() => {
                    setTargetId(item.id)
                    if (item.time) setAtTime(item.time)
                    setTiming(item.time ? timing : 'at')
                  }}
                >
                  {item.label}
                </Chip>
              ))}
            </div>
          )}
        </section>

        {/* 2. when */}
        <section>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-200">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] text-cyan-200">٢</span>
            {isPrayer ? t('adhan.stepWhen') : t('notif.stepWhen')}
          </p>

          {isPrayer ? (
            <div className="space-y-3">
              <div className="flex flex-wrap justify-end gap-2">
                <Chip active={prayerMode === 'before'} onClick={() => setPrayerMode('before')}>
                  {t('adhan.whenBefore')}
                </Chip>
                <Chip active={prayerMode === 'at'} onClick={() => setPrayerMode('at')}>
                  {t('adhan.whenAt')}
                </Chip>
                <Chip active={prayerMode === 'custom'} onClick={() => setPrayerMode('custom')}>
                  {t('adhan.whenCustom')}
                </Chip>
              </div>

              {prayerMode === 'before' && (
                <div className="flex flex-wrap justify-end gap-2">
                  {PRAYER_LEADS.map(minutes => (
                    <Chip key={minutes} active={lead === minutes} onClick={() => setLead(minutes)}>
                      {prayerLeadChip(minutes)}
                    </Chip>
                  ))}
                </div>
              )}

              {prayerMode === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <label className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                    <CalendarDays className="h-4 w-4 flex-shrink-0 text-slate-400" />
                    <span className="w-full truncate text-xs text-slate-100">{fmtDate(`${atDate}T00:00:00`)}</span>
                    <input
                      type="date"
                      value={atDate}
                      onChange={event => setAtDate(event.target.value)}
                      aria-label={locale === 'en' ? 'Date' : 'التاريخ'}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <label className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                    <Clock3 className="h-4 w-4 flex-shrink-0 text-slate-400" />
                    <span className="w-full truncate text-xs text-slate-100">{clockText(atTime, locale)}</span>
                    <input
                      type="time"
                      value={atTime}
                      onChange={event => setAtTime(event.target.value)}
                      aria-label={locale === 'en' ? 'Time' : 'الوقت'}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
              )}

              {prayerMode !== 'custom' && target?.time && (
                <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/[0.06] p-3">
                  <div className="flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-slate-300">
                      {t('adhan.todayPrayer', { prayer: target.label, place: place.label })}
                    </span>
                    <span className="font-bold text-slate-100">{clockText(target.time, locale)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-3 text-[11px]">
                    <span className="text-cyan-200">{t('adhan.notificationAt')}</span>
                    <span className="text-base font-black text-cyan-100">
                      {clockText(shiftClock(target.time, prayerLead), locale)}
                    </span>
                  </div>
                  <p className="mt-2 text-[10px] leading-5 text-slate-400">{t('adhan.followsAdhan')}</p>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
                <button
                  type="button"
                  onClick={() => setTiming('before')}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-xs font-bold transition-colors',
                    timing === 'before'
                      ? 'bg-gradient-to-l from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20'
                      : 'text-slate-300'
                  )}
                >
                  {t('notif.before')}
                </button>
                <button
                  type="button"
                  onClick={() => setTiming('at')}
                  className={cn(
                    'rounded-xl px-3 py-2.5 text-xs font-bold transition-colors',
                    timing === 'at'
                      ? 'bg-gradient-to-l from-cyan-500 to-indigo-600 text-white shadow-lg shadow-cyan-500/20'
                      : 'text-slate-300'
                  )}
                >
                  {t('notif.at')}
                </button>
              </div>

              {timing === 'before' ? (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap justify-end gap-2">
                    {LEADS.map(minutes => (
                      <Chip key={minutes} active={lead === minutes} onClick={() => setLead(minutes)}>
                        {minutes === 60
                          ? t('notif.oneHour')
                          : minutes === 120
                            ? t('notif.twoHours')
                            : t('notif.minutesShort', { count: num(minutes, locale) })}
                      </Chip>
                    ))}
                  </div>
                  {target?.time && (
                    <p className="text-[11px] leading-6 text-slate-400">
                      {t('notif.beforeLine', {
                        target: target.label,
                        start: fmtClock(target.time),
                        fire: clockText(fireTime, locale),
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {needsWarning && (
                    <p className="flex items-start gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3 text-[11px] leading-6 text-amber-200">
                      <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" />
                      {t('notif.noTimeWarning')}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <CalendarDays className="h-4 w-4 flex-shrink-0 text-slate-400" />
                      <span className="w-full truncate text-xs text-slate-100">{fmtDate(`${atDate}T00:00:00`)}</span>
                      <input
                        type="date"
                        value={atDate}
                        onChange={event => setAtDate(event.target.value)}
                        aria-label={locale === 'en' ? 'Date' : 'التاريخ'}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                    <label className="relative flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2.5">
                      <Clock3 className="h-4 w-4 flex-shrink-0 text-slate-400" />
                      <span className="w-full truncate text-xs text-slate-100">{clockText(atTime, locale)}</span>
                      <input
                        type="time"
                        value={atTime}
                        onChange={event => setAtTime(event.target.value)}
                        aria-label={locale === 'en' ? 'Time' : 'الوقت'}
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* 3. repeat */}
        <section>
          <p className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-200">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-500/20 text-[10px] text-cyan-200">٣</span>
            {t('notif.stepRepeat')}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Chip active={recurrence === 'daily'} onClick={() => setRecurrence('daily')}>
              {t('notif.daily')}
            </Chip>
            <Chip active={recurrence === 'weekdays'} onClick={() => setRecurrence('weekdays')}>
              {t('notif.certainDays')}
            </Chip>
            {!isPrayer && (
              <>
                <Chip active={recurrence === 'weekly'} onClick={() => setRecurrence('weekly')}>
                  {t('notif.weekly')}
                </Chip>
                <Chip active={recurrence === 'monthly'} onClick={() => setRecurrence('monthly')}>
                  {t('notif.monthly')}
                </Chip>
                <Chip active={recurrence === 'hours'} onClick={() => setRecurrence('hours')}>
                  {t('notif.everyHours')}
                </Chip>
              </>
            )}
          </div>

          {recurrence === 'weekdays' && (
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {[6, 0, 1, 2, 3, 4, 5].map(day => {
                const active = weekdays.includes(day)
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setWeekdays(current =>
                        current.includes(day) ? current.filter(value => value !== day) : [...current, day]
                      )
                    }
                    className={cn(
                      'h-9 w-9 rounded-xl border text-[11px] font-bold transition-colors',
                      active
                        ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-100'
                        : 'border-white/10 bg-white/[0.03] text-slate-400'
                    )}
                  >
                    {WEEKDAY_LETTER[lang][day]}
                  </button>
                )
              })}
            </div>
          )}

          {recurrence === 'hours' && !isPrayer && (
            <div className="mt-3 flex flex-wrap justify-end gap-2">
              {HOURS.map(hours => (
                <Chip key={hours} active={everyHours === hours} onClick={() => setEveryHours(hours)}>
                  {t('notif.everyNHours', { count: num(hours, locale) })}
                </Chip>
              ))}
            </div>
          )}

          {recurrence === 'weekly' && !isPrayer && (
            <p className="mt-2 text-[11px] text-slate-500">
              {t('notif.weeklyHint', { day: WEEKDAY_SHORT[lang][new Date(`${atDate}T00:00:00`).getDay()] ?? '' })}
            </p>
          )}
        </section>

        {/* summary */}
        <p className="flex items-start gap-2 rounded-2xl border border-cyan-400/20 bg-cyan-500/[0.06] p-3 text-[11px] leading-6 text-cyan-100">
          <Repeat className="mt-0.5 h-4 w-4 flex-shrink-0 text-cyan-300" />
          {summaryText(draft, locale)}
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          {initial && onDelete && (
            <button
              type="button"
              onClick={async () => {
                await onDelete(initial.id)
                onClose()
              }}
              className="flex items-center justify-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs font-bold text-rose-200 sm:w-auto"
            >
              <Trash2 className="h-4 w-4" />
              {t('notif.delete')}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-bold text-slate-300 sm:order-2 sm:flex-1"
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={save}
            disabled={busy || !target}
            className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-cyan-500 to-indigo-600 px-4 py-3 text-sm font-black text-white shadow-lg shadow-cyan-500/25 disabled:opacity-60 sm:order-1 sm:flex-1"
          >
            <Check className="h-4 w-4" />
            {t('notif.saveReminder')}
          </button>
        </div>
      </div>
    </Sheet>
  )
}
