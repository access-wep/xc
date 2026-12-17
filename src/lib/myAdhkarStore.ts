'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { dateKey, readStore, writeStore } from './spiritualityStore'

export interface MyDhikr {
  id: string
  text: string
  repeat: number
  note?: string
  log: Record<string, number>
  updatedAt: number
}

export interface MyAdhkarState {
  items: MyDhikr[]
  tombstones: Record<string, number>
}

export interface RemoteRow {
  id: string
  body: string
  repeat_count: number
  note: string | null
  deleted_at: string | null
  updated_at: string
}

export interface RemoteDay {
  adhkar_id: string
  day: string
  count: number
}

export interface MergePlan {
  state: MyAdhkarState
  pushItems: MyDhikr[]
  pushDeletes: { id: string; updatedAt: number }[]
  pushDays: { id: string; day: string; count: number }[]
}

// التخزين المحلي معزول هنا، والمزامنة مع الحساب بتحصل في نفس الملف
const STORAGE = 'adhkar-mine'
const EMPTY: MyAdhkarState = { items: [], tombstones: {} }
export const MAX_REPEAT = 1000

export function newMyDhikrId() {
  return `mine-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

export function clampRepeat(value: number) {
  const n = Math.round(Number(value) || 0)
  return Math.min(MAX_REPEAT, Math.max(1, n))
}

export function makeMyDhikr(partial: Partial<MyDhikr> = {}): MyDhikr {
  return {
    id: partial.id ?? newMyDhikrId(),
    text: (partial.text ?? '').trim(),
    repeat: clampRepeat(partial.repeat ?? 1),
    note: partial.note?.trim() || undefined,
    log: partial.log ?? {},
    updatedAt: partial.updatedAt ?? Date.now(),
  }
}

export function myDhikrToday(item: MyDhikr, key = dateKey()) {
  return Math.max(0, Math.min(item.repeat, Number(item.log[key]) || 0))
}

function normalize(raw: Partial<MyAdhkarState> | null | undefined): MyAdhkarState {
  return {
    items: Array.isArray(raw?.items) ? raw.items.map((item) => makeMyDhikr(item)) : [],
    tombstones: raw?.tombstones && typeof raw.tombstones === 'object' ? raw.tombstones : {},
  }
}

// دمج نسخة الجهاز مع نسخة الحساب: الأحدث تعديلًا بيفوز، والعدّ بياخد الرقم الأعلى،
// والذكر الممسوح بيفضل ممسوح إلا لو فيه تعديل أحدث منه.
export function mergeState(local: MyAdhkarState, rows: RemoteRow[], days: RemoteDay[]): MergePlan {
  const remoteItems = new Map<string, MyDhikr>()
  const remoteDeletes = new Map<string, number>()
  for (const row of rows) {
    const stamp = Date.parse(row.updated_at) || 0
    if (row.deleted_at) {
      remoteDeletes.set(row.id, stamp)
      continue
    }
    remoteItems.set(row.id, {
      id: row.id,
      text: row.body,
      repeat: clampRepeat(row.repeat_count),
      note: row.note ?? undefined,
      log: {},
      updatedAt: stamp,
    })
  }

  const remoteDays = new Map<string, number>()
  for (const day of days) {
    const key = `${day.adhkar_id}|${day.day}`
    remoteDays.set(key, Math.max(remoteDays.get(key) ?? 0, Number(day.count) || 0))
  }

  const items = new Map<string, MyDhikr>()
  const tombstones: Record<string, number> = {}
  const pushItems: MyDhikr[] = []
  const pushDeletes: { id: string; updatedAt: number }[] = []
  const pushDays: { id: string; day: string; count: number }[] = []
  const localById = new Map(local.items.map((item) => [item.id, item]))

  // 1) أذكار الجهاز ضد نسخة الحساب: الأحدث في النص والعدد والملاحظة بيفوز،
  //    لكن عدّ الأيام بيتجمع بالرقم الأعلى مش بالأحدث.
  for (const source of local.items) {
    const item = { ...source, log: { ...source.log } }
    const remote = remoteItems.get(item.id)
    const remoteDelete = remoteDeletes.get(item.id) ?? 0
    if (remoteDelete > item.updatedAt) {
      tombstones[item.id] = remoteDelete
      continue
    }
    if (remote && remote.updatedAt > item.updatedAt) {
      items.set(item.id, { ...remote, log: item.log })
      continue
    }
    items.set(item.id, item)
    if (!remote || item.updatedAt > remote.updatedAt) pushItems.push(item)
  }

  // 2) الحذف اللي حصل على الجهاز
  for (const [id, stamp] of Object.entries(local.tombstones)) {
    if (localById.has(id)) continue
    const remote = remoteItems.get(id)
    const remoteStamp = Math.max(remote?.updatedAt ?? 0, remoteDeletes.get(id) ?? 0)
    if (remote && remoteStamp > stamp) {
      items.set(id, remote)
      continue
    }
    tombstones[id] = stamp
    items.delete(id)
    pushDeletes.push({ id, updatedAt: stamp })
  }

  // 3) أذكار موجودة في الحساب بس
  for (const [id, item] of Array.from(remoteItems.entries())) {
    if (localById.has(id) || items.has(id) || tombstones[id]) continue
    items.set(id, item)
  }

  // 4) عدّ الأيام: الرقم الأعلى بيفوز ومش بيتجمع
  for (const [id, item] of Array.from(items.entries())) {
    for (const [day, count] of Object.entries(item.log)) {
      const remote = remoteDays.get(`${id}|${day}`) ?? 0
      const capped = Math.max(0, Math.min(item.repeat, Number(count) || 0))
      if (capped > remote) {
        item.log[day] = capped
        pushDays.push({ id, day, count: capped })
      } else if (remote > capped) {
        item.log[day] = Math.min(item.repeat, remote)
      }
    }
  }
  for (const [key, count] of Array.from(remoteDays.entries())) {
    const [id, day] = key.split('|')
    const item = items.get(id)
    if (!item || item.log[day]) continue
    item.log[day] = Math.min(item.repeat, count)
  }

  return {
    state: { items: Array.from(items.values()), tombstones },
    pushItems,
    pushDeletes,
    pushDays,
  }
}

export function useMyAdhkar() {
  const [state, setState] = useState<MyAdhkarState>(EMPTY)
  const [ready, setReady] = useState(false)
  const [synced, setSynced] = useState(false)
  const latest = useRef<MyAdhkarState>(EMPTY)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const stored = normalize(readStore<MyAdhkarState>(STORAGE, EMPTY))
    latest.current = stored
    setState(stored)
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    writeStore(STORAGE, state)
  }, [state, ready])

  const update = useCallback((next: MyAdhkarState) => {
    latest.current = next
    setState(next)
  }, [])

  const sync = useCallback(async () => {
    if (!ready) return
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setSynced(false)
        return
      }
      const [rows, days] = await Promise.all([
        supabase.from('user_adhkar').select('id,body,repeat_count,note,deleted_at,updated_at'),
        supabase.from('user_adhkar_days').select('adhkar_id,day,count'),
      ])
      if (rows.error || days.error) return
      const plan = mergeState(latest.current, (rows.data ?? []) as RemoteRow[], (days.data ?? []) as RemoteDay[])
      update(plan.state)
      const stamp = new Date().toISOString()
      if (plan.pushItems.length) {
        const { error } = await supabase.from('user_adhkar').upsert(plan.pushItems.map((item) => ({
          id: item.id,
          user_id: user.id,
          body: item.text,
          repeat_count: item.repeat,
          note: item.note ?? null,
          deleted_at: null,
          updated_at: new Date(item.updatedAt || Date.now()).toISOString(),
        })), { onConflict: 'id' })
        if (error) return
      }
      if (plan.pushDeletes.length) {
        const { error } = await supabase
          .from('user_adhkar')
          .update({ deleted_at: new Date().toISOString() })
          .in('id', plan.pushDeletes.map((row) => row.id))
        if (error) return
      }
      if (plan.pushDays.length) {
        const { error } = await supabase.from('user_adhkar_days').upsert(plan.pushDays.map((day) => ({
          adhkar_id: day.id,
          user_id: user.id,
          day: day.day,
          count: day.count,
          updated_at: stamp,
        })), { onConflict: 'adhkar_id,day' })
        if (error) return
      }
      setSynced(true)
    } catch {
      // الشبكة وقعت: النسخة المحلية زي ما هي وهنحاول تاني
    }
  }, [ready, update])

  const schedule = useCallback(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void sync() }, 900)
  }, [sync])

  useEffect(() => {
    if (!ready) return
    void sync()
    const onFocus = () => { void sync() }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [ready, sync])

  const upsert = useCallback((item: MyDhikr) => {
    const current = latest.current
    const exists = current.items.some((entry) => entry.id === item.id)
    update({
      ...current,
      items: exists ? current.items.map((entry) => (entry.id === item.id ? item : entry)) : [...current.items, item],
    })
    schedule()
  }, [schedule, update])

  const remove = useCallback((id: string) => {
    const current = latest.current
    update({
      items: current.items.filter((entry) => entry.id !== id),
      tombstones: { ...current.tombstones, [id]: Date.now() },
    })
    schedule()
  }, [schedule, update])

  const count = useCallback((id: string) => {
    const key = dateKey()
    const current = latest.current
    update({
      ...current,
      items: current.items.map((entry) => {
        if (entry.id !== id) return entry
        const done = myDhikrToday(entry, key)
        if (done >= entry.repeat) return entry
        return { ...entry, log: { ...entry.log, [key]: done + 1 } }
      }),
    })
    schedule()
  }, [schedule, update])

  const undo = useCallback((id: string) => {
    const key = dateKey()
    const current = latest.current
    update({
      ...current,
      items: current.items.map((entry) => {
        if (entry.id !== id) return entry
        const done = myDhikrToday(entry, key)
        if (!done) return entry
        const log = { ...entry.log }
        if (done <= 1) delete log[key]
        else log[key] = done - 1
        return { ...entry, log }
      }),
    })
    schedule()
  }, [schedule, update])

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  return { state, ready, synced, upsert, remove, count, undo }
}
