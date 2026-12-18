'use client'

import React, { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui'
import { CheckCircle2, Download, Lock, ShieldAlert, Trash2, UserRound } from 'lucide-react'

export function AccountSection() {
  const { t } = useLanguage()
  const { user, profile } = useAuth()
  const supabase = createClient()
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const exportData = async () => {
    if (!user) return
    setExporting(true)
    setError(null)
    try {
      const [schedules, tasks, habits, habitLogs, taskLogs] = await Promise.all([
        supabase.from('schedules').select('*').eq('user_id', user.id),
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('habits').select('*').eq('user_id', user.id),
        supabase.from('habit_logs').select('*').eq('user_id', user.id),
        supabase.from('task_execution_logs').select('*').eq('user_id', user.id),
      ])

      const payload = {
        exported_at: new Date().toISOString(),
        account: {
          id: user.id,
          email: user.email,
          created_at: user.created_at,
          preferences: user.user_metadata,
        },
        profile: profile ?? null,
        schedules: schedules.data ?? [],
        tasks: tasks.data ?? [],
        habits: habits.data ?? [],
        habit_logs: habitLogs.data ?? [],
        task_execution_logs: taskLogs.data ?? [],
      }

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `nezami-data-${new Date().toISOString().slice(0, 10)}.json`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
      setExported(true)
      setTimeout(() => setExported(false), 5000)
    } catch (err: any) {
      setError(err?.message || t('settings.account.exportError'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[var(--brand-600)]/10 flex items-center justify-center flex-shrink-0">
          <UserRound className="w-5 h-5 text-[var(--brand-600)]" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-bold text-gray-900 dark:text-white">{t('settings.account.title')}</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{t('settings.account.desc')}</p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <Download className="w-4 h-4 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.account.export')}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.account.exportHint')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={exportData}
              disabled={exporting || !user}
              className="rounded-xl bg-[var(--brand-600)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--brand-700)] disabled:opacity-50"
            >
              {exporting ? t('common.loading') : t('settings.account.exportCta')}
            </button>
          </div>
          {exported && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('settings.account.exportDone')}
            </p>
          )}
          {error && <p className="mt-2 text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="rounded-xl border border-red-200 dark:border-red-900/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-red-500 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-gray-900 dark:text-white">{t('settings.account.delete')}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{t('settings.account.deleteHint')}</p>
              </div>
            </div>
            <button
              type="button"
              disabled
              aria-disabled="true"
              title={t('settings.account.deleteDisabled')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-red-300 dark:border-red-900/70 bg-red-50/40 dark:bg-red-950/20 px-3 py-2 text-xs font-bold text-red-400 dark:text-red-500 cursor-not-allowed select-none"
            >
              <Lock className="w-3.5 h-3.5" />
              {t('settings.account.deleteCta')}
            </button>
          </div>
          <p className="mt-2 flex items-center gap-1.5 rounded-lg bg-red-50 dark:bg-red-950/30 px-2.5 py-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400">
            <Lock className="w-3 h-3" />
            {t('settings.account.deleteDisabled')}
          </p>
        </div>
      </div>
    </Card>
  )
}
