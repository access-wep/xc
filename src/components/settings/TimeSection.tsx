'use client'

import React from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { Card } from '@/components/ui'
import { CalendarClock } from 'lucide-react'

const WEEK_STARTS = [
  { value: 6, key: 'settings.time.saturday' },
  { value: 0, key: 'settings.time.sunday' },
  { value: 1, key: 'settings.time.monday' },
  { value: 5, key: 'settings.time.friday' },
]

export function TimeSection() {
  const { t } = useLanguage()
  const { prefs, setPrefs, fmtDate, fmtTime, fmtWeekday } = useDateFormat()
  const now = new Date()

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <CalendarClock className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{t('settings.time.title')}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('settings.time.desc')}</p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">{t('settings.time.weekStart')}</p>
        <div className="flex flex-wrap gap-2">
          {WEEK_STARTS.map(option => {
            const active = prefs.weekStart === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setPrefs({ ...prefs, weekStart: option.value })}
                aria-pressed={active}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[var(--brand-500)]'
                }`}
              >
                {t(option.key)}
              </button>
            )
          })}
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">{t('settings.time.clock')}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPrefs({ ...prefs, hour12: true })}
            aria-pressed={prefs.hour12}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              prefs.hour12
                ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[var(--brand-500)]'
            }`}
          >
            {t('settings.time.hour12')}
          </button>
          <button
            type="button"
            onClick={() => setPrefs({ ...prefs, hour12: false })}
            aria-pressed={!prefs.hour12}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
              !prefs.hour12
                ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[var(--brand-500)]'
            }`}
          >
            {t('settings.time.hour24')}
          </button>
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-gray-50 dark:bg-gray-900/60 px-3 py-2 text-xs text-gray-600 dark:text-gray-300">
        {t('settings.time.preview')} {fmtWeekday(now)} · {fmtDate(now)} · {fmtTime(now)}
      </p>
    </Card>
  )
}
