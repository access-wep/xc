'use client'

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore, type SetStateAction } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { createClient } from '@/lib/supabase/client'
import {
  COLLECTION_TABLES, TABLES, composite, pack, same, unpack,
  type Collection, type RecordData, type RemoteRecord, type Table,
} from './spiritualityRecords'

type Pending = { id: string; base: number; data: RecordData }
type Snapshot = { remote: RemoteRecord[]; pending: Pending[]; ready: boolean }
const EMPTY: Snapshot = { remote: [], pending: [], ready: false }
const SELECT = 'record_key,day,payload,revision'
const BATCH = 250
const STORAGE = 'fekrto-spiritual-account-v1:'
const LEGACY = 'fekrto-spiritual-'
const COLLECTIONS = Object.keys(COLLECTION_TABLES) as Collection[]
const entries = new Map<string, AccountCollection>()
const imports = new Map<string, Promise<void>>()
let scopeVersion = 0

function load<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw) as T
  } catch { return fallback }
}
function store(key: string, value: unknown): boolean {
  try { window.localStorage.setItem(key, JSON.stringify(value)); return true } catch { return false }
}
const scope = (userId: string, kind: Collection) => `${STORAGE}${userId}:${kind}`
const merge = (previous: Iterable<RemoteRecord>, next: Iterable<RemoteRecord>) => {
  const rows = new Map(Array.from(previous).map(r => [composite(r), r]))
  for (const row of Array.from(next)) {
    const key = composite(row)
    if ((rows.get(key)?.revision ?? 0) <= row.revision) rows.set(key, row)
  }
  return Array.from(rows.values())
}
const withPending = (snapshot: Snapshot) => {
  const values = new Map<string, RecordData>(snapshot.remote.map(r => [composite(r), r]))
  snapshot.pending.forEach(p => values.set(composite(p.data), p.data))
  return values.values()
}

async function readRows(userId: string, table: Table, kind: Collection): Promise<RemoteRecord[]> {
  const client = createClient()
  const out: RemoteRecord[] = []
  for (let low = 0; ; low += BATCH) {
    let query = client.from(table).select(SELECT).eq('user_id', userId)
    if (table === TABLES.preferences) query = query.like('record_key', `["${kind}.%`)
    const { data, error } = await query.order('record_key').range(low, low + BATCH - 1)
    if (error) throw error
    for (const row of data) out.push({ ...row, table } as RemoteRecord)
    if (data.length < BATCH) return out
  }
}

async function writePending(userId: string, { data, base }: Pending): Promise<RemoteRecord> {
  const client = createClient()
  const { table, record_key, payload, day } = data
  const result = base === 0
    ? await client.from(table).upsert({ user_id: userId, record_key, payload, day }, {
      onConflict: 'user_id,record_key', ignoreDuplicates: true,
    }).select(SELECT).maybeSingle()
    : await client.from(table).update({ payload, day }).eq('user_id', userId)
      .eq('record_key', record_key).eq('revision', base).select(SELECT).maybeSingle()
  if (result.error) throw result.error
  if (result.data) return { ...result.data, table } as RemoteRecord
  // A newer write, tombstone, or a previously acknowledged retry wins the same cell.
  const latest = await client.from(table).select(SELECT).eq('user_id', userId).eq('record_key', record_key).single()
  if (latest.error) throw latest.error
  return { ...latest.data, table } as RemoteRecord
}

class AccountCollection {
  private snapshot = EMPTY
  private listeners = new Set<() => void>()
  private task: Promise<void> | null = null
  private timer: number | undefined
  private retry = 1500
  private online = () => { void this.sync() }
  private storage = (event: StorageEvent) => {
    if (event.key !== this.key && !event.key?.startsWith(this.pendingPrefix)) return
    this.refreshCache()
  }

  readonly key: string
  private readonly pendingPrefix: string
  private unsaved = new Map<string, Pending>()
  constructor(readonly userId: string, readonly kind: Collection) {
    this.key = scope(userId, kind)
    this.pendingPrefix = `${this.key}:pending:`
  }

  private pendingKey(operation: Pending) {
    return this.pendingPrefix + encodeURIComponent(composite(operation.data))
  }

  private refreshCache() {
    const remote = load<RemoteRecord[]>(this.key, [])
    const pending = new Map(this.unsaved)
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i)
        if (!key?.startsWith(this.pendingPrefix)) continue
        const operation = load<Pending | null>(key, null)
        if (operation) pending.set(key, operation)
      }
    } catch { /* storage blocked, use the in-memory queue */ }
    this.publish({ remote: merge(this.snapshot.remote, remote), pending: Array.from(pending.values()), ready: true }, false)
  }

  private savePending(operation: Pending) {
    const key = this.pendingKey(operation)
    if (store(key, operation)) this.unsaved.delete(key)
    else this.unsaved.set(key, operation)
  }

  private settle(operation: Pending, row: RemoteRecord) {
    const key = this.pendingKey(operation)
    const latest = this.unsaved.get(key) || load<Pending | null>(key, null)
    if (latest?.id === operation.id) {
      this.unsaved.delete(key)
      try { window.localStorage.removeItem(key) } catch { /* storage blocked */ }
    } else if (latest && same(row, operation.data)) {
      this.savePending({ ...latest, base: row.revision })
    }
  }

  hasPending(data: RecordData): boolean {
    const key = this.pendingPrefix + encodeURIComponent(composite(data))
    return this.unsaved.has(key) || Boolean(load(key, null))
  }
  getSnapshot = () => this.snapshot

  private publish(snapshot: Snapshot, persist = true) {
    this.snapshot = snapshot
    if (persist) store(this.key, merge(load<RemoteRecord[]>(this.key, []), snapshot.remote))
    this.listeners.forEach(callback => callback())
  }

  subscribe = (callback: () => void) => {
    this.listeners.add(callback)
    if (this.listeners.size === 1) {
      this.refreshCache()
      window.addEventListener('online', this.online)
      window.addEventListener('focus', this.online)
      window.addEventListener('storage', this.storage)
    }
    return () => {
      this.listeners.delete(callback)
      if (this.listeners.size > 0) return
      window.removeEventListener('online', this.online)
      window.removeEventListener('focus', this.online)
      window.removeEventListener('storage', this.storage)
      if (!this.snapshot.pending.length) window.clearTimeout(this.timer)
    }
  }

  edit<T>(action: SetStateAction<T>, fallback: T) {
    if (!this.snapshot.ready) return
    this.refreshCache()
    const old = unpack(this.kind, withPending(this.snapshot), fallback)
    const next = typeof action === 'function' ? (action as (value: T) => T)(old) : action
    if (Object.is(old, next)) return
    const before = pack(this.kind, old)
    const after = pack(this.kind, next)
    const pending = new Map(this.snapshot.pending.map(row => [composite(row.data), row]))
    const remote = new Map(this.snapshot.remote.map(row => [composite(row), row]))
    let changed = false
    for (const key of Array.from(new Set([...Array.from(before.keys()), ...Array.from(after.keys())]))) {
      const previous = before.get(key)
      const updated = after.get(key)
      if (same(previous, updated)) continue
      const data = updated ?? { ...previous!, payload: null }
      const base = pending.get(key)?.base ?? remote.get(key)?.revision ?? 0
      const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`
      const operation = { id, data, base }
      pending.set(key, operation)
      this.savePending(operation)
      changed = true
    }
    if (changed) {
      this.publish({ ...this.snapshot, pending: Array.from(pending.values()) })
      this.schedule(300)
    }
  }

  private schedule(delay: number) {
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(() => { void this.sync() }, delay)
  }

  sync = () => {
    if (this.task) return this.task
    this.task = this.run().finally(() => { this.task = null })
    return this.task
  }

  private async run() {
    if (this.listeners.size === 0 && !this.snapshot.pending.length) return
    try {
      this.refreshCache()
      // Authentication and RLS guard both the stored offline queue and every fetch; never send to a switched account.
      const { data: { user } } = await createClient().auth.getUser()
      if (user?.id !== this.userId) return
      const next = (await Promise.all(COLLECTION_TABLES[this.kind].map(table => readRows(this.userId, table, this.kind)))).flat()
      this.publish({ ...this.snapshot, remote: merge(this.snapshot.remote, next) })
      // Bound activity per pass. Keep any queue accepted during the request for the next pass.
      for (const operation of this.snapshot.pending.slice(0, 80)) {
        if (!this.snapshot.pending.some(p => p.id === operation.id)) continue
        const row = await writePending(this.userId, operation)
        this.settle(operation, row)
        this.publish({ ...this.snapshot, remote: merge(this.snapshot.remote, [row]) })
        this.refreshCache()
      }
      this.retry = 1500
      if (this.snapshot.pending.length) this.schedule(300)
    } catch {
      if (this.listeners.size || this.snapshot.pending.length) {
        this.schedule(this.retry)
        this.retry = Math.min(this.retry * 2, 60000)
      }
    }
  }
}

function legacyPayload(kind: Collection) {
  if (kind === 'quran') {
    const raw = (key: string) => window.localStorage.getItem(`fekrto-quran-${key}`)
    try {
      const night = raw('night')
      return { page: Number(raw('last-page')), bookmark: Number(raw('bookmark')), numerals: raw('numerals'),
        night: night === '1' ? true : night === '0' ? false : undefined }
    } catch { return {} }
  }
  const value = load<Record<string, unknown> | null>(LEGACY + kind, null)
  if (kind !== 'wirds' || Array.isArray(value?.items)) return value
  const earlier = load<{ startDate?: string; log?: Record<string, number>; planDays?: number } | null>(LEGACY + 'wird', null)
  if (!earlier?.log) return value
  const keys = Object.keys(earlier.log).filter(key => /^\d{4}-\d\d-\d\d$/.test(key)).sort()
  const startDate = earlier.startDate || keys[0] || new Date().toISOString().slice(0, 10)
  const id = `legacy-wird-${startDate}`
  return { activeId: id, items: [{ id, name: 'ورد الفجر', fromPage: 1, toPage: 604,
    pagesPerDay: Math.min(604, Math.max(1, Math.ceil(604 / (Number(earlier.planDays) || 30)))), reminderOn: false,
    reminderTime: '05:30', days: Array(7).fill(true), startDate, log: earlier.log }] }
}

async function tryLegacyImport(userId: string, identity: string, version: number) {
  const claimKey = `${STORAGE}legacy-claim`
  const decisionKey = `${STORAGE}legacy-decision:${userId}`
  const work = async () => {
    if (version !== scopeVersion) return
    const claim = load<{ userId: string; done: boolean } | null>(claimKey, null)
    if (claim?.done || (claim && claim.userId !== userId) || load(decisionKey, false)) return
    const records = COLLECTIONS.flatMap(kind => Array.from(pack(kind, legacyPayload(kind), true).values()))
    if (!records.length) return
    const client = createClient()
    const { data: { user } } = await client.auth.getUser()
    if (user?.id !== userId || version !== scopeVersion) return
    if (!claim) {
      const ok = window.confirm(`فيه بيانات روحانيات قديمة محفوظة على المتصفح ده. هل البيانات دي بتاعتك وتحب تضيف الناقص منها إلى حساب ${identity}؟ الموجود على الحساب والنسخة القديمة هنا مش هيتغيّروا.`)
      if (!ok) { store(decisionKey, true); return }
      // Never upload if the ownership confirmation cannot be recorded for safe resumptions.
      if (!store(claimKey, { userId, done: false })) return
    }
    for (const table of Object.values(TABLES)) {
      const rows = records.filter(record => record.table === table && !Array.from(entries.values()).some(entry => entry.userId === userId && entry.hasPending(record)))
      for (let i = 0; i < rows.length; i += BATCH) {
        if (version !== scopeVersion) return
        const rowsToInsert = rows.slice(i, i + BATCH).map(({ record_key, payload, day }) => ({ user_id: userId, record_key, payload, day }))
        const { error } = await client.from(table).upsert(rowsToInsert, { onConflict: 'user_id,record_key', ignoreDuplicates: true })
        if (error) throw error
      }
    }
    store(claimKey, { userId, done: true })
    for (const entry of Array.from(entries.values())) if (entry.userId === userId) void entry.sync()
  }
  // Do not guess a legacy owner in browsers that cannot safely coordinate claims across tabs.
  if (navigator.locks) await navigator.locks.request(`${STORAGE}legacy`, work)
}

let lastAuth: string | null = null
function checkLegacy(userId: string, identity: string) {
  if (imports.has(userId)) return
  const version = scopeVersion
  const task = tryLegacyImport(userId, identity, version).catch(() => {
    // Leave confirmed imports resumable after a connectivity failure. No source keys are removed.
  }).finally(() => imports.delete(userId))
  imports.set(userId, task)
}

const getEmpty = () => EMPTY
const noSubscribe = () => () => {}

export function useAccountSpirituality<T>(kind: Collection, initial: T) {
  const { user } = useAuth()
  const id = user?.id
  const initialRef = useRef(initial)
  const entry = useMemo(() => {
    if (typeof window === 'undefined' || !id) return null
    const key = scope(id, kind)
    const existing = entries.get(key)
    if (existing) return existing
    const created = new AccountCollection(id, kind)
    entries.set(key, created)
    return created
  }, [id, kind])
  const snapshot = useSyncExternalStore(entry?.subscribe ?? noSubscribe, entry?.getSnapshot ?? getEmpty, getEmpty)

  useEffect(() => {
    if (entry) void entry.sync()
  }, [entry])

  const value = useMemo(() => snapshot.ready ? unpack(kind, withPending(snapshot), initialRef.current) : initialRef.current, [kind, snapshot])
  const set = useCallback((action: SetStateAction<T>) => entry?.edit(action, initialRef.current), [entry])
  return [value, set, snapshot.ready] as const
}

export function useLegacySpiritualityImport() {
  const brand = useSiteBrand()
  const { user } = useAuth()
  const id = user?.id
  const identity = user?.email || user?.phone || `${brand.ar} المفتوح دلوقتي`
  useEffect(() => {
    if (lastAuth !== (id ?? null)) { lastAuth = id ?? null; scopeVersion++ }
    if (!id) return
    const start = () => checkLegacy(id, identity)
    start()
    window.addEventListener('online', start)
    window.addEventListener('focus', start)
    return () => {
      window.removeEventListener('online', start)
      window.removeEventListener('focus', start)
    }
  }, [id, identity])
}
