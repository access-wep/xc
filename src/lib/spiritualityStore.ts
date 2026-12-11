'use client'

import { useEffect, useRef, useState } from 'react'

const PREFIX = 'fekrto-spiritual-'

export function storeKey(name: string) {
  return PREFIX + name
}

export function readStore<T>(name: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(storeKey(name))
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeStore<T>(name: string, value: T) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(storeKey(name), JSON.stringify(value))
  } catch {
    // التخزين المحلي ممكن يكون مقفول — بنكمل من غير ما نكسر الصفحة
  }
}

export function useStoredState<T>(name: string, initial: T) {
  const initialRef = useRef(initial)
  const [value, setValue] = useState<T>(initial)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setValue(readStore(name, initialRef.current))
    setReady(true)
  }, [name])

  useEffect(() => {
    if (!ready) return
    writeStore(name, value)
  }, [name, ready, value])

  return [value, setValue, ready] as const
}

export function dateKey(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

export function parseKey(key: string): Date {
  return new Date(`${key}T00:00:00`)
}

export function daysBetween(startKey: string, endKey: string): number {
  return Math.round((parseKey(endKey).getTime() - parseKey(startKey).getTime()) / 86400000)
}

export const WEEKDAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
export const WEEKDAYS_SHORT = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت']

export function formatNumber(value: number, digits = 0): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function formatPercent(value: number): string {
  return `${formatNumber(Math.round(value))}%`
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function hijriParts(date: Date = new Date()) {
  try {
    const formatter = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    })
    const parts = formatter.formatToParts(date)
    const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? 0)
    return { day: pick('day'), month: pick('month'), year: pick('year') }
  } catch {
    return { day: 0, month: 0, year: 0 }
  }
}

const HIJRI_MONTHS = [
  'مُحَرَّم',
  'صَفَر',
  'رَبيع الأول',
  'رَبيع الآخر',
  'جُمادى الأولى',
  'جُمادى الآخرة',
  'رَجَب',
  'شَعْبان',
  'رَمَضان',
  'شَوّال',
  'ذو القَعْدة',
  'ذو الحِجّة',
]

export function hijriMonthName(month: number): string {
  if (month < 1 || month > 12) return ''
  return HIJRI_MONTHS[month - 1]
}
