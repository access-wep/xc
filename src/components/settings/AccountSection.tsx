'use client'

import React, { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { Card, Input, Modal } from '@/components/ui'
import { CheckCircle2, Download, ShieldAlert, Trash2, UserRound } from 'lucide-react'

export function AccountSection() {
  const { t } = useLanguage()
  const { user, profile } = useAuth()
  const supabase = createClient()
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [typedEmail, setTypedEmail] = useState('')
  const [deletePassword, setDeletePassword] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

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

  const confirmDeleteAccount = async () => {
    if (!user) return

    const accountEmail = (user.email || '').trim().toLowerCase()
    if (!accountEmail || typedEmail.trim().toLowerCase() !== accountEmail) {
      setDeleteError(t('settings.account.deleteEmailMismatch'))
      return
    }
    if (!deletePassword) {
      setDeleteError(t('settings.account.deleteWrongPassword'))
      return
    }

    setIsDeleting(true)
    setDeleteError(null)
    try {
      const { error: rpcError } = await supabase.rpc('delete_my_account', {
        p_password: deletePassword,
      })
      if (rpcError) throw rpcError

      try {
        await supabase.auth.signOut()
      } catch {
        /* الجلسة بتبقى منتهية بعد الحذف */
      }
      window.location.href = '/'
    } catch (err: any) {
      const message = String(err?.message || '')
      setDeleteError(
        /wrong password/i.test(message)
          ? t('settings.account.deleteWrongPassword')
          : message || t('settings.account.deleteError')
      )
    } finally {
      setIsDeleting(false)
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
              onClick={() => {
                setTypedEmail('')
                setDeletePassword('')
                setDeleteError(null)
                setIsDeleteOpen(true)
              }}
              disabled={!user}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              {t('settings.account.deleteCta')}
            </button>
          </div>
        </div>
      </div>

      <Modal
        isOpen={isDeleteOpen}
        onClose={() => (isDeleting ? null : setIsDeleteOpen(false))}
        title={t('settings.account.deleteCta')}
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-[11px] font-semibold leading-relaxed text-red-700 dark:text-red-400">
            {t('settings.account.deleteWarning')}
          </p>

          <Input
            label={t('settings.account.deleteTypeEmail')}
            value={typedEmail}
            onChange={(e) => setTypedEmail(e.target.value)}
            placeholder={user?.email || ''}
            dir="ltr"
            autoComplete="off"
          />

          <Input
            label={t('settings.account.deletePasswordLabel')}
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="current-password"
          />

          {deleteError && <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">{deleteError}</p>}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isDeleting}
              className="rounded-xl border border-gray-200 dark:border-gray-700 px-3 py-2 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
            >
              {t('settings.account.deleteCancel')}
            </button>
            <button
              type="button"
              onClick={confirmDeleteAccount}
              disabled={isDeleting}
              className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {isDeleting ? t('common.loading') : t('settings.account.deleteConfirmCta')}
            </button>
          </div>
        </div>
      </Modal>
    </Card>
  )
}
