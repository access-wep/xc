'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Bell,
  BellOff,
  BellRing,
  ChevronLeft,
  ChevronRight,
  Info,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { cn } from '@/lib/utils'
import { Toggle } from '@/components/notifications/Toggle'
import { PermissionSheet } from '@/components/notifications/PermissionSheet'
import { GROUP_LABEL, SECTIONS, type SectionGroup } from '@/lib/reminderSections'
import {
  countReminders,
  loadInbox,
  loadReminders,
  loadSettings,
  markInboxRead,
  nextReminder,
  saveSettings,
  sectionOn,
  type InboxItem,
  type Reminder,
  type ReminderSettings,
} from '@/lib/remindersApi'
import { clockText, num } from '@/lib/reminderFormat'
import {
  deviceLabel,
  enablePush,
  readPermission,
  sendTestPush,
  syncPush,
  type PushPermission,
} from '@/lib/pushClient'

export function NotificationCenter() {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const { fmtClock } = useDateFormat()
  const supabase = useMemo(() => createClient(), [])

  const [settings, setSettings] = useState<ReminderSettings | null>(null)
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [inbox, setInbox] = useState<InboxItem[]>([])
  const [permission, setPermission] = useState<PushPermission>('default')
  const [pushIssue, setPushIssue] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [permOpen, setPermOpen] = useState(false)
  const [tested, setTested] = useState(false)
  const [device, setDevice] = useState('')

  const reload = useCallback(async () => {
    if (!user) return
    const [nextSettings, nextReminders, nextInbox] = await Promise.all([
      loadSettings(supabase, user.id),
      loadReminders(supabase, user.id),
      loadInbox(supabase, user.id, 12),
    ])
    setSettings(nextSettings)
    setReminders(nextReminders)
    setInbox(nextInbox)
    setLoading(false)
  }, [supabase, user])

  useEffect(() => {
    setPermission(readPermission())
    setDevice(deviceLabel())
    void reload()
  }, [reload])

  useEffect(() => {
    if (!user || permission !== 'granted') return
    void syncPush(supabase, user.id).then(result => {
      setPushIssue(result.ok ? null : result.reason ?? 'unknown')
    })
  }, [user, permission, supabase])

  const openSections = SECTIONS.filter(section => sectionOn(settings, section.key)).length
  const totalReminders = reminders.length
  const unread = inbox.filter(item => !item.read_at)
  const nearest = useMemo(
    () =>
      reminders
        .filter(reminder => reminder.enabled && sectionOn(settings, reminder.section))
        .sort((a, b) => a.next_fire_at.localeCompare(b.next_fire_at))
        .slice(0, 3),
    [reminders, settings]
  )

  const toggleMaster = async (next: boolean) => {
    if (!user) return
    setSettings(current => (current ? { ...current, master_enabled: next } : current))
    await saveSettings(supabase, user.id, { master_enabled: next })
    if (next && permission !== 'granted') setPermOpen(true)
  }

  const toggleSection = async (key: string, next: boolean) => {
    if (!user || !settings) return
    const sections = { ...settings.sections, [key]: next }
    setSettings({ ...settings, sections })
    await saveSettings(supabase, user.id, { sections })
    if (next && permission !== 'granted') setPermOpen(true)
  }

  const allow = async () => {
    if (!user) return { ok: false, reason: 'no-user' }
    const result = await enablePush(supabase, user.id)
    setPermission(result.permission)
    return { ok: result.ok, reason: result.reason }
  }

  const test = async () => {
    const ok = await sendTestPush()
    setTested(ok)
    window.setTimeout(() => setTested(false), 4000)
  }

  const SectionRow = ({ section }: { section: (typeof SECTIONS)[number] }) => {
    const count = countReminders(reminders, section.key)
    const nearestOne = nextReminder(reminders, section.key)
    const on = sectionOn(settings, section.key)
    const Icon = section.icon
    const meta =
      count === 0
        ? t('notif.sectionEmpty')
        : t('notif.sectionMeta', {
            count: num(count, locale),
            next: clockText(nearestOne?.at_time ?? null, locale, true) || fmtClock(nearestOne?.at_time ?? ''),
          })

    return (
      <div className="flex items-center gap-3 px-3 py-3 sm:px-4">
        <Link
          href={`/dashboard/profile/notifications/${section.key}`}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-500/15 to-indigo-600/10 text-cyan-300">
            <Icon className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-white">{locale === 'en' ? section.en : section.ar}</span>
            <span className="mt-0.5 block truncate text-[11px] text-slate-400">{meta}</span>
          </span>
          {locale === 'en' ? (
            <ChevronRight className="h-4 w-4 flex-shrink-0 text-slate-500" />
          ) : (
            <ChevronLeft className="h-4 w-4 flex-shrink-0 text-slate-500" />
          )}
        </Link>
        <Toggle checked={on} onChange={next => void toggleSection(section.key, next)} label={locale === 'en' ? section.en : section.ar} />
      </div>
    )
  }

  const Group = ({ group }: { group: SectionGroup }) => {
    const items = SECTIONS.filter(section => section.group === group)
    return (
      <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/40 backdrop-blur-xl">
        <header className="flex items-center justify-between gap-2 px-4 pb-1 pt-4">
          <span className="flex items-center gap-2 text-[11px] font-bold text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
            {locale === 'en' ? GROUP_LABEL[group].en : GROUP_LABEL[group].ar}
          </span>
          <span className="text-[11px] text-slate-500">
            {t('notif.groupCount', { count: num(items.length, locale) })}
          </span>
        </header>
        <div className="divide-y divide-white/5">
          {items.map(section => (
            <SectionRow key={section.key} section={section} />
          ))}
        </div>
      </section>
    )
  }

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-400">{t('common.loading')}</div>
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="text-center sm:text-start">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-black text-white font-cairo sm:justify-start">
          <BellRing className="h-6 w-6 text-cyan-400" />
          {t('notif.title')}
        </h1>
        <p className="mx-auto mt-2 max-w-2xl text-xs leading-6 text-slate-400 sm:mx-0">{t('notif.subtitle')}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {/* main column: master switch + the eleven sections */}
        <div className="order-2 space-y-4 lg:order-none">
          <div className="flex items-center gap-3 rounded-3xl border border-white/10 bg-slate-900/40 px-4 py-4 backdrop-blur-xl">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-500/15 to-indigo-600/10 text-cyan-300">
              <Bell className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">{t('notif.master')}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {t('notif.masterMeta', {
                  open: num(openSections, locale),
                  total: num(totalReminders, locale),
                })}
              </p>
            </div>
            <Toggle
              checked={settings?.master_enabled !== false}
              onChange={next => void toggleMaster(next)}
              label={t('notif.master')}
            />
          </div>

          <div className={cn('space-y-4', settings?.master_enabled === false && 'opacity-60')}>
            <Group group="plan" />
            <Group group="spirit" />
          </div>
        </div>

        {/* side column: permission, the bell inbox, the nearest three */}
        <div className="order-1 space-y-4 lg:order-none">
          {permission === 'denied' ? (
            <section className="space-y-3 rounded-3xl border border-amber-400/40 bg-amber-500/[0.07] p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-amber-400/40 bg-amber-500/15 text-amber-300">
                  <BellOff className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-amber-100">{t('notif.permissionBlocked')}</p>
                  <p className="mt-0.5 text-[11px] text-amber-200/80">{t('notif.permissionBlockedHint')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPermOpen(true)}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-cyan-500 to-indigo-600 px-3 py-2 text-[11px] font-bold text-white"
                >
                  <Bell className="h-3.5 w-3.5" />
                  {t('notif.allow')}
                </button>
              </div>
              <p className="flex items-start gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] leading-6 text-amber-100">
                <ShieldAlert className="mt-0.5 h-4 w-4 flex-shrink-0" />
                {t('notif.permissionBlockedSteps')}
              </p>
            </section>
          ) : (
            <section className="space-y-3 rounded-3xl border border-white/10 bg-slate-900/40 p-4 backdrop-blur-xl">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-emerald-400/30 bg-emerald-500/10 text-emerald-300">
                  {permission === 'granted' ? <ShieldCheck className="h-5 w-5" /> : <BellOff className="h-5 w-5" />}
                </span>
                <div className="flex-1">
                  <p className="text-sm font-bold text-white">
                    {permission === 'granted'
                      ? t('notif.permissionOn')
                      : permission === 'unsupported'
                        ? t('notif.permissionUnsupported')
                        : t('notif.permissionOff')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    {permission === 'granted' ? t('notif.permissionOnHint', { device }) : t('notif.permissionOffHint')}
                  </p>
                </div>
                {permission === 'granted' ? (
                  <button
                    type="button"
                    onClick={() => void test()}
                    className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[11px] font-bold text-slate-200"
                  >
                    {t('notif.tryIt')}
                  </button>
                ) : permission !== 'unsupported' ? (
                  <button
                    type="button"
                    onClick={() => setPermOpen(true)}
                    className="flex items-center gap-1.5 rounded-xl bg-gradient-to-l from-cyan-500 to-indigo-600 px-3 py-2 text-[11px] font-bold text-white"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {t('notif.allow')}
                  </button>
                ) : null}
              </div>
              {tested && (
                <p className="flex items-center gap-2 rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('notif.testSent')}
                </p>
              )}
              {pushIssue && (
                <p className="rounded-2xl border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] leading-6 text-amber-200">
                  {t('notif.pushIssue')}
                  <span dir="ltr" className="mt-1 block break-words text-[10px] text-amber-200/70">
                    {pushIssue}
                  </span>
                </p>
              )}
            </section>
          )}

          <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/40 backdrop-blur-xl">
            <header className="flex items-center gap-3 px-4 py-3.5">
              <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-500/15 to-indigo-600/10 text-cyan-300">
                <Bell className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-bold text-white">{t('notif.bellTitle')}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {unread.length > 0
                    ? t('notif.bellWaiting', { count: num(unread.length, locale) })
                    : t('notif.bellEmpty')}
                </p>
              </div>
            </header>
            {inbox.length > 0 && (
              <ul className="divide-y divide-white/5 border-t border-white/5">
                {inbox.slice(0, 6).map(item => (
                  <li key={item.id}>
                    <Link
                      href={item.href || `/dashboard/profile/notifications/${item.section}`}
                      onClick={() => {
                        if (!item.read_at) {
                          void markInboxRead(supabase, [item.id])
                          setInbox(current =>
                            current.map(row => (row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row))
                          )
                        }
                      }}
                      className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-white/[0.03]"
                    >
                      <span
                        className={cn(
                          'h-1.5 w-1.5 flex-shrink-0 rounded-full',
                          item.read_at ? 'bg-slate-600' : 'bg-cyan-400'
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-slate-100">{item.title}</span>
                        <span className="block truncate text-[10px] text-slate-500">
                          {fmtClock(new Date(item.fire_at).toTimeString().slice(0, 5))} · {item.body}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {nearest.length > 0 && (
            <section className="hidden overflow-hidden rounded-3xl border border-white/10 bg-slate-900/40 backdrop-blur-xl lg:block">
              <header className="flex items-center justify-between px-4 pb-1 pt-4">
                <span className="text-[11px] font-bold text-slate-400">{t('notif.nearestTitle')}</span>
              </header>
              <ul className="divide-y divide-white/5">
                {nearest.map(reminder => (
                  <li key={reminder.id}>
                    <Link
                      href={`/dashboard/profile/notifications/${reminder.section}`}
                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-white/[0.03]"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12px] font-bold text-slate-100">{reminder.target_label}</span>
                        <span className="block text-[10px] text-slate-500">
                          {SECTIONS.find(section => section.key === reminder.section)?.[locale === 'en' ? 'en' : 'ar']}
                        </span>
                      </span>
                      <span className="text-[11px] font-bold text-cyan-200">{clockText(reminder.at_time, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <p className="order-3 flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-6 text-slate-400 lg:col-span-2">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
          {t('notif.footerNote')}
        </p>
      </div>

      <PermissionSheet open={permOpen} onClose={() => setPermOpen(false)} onAllow={allow} />
    </div>
  )
}
