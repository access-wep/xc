'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { createClient } from '@/lib/supabase/client'
import { SUBSCRIPTIONS_MASTER_KEY, mergeSubscriptionsMaster } from '@/lib/subscriptionsPolicy'
import {
  Bell,
  BellRing,
  CalendarClock,
  CreditCard,
  Info,
  ListTodo,
  Settings2,
  X,
} from 'lucide-react'

type Kind = 'subscription' | 'task' | 'payment' | 'info' | 'reminder'

interface NotifItem {
  id: string
  kind: Kind
  title: string
  body: string
  href?: string
  at: string
  unread: boolean
}

const seenKey = (userId: string) => `nezami.notif.seen.v1:${userId}`

function readSeen(userId: string): string[] {
  try {
    const raw = localStorage.getItem(seenKey(userId))
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function writeSeen(userId: string, ids: string[]) {
  try {
    localStorage.setItem(seenKey(userId), JSON.stringify(Array.from(new Set(ids)).slice(-150)))
  } catch {
    // storage guard
  }
}

function localToday(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const ICON_BY_KIND: Record<Kind, React.ComponentType<{ className?: string }>> = {
  subscription: CalendarClock,
  task: ListTodo,
  payment: CreditCard,
  info: Info,
  reminder: BellRing,
}

export function NotificationsBell() {
  const { user } = useAuth()
  const { t } = useLanguage()
  const { fmtDate } = useDateFormat()
  // One client per mount: a fresh client on every render would rebuild `load` and refetch in a loop.
  const supabase = useMemo(() => createClient(), [])

  const [open, setOpen] = useState(false)
  const [items, setItems] = useState<NotifItem[]>([])
  const [loading, setLoading] = useState(false)
  const wrapRef = useRef<HTMLDivElement | null>(null)

  const inFlight = useRef(false)

  const load = useCallback(async () => {
    if (!user) {
      setItems([])
      return
    }
    if (inFlight.current) return
    inFlight.current = true
    setLoading(true)
    try {
      const seen = readSeen(user.id)
      const next: NotifItem[] = []

      const [notifRes, subRes, dayRes, reqRes, reminderRes, masterRes] = await Promise.all([
        supabase
          .from('notifications')
          .select('id,title,message,type,is_read,action_url,created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
        supabase
          .from('subscriptions')
          .select('id,status,end_date,is_yearly')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .order('end_date', { ascending: false })
          .limit(1),
        supabase
          .from('schedule_days')
          .select('id,schedules!inner(user_id)')
          .eq('date', localToday())
          .eq('schedules.user_id', user.id),
        supabase
          .from('payment_requests')
          .select('id,status,amount,currency,created_at,rejection_reason')
          .eq('user_id', user.id)
          .in('status', ['pending', 'rejected'])
          .order('created_at', { ascending: false })
          .limit(3),
        supabase
          .from('reminder_inbox')
          .select('id,section,title,body,href,fire_at,read_at')
          .eq('user_id', user.id)
          .order('fire_at', { ascending: false })
          .limit(8),
        supabase
          .from('site_settings')
          .select('value')
          .eq('key', SUBSCRIPTIONS_MASTER_KEY)
          .maybeSingle(),
      ])

      // 1. Stored notifications written for this user.
      for (const row of notifRes.data ?? []) {
        const id = `notif:${row.id}`
        next.push({
          id,
          kind: 'info',
          title: row.title,
          body: row.message,
          href: row.action_url ?? undefined,
          at: row.created_at,
          unread: !row.is_read && !seen.includes(id),
        })
      }

      // 2. Subscription ending within a week (or already ended but still marked active).
      //    Nothing to warn about while the admin has the subscription system off.
      const subscriptionsEnabled = mergeSubscriptionsMaster(masterRes.data?.value).enabled
      const sub = (subRes.data ?? [])[0]
      if (sub && subscriptionsEnabled) {
        const end = new Date(sub.end_date)
        const daysLeft = Math.ceil((end.getTime() - Date.now()) / 86400000)
        if (daysLeft <= 7) {
          const id = `sub:${sub.id}:${sub.end_date.slice(0, 10)}`
          next.push({
            id,
            kind: 'subscription',
            title: daysLeft < 0 ? t('dash.notif.subExpiredTitle') : t('dash.notif.subSoonTitle'),
            body:
              daysLeft < 0
                ? t('dash.notif.subExpiredBody', { date: fmtDate(end) })
                : daysLeft === 0
                  ? t('dash.notif.subTodayBody', { date: fmtDate(end) })
                  : t('dash.notif.subSoonBody', { days: daysLeft, date: fmtDate(end) }),
            href: '/dashboard/subscription',
            at: sub.end_date,
            unread: !seen.includes(id),
          })
        }
      }

      // 3. Tasks still open on today's schedule.
      const dayIds = (dayRes.data ?? []).map(d => d.id)
      if (dayIds.length > 0) {
        const taskRes = await supabase
          .from('tasks')
          .select('id,title,start_time,is_completed,status')
          .in('schedule_day_id', dayIds)
          .eq('is_completed', false)
          .neq('status', 'completed')
          .neq('status', 'cancelled')
          .order('start_time', { ascending: true })
          .limit(20)
        const tasks = taskRes.data ?? []
        if (tasks.length > 0) {
          const id = `tasks:${localToday()}:${tasks.map(task => task.id).join(',')}`
          next.push({
            id,
            kind: 'task',
            title: t('dash.notif.tasksTitle', { count: tasks.length }),
            body: tasks
              .slice(0, 3)
              .map(task => (task.start_time ? `${String(task.start_time).slice(0, 5)} · ${task.title}` : task.title))
              .join(' · '),
            href: '/dashboard/today',
            at: new Date().toISOString(),
            unread: !seen.includes(id),
          })
        }
      }

      // 4. Payment requests waiting for review, or rejected ones.
      for (const req of reqRes.data ?? []) {
        const id = `req:${req.id}:${req.status}`
        const amount = `${Number(req.amount).toLocaleString('en-US')} ${req.currency ?? ''}`.trim()
        next.push({
          id,
          kind: 'payment',
          title:
            req.status === 'pending'
              ? t('dash.notif.paymentPendingTitle')
              : t('dash.notif.paymentRejectedTitle'),
          body:
            req.status === 'pending'
              ? t('dash.notif.paymentPendingBody', { amount, date: fmtDate(req.created_at) })
              : req.rejection_reason || t('dash.notif.paymentRejectedBody'),
          href: '/dashboard/subscription',
          at: req.created_at,
          unread: !seen.includes(id),
        })
      }

      // 5. Reminders that actually fired, so nothing is lost when push is blocked.
      for (const row of reminderRes.data ?? []) {
        const id = `rem:${row.id}`
        next.push({
          id,
          kind: 'reminder',
          title: row.title,
          body: row.body,
          href: row.href ?? `/dashboard/profile/notifications/${row.section}`,
          at: row.fire_at,
          unread: !row.read_at,
        })
      }

      next.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      setItems(next)
    } finally {
      inFlight.current = false
      setLoading(false)
    }
  }, [user, supabase, t, fmtDate])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    const timer = window.setInterval(() => void load(), 5 * 60 * 1000)
    return () => window.clearInterval(timer)
  }, [load])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Opening the panel marks everything as seen: locally for derived items, in the database for stored rows.
  const markSeen = useCallback(async () => {
    if (!user || items.length === 0) return
    const ids = items.map(item => item.id)
    writeSeen(user.id, ids)
    setItems(prev => prev.map(item => ({ ...item, unread: false })))
    const storedIds = items
      .filter(item => item.id.startsWith('notif:') && item.unread)
      .map(item => item.id.slice('notif:'.length))
    if (storedIds.length > 0) {
      await supabase.from('notifications').update({ is_read: true }).in('id', storedIds)
    }
    const reminderIds = items
      .filter(item => item.id.startsWith('rem:') && item.unread)
      .map(item => item.id.slice('rem:'.length))
    if (reminderIds.length > 0) {
      await supabase
        .from('reminder_inbox')
        .update({ read_at: new Date().toISOString() })
        .in('id', reminderIds)
    }
  }, [items, user, supabase])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) {
      void markSeen()
      void load()
    }
  }

  const unreadCount = items.filter(item => item.unread).length

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={toggle}
        className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer border border-white/5"
        aria-label={t('dash.notifications')}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 end-1.5 w-2 h-2 rounded-full bg-cyan-400 shadow-[0_0_8px_#22d3ee]" />
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t('dash.notifications')}
          className="absolute end-0 top-full mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-2xl bg-slate-950 border border-white/10 shadow-2xl shadow-black/60 z-50 overflow-hidden max-sm:fixed max-sm:inset-x-3 max-sm:top-[4.25rem] max-sm:w-auto max-sm:max-w-none"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
            <h3 className="text-sm font-bold text-white font-cairo">{t('dash.notifications')}</h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              aria-label={t('dash.notif.close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[22rem] overflow-y-auto">
            {items.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <div className="mx-auto w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
                  <Bell className="w-5 h-5 text-slate-500" />
                </div>
                <p className="text-sm font-bold text-slate-200 font-cairo">{t('dash.notif.empty')}</p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{t('dash.notif.emptyHint')}</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/5">
                {items.map(item => {
                  const Icon = ICON_BY_KIND[item.kind]
                  const content = (
                    <div className="flex items-start gap-3 px-4 py-3 hover:bg-white/5 transition-colors">
                      <span className="mt-0.5 w-8 h-8 shrink-0 rounded-xl bg-cyan-500/10 border border-cyan-500/25 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-cyan-300" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold text-white font-cairo">{item.title}</span>
                        <span className="block text-[11px] text-slate-400 mt-0.5 leading-relaxed break-words">{item.body}</span>
                        <span className="block text-[10px] text-slate-500 mt-1">
                          {fmtDate(item.at, { day: 'numeric', month: 'short' })}
                        </span>
                      </span>
                      {item.unread && <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-cyan-400 shrink-0" />}
                    </div>
                  )
                  return (
                    <li key={item.id}>
                      {item.href ? (
                        <Link href={item.href} onClick={() => setOpen(false)} className="block">
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
          <Link
            href="/dashboard/profile/notifications"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 border-t border-white/10 px-4 py-2.5 text-[11px] font-bold text-cyan-300 hover:bg-white/5"
          >
            <Settings2 className="w-3.5 h-3.5" />
            {t('notif.manage')}
          </Link>
          {loading && items.length === 0 && (
            <div className="px-4 pb-3 text-[11px] text-slate-500">{t('dash.notif.loading')}</div>
          )}
        </div>
      )}
    </div>
  )
}
