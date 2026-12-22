'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bell, BellOff, ChevronLeft, ChevronRight, ShieldCheck, Volume2 } from 'lucide-react'
import { Card } from '@/components/ui'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { loadReminders, loadSettings, saveSettings, type ReminderSettings } from '@/lib/remindersApi'
import { readPermission, type PushPermission } from '@/lib/pushClient'
import { num } from '@/lib/reminderFormat'

/**
 * The shortcut inside «الملف الشخصي»: the real switches live on their own page,
 * one screen per section, so nothing here duplicates them.
 */
/** The old switch, kept exactly as it looked on this card. */
function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[var(--brand-600)]' : 'bg-gray-300 dark:bg-gray-700'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'ltr:translate-x-6 rtl:-translate-x-6' : 'ltr:translate-x-1 rtl:-translate-x-1'
        }`}
      />
    </button>
  )
}

const LEAD_CHOICES = [10, 30, 60, 120]

export function NotificationSection() {
  const { t, locale } = useLanguage()
  const { user } = useAuth()
  const supabase = useMemo(() => createClient(), [])
  const [permission, setPermission] = useState<PushPermission>('default')
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(0)
  const [settings, setSettings] = useState<ReminderSettings | null>(null)

  useEffect(() => {
    setPermission(readPermission())
    if (!user) return
    void (async () => {
      const [settings, reminders] = await Promise.all([
        loadSettings(supabase, user.id),
        loadReminders(supabase, user.id),
      ])
      setSettings(settings)
      setCount(reminders.length)
      setOpen(
        reminders.filter(reminder => {
          if (!reminder.enabled) return false
          const value = settings.sections?.[reminder.section]
          return settings.master_enabled !== false && value !== false
        }).length
      )
    })()
  }, [user, supabase])

  const updateSettings = async (patch: { sound_enabled?: boolean; default_lead_minutes?: number }) => {
    if (!user) return
    setSettings(current => (current ? { ...current, ...patch } : current))
    await saveSettings(supabase, user.id, patch)
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <Bell className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{t('notif.title')}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('settings.notifications.desc')}</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200">
          {permission === 'granted' ? (
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          ) : (
            <BellOff className="w-3.5 h-3.5 text-amber-500" />
          )}
          {permission === 'granted' ? t('notif.permissionOn') : t('notif.permissionOff')}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3 py-1.5 font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-200">
          {t('notif.shortcutCount', { open: num(open, locale), total: num(count, locale) })}
        </span>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-2">
            <Volume2 className="mt-0.5 h-4 w-4 text-gray-400" />
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.notifications.sound')}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.notifications.soundHint')}</p>
            </div>
          </div>
          <Toggle
            checked={settings?.sound_enabled !== false}
            onChange={value => void updateSettings({ sound_enabled: value })}
            label={t('settings.notifications.sound')}
          />
        </div>

        <div>
          <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">{t('settings.notifications.lead')}</p>
          <div className="flex flex-wrap gap-2">
            {LEAD_CHOICES.map(minutes => {
              const active = (settings?.default_lead_minutes ?? 60) === minutes
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => void updateSettings({ default_lead_minutes: minutes })}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                      : 'border-gray-200 text-gray-600 hover:border-[var(--brand-500)] dark:border-gray-700 dark:text-gray-300'
                  }`}
                >
                  {t('settings.notifications.minutes', { count: minutes })}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] text-gray-500 dark:text-gray-400">{t('notif.leadDefaultHint')}</p>
        </div>
      </div>

      <Link
        href="/dashboard/profile/notifications"
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-l from-[var(--brand-600)] to-[var(--brand-500)] px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/20"
      >
        {t('notif.openSettings')}
        {locale === 'en' ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </Link>

      <Link
        href="/dashboard/profile/notifications"
        className="mt-3 flex w-full items-center justify-between gap-2 rounded-2xl border border-gray-200 px-4 py-3 text-sm font-bold text-gray-800 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-white/5"
      >
        <span className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-[var(--brand-600)]" />
          {t('notif.settingsRow')}
        </span>
        {locale === 'en' ? <ChevronRight className="w-4 h-4 text-gray-400" /> : <ChevronLeft className="w-4 h-4 text-gray-400" />}
      </Link>
    </Card>
  )
}
