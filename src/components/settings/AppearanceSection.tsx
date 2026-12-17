'use client'

import React from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useTheme, type Accent, type Theme } from '@/contexts/ThemeContext'
import { Card } from '@/components/ui'
import { CheckCircle2, Palette, Sun, Moon, MonitorSmartphone } from 'lucide-react'

const THEMES: { value: Theme; key: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { value: 'light', key: 'settings.appearance.light', Icon: Sun },
  { value: 'dark', key: 'settings.appearance.dark', Icon: Moon },
  { value: 'system', key: 'settings.appearance.system', Icon: MonitorSmartphone },
]

const ACCENTS: { value: Accent; key: string; swatch: string }[] = [
  { value: 'indigo', key: 'settings.accent.indigo', swatch: '#4f46e5' },
  { value: 'emerald', key: 'settings.accent.emerald', swatch: '#059669' },
  { value: 'cyan', key: 'settings.accent.cyan', swatch: '#0891b2' },
  { value: 'rose', key: 'settings.accent.rose', swatch: '#e11d48' },
  { value: 'amber', key: 'settings.accent.amber', swatch: '#d97706' },
]

export function AppearanceSection() {
  const { t } = useLanguage()
  const { theme, setTheme, accent, setAccent } = useTheme()

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <Palette className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">
            {t('settings.appearance.title')}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {t('settings.appearance.desc')}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">{t('settings.appearance.theme')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {THEMES.map(({ value, key, Icon }) => {
            const active = theme === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
                aria-pressed={active}
                className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start transition-colors ${
                  active
                    ? 'border-[var(--brand-600)] bg-[var(--brand-600)]/10'
                    : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">{t(key)}</span>
                </span>
                {active && <CheckCircle2 className="w-4 h-4 text-[var(--brand-600)] flex-shrink-0" />}
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">{t('settings.appearance.systemHint')}</p>
      </div>

      <div className="mt-5">
        <p className="text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">{t('settings.appearance.accent')}</p>
        <div className="flex flex-wrap items-center gap-3">
          {ACCENTS.map(({ value, key, swatch }) => {
            const active = accent === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => setAccent(value)}
                aria-pressed={active}
                title={t(key)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                    : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-indigo-300'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-black/10"
                  style={{ backgroundColor: swatch }}
                  aria-hidden
                />
                {t(key)}
                {active && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--brand-600)]" />}
              </button>
            )
          })}
        </div>
        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1.5">{t('settings.appearance.accentHint')}</p>
      </div>
    </Card>
  )
}
