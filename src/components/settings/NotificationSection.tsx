'use client'

import React, { useEffect, useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui'
import { reminderEngine } from '@/lib/reminderEngine'
import {
  DEFAULT_NOTIFICATION_PREFS,
  LEAD_OPTIONS,
  readNotificationPrefs,
  writeNotificationPrefs,
  type NotificationPrefs,
} from '@/lib/notificationPrefs'
import { Bell, CheckCircle2, ShieldAlert, Volume2 } from 'lucide-react'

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

export function NotificationSection() {
  const { t } = useLanguage()
  const { user } = useAuth()
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_NOTIFICATION_PREFS)
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>('default')
  const [tested, setTested] = useState(false)

  useEffect(() => {
    setPrefs(readNotificationPrefs())
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported')
    } else {
      setPermission(Notification.permission)
    }
  }, [])

  const update = (patch: Partial<NotificationPrefs>) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    writeNotificationPrefs(next)
    reminderEngine.configure({ enabled: next.enabled, sound: next.sound })
    if (user) {
      // Stored on the account so the choice follows the user between devices.
      void import('@/lib/supabase/client').then(({ createClient }) =>
        createClient().auth.updateUser({ data: { notifications: next } }).catch(() => {})
      )
    }
  }

  const requestPermission = async () => {
    const granted = await reminderEngine.requestPermission()
    setPermission(granted ? 'granted' : 'denied')
  }

  const sendTest = () => {
    setTested(true)
    reminderEngine.triggerNotification('test', t('settings.notifications.testTask'), t('settings.notifications.testTiming'), {
      soundEnabled: prefs.sound,
      quietHours: undefined,
    })
    setTimeout(() => setTested(false), 4000)
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <Bell className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{t('settings.notifications.title')}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('settings.notifications.desc')}</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.notifications.enable')}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.notifications.enableHint')}</p>
          </div>
          <Toggle checked={prefs.enabled} onChange={v => update({ enabled: v })} label={t('settings.notifications.enable')} />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-start gap-2">
            <Volume2 className="w-4 h-4 text-gray-400 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.notifications.sound')}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.notifications.soundHint')}</p>
            </div>
          </div>
          <Toggle checked={prefs.sound} onChange={v => update({ sound: v })} label={t('settings.notifications.sound')} />
        </div>

        <div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white mb-2">{t('settings.notifications.lead')}</p>
          <div className="flex flex-wrap gap-2">
            {LEAD_OPTIONS.map(minutes => {
              const active = prefs.leadMinutes === minutes
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => update({ leadMinutes: minutes })}
                  aria-pressed={active}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--brand-600)] text-gray-900 dark:text-white'
                      : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:border-[var(--brand-500)]'
                  }`}
                >
                  {t('settings.notifications.minutes', { count: minutes })}
                </button>
              )
            })}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.notifications.permission')}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {permission === 'granted'
                    ? t('settings.notifications.permissionGranted')
                    : permission === 'denied'
                      ? t('settings.notifications.permissionDenied')
                      : permission === 'unsupported'
                        ? t('settings.notifications.permissionUnsupported')
                        : t('settings.notifications.permissionDefault')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {permission !== 'granted' && permission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={requestPermission}
                  className="rounded-xl bg-[var(--brand-600)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--brand-700)]"
                >
                  {t('settings.notifications.allow')}
                </button>
              )}
              <button
                type="button"
                onClick={sendTest}
                disabled={!prefs.enabled || permission !== 'granted'}
                className="rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-bold text-gray-700 dark:text-gray-200 disabled:opacity-40"
              >
                {t('settings.notifications.test')}
              </button>
            </div>
          </div>
          {tested && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('settings.notifications.testSent')}
            </p>
          )}
        </div>
      </div>
    </Card>
  )
}
