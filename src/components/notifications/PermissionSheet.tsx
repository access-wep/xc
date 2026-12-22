'use client'

import React, { useState } from 'react'
import { Bell, BellRing, ShieldAlert } from 'lucide-react'
import { Sheet } from '@/components/notifications/Sheet'
import { useLanguage } from '@/contexts/LanguageContext'

interface PermissionSheetProps {
  open: boolean
  onClose: () => void
  onAllow: () => Promise<{ ok: boolean; reason?: string }>
}

/** The "allow notifications" step shown before the first reminder can reach the phone. */
export function PermissionSheet({ open, onClose, onAllow }: PermissionSheetProps) {
  const { t } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<string | null>(null)

  const allow = async () => {
    setBusy(true)
    setError(null)
    setDetail(null)
    const result = await onAllow()
    setBusy(false)
    if (result.ok) {
      onClose()
      return
    }
    setError(result.reason === 'denied' ? t('notif.permDeniedHint') : t('notif.permFailed'))
    // Keep the machine's own words visible so a real failure can be reported exactly.
    setDetail(result.reason && result.reason !== 'denied' ? result.reason : null)
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('notif.permTitle')}>
      <div className="space-y-5 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/20 to-indigo-600/10">
          <BellRing className="h-7 w-7 text-cyan-300" />
        </div>
        <p className="text-sm leading-7 text-slate-300">{t('notif.permBody')}</p>
        {error && (
          <p className="flex items-center justify-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-xs text-amber-200">
            <ShieldAlert className="h-4 w-4" />
            {error}
          </p>
        )}
        {detail && (
          <p dir="ltr" className="break-words text-[10px] leading-5 text-slate-500">
            {detail}
          </p>
        )}
        <button
          type="button"
          onClick={allow}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-cyan-500 to-indigo-600 px-4 py-3.5 text-sm font-black text-white shadow-lg shadow-cyan-500/20 transition-opacity disabled:opacity-60"
        >
          <Bell className="h-4 w-4" />
          {busy ? t('notif.permAsking') : t('notif.permAllow')}
        </button>
        <p className="text-[11px] text-slate-500">{t('notif.permNote')}</p>
      </div>
    </Sheet>
  )
}
