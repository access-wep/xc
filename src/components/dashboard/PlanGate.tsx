'use client'

import type { ReactNode } from 'react'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { PaywallLockedCard } from '@/components/dashboard/PaywallLockedCard'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { useLanguage, useTr } from '@/contexts/LanguageContext'

/**
 * Blocks a page until the account has an active subscription of any tier.
 * The database enforces the same rule on writes, so this screen is the friendly
 * version of a refusal, not the only guard.
 */
export function PlanGate({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: ReactNode
}) {
  const tr = useTr()
  const brand = useSiteBrand()
  const { locale } = useLanguage()
  const brandName = locale === 'ar' ? brand.ar : brand.en
  const { hasPlan, isLoading } = usePlanFeatures()

  if (isLoading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="w-10 h-10 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium">{tr('جاري التحميل...')}</p>
      </div>
    )
  }

  if (!hasPlan) {
    return (
      <PaywallLockedCard
        title={title}
        description={description.replace('{brand}', brandName)}
        features={[
          tr('الجدول اليومي الكامل والمهام'),
          tr('متابعة العادات الشهرية'),
          tr('إحصائيات الأداء ومعدل الاستمرارية'),
        ]}
      />
    )
  }

  return <>{children}</>
}
