'use client'

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import {
  DEFAULT_DATE_PREFS,
  makeDateFormatters,
  readDatePrefs,
  writeDatePrefs,
  type DateFormatters,
  type DatePrefs,
} from '@/lib/dateFormat'

interface DateFormatContextValue extends DateFormatters {
  prefs: DatePrefs
  setPrefs: (prefs: DatePrefs) => void
}

const fallback = makeDateFormatters('ar', DEFAULT_DATE_PREFS)

const DateFormatContext = createContext<DateFormatContextValue>({
  ...fallback,
  prefs: DEFAULT_DATE_PREFS,
  setPrefs: () => {},
})

export function DateFormatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const { locale } = useLanguage()
  const [prefs, setPrefsState] = useState<DatePrefs>(DEFAULT_DATE_PREFS)
  const supabase = createClient()

  useEffect(() => {
    setPrefsState(readDatePrefs())
  }, [])

  // The account preference wins over the device.
  useEffect(() => {
    const stored = (user?.user_metadata as Record<string, unknown> | undefined)?.datePrefs
    if (stored && typeof stored === 'object') {
      const value = stored as Partial<DatePrefs>
      const next: DatePrefs = {
        weekStart: typeof value.weekStart === 'number' ? value.weekStart : DEFAULT_DATE_PREFS.weekStart,
        hour12: value.hour12 !== false,
      }
      setPrefsState(next)
      writeDatePrefs(next)
    }
  }, [user])

  const setPrefs = (next: DatePrefs) => {
    setPrefsState(next)
    writeDatePrefs(next)
    if (user) {
      supabase.auth.updateUser({ data: { datePrefs: next } }).catch(() => {})
    }
  }

  const formatters = useMemo(() => makeDateFormatters(locale, prefs), [locale, prefs])

  const value = useMemo<DateFormatContextValue>(() => ({ ...formatters, prefs, setPrefs }), [formatters, prefs])

  return <DateFormatContext.Provider value={value}>{children}</DateFormatContext.Provider>
}

export function useDateFormat() {
  return useContext(DateFormatContext)
}
