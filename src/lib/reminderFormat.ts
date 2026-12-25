'use client'

import type { Reminder } from '@/lib/remindersApi'

const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

/** Arabic-Indic digits for Arabic, plain digits for English. */
export function num(value: number | string, locale: string): string {
  const text = String(value)
  if (locale === 'en') return text
  return text.replace(/[0-9]/g, digit => AR_DIGITS[Number(digit)] ?? digit)
}

export const WEEKDAY_SHORT: Record<'ar' | 'en', string[]> = {
  // index matches Date.getDay(): 0 = Sunday
  ar: ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
}

export const WEEKDAY_LETTER: Record<'ar' | 'en', string[]> = {
  ar: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
}

/** "04:30" -> "٤:٣٠ ص" (or "4:30 AM" in English). */
export function clockText(value: string | null | undefined, locale: string, hour12 = true): string {
  if (!value) return ''
  const [h, m] = value.split(':')
  const hour = Number(h)
  if (Number.isNaN(hour)) return value
  const minutes = (m ?? '00').slice(0, 2)
  if (!hour12) return num(`${String(hour).padStart(2, '0')}:${minutes}`, locale)
  const suffix = hour < 12 ? (locale === 'en' ? 'AM' : 'ص') : locale === 'en' ? 'PM' : 'م'
  const display = hour % 12 === 0 ? 12 : hour % 12
  return `${num(display, locale)}:${num(minutes, locale)} ${suffix}`
}

export function leadText(minutes: number | null, locale: string, prayer = false): string {
  if (!minutes) return locale === 'en' ? (prayer ? 'At the adhan' : 'At a set time') : prayer ? 'وقت الأذان' : 'وقت محدد'
  if (locale === 'en') {
    if (minutes === 60) return prayer ? 'an hour before the adhan' : 'an hour before'
    if (minutes === 120) return 'two hours before'
    return prayer ? `${minutes} min before the adhan` : `${minutes} min before`
  }
  if (minutes === 60) return prayer ? 'قبل الأذان بساعة' : 'قبلها بساعة'
  if (minutes === 120) return 'قبلها بساعتين'
  if (minutes === 30) return prayer ? 'قبل الأذان بـ٣٠ دقيقة' : 'قبلها بـ٣٠ دقيقة'
  if (minutes === 10) return prayer ? 'قبل الأذان بـ١٠ دقايق' : 'قبلها بـ١٠ دقايق'
  return prayer ? `قبل الأذان بـ${num(minutes, locale)} دقيقة` : `قبلها بـ${num(minutes, locale)} دقيقة`
}

export function leadSuffix(minutes: number | null, locale: string): string {
  if (!minutes) return ''
  if (locale === 'en') {
    if (minutes === 60) return 'an hour before it'
    if (minutes === 120) return 'two hours before it'
    return `${minutes} minutes before it`
  }
  if (minutes === 60) return 'بساعة'
  if (minutes === 120) return 'بساعتين'
  if (minutes === 30) return 'بـ٣٠ دقيقة'
  if (minutes === 10) return 'بـ١٠ دقايق'
  return `بـ${num(minutes, locale)} دقيقة`
}

export function weekdaysText(days: number[] | null, locale: string): string {
  const lang = locale === 'en' ? 'en' : 'ar'
  const list = (days ?? []).slice().sort((a, b) => a - b)
  if (list.length === 0) return ''
  if (list.length === 7) return locale === 'en' ? 'every day' : 'كل يوم'
  return list.map(day => WEEKDAY_SHORT[lang][day] ?? '').filter(Boolean).join(locale === 'en' ? ', ' : ' - ')
}

export function repeatText(reminder: Reminder, locale: string): string {
  const lang = locale === 'en' ? 'en' : 'ar'
  switch (reminder.recurrence) {
    case 'weekdays':
      return locale === 'en'
        ? `Certain days · ${weekdaysText(reminder.weekdays, locale)}`
        : `أيام محددة · ${weekdaysText(reminder.weekdays, locale)}`
    case 'weekly': {
      const anchor = new Date(`${reminder.anchor_date}T00:00:00`)
      const day = Number.isNaN(anchor.getTime()) ? '' : WEEKDAY_SHORT[lang][anchor.getDay()]
      return locale === 'en' ? `Every week · ${day}` : `كل أسبوع · ${day}`
    }
    case 'monthly':
      return locale === 'en' ? 'Every month' : 'كل شهر'
    case 'hours':
      return locale === 'en'
        ? `Every ${reminder.every_hours ?? 4} hours`
        : `كل ${num(reminder.every_hours ?? 4, locale)} ساعة`
    default:
      return locale === 'en' ? 'Every day' : 'كل يوم'
  }
}

export function summaryText(reminder: Reminder, locale: string): string {
  const time = clockText(reminder.at_time, locale)
  const repeat = repeatText(reminder, locale)

  // A prayer reminder is read against the adhan, and its time moves every day.
  if (reminder.prayer_key) {
    const lead = reminder.lead_minutes ?? 0
    if (locale === 'en') {
      return lead > 0
        ? `A reminder ${repeat.toLowerCase()} at ${time}, ${lead} minutes before the adhan of ${reminder.target_label}. Its time follows the adhan every day.`
        : `A reminder ${repeat.toLowerCase()} with the adhan of ${reminder.target_label}. Its time follows the adhan every day.`
    }
    return lead > 0
      ? `هيوصلك إشعار ${repeat} الساعة ${time}، قبل أذان ${reminder.target_label} بـ${num(lead, locale)} دقيقة. والميعاد بيتحدّث لوحده كل يوم على ميعاد الأذان.`
      : `هيوصلك إشعار ${repeat} مع أذان ${reminder.target_label}. والميعاد بيتحدّث لوحده كل يوم على ميعاد الأذان.`
  }

  if (reminder.timing_kind === 'before') {
    return locale === 'en'
      ? `You will get a reminder ${repeat.toLowerCase()} at ${time}, ${leadSuffix(reminder.lead_minutes, locale)} (${reminder.target_label}).`
      : `هيوصلك إشعار ${repeat} الساعة ${time}، قبل ${reminder.target_label} ${leadSuffix(reminder.lead_minutes, locale)}.`
  }
  const clause =
    reminder.recurrence === 'weekdays'
      ? `في أيام ${weekdaysText(reminder.weekdays, locale)}`
      : reminder.recurrence === 'weekly'
        ? `كل أسبوع · ${repeatText(reminder, locale).split('·')[1]?.trim() ?? ''}`
        : repeat
  return locale === 'en'
    ? `You will get a reminder at ${time} ${clause}, so you do not miss ${reminder.target_label}.`
    : `هيوصلك إشعار ${time} ${clause}، عشان ${reminder.target_label}.`
}

/** The nearest upcoming time in a short label, e.g. "٧:٠٠ ص". */
export function nextFireText(reminder: Reminder | null, locale: string, hour12 = true): string {
  if (!reminder) return ''
  return clockText(reminder.at_time, locale, hour12)
}
