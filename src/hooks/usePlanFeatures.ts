'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { SUBSCRIPTIONS_MASTER_KEY, mergeSubscriptionsMaster } from '@/lib/subscriptionsPolicy'

export interface PlanFeatureLimits {
  max_schedules: number
  max_tasks_per_day: number
  habits_enabled: boolean
  analytics_enabled: boolean
  streaks_enabled: boolean
  templates_enabled: boolean
  export_pdf_enabled: boolean
  priority_support: boolean
}

export type PlanTier = 'none' | 'basic' | 'pro'

// Basic (30) keeps the daily schedule and the monthly habits; everything else
// (spirituality, templates, analytics, streaks) is Pro (50).
const DEFAULT_BASIC_LIMITS: PlanFeatureLimits = {
  max_schedules: 999,
  max_tasks_per_day: 999,
  habits_enabled: true,
  analytics_enabled: false,
  streaks_enabled: false,
  templates_enabled: false,
  export_pdf_enabled: false,
  priority_support: false,
}

const DEFAULT_FREE_LIMITS: PlanFeatureLimits = {
  max_schedules: 1,
  max_tasks_per_day: 10,
  habits_enabled: false,
  analytics_enabled: false,
  streaks_enabled: false,
  templates_enabled: false,
  export_pdf_enabled: false,
  priority_support: false,
}

const DEFAULT_PRO_LIMITS: PlanFeatureLimits = {
  max_schedules: 999,
  max_tasks_per_day: 999,
  habits_enabled: true,
  analytics_enabled: true,
  streaks_enabled: true,
  templates_enabled: true,
  export_pdf_enabled: true,
  priority_support: true,
}

export function usePlanFeatures() {
  const { user, isAdmin } = useAuth()
  const supabase = createClient()

  const [hasActiveSub, setHasActiveSub] = useState<boolean>(false)
  const [tier, setTier] = useState<PlanTier>('none')
  const [trialEndsAt, setTrialEndsAt] = useState<string | null>(null)
  const [featureConfig, setFeatureConfig] = useState<{
    basic: PlanFeatureLimits
    free: PlanFeatureLimits
    pro: PlanFeatureLimits
  }>({
    basic: DEFAULT_BASIC_LIMITS,
    free: DEFAULT_FREE_LIMITS,
    pro: DEFAULT_PRO_LIMITS,
  })
  const [isLoading, setIsLoading] = useState<boolean>(true)
  // The platform-wide switch: while subscriptions are switched off everybody
  // gets Pro, so no screen may ask anybody to pay.
  const [subscriptionsEnabled, setSubscriptionsEnabled] = useState<boolean>(true)

  useEffect(() => {
    let isMounted = true

    const loadPlanFeaturesAndUserSub = async () => {
      try {
        // 1. Fetch feature config from site_settings
        const { data: configData } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'plan_features')
          .maybeSingle()
        if (configData?.value && isMounted) {
          const val = configData.value as any
          setFeatureConfig({
            basic: { ...DEFAULT_BASIC_LIMITS, ...(val.basic || {}) },
            free: { ...DEFAULT_FREE_LIMITS, ...(val.free || {}) },
            pro: { ...DEFAULT_PRO_LIMITS, ...(val.pro || {}) },
          })
        }

        // 1b. The admin's master switch. Off = the whole site is free for
        //     everyone, so every account is treated as Pro.
        const { data: masterData } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', SUBSCRIPTIONS_MASTER_KEY)
          .maybeSingle()
        if (isMounted) {
          setSubscriptionsEnabled(mergeSubscriptionsMaster(masterData?.value).enabled)
        }

        // 2. The free 7-day Pro trial, granted once at signup.
        if (user) {
          const { data: trialData } = await supabase
            .from('user_trials')
            .select('ends_at')
            .eq('user_id', user.id)
            .maybeSingle()

          const trialEnd = trialData?.ends_at ?? null
          if (isMounted) {
            setTrialEndsAt(trialEnd && new Date(trialEnd).getTime() > Date.now() ? trialEnd : null)
          }
        } else if (isMounted) {
          setTrialEndsAt(null)
        }

        // 3. Fetch the user's active subscription with the tier of its plan, so
        //    Basic and Pro are told apart instead of "any subscription = Pro".
        if (user) {
          const { data: subData } = await supabase
            .from('subscriptions')
            .select('id, status, end_date, plan:subscription_plans(tier)')
            .eq('user_id', user.id)
            .eq('status', 'active')
            .gt('end_date', new Date().toISOString())
            .order('end_date', { ascending: false })
            .limit(1)

          const active = subData && subData.length > 0
          const planTier = active
            ? (((subData[0] as any).plan?.tier as PlanTier | undefined) ?? 'basic')
            : 'none'

          if (isMounted) {
            setHasActiveSub(!!active)
            setTier(planTier)
          }
        } else if (isMounted) {
          setTier('none')
        }
      } catch (err) {
        console.error('Failed to load plan features:', err)
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadPlanFeaturesAndUserSub()

    return () => {
      isMounted = false
    }
  }, [user])

  // Admins keep everything; otherwise the plan's tier decides, not the mere
  // existence of a subscription. While the master switch is off, everybody is Pro.
  const trialActive = !!trialEndsAt
  const effectiveTier: PlanTier = subscriptionsEnabled
    ? tier !== 'none'
      ? tier
      : trialActive
        ? 'pro'
        : 'none'
    : 'pro'
  const trialDaysLeft = trialActive
    ? Math.max(1, Math.ceil((new Date(trialEndsAt as string).getTime() - Date.now()) / 86400000))
    : 0

  const hasPlan = isAdmin || effectiveTier !== 'none'
  const isPro = isAdmin || effectiveTier === 'pro'
  const currentLimits = isPro
    ? featureConfig.pro
    : effectiveTier === 'basic'
      ? featureConfig.basic
      : featureConfig.free

  return {
    isPro,
    hasPlan,
    hasActiveSub,
    tier: effectiveTier,
    subscriptionsEnabled,
    isTrial: trialActive && tier === 'none',
    trialEndsAt,
    trialDaysLeft,
    isAdmin,
    isLoading,
    limits: currentLimits,
    allConfig: featureConfig,
    canAccessHabits: currentLimits.habits_enabled,
    canAccessAnalytics: currentLimits.analytics_enabled,
    canAccessStreaks: currentLimits.streaks_enabled,
    canAccessTemplates: currentLimits.templates_enabled,
    canExportPdf: currentLimits.export_pdf_enabled,
    maxSchedules: currentLimits.max_schedules,
    maxDailyTasks: currentLimits.max_tasks_per_day,
  }
}
