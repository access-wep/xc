'use client'

import type { ReactNode } from 'react'
import { useLegacySpiritualityImport } from '@/lib/spiritualitySync'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { PaywallLockedCard } from '@/components/dashboard/PaywallLockedCard'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { useLanguage, useTr } from '@/contexts/LanguageContext'

export default function SpiritualityLayout({ children }: { children: ReactNode }) {
  const tr = useTr()
  const brand = useSiteBrand()
  const { locale } = useLanguage()
  const brandName = locale === 'ar' ? brand.ar : brand.en
  const { isPro, isLoading } = usePlanFeatures()

  // Spirituality is part of the Pro plan; the database enforces the same rule,
  // so this screen is the friendly version of a refusal, not the only guard.
  if (isLoading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="w-10 h-10 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium">{tr('جاري التحميل...')}</p>
      </div>
    )
  }

  if (!isPro) {
    return (
      <PaywallLockedCard
        title={tr('الروحانيات بكل صفحاتها')}
        description={tr('المصحف والورد والأذكار والصلوات والصيام والصدقة وجدول رمضان متاحة لمشتركي {brand} برو.').replace('{brand}', brandName)}
        features={[
          tr('المصحف كامل مع التلاوة والتفسير'),
          tr('الورد اليومي ومتابعة الختمة'),
          tr('الأذكار وأذكارك الخاصة بعدّاد يومي'),
          tr('مواقيت الصلاة ومتابعة الفروض'),
          tr('الصيام والصدقة وجدول رمضان'),
        ]}
      />
    )
  }

  return <SpiritualityImport>{children}</SpiritualityImport>
}

function SpiritualityImport({ children }: { children: ReactNode }) {
  useLegacySpiritualityImport()
  return children
}
