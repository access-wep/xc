'use client'

import { useEffect, useMemo, useState } from 'react'
import { Check, Loader2, Lock, Pause, Play, Volume2 } from 'lucide-react'
import { Sheet } from '@/components/notifications/Sheet'
import { Toggle } from '@/components/notifications/Toggle'
import { useLanguage } from '@/contexts/LanguageContext'
import { useAdhanPrefs } from '@/lib/adhanSettings'
import { adhanPlayer, type AdhanPlaybackState } from '@/lib/adhanPlayer'
import { adhanLength, adhanTrack, ADHAN_TRACKS, LOCKED_MUEZZINS } from '@/lib/adhan'
import { cn } from '@/lib/utils'

interface AdhanSheetProps {
  open: boolean
  onClose: () => void
}

/**
 * «صوت الأذان»: the switch, the six recordings the site may ship, and the
 * muezzins still waiting on permission.
 */
export function AdhanSheet({ open, onClose }: AdhanSheetProps) {
  const { t, locale } = useLanguage()
  const { prefs, update } = useAdhanPrefs()
  const [state, setState] = useState<AdhanPlaybackState>(adhanPlayer.get())

  useEffect(() => adhanPlayer.subscribe(setState), [])
  useEffect(() => {
    if (!open) adhanPlayer.stop()
  }, [open])

  const arabic = locale !== 'en'

  return (
    <Sheet open={open} onClose={onClose} title={t('adhan.title')} subtitle={t('adhan.subtitle')}>
      <div className="space-y-5 pb-2">
        <div className="flex items-center gap-3 border-b border-white/10 pb-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">{t('adhan.enable')}</p>
            <p className="mt-0.5 text-[11px] leading-5 text-slate-400">{t('adhan.enableHint')}</p>
          </div>
          <Toggle
            checked={prefs.enabled}
            onChange={next => {
              update({ enabled: next })
              if (!next) adhanPlayer.stop()
            }}
            label={t('adhan.enable')}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-slate-400">
              {t('adhan.available', { count: arabic ? String(ADHAN_TRACKS.length) : String(ADHAN_TRACKS.length) })}
            </p>
            <Volume2 className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
          </div>

          <ul className="divide-y divide-white/5">
            {ADHAN_TRACKS.map(track => {
              const selected = prefs.reciter === track.id
              const playing = state.playing === track.id
              const loading = state.loading === track.id
              return (
                <li key={track.id} className="flex items-center gap-3 py-2.5">
                  <button
                    type="button"
                    onClick={() => update({ reciter: track.id })}
                    aria-pressed={selected}
                    aria-label={arabic ? track.nameAr : track.nameEn}
                    className={cn(
                      'grid h-5 w-5 flex-none place-items-center rounded-full border transition-colors',
                      selected
                        ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                        : 'border-white/20 bg-transparent text-transparent hover:border-white/40'
                    )}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => update({ reciter: track.id })}
                    className="min-w-0 flex-1 text-start"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[13px] font-bold text-white">
                        {arabic ? track.nameAr : track.nameEn}
                      </span>
                      {selected ? (
                        <span className="rounded-md border border-cyan-400/40 px-1.5 py-0.5 text-[9px] font-bold text-cyan-200">
                          {t('adhan.selected')}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                      {(arabic ? track.placeAr : track.placeEn) + ' · ' + adhanLength(track.seconds, arabic)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void adhanPlayer.toggle(track.id, prefs.volume)}
                    aria-label={playing ? t('adhan.pause') : t('adhan.listen')}
                    className={cn(
                      'grid h-8 w-8 flex-none place-items-center rounded-full border transition-colors',
                      playing
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100'
                        : 'border-white/15 bg-white/[0.04] text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200'
                    )}
                  >
                    {loading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : playing ? (
                      <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          {state.blocked ? (
            <p className="mt-2 text-[10px] text-amber-200">{t('adhan.blocked')}</p>
          ) : null}
        </div>

        <div className="border-t border-white/10 pt-3">
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="text-[11px] font-bold text-slate-400">{t('adhan.lockedTitle')}</p>
            <span className="rounded-md border border-white/15 px-1.5 py-0.5 text-[9px] text-slate-400">
              {t('adhan.lockedBadge')}
            </span>
          </div>
          <ul className="divide-y divide-white/5">
            {LOCKED_MUEZZINS.map(muezzin => (
              <li key={muezzin.nameEn} className="flex items-center gap-3 py-2 opacity-45">
                <span className="grid h-5 w-5 flex-none place-items-center rounded-full border border-white/15" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-bold text-slate-300">
                    {arabic ? muezzin.nameAr : muezzin.nameEn}
                  </p>
                  <p className="truncate text-[10px] text-slate-500">
                    {arabic ? `${muezzin.placeAr} · مش متاح للاستخدام التجاري لسه` : `${muezzin.placeAr} · not licensed yet`}
                  </p>
                </div>
                <span className="grid h-8 w-8 flex-none place-items-center rounded-full border border-white/10 text-slate-500">
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[10px] leading-5 text-slate-500">{t('adhan.footer')}</p>
      </div>
    </Sheet>
  )
}
