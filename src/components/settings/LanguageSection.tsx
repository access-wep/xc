'use client'

import React from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { localeOptions } from '@/locales'
import { Card } from '@/components/ui'
import { CheckCircle2, Globe, Laptop, UserRound } from 'lucide-react'
import { AppearanceSection } from '@/components/settings/AppearanceSection'
import { NotificationSection } from '@/components/settings/NotificationSection'

export function LanguageSection() {
  const { locale, setLocale, t, savedOnAccount } = useLanguage()
  const { user } = useAuth()
  const options = localeOptions()

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <Globe className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            {t('settings.language.title')}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t('settings.language.desc')}
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {options.map(option => {
          const active = option.code === locale
          return (
            <button
              key={option.code}
              type="button"
              onClick={() => setLocale(option.code)}
              aria-pressed={active}
              className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start transition-colors ${
                active
                  ? 'border-[var(--brand-600)] bg-[var(--brand-600)]/10'
                  : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <span>
                <span className="block text-sm font-semibold text-gray-900 dark:text-white">
                  {option.nativeName}
                </span>
                <span className="block text-xs text-gray-500 dark:text-gray-400">
                  {option.name} · {option.dir.toUpperCase()}
                </span>
              </span>
              {active && <CheckCircle2 className="w-5 h-5 text-[var(--brand-600)] flex-shrink-0" />}
            </button>
          )
        })}
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
        {savedOnAccount ? (
          <>
            <UserRound className="w-3.5 h-3.5 text-emerald-500" />
            {t('settings.language.savedOnAccount')}
          </>
        ) : (
          <>
            <Laptop className="w-3.5 h-3.5 text-gray-400" />
            {t(user ? 'settings.language.savedOnDeviceSignedIn' : 'settings.language.savedOnDevice')}
          </>
        )}
      </p>
    </Card>
  )
}

/** The settings page layout: one card per section, with the sections still to come marked. */
export function SettingsSections() {
  const { t } = useLanguage()
  const upcoming = [
    { key: 'time', icon: '🕒' },
    { key: 'account', icon: '👤' },
  ] as const

  return (
    <div className="space-y-4">
      <LanguageSection />
      <AppearanceSection />
      <NotificationSection />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {upcoming.map(section => (
          <Card key={section.key} className="p-5 opacity-70">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                {t(`settings.${section.key}.title`)}
              </h3>
              <span className="text-[10px] font-semibold uppercase tracking-wide rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 px-2 py-0.5">
                {t('common.soon')}
              </span>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {t(`settings.${section.key}.desc`)}
            </p>
          </Card>
        ))}
      </div>
    </div>
  )
}
