'use client'

import React from 'react'
import { Power } from 'lucide-react'
import { useSubscriptionsMaster } from '@/lib/subscriptionsPolicy'

/**
 * Admin-side reminder that the master switch is off, shown on the pages that
 * deal with money so nobody approves a payment while the site is free.
 */
export function SubscriptionsOffBanner({ what }: { what: string }) {
  const { enabled, isLoading } = useSubscriptionsMaster()
  if (isLoading || enabled) return null
  return (
    <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200 flex items-start gap-3">
      <Power className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold">الاشتراكات مقفولة من لوحة التحكم — الموقع كله مجاني للجميع</p>
        <p className="text-xs mt-1 leading-relaxed">
          {what} الشغل هنا هيتوقف لحد ما ترجّع الزرار من «نظرة عامة». اشتراكات الناس الحالية مسجلة وعداد أيامها واقف.
        </p>
      </div>
    </div>
  )
}
