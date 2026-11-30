'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export type AnnouncementTone = 'info' | 'warning' | 'success'
export type AnnouncementTarget = 'both' | 'daily' | 'monthly'

export interface UserPagesPolicy {
  announcement: {
    enabled: boolean
    text: string
    tone: AnnouncementTone
    target: AnnouncementTarget
  }
  pause: {
    daily_paused: boolean
    monthly_paused: boolean
    message: string
  }
  daily: {
    show_analytics_panel: boolean
    show_weekly_summary: boolean
    allow_task_delete: boolean
  }
  monthly: {
    max_habits: number // 0 = بلا حد
    allow_habit_delete: boolean
  }
}

export const USER_PAGES_POLICY_KEY = 'user_pages_policy'

export const DEFAULT_USER_PAGES_POLICY: UserPagesPolicy = {
  announcement: { enabled: false, text: '', tone: 'info', target: 'both' },
  pause: {
    daily_paused: false,
    monthly_paused: false,
    message: 'الصفحة دي متوقفة مؤقتاً للصيانة. هترجع قريب بإذن الله.',
  },
  daily: { show_analytics_panel: true, show_weekly_summary: true, allow_task_delete: true },
  monthly: { max_habits: 0, allow_habit_delete: true },
}

export function mergePolicy(val: any): UserPagesPolicy {
  const d = DEFAULT_USER_PAGES_POLICY
  return {
    announcement: { ...d.announcement, ...(val?.announcement || {}) },
    pause: { ...d.pause, ...(val?.pause || {}) },
    daily: { ...d.daily, ...(val?.daily || {}) },
    monthly: { ...d.monthly, ...(val?.monthly || {}) },
  }
}

// Read-only for users. Only admins can write it (RLS on site_settings).
export function useUserPagesPolicy(): UserPagesPolicy {
  const [policy, setPolicy] = useState<UserPagesPolicy>(DEFAULT_USER_PAGES_POLICY)
  useEffect(() => {
    const supabase = createClient()
    ;(async () => {
      try {
        const { data } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', USER_PAGES_POLICY_KEY)
          .maybeSingle()
        if (data?.value) setPolicy(mergePolicy(data.value))
      } catch {}
    })()
  }, [])
  return policy
}
