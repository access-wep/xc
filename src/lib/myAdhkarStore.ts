'use client'

import { useCallback, useEffect, useState } from 'react'
import { dateKey, readStore, writeStore } from './spiritualityStore'

export interface MyDhikr {
  id: string
  text: string
  repeat: number
  note?: string
  log: Record<string, number>
}

export interface MyAdhkarState {
  items: MyDhikr[]
}

// كل التخزين هنا معزول في الملف ده: دلوقتي على الجهاز زي باقي الروحانيات،
// ولو اتحوّل لحساب المستخدم بعدين مش هيلمس الواجهة.
const STORAGE = 'adhkar-mine'
const EMPTY: MyAdhkarState = { items: [] }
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
  }
}

export function myDhikrToday(item: MyDhikr, key = dateKey()) {
  return Math.max(0, Math.min(item.repeat, Number(item.log[key]) || 0))
}

export function myDhikrDays(item: MyDhikr) {
  return Object.values(item.log).filter((n) => (Number(n) || 0) > 0).length
}

export function useMyAdhkar() {
  const [state, setState] = useState<MyAdhkarState>(EMPTY)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const stored = readStore<MyAdhkarState>(STORAGE, EMPTY)
    setState({ items: Array.isArray(stored?.items) ? stored.items.map((item) => makeMyDhikr(item)) : [] })
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    writeStore(STORAGE, state)
  }, [state, ready])

  const upsert = useCallback((item: MyDhikr) => {
    setState((current) => {
      const exists = current.items.some((entry) => entry.id === item.id)
      return {
        items: exists
          ? current.items.map((entry) => (entry.id === item.id ? item : entry))
          : [...current.items, item],
      }
    })
  }, [])

  const remove = useCallback((id: string) => {
    setState((current) => ({ items: current.items.filter((entry) => entry.id !== id) }))
  }, [])

  const count = useCallback((id: string) => {
    const key = dateKey()
    setState((current) => ({
      items: current.items.map((entry) => {
        if (entry.id !== id) return entry
        const done = myDhikrToday(entry, key)
        if (done >= entry.repeat) return entry
        return { ...entry, log: { ...entry.log, [key]: done + 1 } }
      }),
    }))
  }, [])

  const undo = useCallback((id: string) => {
    const key = dateKey()
    setState((current) => ({
      items: current.items.map((entry) => {
        if (entry.id !== id) return entry
        const done = myDhikrToday(entry, key)
        if (!done) return entry
        const log = { ...entry.log }
        if (done <= 1) delete log[key]
        else log[key] = done - 1
        return { ...entry, log }
      }),
    }))
  }, [])

  return { state, ready, upsert, remove, count, undo }
}
