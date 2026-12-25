'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { DEFAULT_ADHAN_TRACK } from '@/lib/adhan'
import { loadSettings, saveSettings } from '@/lib/remindersApi'
import { readStore, writeStore } from '@/lib/spiritualityStore'

export interface AdhanPrefs {
  /** play the adhan inside the site when a prayer's time comes */
  enabled: boolean
  /** which muezzin */
  reciter: string
  /** 0-100 */
  volume: number
}

const STORAGE = 'adhan-prefs'

const DEFAULTS: AdhanPrefs = { enabled: true, reciter: DEFAULT_ADHAN_TRACK, volume: 70 }

function normalize(raw: Partial<AdhanPrefs> | null | undefined): AdhanPrefs {
  return {
    enabled: raw?.enabled !== false,
    reciter: typeof raw?.reciter === 'string' && raw.reciter ? raw.reciter : DEFAULTS.reciter,
    volume: Number.isFinite(Number(raw?.volume)) ? Math.min(100, Math.max(0, Number(raw?.volume))) : DEFAULTS.volume,
  }
}

/**
 * The muezzin choice and the adhan switch, read from the account and mirrored
 * on the device so the site behaves the same before the account answers.
 */
export function useAdhanPrefs() {
  const { user } = useAuth()
  const supabase = useMemo(() => createClient(), [])
  const [prefs, setPrefs] = useState<AdhanPrefs>(DEFAULTS)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setPrefs(normalize(readStore<AdhanPrefs>(STORAGE, DEFAULTS)))
  }, [])

  useEffect(() => {
    if (!user) {
      setReady(true)
      return
    }
    let active = true
    void (async () => {
      try {
        const settings = await loadSettings(supabase, user.id)
        if (!active) return
        const next = normalize({
          enabled: settings.adhan_enabled,
          reciter: settings.adhan_reciter,
          volume: settings.adhan_volume,
        })
        setPrefs(next)
        writeStore(STORAGE, next)
      } catch {
        /* keep the device copy */
      } finally {
        if (active) setReady(true)
      }
    })()
    return () => {
      active = false
    }
  }, [supabase, user])

  const update = useCallback(
    (patch: Partial<AdhanPrefs>) => {
      setPrefs(current => {
        const next = normalize({ ...current, ...patch })
        writeStore(STORAGE, next)
        if (user) void saveSettings(supabase, user.id, {
          adhan_enabled: next.enabled,
          adhan_reciter: next.reciter,
          adhan_volume: next.volume,
        })
        return next
      })
    },
    [supabase, user]
  )

  return { prefs, ready, update }
}
