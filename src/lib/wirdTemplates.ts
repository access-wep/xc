'use client'

import { QURAN_PAGES_TOTAL } from './quran'
import { makeWird, type Wird } from './wirdsStore'

export type TemplateIcon = 'sunrise' | 'moon' | 'sun' | 'calendar' | 'sparkles'

export interface WirdTemplate {
  id: string
  name: string
  label?: string
  note: string
  pagesPerDay: number
  fromPage: number
  toPage: number
  days: boolean[]
  icon: TemplateIcon
  badge?: string
}

// ترتيب الأيام زي باقي الموقع: 0 = الأحد ... 5 = الجمعة ... 6 = السبت
const ALL_DAYS = [true, true, true, true, true, true, true]
const FRIDAY_ONLY = [false, false, false, false, false, true, false]

export const KHATMA_TEMPLATES: WirdTemplate[] = [
  {
    id: 'khatma-30',
    name: 'ختمة 30 يوم',
    label: '30 يوم',
    note: '21 صفحة كل يوم',
    pagesPerDay: 21,
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    days: ALL_DAYS,
    icon: 'sun',
  },
  {
    id: 'khatma-60',
    name: 'ختمة 60 يوم',
    label: '60 يوم',
    note: '11 صفحة كل يوم',
    pagesPerDay: 11,
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    days: ALL_DAYS,
    icon: 'moon',
  },
]

export const DAILY_TEMPLATES: WirdTemplate[] = [
  {
    id: 'juz-weekly',
    name: 'جزء كل أسبوع',
    note: '20 صفحة كل جمعة · 30 جزء في السنة',
    pagesPerDay: 20,
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    days: FRIDAY_ONLY,
    icon: 'calendar',
  },
  {
    id: 'fajr',
    name: 'ورد الفجر',
    note: '5 صفحات كل يوم · بعد الفجر',
    pagesPerDay: 5,
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    days: ALL_DAYS,
    icon: 'sunrise',
  },
  {
    id: 'ramadan',
    name: 'ورد رمضان',
    note: '21 صفحة كل يوم · ختمة في الشهر',
    pagesPerDay: 21,
    fromPage: 1,
    toPage: QURAN_PAGES_TOTAL,
    days: ALL_DAYS,
    icon: 'moon',
    badge: 'رمضان',
  },
]

export function wirdFromTemplate(template: WirdTemplate): Wird {
  return makeWird({
    name: template.name,
    fromPage: template.fromPage,
    toPage: template.toPage,
    pagesPerDay: template.pagesPerDay,
    days: [...template.days],
    reminderOn: false,
  })
}
