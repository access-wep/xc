'use client'

export interface DatePrefs {
  /** 0 = Sunday, 1 = Monday, 5 = Friday, 6 = Saturday */
  weekStart: number
  /** true = 12-hour clock with AM/PM, false = 24-hour clock */
  hour12: boolean
}

export const DATE_PREFS_KEY = 'fekrto-date-prefs'

export const DEFAULT_DATE_PREFS: DatePrefs = { weekStart: 6, hour12: true }

export const WEEK_START_OPTIONS = [6, 0, 1, 5]

export function readDatePrefs(): DatePrefs {
  if (typeof window === 'undefined') return DEFAULT_DATE_PREFS
  try {
    const raw = localStorage.getItem(DATE_PREFS_KEY)
    if (!raw) return DEFAULT_DATE_PREFS
    const parsed = JSON.parse(raw) as Partial<DatePrefs>
    return {
      weekStart: WEEK_START_OPTIONS.includes(Number(parsed.weekStart)) ? Number(parsed.weekStart) : DEFAULT_DATE_PREFS.weekStart,
      hour12: parsed.hour12 !== false,
    }
  } catch {
    return DEFAULT_DATE_PREFS
  }
}

export function writeDatePrefs(prefs: DatePrefs) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(DATE_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // storage guard
  }
}

/** Locale tag used for dates in the current site language. */
export function dateLocale(siteLocale: string): string {
  return siteLocale === 'en' ? 'en-GB' : 'ar-EG'
}

export function makeDateFormatters(locale: string, prefs: DatePrefs) {
  const tag = dateLocale(locale)
  const safe = (value: Date | string | number) => (value instanceof Date ? value : new Date(value))

  const fmtDate = (value: Date | string | number, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) => {
    try {
      return new Intl.DateTimeFormat(tag, options).format(safe(value))
    } catch {
      return ''
    }
  }

  const fmtTime = (value: Date | string | number) => {
    try {
      return new Intl.DateTimeFormat(tag, { hour: '2-digit', minute: '2-digit', hour12: prefs.hour12 }).format(safe(value))
    } catch {
      return ''
    }
  }

  const fmtDateTime = (value: Date | string | number) => `${fmtDate(value)} ${fmtTime(value)}`

  const fmtWeekday = (value: Date | string | number, style: 'long' | 'short' = 'long') => {
    try {
      return new Intl.DateTimeFormat(tag, { weekday: style }).format(safe(value))
    } catch {
      return ''
    }
  }

  const fmtMonthYear = (value: Date | string | number) => {
    try {
      return new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric' }).format(safe(value))
    } catch {
      return ''
    }
  }

  /** Format a stored "HH:MM" clock string using the 12/24-hour preference. */
  const fmtClock = (value: string | null | undefined) => {
    if (!value) return ''
    const [h, m] = String(value).split(':')
    const hour = Number(h)
    if (Number.isNaN(hour)) return String(value)
    if (!prefs.hour12) return `${String(hour).padStart(2, '0')}:${(m || '00').slice(0, 2)}`
    const suffix = hour < 12 ? (locale === 'en' ? 'AM' : 'ص') : locale === 'en' ? 'PM' : 'م'
    const display = hour % 12 === 0 ? 12 : hour % 12
    return `${display}:${(m || '00').slice(0, 2)} ${suffix}`
  }

  return { fmtDate, fmtTime, fmtDateTime, fmtWeekday, fmtMonthYear, fmtClock }
}

export type DateFormatters = ReturnType<typeof makeDateFormatters>
