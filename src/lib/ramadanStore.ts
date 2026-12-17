'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { addDays, dateKey, hijriParts, readStore, writeStore } from './spiritualityStore'
import { createClient } from './supabase/client'

export const RAMADAN_DAYS = 30

/** المفتاح المحلي لتفاصيل اليوم (تراويح + ملاحظة) لما Supabase مش متظبط */
const LOCAL_LOG = 'ramadan-days'

export interface DayLog {
  tarawih: number
  note: string
}

export type RamadanLog = Record<string, DayLog>

const EMPTY_LOG: RamadanLog = {}
const EMPTY_DAY: DayLog = { tarawih: 0, note: '' }

const HAS_SUPABASE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')
)

interface RemoteRow {
  day: string
  tarawih_rakaat: number | null
  note: string | null
}

/**
 * بداية رمضان الحالي (لو إحنا جواه) أو الجاي.
 * بنعتمد على تقويم أم القرى اللي باقي الموقع بيستخدمه، فمفيش تواريخ مكتوبة بالإيد.
 */
export function ramadanStart(today: Date = new Date()): Date {
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  if (hijriParts(base).month === 9) {
    for (let offset = 0; offset >= -30; offset -= 1) {
      const date = addDays(base, offset)
      const parts = hijriParts(date)
      if (parts.month === 9 && parts.day === 1) return date
    }
  }
  for (let offset = 0; offset <= 400; offset += 1) {
    const date = addDays(base, offset)
    const parts = hijriParts(date)
    if (parts.month === 9 && parts.day === 1) return date
  }
  return base
}

export interface RamadanDay {
  day: number
  key: string
}

export function ramadanDays(start: Date): RamadanDay[] {
  return Array.from({ length: RAMADAN_DAYS }, (_, index) => ({
    day: index + 1,
    key: dateKey(addDays(start, index)),
  }))
}

export function ramadanHijriYear(start: Date): number {
  return hijriParts(start).year
}

/**
 * تفاصيل يوم رمضان (عدد ركعات التراويح + الملاحظة).
 * المصدر واحد: جدول user_ramadan_days في Supabase لو متظبط، وغير كده التخزين المحلي.
 */
export function useRamadanLog() {
  const client = useMemo(() => (HAS_SUPABASE ? createClient() : null), [])
  const [log, setLog] = useState<RamadanLog>(EMPTY_LOG)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    const load = async () => {
      const local = readStore<RamadanLog>(LOCAL_LOG, EMPTY_LOG)
      if (!client) {
        if (!alive) return
        setLog(local)
        setReady(true)
        return
      }
      try {
        const {
          data: { user },
        } = await client.auth.getUser()
        if (!alive) return
        if (!user) {
          setLog(local)
          setReady(true)
          return
        }
        const { data, error } = await client
          .from('user_ramadan_days')
          .select('day, tarawih_rakaat, note')
          .eq('user_id', user.id)
        if (error) throw error
        const rows = (data ?? []) as RemoteRow[]
        const remote: RamadanLog = {}
        rows.forEach((row) => {
          remote[String(row.day)] = {
            tarawih: Number(row.tarawih_rakaat) || 0,
            note: String(row.note ?? ''),
          }
        })
        if (!alive) return
        setLog({ ...local, ...remote })
        setReady(true)
        if (rows.length === 0 && Object.keys(local).length > 0) {
          const payload = Object.entries(local).map(([day, entry]) => ({
            user_id: user.id,
            day,
            tarawih_rakaat: entry.tarawih,
            note: entry.note || null,
            updated_at: new Date().toISOString(),
          }))
          await client.from('user_ramadan_days').upsert(payload, { onConflict: 'user_id,day' })
        }
      } catch {
        if (alive) {
          setLog(local)
          setReady(true)
        }
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [client])

  const patch = useCallback(
    (day: string, changes: Partial<DayLog>) => {
      setLog((current) => {
        const entry: DayLog = { ...EMPTY_DAY, ...(current[day] ?? {}), ...changes }
        const next: RamadanLog = { ...current, [day]: entry }
        writeStore(LOCAL_LOG, next)
        if (client) {
          void (async () => {
            try {
              const {
                data: { user },
              } = await client.auth.getUser()
              if (!user) return
              await client.from('user_ramadan_days').upsert(
                {
                  user_id: user.id,
                  day,
                  tarawih_rakaat: entry.tarawih,
                  note: entry.note || null,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id,day' }
              )
            } catch {
              // لو الشبكة وقعت، المحلي اتكتب خلاص
            }
          })()
        }
        return next
      })
    },
    [client]
  )

  const entry = useCallback((day: string): DayLog => log[day] ?? EMPTY_DAY, [log])

  return { log, entry, patch, ready }
}
