'use client'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Timings } from '@/lib/prayerLocation'

export type TimingsCache = Record<string, Timings>

/**
 * Hands the days the site already fetched to the account, so the database can
 * place a prayer reminder at the real adhan time even when the site is closed.
 * The row belongs to the user and is created by the prayers page; when it is
 * not there yet we do nothing and try again on the next visit.
 */
export async function savePrayerTimings(
  supabase: SupabaseClient,
  userId: string,
  days: TimingsCache
): Promise<boolean> {
  const { data, error } = await supabase
    .from('user_prayer_settings')
    .select('timings')
    .eq('user_id', userId)
    .maybeSingle()

  if (error || !data) return false

  const current = ((data as { timings?: TimingsCache }).timings ?? {}) as TimingsCache
  const merged: TimingsCache = { ...current, ...days }

  // Keep two weeks of history and nothing older: this cache only answers
  // "when does this prayer come round next".
  const cutoff = new Date()
  cutoff.setDate(cutoff.getDate() - 14)
  const floor = cutoff.toISOString().slice(0, 10)
  for (const key of Object.keys(merged)) {
    if (key < floor) delete merged[key]
  }

  const { error: writeError } = await supabase
    .from('user_prayer_settings')
    .update({ timings: merged, timings_updated_at: new Date().toISOString() })
    .eq('user_id', userId)

  return !writeError
}
