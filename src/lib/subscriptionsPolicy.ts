'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

/**
 * The platform-wide subscription switch.
 *
 * One row in `site_settings` holds it, so the admin panel can turn the whole
 * subscription system off (everything free for everyone) and back on without
 * touching any other setting. `paused_at` records the moment it was switched
 * off; when it is switched back on, the database moves the end date of every
 * running subscription forward by that paused duration, so nobody loses a day.
 */
export const SUBSCRIPTIONS_MASTER_KEY = 'subscriptions_master'

export interface SubscriptionsMasterState {
  enabled: boolean
  paused_at: string | null
  updated_at: string | null
}

/** Missing row = switched on: the site behaves exactly like before this feature. */
export const DEFAULT_SUBSCRIPTIONS_MASTER: SubscriptionsMasterState = {
  enabled: true,
  paused_at: null,
  updated_at: null,
}

export function mergeSubscriptionsMaster(value: any): SubscriptionsMasterState {
  return {
    enabled: value?.enabled === false ? false : true,
    paused_at: typeof value?.paused_at === 'string' ? value.paused_at : null,
    updated_at: typeof value?.updated_at === 'string' ? value.updated_at : null,
  }
}

/** Read-only view of the switch, for every screen that shows prices or gates. */
export function useSubscriptionsMaster() {
  const [state, setState] = useState<SubscriptionsMasterState>(DEFAULT_SUBSCRIPTIONS_MASTER)
  const [isLoading, setIsLoading] = useState(true)

  const reload = useCallback(async () => {
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', SUBSCRIPTIONS_MASTER_KEY)
        .maybeSingle()
      setState(mergeSubscriptionsMaster(data?.value))
    } catch {
      // A failed read keeps the last known state: never lock the site by accident.
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, isLoading, reload }
}
