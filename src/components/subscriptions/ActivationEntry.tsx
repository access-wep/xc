'use client'

import React from 'react'
import Link from 'next/link'
import { Card } from '@/components/ui'
import { AlertTriangle, ArrowRight, Wallet } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

/** Entry point for wallet activation, plus the 3-day renewal reminder. */
export function ActivationEntry({ endDate }: { endDate?: string | null }) {
  const tr = useTr()
  const daysLeft = endDate
    ? Math.ceil((new Date(endDate).getTime() - Date.now()) / (24 * 60 * 60 * 1000))
    : null
  const soon = daysLeft !== null && daysLeft >= 0 && daysLeft <= 3

  return (
    <div className="space-y-3">
      {soon && (
        <div className="flex items-center gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4" />
          {daysLeft === 0
            ? tr('اشتراكك بينتهي النهاردة. جدّده عشان متوقفش.')
            : tr('فاضل {n} {unit} على انتهاء اشتراكك. جدّده عشان متوقفش.').replace('{n}', String(daysLeft)).replace('{unit}', daysLeft === 1 ? tr('يوم') : tr('أيام'))}
        </div>
      )}

      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
            <Wallet className="w-5 h-5 text-[var(--brand-600)]" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 dark:text-white">{tr('تفعيل الاشتراك عن طريق المحفظة')}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
{tr('حوّل على رقم المحفظة، واكتب بيانات التحويل، وفريق المراجعة بيتأكد من التحويل ويفعّل اشتراكك.')}
</p>
          </div>
        </div>
        <Link
          href="/dashboard/subscription/activate"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-600)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--brand-700)] self-start sm:self-auto"
        >
{tr('تفعيل الاشتراك')}
<ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
        </Link>
      </Card>
    </div>
  )
}
