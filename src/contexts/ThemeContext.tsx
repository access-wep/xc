'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'

export type Theme = 'light' | 'dark' | 'system'
export type Accent = 'indigo' | 'emerald' | 'cyan' | 'rose' | 'amber'

interface ThemeContextType {
  theme: Theme
  /** Resolved appearance after applying the system preference. */
  resolvedTheme: 'light' | 'dark'
  accent: Accent
  toggleTheme: () => void
  setTheme: (theme: Theme) => void
  setAccent: (accent: Accent) => void
}

const defaultThemeContext: ThemeContextType = {
  theme: 'light',
  resolvedTheme: 'light',
  accent: 'indigo',
  toggleTheme: () => {},
  setTheme: () => {},
  setAccent: () => {},
}

const ThemeContext = createContext<ThemeContextType>(defaultThemeContext)

const THEME_KEY = 'fekrto-theme'
const ACCENT_KEY = 'fekrto-accent'

function systemIsDark() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

function applyTheme(mode: Theme) {
  if (typeof document === 'undefined') return
  const dark = mode === 'dark' || (mode === 'system' && systemIsDark())
  document.documentElement.classList.toggle('dark', dark)
}

function applyAccent(accent: Accent) {
  if (typeof document === 'undefined') return
  document.documentElement.setAttribute('data-accent', accent)
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const [theme, setThemeState] = useState<Theme>('light')
  const [accent, setAccentState] = useState<Accent>('indigo')
  const supabase = createClient()

  // Read the device choice on mount.
  useEffect(() => {
    try {
      const stored = localStorage.getItem(THEME_KEY) as Theme | null
      const storedAccent = localStorage.getItem(ACCENT_KEY) as Accent | null
      const mode: Theme = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system'
      setThemeState(mode)
      applyTheme(mode)
      if (storedAccent) {
        setAccentState(storedAccent)
        applyAccent(storedAccent)
      }
    } catch (e) {
      // LocalStorage access guard
    }
  }, [])

  // The account wins over the device, so the choice follows the user between devices.
  useEffect(() => {
    const meta = (user?.user_metadata || {}) as Record<string, unknown>
    const accountTheme = meta.theme
    const accountAccent = meta.accent
    if (accountTheme === 'light' || accountTheme === 'dark' || accountTheme === 'system') {
      setThemeState(accountTheme)
      applyTheme(accountTheme)
      try { localStorage.setItem(THEME_KEY, accountTheme) } catch {}
    }
    if (typeof accountAccent === 'string') {
      setAccentState(accountAccent as Accent)
      applyAccent(accountAccent as Accent)
      try { localStorage.setItem(ACCENT_KEY, accountAccent as string) } catch {}
    }
  }, [user])

  // Follow the device appearance while the user is on "system".
  useEffect(() => {
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyTheme('system')
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [theme])

  const persist = (data: Record<string, string>) => {
    if (!user) return
    supabase.auth.updateUser({ data }).catch(() => {})
  }

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    applyTheme(newTheme)
    try { localStorage.setItem(THEME_KEY, newTheme) } catch {}
    persist({ theme: newTheme })
  }

  const setAccent = (newAccent: Accent) => {
    setAccentState(newAccent)
    applyAccent(newAccent)
    try { localStorage.setItem(ACCENT_KEY, newAccent) } catch {}
    persist({ accent: newAccent })
  }

  const toggleTheme = () => {
    const resolved = theme === 'system' ? (systemIsDark() ? 'dark' : 'light') : theme
    setTheme(resolved === 'light' ? 'dark' : 'light')
  }

  const resolvedTheme: 'light' | 'dark' = theme === 'system' ? (typeof window !== 'undefined' && systemIsDark() ? 'dark' : 'light') : theme

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, accent, toggleTheme, setTheme, setAccent }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  return context || defaultThemeContext
}
