'use client'

import React from 'react'
import { Gift } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

/**
 * Shown on every page that talks about prices while the admin has switched the
 * subscription system off: the site is free for everyone, so the pricing screens
 * explain that instead of asking for money.
 */
export function FreeModeNotice({ className = '', compact = false }: { className?: string; compact?: boolean }) {
  const tr = useTr()
  return (
    <div
      className={`rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 flex items-start gap-3 ${className}`}
    >
      <Gift className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div>
        <p className="text-sm font-bold">{tr('الاشتراكات مقفولة دلوقتي — الموقع كله مجاني للجميع')}</p>
        {!compact && (
          <p className="text-xs mt-1 leading-relaxed">
            {tr('كل المميزات مفتوحة لكل المستخدمين من غير دفع. ولما الاشتراكات ترجع تتفتح، اللي عنده اشتراك هيكمل من نفس المكان اللي وقف عنده.')}
          </p>
        )}
      </div>
    </div>
  )
}
