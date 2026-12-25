'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useWirds } from '@/lib/wirdsStore'
import { usePrayerPlace, usePrayerTimings } from '@/lib/prayerLocation'
import { clockValue } from '@/lib/remindersApi'
import type { SectionKey, TargetKind } from '@/lib/reminderSections'

export interface ReminderTarget {
  /** The row this reminder hangs on, or null for a section's fixed subject. */
  id: string | null
  label: string
  /** The item's own start time as "HH:MM", when it has one. */
  time: string | null
  kind: TargetKind
  /** For a prayer: which prayer it is, so the reminder follows the adhan. */
  prayerKey?: string
}

const FIXED: Partial<Record<SectionKey, ReminderTarget[]>> = {
  quran: [{ id: 'quran', label: 'المصحف', time: null, kind: 'custom' }],
  adhkar: [
    { id: 'adhkar-morning', label: 'أذكار الصباح', time: null, kind: 'adhkar' },
    { id: 'adhkar-evening', label: 'أذكار المساء', time: null, kind: 'adhkar' },
    { id: 'adhkar-sleep', label: 'أذكار النوم', time: null, kind: 'adhkar' },
  ],
  fasting: [{ id: 'fasting', label: 'الصيام', time: null, kind: 'custom' }],
  charity: [{ id: 'charity', label: 'الصدقة', time: null, kind: 'custom' }],
  ramadan: [{ id: 'ramadan', label: 'جدول رمضان', time: null, kind: 'custom' }],
}

function todayKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

/**
 * What a section can remind about: today's tasks with a time, the user's habits,
 * their schedules and templates, their wirds, today's five prayers, or the one
 * fixed subject a section has.
 */
export function useSectionTargets(section: SectionKey) {
  const { user } = useAuth()
  const supabase = useMemo(() => createClient(), [])
  const { state: wirdState, ready: wirdsReady } = useWirds()
  const { place } = usePrayerPlace()
  const { times: prayerTimes } = usePrayerTimings(
    place ? { lat: place.lat, lon: place.lon, method: place.method } : { lat: 30.0444, lon: 31.2357, method: 5 }
  )

  const [rows, setRows] = useState<ReminderTarget[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    if (!user) {
      setRows([])
      setLoading(false)
      return
    }

    const fixed = FIXED[section]
    if (fixed) {
      setRows(fixed)
      setLoading(false)
      return
    }

    const load = async () => {
      setLoading(true)
      try {
        if (section === 'daily_schedule') {
          const { data: days } = await supabase
            .from('schedule_days')
            .select('id, schedules!inner(user_id)')
            .eq('date', todayKey())
            .eq('schedules.user_id', user.id)
          const dayIds = (days ?? []).map((day: { id: string }) => day.id)
          if (dayIds.length === 0) {
            if (active) setRows([])
            return
          }
          const { data: tasks } = await supabase
            .from('tasks')
            .select('id, title, start_time, is_completed')
            .in('schedule_day_id', dayIds)
            .eq('is_completed', false)
            .order('start_time', { ascending: true })
          if (!active) return
          setRows(
            (tasks ?? []).map((task: { id: string; title: string; start_time: string | null }) => ({
              id: task.id,
              label: task.title,
              time: task.start_time ? clockValue(task.start_time) : null,
              kind: 'task' as TargetKind,
            }))
          )
          return
        }

        if (section === 'monthly_habits') {
          const { data: habits } = await supabase
            .from('habits')
            .select('id, name, is_active, is_archived')
            .eq('user_id', user.id)
            .eq('is_active', true)
            .order('name', { ascending: true })
          if (!active) return
          setRows(
            (habits ?? [])
              .filter((habit: { is_archived?: boolean }) => !habit.is_archived)
              .map((habit: { id: string; name: string }) => ({
                id: habit.id,
                label: habit.name,
                time: null,
                kind: 'habit' as TargetKind,
              }))
          )
          return
        }

        if (section === 'schedules') {
          const { data: schedules } = await supabase
            .from('schedules')
            .select('id, name, is_active')
            .eq('user_id', user.id)
            .order('created_at', { ascending: true })
          if (!active) return
          setRows(
            (schedules ?? []).map((schedule: { id: string; name: string }) => ({
              id: schedule.id,
              label: schedule.name,
              time: null,
              kind: 'schedule' as TargetKind,
            }))
          )
          return
        }

        if (section === 'templates') {
          const { data: templates } = await supabase
            .from('habit_templates')
            .select('id, title')
            .order('created_at', { ascending: false })
            .limit(30)
          if (!active) return
          setRows(
            (templates ?? []).map((template: { id: string; title: string }) => ({
              id: template.id,
              label: template.title,
              time: null,
              kind: 'template' as TargetKind,
            }))
          )
          return
        }

        if (section === 'prayers') {
          const list: ReminderTarget[] = prayerTimes
            ? [
                { id: 'fajr', label: 'الفجر', time: prayerTimes.Fajr, kind: 'prayer', prayerKey: 'fajr' },
                { id: 'dhuhr', label: 'الظهر', time: prayerTimes.Dhuhr, kind: 'prayer', prayerKey: 'dhuhr' },
                { id: 'asr', label: 'العصر', time: prayerTimes.Asr, kind: 'prayer', prayerKey: 'asr' },
                { id: 'maghrib', label: 'المغرب', time: prayerTimes.Maghrib, kind: 'prayer', prayerKey: 'maghrib' },
                { id: 'isha', label: 'العشاء', time: prayerTimes.Isha, kind: 'prayer', prayerKey: 'isha' },
              ]
            : []
          if (active) setRows(list)
          return
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [section, supabase, user, prayerTimes])

  const wirds = useMemo<ReminderTarget[]>(() => {
    if (section !== 'wird') return []
    return (wirdState.items ?? []).map(wird => ({
      id: wird.id,
      label: wird.name,
      time: wird.reminderTime ? clockValue(wird.reminderTime) : null,
      kind: 'wird' as TargetKind,
    }))
  }, [section, wirdState.items])

  if (section === 'wird') {
    return { targets: wirds, loading: !wirdsReady }
  }

  return { targets: rows, loading }
}
