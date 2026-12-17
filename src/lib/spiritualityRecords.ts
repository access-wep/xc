export const TABLES = {
  wird: 'user_wirds', progress: 'user_wird_progress', prayers: 'user_prayer_logs',
  fasting: 'user_fasting_logs', charity: 'user_charity_logs', adhkar: 'user_adhkar_counts',
  preferences: 'user_spirituality_preferences',
} as const

export type Table = (typeof TABLES)[keyof typeof TABLES]
export type Collection = 'wirds' | 'prayers' | 'fasting' | 'charity' | 'adhkar' | 'quran'
export type Json = string | number | boolean | Json[] | { [key: string]: Json }
export type RecordData = { table: Table; record_key: string; day: string | null; payload: Json | null }
export type RemoteRecord = RecordData & { revision: number }
export type Records = Map<string, RecordData>

export interface Wird {
  id: string
  name: string
  fromPage: number
  toPage: number
  pagesPerDay: number
  reminderOn: boolean
  reminderTime: string
  days: boolean[]
  startDate: string
  log: Record<string, number>
}
export type WirdsState = { items: Wird[]; activeId: string | null }
export type QuranState = { page: number; numerals: 'en' | 'ar'; night: boolean; bookmark: number | null }
export const QURAN_DEFAULT: QuranState = { page: 1, numerals: 'en', night: false, bookmark: null }

type Dict = Record<string, unknown>
const dictionary = (v: unknown): Dict => (v && typeof v === 'object' && !Array.isArray(v)) ? v as Dict : {}
const safeKey = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 100 && !['__proto__', 'constructor', 'prototype'].includes(v)
const isDay = (v: string) => {
  if (!/^\d{4}-\d\d-\d\d$/.test(v) || v < '0001-01-01') return false
  const parsed = new Date(`${v}T00:00:00Z`)
  return !Number.isNaN(+parsed) && parsed.toISOString().slice(0, 10) === v
}
const validPage = (v: unknown): v is number => Number.isInteger(v) && Number(v) >= 1 && Number(v) <= 604
const positive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0
const count = (v: unknown): v is number => Number.isSafeInteger(v) && Number(v) >= 0

export const composite = ({ table, record_key }: Pick<RecordData, 'table' | 'record_key'>) => `${table}:${record_key}`
export const same = (a: RecordData | undefined, b: RecordData | undefined) => a?.day === b?.day && JSON.stringify(a?.payload) === JSON.stringify(b?.payload)
export const COLLECTION_TABLES: Record<Collection, Table[]> = {
  wirds: [TABLES.wird, TABLES.progress, TABLES.preferences], prayers: [TABLES.prayers],
  fasting: [TABLES.fasting, TABLES.preferences], charity: [TABLES.charity],
  adhkar: [TABLES.adhkar], quran: [TABLES.preferences],
}

export function pack(kind: Collection, value: unknown, legacy = false): Records {
  const out: Records = new Map()
  const object = dictionary(value)
  const add = (table: Table, day: string | null, keys: string[], payload: Json) => {
    if (day !== null && !isDay(day)) return
    const row = { table, record_key: JSON.stringify(keys), day, payload }
    if (row.record_key.length <= 320) out.set(composite(row), row)
  }
  const pref = (key: string, payload: Json) => add(TABLES.preferences, null, [`${kind}.${key}`], payload)

  if (kind === 'wirds') {
    const items = Array.isArray(object.items) ? object.items : []
    items.forEach((raw: unknown, order: number) => {
      const w = dictionary(raw)
      const id = w.id
      if (!safeKey(id) || !validPage(w.fromPage) || !validPage(w.toPage) || w.fromPage > w.toPage || !positive(w.pagesPerDay)) return
      if (typeof w.startDate !== 'string' || !isDay(w.startDate)) return
      add(TABLES.wird, null, [id], {
        name: typeof w.name === 'string' ? w.name : '', fromPage: w.fromPage, toPage: w.toPage,
        pagesPerDay: w.pagesPerDay, reminderOn: w.reminderOn === true,
        reminderTime: typeof w.reminderTime === 'string' ? w.reminderTime : '05:30',
        days: Array.isArray(w.days) ? w.days.map(Boolean) : Array(7).fill(true),
        startDate: w.startDate, order,
      })
      for (const [day, pages] of Object.entries(dictionary(w.log))) {
        if (positive(pages)) add(TABLES.progress, day, [id, day], pages)
      }
    })
    if (safeKey(object.activeId)) pref('activeId', object.activeId)
  } else if (kind === 'prayers') {
    for (const [day, prayers] of Object.entries(object)) {
      for (const [id, status] of Object.entries(dictionary(prayers))) {
        if (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].includes(id) && (status === 'jamaa' || status === 'ontime' || status === 'missed')) {
          add(TABLES.prayers, day, [day, id], status)
        }
      }
    }
  } else if (kind === 'fasting') {
    for (const [day, mark] of Object.entries(dictionary(object.fasts))) {
      if (mark === 'done' || mark === 'planned') add(TABLES.fasting, day, [day, 'fast'], mark)
    }
    for (const [day, extras] of Object.entries(dictionary(object.sunan))) {
      for (const [name, value] of Object.entries(dictionary(extras))) {
        if (value === true && safeKey(name)) add(TABLES.fasting, day, [day, name], true)
      }
    }
    if (count(object.qada) && (!legacy || object.qada !== 0)) pref('qada', object.qada)
    if (count(object.qadaTarget) && (!legacy || object.qadaTarget !== 30)) pref('qadaTarget', object.qadaTarget)
  } else if (kind === 'charity') {
    const entries = Array.isArray(object.entries) ? object.entries : []
    entries.forEach((raw: unknown) => {
      const e = dictionary(raw)
      if (safeKey(e.id) && typeof e.date === 'string' && positive(e.amount) && typeof e.note === 'string') {
        add(TABLES.charity, e.date, [e.id], { amount: e.amount, note: e.note })
      }
    })
  } else if (kind === 'adhkar') {
    for (const [bucket, entries] of Object.entries(object)) {
      const day = bucket.slice(0, 10)
      const group = bucket.slice(11)
      if (bucket[10] !== '-' || !safeKey(group)) continue
      for (const [id, n] of Object.entries(dictionary(entries))) {
        if (safeKey(id) && count(n)) add(TABLES.adhkar, day, [day, group, id], n)
      }
    }
  } else if (kind === 'quran') {
    if (validPage(object.page)) pref('page', object.page)
    if (object.numerals === 'en' || object.numerals === 'ar') pref('numerals', object.numerals)
    if (typeof object.night === 'boolean') pref('night', object.night)
    if (validPage(object.bookmark)) pref('bookmark', object.bookmark)
  }
  return out
}

export function unpack<T>(kind: Collection, records: Iterable<RecordData>, fallback: T): T {
  const rows = Array.from(records).filter(row => row.payload !== null)
  const data: Dict = Object.create(null)
  const prefs: Dict = Object.create(null)
  for (const row of rows) {
    let parts: unknown
    try { parts = JSON.parse(row.record_key) } catch { continue }
    if (!Array.isArray(parts) || !parts.every(safeKey)) continue
    const [first, second, third] = parts as string[]
    if (row.table === TABLES.preferences) {
      if (first?.startsWith(`${kind}.`)) prefs[first.slice(kind.length + 1)] = row.payload
      continue
    }
    if (row.table === TABLES.wird && kind === 'wirds' && first) {
      const log = dictionary(data[first]).log ?? Object.create(null)
      data[first] = { ...dictionary(row.payload), id: first, log }
    } else if (row.table === TABLES.progress && kind === 'wirds' && first && second) {
      const item = dictionary(data[first])
      const log = dictionary(item.log)
      log[second] = row.payload
      data[first] = { ...item, log }
    } else if (row.table === TABLES.prayers && kind === 'prayers' && first && second) {
      const day = dictionary(data[first]); day[second] = row.payload; data[first] = day
    } else if (row.table === TABLES.fasting && kind === 'fasting' && first && second) {
      const day = dictionary(data[first]); day[second] = row.payload; data[first] = day
    } else if (row.table === TABLES.charity && kind === 'charity' && first && row.day) {
      data[first] = { ...dictionary(row.payload), id: first, date: row.day }
    } else if (row.table === TABLES.adhkar && kind === 'adhkar' && first && second && third) {
      const key = `${first}-${second}`
      const bucket = dictionary(data[key]); bucket[third] = row.payload; data[key] = bucket
    }
  }
  if (kind === 'wirds') {
    const items = Object.values(data).map(dictionary).filter(w => safeKey(w.id))
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0) || String(a.id).localeCompare(String(b.id)))
      .map(item => { const wird = { ...item }; delete wird.order; return wird })
    const activeId = items.some(w => w.id === prefs.activeId) ? prefs.activeId : items[0]?.id ?? null
    return { items, activeId } as T
  }
  if (kind === 'fasting') {
    const fasts: Dict = Object.create(null)
    const sunan: Dict = Object.create(null)
    for (const [day, value] of Object.entries(data)) {
      const { fast, ...extra } = dictionary(value)
      if (fast === 'done' || fast === 'planned') fasts[day] = fast
      if (Object.keys(extra).length) sunan[day] = extra
    }
    return { ...dictionary(fallback), fasts, sunan, ...prefs } as T
  }
  if (kind === 'charity') return { entries: Object.values(data).sort((a, b) => String(dictionary(b).id).localeCompare(String(dictionary(a).id))) } as T
  if (kind === 'quran') return {
    ...QURAN_DEFAULT,
    ...(validPage(prefs.page) && { page: prefs.page }),
    ...(validPage(prefs.bookmark) && { bookmark: prefs.bookmark }),
    ...((prefs.numerals === 'en' || prefs.numerals === 'ar') && { numerals: prefs.numerals }),
    ...(typeof prefs.night === 'boolean' && { night: prefs.night }),
  } as T
  return data as T
}
