'use client'

import type { SupabaseClient } from '@supabase/supabase-js'

export type Recurrence = 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'hours'

export interface Reminder {
  id: string
  section: string
  target_kind: string
  target_id: string | null
  target_label: string
  timing_kind: 'before' | 'at'
  lead_minutes: number | null
  at_time: string
  anchor_time: string | null
  anchor_date: string
  /** For a prayer reminder: which prayer it follows, so its time comes from the adhan. */
  prayer_key: string | null
  recurrence: Recurrence
  weekdays: number[] | null
  every_hours: number | null
  timezone: string
  enabled: boolean
  next_fire_at: string
  last_fired_at: string | null
  created_at: string
}

export interface ReminderSettings {
  user_id: string
  master_enabled: boolean
  sections: Record<string, boolean>
  timezone: string
  /** false = the reminder arrives silently (no sound, no vibration). */
  sound_enabled: boolean
  /** The lead a new reminder starts with, in minutes. */
  default_lead_minutes: number
  /** The chosen muezzin, played inside the site when a prayer's time comes. */
  adhan_enabled: boolean
  adhan_reciter: string
  /** 0-100 */
  adhan_volume: number
}

export interface InboxItem {
  id: string
  section: string
  title: string
  body: string
  href: string | null
  fire_at: string
  read_at: string | null
  pushed: boolean
}

export interface NewReminder {
  section: string
  target_kind: string
  target_id: string | null
  target_label: string
  timing_kind: 'before' | 'at'
  lead_minutes: number | null
  at_time: string
  anchor_time: string | null
  anchor_date: string
  prayer_key: string | null
  recurrence: Recurrence
  weekdays: number[] | null
  every_hours: number | null
}

export function localTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'
  } catch {
    return 'Africa/Cairo'
  }
}

/** "HH:MM" from a clock string Postgres returns as "HH:MM:SS". */
export function clockValue(value: string | null | undefined): string {
  if (!value) return '08:00'
  return value.slice(0, 5)
}

/** Subtract a lead from an item's start time, crossing midnight safely. */
export function shiftClock(value: string, minutes: number): string {
  const [h, m] = value.split(':').map(Number)
  const total = ((h * 60 + m - minutes) % 1440 + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

export async function loadSettings(supabase: SupabaseClient, userId: string): Promise<ReminderSettings> {
  const { data } = await supabase
    .from('reminder_settings')
    .select(
      'user_id, master_enabled, sections, timezone, sound_enabled, default_lead_minutes, adhan_enabled, adhan_reciter, adhan_volume'
    )
    .eq('user_id', userId)
    .maybeSingle()

  if (data) {
    return {
      user_id: data.user_id,
      master_enabled: data.master_enabled !== false,
      sections: (data.sections ?? {}) as Record<string, boolean>,
      timezone: data.timezone || localTimeZone(),
      sound_enabled: data.sound_enabled !== false,
      default_lead_minutes: Number(data.default_lead_minutes ?? 60),
      adhan_enabled: data.adhan_enabled !== false,
      adhan_reciter: String(data.adhan_reciter ?? 'makkah'),
      adhan_volume: Number(data.adhan_volume ?? 70),
    }
  }

  const fresh: ReminderSettings = {
    user_id: userId,
    master_enabled: true,
    sections: {},
    timezone: localTimeZone(),
    sound_enabled: true,
    default_lead_minutes: 60,
    adhan_enabled: true,
    adhan_reciter: 'makkah',
    adhan_volume: 70,
  }
  await supabase.from('reminder_settings').insert({
    user_id: userId,
    master_enabled: true,
    sections: {},
    timezone: fresh.timezone,
    sound_enabled: true,
    default_lead_minutes: 60,
    adhan_enabled: true,
    adhan_reciter: 'makkah',
    adhan_volume: 70,
  })
  return fresh
}

export async function saveSettings(
  supabase: SupabaseClient,
  userId: string,
  patch: Partial<
    Pick<
      ReminderSettings,
      | 'master_enabled'
      | 'sections'
      | 'timezone'
      | 'sound_enabled'
      | 'default_lead_minutes'
      | 'adhan_enabled'
      | 'adhan_reciter'
      | 'adhan_volume'
    >
  >
): Promise<void> {
  await supabase.from('reminder_settings').upsert(
    {
      user_id: userId,
      timezone: patch.timezone ?? localTimeZone(),
      ...patch,
    },
    { onConflict: 'user_id' }
  )
}

export async function loadReminders(
  supabase: SupabaseClient,
  userId: string,
  section?: string
): Promise<Reminder[]> {
  let query = supabase
    .from('reminders')
    .select('*')
    .eq('user_id', userId)
    .order('at_time', { ascending: true })
  if (section) query = query.eq('section', section)
  const { data } = await query
  return (data ?? []) as Reminder[]
}

export async function createReminder(
  supabase: SupabaseClient,
  userId: string,
  input: NewReminder
): Promise<Reminder | null> {
  const { data, error } = await supabase
    .from('reminders')
    .insert({
      user_id: userId,
      timezone: localTimeZone(),
      enabled: true,
      ...input,
    })
    .select('*')
    .maybeSingle()
  if (error) return null
  return (data ?? null) as Reminder | null
}

export async function updateReminder(
  supabase: SupabaseClient,
  id: string,
  patch: Partial<NewReminder> & { enabled?: boolean }
): Promise<void> {
  await supabase.from('reminders').update(patch).eq('id', id)
}

export async function deleteReminder(supabase: SupabaseClient, id: string): Promise<void> {
  await supabase.from('reminders').delete().eq('id', id)
}

export async function loadInbox(
  supabase: SupabaseClient,
  userId: string,
  limit = 20
): Promise<InboxItem[]> {
  const { data } = await supabase
    .from('reminder_inbox')
    .select('id, section, title, body, href, fire_at, read_at, pushed')
    .eq('user_id', userId)
    .order('fire_at', { ascending: false })
    .limit(limit)
  return (data ?? []) as InboxItem[]
}

export async function markInboxRead(supabase: SupabaseClient, ids: string[]): Promise<void> {
  if (ids.length === 0) return
  await supabase
    .from('reminder_inbox')
    .update({ read_at: new Date().toISOString() })
    .in('id', ids)
}

export function sectionOn(settings: ReminderSettings | null, section: string): boolean {
  if (!settings) return true
  const value = settings.sections?.[section]
  return value === undefined ? true : value !== false
}

export function nextReminder(reminders: Reminder[], section: string): Reminder | null {
  const list = reminders
    .filter(reminder => reminder.section === section && reminder.enabled)
    .sort((a, b) => a.next_fire_at.localeCompare(b.next_fire_at))
  return list[0] ?? null
}

export function countReminders(reminders: Reminder[], section: string): number {
  return reminders.filter(reminder => reminder.section === section).length
}
