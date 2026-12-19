'use client'

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  getDirection,
  getLocale,
  isLocale,
  translate,
  type Direction,
} from '@/locales'

interface LanguageContextValue {
  locale: string
  dir: Direction
  /** Translate a key. Falls back to the default locale, then to the key itself. */
  t: (key: string, vars?: Record<string, string | number>) => string
  /** Translate a literal source string (Arabic) through the `src:` dictionary; returns it unchanged when there is no entry. */
  tr: (text: string) => string
  /** Change the site language. Persists on the account when signed in, otherwise on this device. */
  setLocale: (code: string) => void
  /** True when the current choice is stored on the signed-in account. */
  savedOnAccount: boolean
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: DEFAULT_LOCALE,
  dir: getDirection(DEFAULT_LOCALE),
  t: (key, vars) => translate(DEFAULT_LOCALE, key, vars),
  tr: (text) => text,
  setLocale: () => {},
  savedOnAccount: false,
})

function applyToDocument(code: string) {
  if (typeof document === 'undefined') return
  const locale = getLocale(code)
  document.documentElement.lang = locale.code
  document.documentElement.dir = locale.dir
  const title = translate(code, 'meta.title')
  if (title && title !== 'meta.title') document.title = title
}

function writeCookie(code: string) {
  try {
    const maxAge = 60 * 60 * 24 * 365
    document.cookie = `${LOCALE_COOKIE}=${code}; path=/; max-age=${maxAge}; samesite=lax`
  } catch {
    // Cookie access guard
  }
}

export function LanguageProvider({
  initialLocale,
  children,
}: {
  initialLocale: string
  children: React.ReactNode
}) {
  const { user } = useAuth()
  const [locale, setLocaleState] = useState(isLocale(initialLocale) ? initialLocale : DEFAULT_LOCALE)
  const [savedOnAccount, setSavedOnAccount] = useState(false)
  const supabase = createClient()

  // Adopt the language saved on the account (any device) once we know the user.
  useEffect(() => {
    const accountLocale = (user?.user_metadata as Record<string, unknown> | undefined)?.locale
    if (typeof accountLocale === 'string' && isLocale(accountLocale)) {
      setLocaleState(accountLocale)
      setSavedOnAccount(true)
      writeCookie(accountLocale)
      applyToDocument(accountLocale)
    } else {
      setSavedOnAccount(false)
    }
  }, [user])

  // Keep the document in sync with the active language.
  useEffect(() => {
    applyToDocument(locale)
    try {
      localStorage.setItem(LOCALE_COOKIE, locale)
    } catch {
      // LocalStorage access guard
    }
  }, [locale])

  const setLocale = useCallback(
    (code: string) => {
      if (!isLocale(code)) return
      setLocaleState(code)
      writeCookie(code)
      applyToDocument(code)
      if (user) {
        setSavedOnAccount(true)
        supabase.auth.updateUser({ data: { locale: code } }).catch(() => {
          setSavedOnAccount(false)
        })
      }
    },
    [supabase, user]
  )

  const value = useMemo<LanguageContextValue>(
    () => ({
      locale,
      dir: getDirection(locale),
      t: (key, vars) => translate(locale, key, vars),
      tr: (text) => {
        if (!text) return text
        const key = `src:${text}`
        const out = translate(locale, key)
        return out === key ? text : out
      },
      setLocale,
      savedOnAccount,
    }),
    [locale, setLocale, savedOnAccount]
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

/** Shorthand: `const t = useT()`. */
export function useT() {
  return useContext(LanguageContext).t
}

/** Shorthand: `const tr = useTr()` for translating literal source strings. */
export function useTr() {
  return useContext(LanguageContext).tr
}
