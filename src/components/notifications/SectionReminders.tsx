'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, Clock3, Info, Plus, Repeat } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { Toggle } from '@/components/notifications/Toggle'
import { ReminderSheet } from '@/components/notifications/ReminderSheet'
import { useSectionTargets } from '@/lib/reminderTargets'
import { sectionDef, type SectionKey } from '@/lib/reminderSections'
import {
  createReminder,
  deleteReminder,
  loadReminders,
  loadSettings,
  saveSettings,
  sectionOn,
  updateReminder,
  type NewReminder,
  type Reminder,
  type ReminderSettings,
} from '@/lib/remindersApi'
import { clockText, leadText, num, repeatText } from '@/lib/reminderFormat'

export function SectionReminders({ sectionKey }: { sectionKey: SectionKey }) {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const supabase = useMemo(() => createClient(), [])
  const section = sectionDef(sectionKey)
  const Icon = section.icon

  const { targets, loading: loadingTargets } = useSectionTargets(sectionKey)
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [settings, setSettings] = useState<ReminderSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editing, setEditing] = useState<Reminder | null>(null)

  const reload = useCallback(async () => {
    if (!user) return
    const [nextReminders, nextSettings] = await Promise.all([
      loadReminders(supabase, user.id, sectionKey),
      loadSettings(supabase, user.id),
    ])
    setReminders(nextReminders)
    setSettings(nextSettings)
    setLoading(false)
  }, [supabase, user, sectionKey])

  useEffect(() => {
    void reload()
  }, [reload])

  const toggleReminder = async (reminder: Reminder, next: boolean) => {
    setReminders(current => current.map(row => (row.id === reminder.id ? { ...row, enabled: next } : row)))
    await updateReminder(supabase, reminder.id, { enabled: next })
  }

  const toggleSection = async (next: boolean) => {
    if (!user || !settings) return
    const sections = { ...settings.sections, [sectionKey]: next }
    setSettings({ ...settings, sections })
    await saveSettings(supabase, user.id, { sections })
  }

  const save = async (input: NewReminder, id?: string) => {
    if (!user) return
    if (id) await updateReminder(supabase, id, input)
    else await createReminder(supabase, user.id, input)
    await reload()
  }

  const remove = async (id: string) => {
    await deleteReminder(supabase, id)
    await reload()
  }

  const openCount = reminders.filter(reminder => reminder.enabled).length
  const sectionIsOn = sectionOn(settings, sectionKey)

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav className="flex items-center gap-1.5 text-[11px] text-slate-500">
        <Link href="/dashboard/profile/notifications" className="hover:text-slate-300">
          {t('notif.title')}
        </Link>
        <ChevronLeft className="h-3 w-3 rtl:rotate-0 ltr:rotate-180" />
        <span className="text-slate-300">{locale === 'en' ? section.en : section.ar}</span>
      </nav>

      <header>
        <h1 className="flex items-center gap-2 text-2xl font-black text-white font-cairo">
          <Icon className="h-6 w-6 text-cyan-400" />
          {t('notif.sectionTitle', { section: locale === 'en' ? section.en : section.ar })}
        </h1>
        <p className="mt-2 text-xs leading-6 text-slate-400">
          {reminders.length === 0
            ? t('notif.sectionPageEmpty')
            : t('notif.sectionPageMeta', {
                total: num(reminders.length, locale),
                open: num(openCount, locale),
              })}
          {sectionKey === 'monthly_habits' ? ` ${t('notif.sectionPageHabits')}` : ''}
        </p>
      </header>

      {!sectionIsOn && (
        <p className="flex items-center gap-2 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
          <Info className="h-4 w-4 flex-shrink-0" />
          {t('notif.sectionMuted')}
          <button type="button" onClick={() => void toggleSection(true)} className="ms-auto underline">
            {t('notif.turnOn')}
          </button>
        </p>
      )}

      <section className="overflow-hidden rounded-3xl border border-white/10 bg-slate-900/40 backdrop-blur-xl">
        {loading ? (
          <p className="p-6 text-center text-xs text-slate-400">{t('common.loading')}</p>
        ) : reminders.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-400">{t('notif.noReminders')}</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {reminders.map(reminder => (
              <li key={reminder.id} className="px-4 py-3.5">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(reminder)
                        setSheetOpen(true)
                      }}
                      className="block w-full text-start"
                    >
                      <span className="block truncate text-sm font-bold text-white">{reminder.target_label}</span>
                      <span className="mt-2 flex flex-wrap gap-2">
                        <span className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-300">
                          <Clock3 className="h-3 w-3 text-slate-500" />
                          {leadText(reminder.lead_minutes, locale, Boolean(reminder.prayer_key))}
                        </span>
                        <span className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-300">
                          <Repeat className="h-3 w-3 text-slate-500" />
                          {repeatText(reminder, locale)}
                        </span>
                        <span className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-300">
                          <Clock3 className="h-3 w-3 text-slate-500" />
                          {clockText(reminder.at_time, locale)}
                        </span>
                      </span>
                    </button>
                  </div>
                  <Toggle
                    checked={reminder.enabled}
                    onChange={next => void toggleReminder(reminder, next)}
                    label={reminder.target_label}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <button
        type="button"
        onClick={() => {
          setEditing(null)
          setSheetOpen(true)
        }}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-cyan-400/40 bg-cyan-500/[0.04] px-4 py-4 text-xs font-bold text-cyan-200 transition-colors hover:bg-cyan-500/10"
      >
        <Plus className="h-4 w-4" />
        {t('notif.addReminder', { section: locale === 'en' ? section.en : section.ar })}
      </button>

      <p className="flex items-start gap-2 rounded-2xl border border-white/10 bg-white/[0.02] p-3 text-[11px] leading-6 text-slate-400">
        <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
        {t('notif.sectionFooter')}
      </p>

      <ReminderSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        section={section}
        targets={targets}
        loadingTargets={loadingTargets}
        initial={editing}
        defaultLead={settings?.default_lead_minutes ?? 60}
        onSave={save}
        onDelete={remove}
      />
    </div>
  )
}
