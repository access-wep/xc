'use client'

// مكان مواقيت الصلاة: تلقائي من موقع الجهاز، أو يدوي من محافظات مصر،
// والاختيار بيتحفظ في حساب المستخدم عشان يفضل معاه على أي جهاز.

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { dateKey, readStore, writeStore } from './spiritualityStore'

export type PlaceMode = 'auto' | 'manual'

export interface Governorate {
  id: string
  name: string
  lat: number
  lon: number
}

// الـ٢٧ محافظة بإحداثيات عاصمة كل محافظة
export const EGYPT_GOVERNORATES: Governorate[] = [
  { id: 'cairo', name: 'القاهرة', lat: 30.0444, lon: 31.2357 },
  { id: 'giza', name: 'الجيزة', lat: 30.0131, lon: 31.2089 },
  { id: 'alexandria', name: 'الإسكندرية', lat: 31.2001, lon: 29.9187 },
  { id: 'qalyubia', name: 'القليوبية', lat: 30.4647, lon: 31.1848 },
  { id: 'port-said', name: 'بورسعيد', lat: 31.2653, lon: 32.3019 },
  { id: 'suez', name: 'السويس', lat: 29.9668, lon: 32.5498 },
  { id: 'ismailia', name: 'الإسماعيلية', lat: 30.5965, lon: 32.2715 },
  { id: 'damietta', name: 'دمياط', lat: 31.4165, lon: 31.8133 },
  { id: 'dakahlia', name: 'الدقهلية', lat: 31.0409, lon: 31.3785 },
  { id: 'sharkia', name: 'الشرقية', lat: 30.5877, lon: 31.502 },
  { id: 'gharbia', name: 'الغربية', lat: 30.7865, lon: 31.0004 },
  { id: 'menofia', name: 'المنوفية', lat: 30.554, lon: 31.009 },
  { id: 'beheira', name: 'البحيرة', lat: 31.0341, lon: 30.4682 },
  { id: 'kafr-el-sheikh', name: 'كفر الشيخ', lat: 31.1107, lon: 30.9388 },
  { id: 'beni-suef', name: 'بني سويف', lat: 29.0661, lon: 31.0994 },
  { id: 'fayoum', name: 'الفيوم', lat: 29.3084, lon: 30.8428 },
  { id: 'minya', name: 'المنيا', lat: 28.1099, lon: 30.7503 },
  { id: 'assiut', name: 'أسيوط', lat: 27.1809, lon: 31.1837 },
  { id: 'sohag', name: 'سوهاج', lat: 26.5591, lon: 31.6957 },
  { id: 'qena', name: 'قنا', lat: 26.1551, lon: 32.716 },
  { id: 'luxor', name: 'الأقصر', lat: 25.6872, lon: 32.6396 },
  { id: 'aswan', name: 'أسوان', lat: 24.0889, lon: 32.8998 },
  { id: 'red-sea', name: 'البحر الأحمر', lat: 27.2579, lon: 33.8116 },
  { id: 'new-valley', name: 'الوادي الجديد', lat: 25.4514, lon: 30.5464 },
  { id: 'matrouh', name: 'مطروح', lat: 31.3543, lon: 27.2373 },
  { id: 'north-sinai', name: 'شمال سيناء', lat: 31.1316, lon: 33.7984 },
  { id: 'south-sinai', name: 'جنوب سيناء', lat: 28.241, lon: 33.6222 },
]

export const CAIRO_GOVERNORATE = EGYPT_GOVERNORATES[0]

// طريقة الحساب: الهيئة المصرية العامة للمساحة (5) جوه مصر،
// وبره مصر الطريقة الافتراضية لـ Aladhan وهي رابطة العالم الإسلامي (3)
export const EGYPT_METHOD = 5
export const DEFAULT_METHOD = 3

export function methodForPlace(lat: number, lon: number) {
  const inEgypt = lat >= 22 && lat <= 31.7 && lon >= 24.7 && lon <= 36.9
  return inEgypt ? EGYPT_METHOD : DEFAULT_METHOD
}

export interface StoredPlace {
  mode: PlaceMode
  governorateId: string | null
  label: string
  lat: number
  lon: number
  updatedAt: number
}

export interface EffectivePlace extends StoredPlace {
  method: number
  isFallback: boolean
}

const STORAGE = 'prayer-place'
const TIMES_CACHE = 'prayer-times-cache'

const FALLBACK: StoredPlace = {
  mode: 'auto',
  governorateId: CAIRO_GOVERNORATE.id,
  label: CAIRO_GOVERNORATE.name,
  lat: CAIRO_GOVERNORATE.lat,
  lon: CAIRO_GOVERNORATE.lon,
  updatedAt: 0,
}

export function governorateById(id: string | null) {
  if (!id) return null
  return EGYPT_GOVERNORATES.find((entry) => entry.id === id) ?? null
}

function normalize(raw: Partial<StoredPlace> | null | undefined): StoredPlace {
  const mode: PlaceMode = raw?.mode === 'manual' ? 'manual' : 'auto'
  const gov = governorateById(raw?.governorateId ?? null)
  const lat = Number(raw?.lat)
  const lon = Number(raw?.lon)
  const hasPoint = Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
  if (mode === 'manual' && gov) {
    return { mode, governorateId: gov.id, label: gov.name, lat: gov.lat, lon: gov.lon, updatedAt: Number(raw?.updatedAt) || 0 }
  }
  if (mode === 'auto' && hasPoint) {
    const label = (raw?.label ?? '').trim() || 'موقعك الحالي'
    return { mode, governorateId: raw?.governorateId ?? null, label, lat, lon, updatedAt: Number(raw?.updatedAt) || 0 }
  }
  return { ...FALLBACK, updatedAt: Number(raw?.updatedAt) || 0 }
}

function effective(stored: StoredPlace): EffectivePlace {
  return {
    ...stored,
    method: methodForPlace(stored.lat, stored.lon),
    isFallback: stored.updatedAt === 0,
  }
}

interface RemoteRow {
  mode: string | null
  governorate_id: string | null
  place_label: string | null
  latitude: number | null
  longitude: number | null
  updated_at: string | null
}

function fromRemote(row: RemoteRow): StoredPlace {
  return normalize({
    mode: row.mode === 'manual' ? 'manual' : 'auto',
    governorateId: row.governorate_id,
    label: row.place_label ?? '',
    lat: Number(row.latitude),
    lon: Number(row.longitude),
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : 0,
  })
}

async function reverseLabel(lat: number, lon: number) {
  try {
    const response = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ar`
    )
    const json = await response.json()
    const city = String(json?.city || json?.locality || '').trim()
    const country = String(json?.countryName || '').trim()
    if (city) return city
    if (country) return country
  } catch {
    // من غير خدمة الأسماء، بنقول «موقعك الحالي»
  }
  return 'موقعك الحالي'
}

export type GeoStatus = 'idle' | 'asking' | 'denied' | 'error' | 'ready'

export function usePrayerPlace(options: { ask?: boolean } = {}) {
  const ask = options.ask !== false
  const [stored, setStored] = useState<StoredPlace>(FALLBACK)
  const [ready, setReady] = useState(false)
  const [synced, setSynced] = useState(false)
  const [status, setStatus] = useState<GeoStatus>('idle')
  const latest = useRef<StoredPlace>(FALLBACK)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const asked = useRef(false)

  const commit = useCallback((next: StoredPlace) => {
    latest.current = next
    setStored(next)
  }, [])

  const push = useCallback(async (value: StoredPlace) => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      await supabase.from('user_prayer_settings').upsert({
        user_id: user.id,
        mode: value.mode,
        governorate_id: value.governorateId,
        place_label: value.label,
        latitude: value.lat,
        longitude: value.lon,
        method: methodForPlace(value.lat, value.lon),
        updated_at: new Date(value.updatedAt || Date.now()).toISOString(),
      }, { onConflict: 'user_id' })
    } catch {
      // الشبكة وقعت: النسخة المحلية زي ما هي
    }
  }, [])

  const schedule = useCallback((value: StoredPlace) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => { void push(value) }, 600)
  }, [push])

  const save = useCallback((next: StoredPlace) => {
    const stamped = { ...next, updatedAt: Date.now() }
    commit(stamped)
    writeStore(STORAGE, stamped)
    schedule(stamped)
  }, [commit, schedule])

  // 1) النسخة المحلية فورًا
  useEffect(() => {
    const local = normalize(readStore<StoredPlace>(STORAGE, FALLBACK))
    commit(local)
    setReady(true)
  }, [commit])

  // 2) نسخة الحساب: الأحدث يفوز
  useEffect(() => {
    if (!ready) return
    let active = true
    void (async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (!user) return
        const { data, error } = await supabase
          .from('user_prayer_settings')
          .select('mode,governorate_id,place_label,latitude,longitude,updated_at')
          .maybeSingle()
        if (!active || error) return
        if (!data) {
          if (latest.current.updatedAt) await push(latest.current)
          setSynced(true)
          return
        }
        const remote = fromRemote(data as RemoteRow)
        if (remote.updatedAt > latest.current.updatedAt) {
          commit(remote)
          writeStore(STORAGE, remote)
        } else if (latest.current.updatedAt > remote.updatedAt) {
          await push(latest.current)
        }
        setSynced(true)
      } catch {
        // مفيش اتصال: بنكمل بالنسخة المحلية
      }
    })()
    return () => { active = false }
  }, [ready, commit, push])

  const requestAuto = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatus('error')
      return
    }
    setStatus('asking')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5))
        const lon = Number(position.coords.longitude.toFixed(5))
        void reverseLabel(lat, lon).then((label) => {
          save({ mode: 'auto', governorateId: null, label, lat, lon, updatedAt: Date.now() })
          setStatus('ready')
        })
      },
      (error) => {
        setStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'error')
      },
      { enableHighAccuracy: false, timeout: 12000, maximumAge: 10 * 60 * 1000 }
    )
  }, [save])

  const setManual = useCallback((id: string) => {
    const gov = governorateById(id)
    if (!gov) return
    save({ mode: 'manual', governorateId: gov.id, label: gov.name, lat: gov.lat, lon: gov.lon, updatedAt: Date.now() })
    setStatus('ready')
  }, [save])

  // 3) في الوضع التلقائي بنسأل الموقع مرة واحدة لما الصفحة تفتح
  useEffect(() => {
    if (!ask) return
    if (!ready || asked.current) return
    if (latest.current.mode !== 'auto') return
    asked.current = true
    requestAuto()
  }, [ask, ready, requestAuto])

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  return { place: effective(stored), ready, synced, status, requestAuto, setManual }
}

export interface Timings {
  Fajr: string
  Dhuhr: string
  Asr: string
  Maghrib: string
  Isha: string
}

const PRAYER_KEYS: (keyof Timings)[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']

function apiDate(key?: string) {
  const now = key ? new Date(`${key}T00:00:00`) : new Date()
  const day = String(now.getDate()).padStart(2, '0')
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${day}-${month}-${now.getFullYear()}`
}

/** The day key the store uses, moved by `offset` days. */
export function dayKeyOffset(offset = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}

/** One day's timings for one place, straight from Aladhan. */
export async function fetchPrayerTimings(
  place: { lat: number; lon: number; method: number },
  day: string
): Promise<Timings | null> {
  try {
    const response = await fetch(
      `https://api.aladhan.com/v1/timings?latitude=${place.lat}&longitude=${place.lon}` +
        `&method=${place.method}&date=${apiDate(day)}`
    )
    const json = await response.json()
    const timings = json?.data?.timings
    if (!timings) return null
    const next = {} as Timings
    for (const key of PRAYER_KEYS) next[key] = String(timings[key] ?? '').split(' ')[0]
    return next
  } catch {
    return null
  }
}

export function usePrayerTimings(place: { lat: number; lon: number; method: number }, day?: string) {
  const [times, setTimes] = useState<Timings | null>(null)
  const [loading, setLoading] = useState(true)
  const dayKey = day ?? dateKey()
  const cacheKey = `${dayKey}|${place.lat.toFixed(3)}|${place.lon.toFixed(3)}|${place.method}`

  useEffect(() => {
    let active = true
    const cache = readStore<Record<string, Timings>>(TIMES_CACHE, {})
    if (cache[cacheKey]) {
      setTimes(cache[cacheKey])
      setLoading(false)
    } else {
      setLoading(true)
    }
    const url =
      `https://api.aladhan.com/v1/timings?latitude=${place.lat}&longitude=${place.lon}` +
      `&method=${place.method}&date=${apiDate(dayKey)}`
    fetch(url)
      .then((response) => response.json())
      .then((json) => {
        const timings = json?.data?.timings
        if (!active || !timings) return
        const next = {} as Timings
        for (const key of PRAYER_KEYS) next[key] = String(timings[key] ?? '').split(' ')[0]
        setTimes(next)
        setLoading(false)
        const all = readStore<Record<string, Timings>>(TIMES_CACHE, {})
        writeStore(TIMES_CACHE, { ...all, [cacheKey]: next })
      })
      .catch(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [cacheKey, place.lat, place.lon, place.method])

  return { times, loading }
}
