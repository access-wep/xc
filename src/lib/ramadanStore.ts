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

export interface RamadanTask {
  id: string
  day: string
  title: string
  time: string | null
  done: boolean
}

const LOCAL_TASKS = 'ramadan-tasks'

interface RemoteTaskRow {
  id: string
  day: string
  title: string
  time: string | null
  done: boolean | null
}

type Client = ReturnType<typeof createClient>

async function pushTask(client: Client, task: RamadanTask) {
  try {
    const {
      data: { user },
    } = await client.auth.getUser()
    if (!user) return
    await client.from('user_ramadan_tasks').upsert(
      {
        id: task.id,
        user_id: user.id,
        day: task.day,
        title: task.title,
        time: task.time,
        done: task.done,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    )
  } catch {
    // الشبكة وقعت — المحلي اتكتب خلاص
  }
}

/**
 * مهام المستخدم في رمضان: حرة، مش مربوطة بأي صفحة تانية،
 * وبتتخزن في user_ramadan_tasks (Supabase) أو محليًا لو مش متظبط.
 */
export function useRamadanTasks() {
  const client = useMemo(() => (HAS_SUPABASE ? createClient() : null), [])
  const [tasks, setTasks] = useState<RamadanTask[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let alive = true
    const load = async () => {
      const local = readStore<RamadanTask[]>(LOCAL_TASKS, [])
      if (!client) {
        if (!alive) return
        setTasks(local)
        setReady(true)
        return
      }
      try {
        const {
          data: { user },
        } = await client.auth.getUser()
        if (!alive) return
        if (!user) {
          setTasks(local)
          setReady(true)
          return
        }
        const { data, error } = await client
          .from('user_ramadan_tasks')
          .select('id, day, title, time, done')
          .eq('user_id', user.id)
        if (error) throw error
        const rows = (data ?? []) as RemoteTaskRow[]
        const remote: RamadanTask[] = rows.map((row) => ({
          id: row.id,
          day: String(row.day),
          title: row.title,
          time: row.time ? String(row.time).slice(0, 5) : null,
          done: Boolean(row.done),
        }))
        if (!alive) return
        setTasks(remote)
        setReady(true)
        if (rows.length === 0 && local.length > 0) {
          await Promise.all(local.map((task) => pushTask(client, task)))
        }
      } catch {
        if (alive) {
          setTasks(local)
          setReady(true)
        }
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [client])

  const addTask = useCallback(
    (day: string, title: string, time: string | null) => {
      const trimmed = title.trim()
      if (!trimmed) return
      const id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `task-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      const task: RamadanTask = { id, day, title: trimmed, time: time || null, done: false }
      setTasks((current) => {
        const next = [...current, task]
        writeStore(LOCAL_TASKS, next)
        return next
      })
      if (client) void pushTask(client, task)
    },
    [client]
  )

  const updateTask = useCallback(
    (id: string, changes: Partial<Pick<RamadanTask, 'title' | 'time' | 'done'>>) => {
      setTasks((current) => {
        const next = current.map((task) => (task.id === id ? { ...task, ...changes } : task))
        writeStore(LOCAL_TASKS, next)
        if (client) {
          const updated = next.find((task) => task.id === id)
          if (updated) void pushTask(client, updated)
        }
        return next
      })
    },
    [client]
  )

  const removeTask = useCallback(
    (id: string) => {
      setTasks((current) => {
        const next = current.filter((task) => task.id !== id)
        writeStore(LOCAL_TASKS, next)
        if (client) {
          void (async () => {
            try {
              const {
                data: { user },
              } = await client.auth.getUser()
              if (!user) return
              await client.from('user_ramadan_tasks').delete().eq('user_id', user.id).eq('id', id)
            } catch {
              // مفيش حاجة نقدر نعملها دلوقتي
            }
          })()
        }
        return next
      })
    },
    [client]
  )

  const tasksOn = useCallback((day: string) => tasks.filter((task) => task.day === day), [tasks])

  return { tasks, tasksOn, addTask, updateTask, removeTask, ready }
}
