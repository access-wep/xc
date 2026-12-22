'use client'

import { useEffect, useMemo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { syncPush } from '@/lib/pushClient'

/**
 * Keeps this browser's push subscription fresh while the user is signed in.
 * The reminders themselves are sent by the server, so nothing here fires on a
 * timer any more: a reminder arrives whether the site is open or not.
 */
export function ReminderRunner() {
  const { user } = useAuth()
  const supabase = useMemo(() => createClient(), [])

  useEffect(() => {
    if (!user) return
    void syncPush(supabase, user.id)
  }, [user, supabase])

  return null
}
