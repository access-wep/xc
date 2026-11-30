'use client'

import React from 'react'
import { Megaphone, PauseCircle } from 'lucide-react'
import type { UserPagesPolicy } from '@/lib/userPagesPolicy'

export function PageAnnouncement({
  policy,
  page,
}: {
  policy: UserPagesPolicy
  page: 'daily' | 'monthly'
}) {
  const a = policy.announcement
  if (!a.enabled || !a.text.trim()) return null
  if (a.target !== 'both' && a.target !== page) return null
  const tone =
    a.tone === 'warning'
      ? 'border-amber-400/40 bg-amber-500/10 text-amber-200'
      : a.tone === 'success'
        ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200'
        : 'border-cyan-400/40 bg-cyan-500/10 text-cyan-200'
  return (
    <div
      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-right font-cairo text-sm font-bold ${tone}`}
    >
      <Megaphone className="w-5 h-5 flex-shrink-0" />
      <span className="flex-1">{a.text}</span>
    </div>
  )
}

export function PagePausedView({ message }: { message: string }) {
  return (
    <div className="max-w-xl mx-auto mt-16 rounded-3xl border border-white/10 bg-slate-950/70 p-8 text-center font-cairo space-y-3">
      <PauseCircle className="w-12 h-12 text-amber-300 mx-auto" />
      <h1 className="text-xl font-black text-white">الصفحة متوقفة مؤقتاً</h1>
      <p className="text-sm text-gray-300">{message}</p>
    </div>
  )
}
