'use client'

import { useEffect, useMemo, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAdhanPrefs } from '@/lib/adhanSettings'
import { adhanPlayer, type AdhanPlaybackState } from '@/lib/adhanPlayer'
import { adhanTrack } from '@/lib/adhan'
import { AdhanSheet } from '@/components/spirituality/AdhanSheet'
import { loadReminders, type Reminder } from '@/lib/remindersApi'
import { num } from '@/lib/reminderFormat'

/**
 * The one line above the prayer timeline: who calls, how early the reminder
 * comes, and whether the sound is on. Tapping it opens the muezzin list.
 */
export function AdhanBar() {
  const { user } = useAuth()
  const { t, locale } = useLanguage()
  const supabase = useMemo(() => createClient(), [])
  const { prefs } = useAdhanPrefs()
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<AdhanPlaybackState>(adhanPlayer.get())
  const [reminders, setReminders] = useState<Reminder[]>([])

  useEffect(() => adhanPlayer.subscribe(setState), [])

  useEffect(() => {
    if (!user) {
      setReminders([])
      return
    }
    let active = true
    void loadReminders(supabase, user.id, 'prayers').then(rows => {
      if (active) setReminders(rows)
    })
    return () => {
      active = false
    }
  }, [supabase, user, open])

  const arabic = locale !== 'en'
  const track = adhanTrack(prefs.reciter)
  const playing = state.playing === prefs.reciter

  const lead = useMemo(() => {
    const enabled = reminders.filter(row => row.enabled && row.lead_minutes)
    if (enabled.length === 0) return null
    return Math.min(...enabled.map(row => Number(row.lead_minutes)))
  }, [reminders])

  const reminderText =
    lead === null
      ? t('adhan.noReminder')
      : lead === 60
        ? t('adhan.leadHour')
        : lead === 120
          ? t('adhan.leadTwoHours')
          : t('adhan.leadMinutes', { count: num(lead, locale) })

  return (
    <>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-y border-white/10 py-2.5 text-[11px] leading-6 text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="text-slate-500">{t('adhan.barMuezzin')}</span>
          <b className="font-bold text-slate-200">{track ? (arabic ? track.nameAr : track.nameEn) : t('adhan.none')}</b>
          <button
            type="button"
            onClick={() => void adhanPlayer.toggle(prefs.reciter, prefs.volume)}
            aria-label={playing ? t('adhan.pause') : t('adhan.listen')}
            className="grid h-6 w-6 place-items-center rounded-full border border-cyan-400/40 bg-cyan-500/10 text-cyan-200 transition-colors hover:bg-cyan-500/20"
          >
            {playing ? <Pause className="h-3 w-3" aria-hidden="true" /> : <Play className="h-3 w-3" aria-hidden="true" />}
          </button>
        </span>

        <span className="hidden h-3 w-px bg-white/10 sm:block" aria-hidden="true" />

        <span className="inline-flex items-center gap-1.5">
          <span className="text-slate-500">{t('adhan.barReminder')}</span>
          <span className="text-slate-200">{reminderText}</span>
        </span>

        <span className="hidden h-3 w-px bg-white/10 sm:block" aria-hidden="true" />

        <span className="inline-flex items-center gap-1.5">
          <span className="text-slate-500">{t('adhan.barSound')}</span>
          <span className={prefs.enabled ? 'inline-flex items-center gap-1 text-emerald-300' : 'inline-flex items-center gap-1 text-slate-400'}>
            {prefs.enabled ? <Volume2 className="h-3 w-3" aria-hidden="true" /> : <VolumeX className="h-3 w-3" aria-hidden="true" />}
            {prefs.enabled ? t('adhan.soundOn') : t('adhan.soundOff')}
          </span>
        </span>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ms-auto text-[11px] font-bold text-cyan-300 transition-colors hover:text-cyan-200"
        >
          {t('adhan.edit')}
        </button>
      </div>

      <AdhanSheet open={open} onClose={() => setOpen(false)} />
    </>
  )
}
