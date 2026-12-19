'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Check,
  ChevronUp,
  CloudLightning,
  CloudOff,
  CloudRain,
  Flame,
  Pause,
  Play,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react'
import { QURAN_SURAHS } from '@/lib/quran'
import {
  QURAN_RECITERS,
  QURAN_RECITER_TOTAL,
  QURAN_RECITATION_TOTAL,
  RECITATION_STYLE_LABEL,
  adjacentSurah,
  defaultRecitation,
  findReciter,
  isCompleteRecitation,
  normalizeArabic,
  recitationHasSurah,
  surahAudioUrl,
  type QuranRecitation,
  type RecitationStyle,
} from '@/lib/quranReciters'
import {
  AmbientSound,
  NO_EFFECTS,
  QURAN_EFFECT_DESC,
  QURAN_EFFECT_LABEL,
  QURAN_EFFECT_ORDER,
  activeEffects,
  describeEffects,
  type QuranEffectId,
  type QuranEffectsState,
} from '@/lib/quranEffects'
import { cn } from '@/lib/utils'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { useTr } from '@/contexts/LanguageContext'

const PLAYER_KEY = 'fekrto-quran-player'
const EFFECTS_KEY = 'fekrto-quran-effects'

export interface QuranPlayerApi {
  toggle: () => void
}

interface QuranPlayerProps {
  /** سورة الصفحة المفتوحة في المصحف — المشغّل بيتبعها وهو واقف */
  pageSurah: number
  format: (value: number | string) => string
  apiRef?: React.MutableRefObject<QuranPlayerApi | null>
  onPlayingChange?: (playing: boolean) => void
}

type SheetKind = 'none' | 'reciters' | 'effects'
type FilterKind = 'all' | RecitationStyle | 'complete'

const DEFAULT_RECITER_ID =
  QURAN_RECITERS.find((reciter) => reciter.name.includes('مشاري'))?.id ?? QURAN_RECITERS[0].id

const STYLE_BADGE: Record<RecitationStyle, string> = {
  murattal: 'border-indigo-400/35 bg-indigo-500/20 text-indigo-200',
  mujawwad: 'border-amber-400/35 bg-amber-500/15 text-amber-300',
  muallim: 'border-cyan-400/30 bg-cyan-500/15 text-cyan-200',
}

const FILTERS: Array<{ id: FilterKind; label: string }> = [
  { id: 'all', label: 'الكل' },
  { id: 'murattal', label: 'مرتل' },
  { id: 'mujawwad', label: 'مجود' },
  { id: 'muallim', label: 'معلم' },
  { id: 'complete', label: 'كامل' },
]

const EFFECT_ICON: Record<QuranEffectId, typeof CloudRain> = {
  rain: CloudRain,
  thunder: CloudLightning,
  fire: Flame,
}

interface StoredPlayer {
  reciterId?: string
  recitationId?: string
  surah?: number
  position?: number
}

interface StoredEffects {
  effects?: Partial<QuranEffectsState>
  volume?: number
  /** شكل قديم (مؤثر واحد بس) — بنهاجره */
  kind?: string
}

function parseStoredEffects(raw: StoredEffects): QuranEffectsState {
  if (raw.effects) return { ...NO_EFFECTS, ...raw.effects }
  if (raw.kind === 'rain') return { ...NO_EFFECTS, rain: true }
  if (raw.kind === 'thunder') return { ...NO_EFFECTS, thunder: true }
  if (raw.kind === 'fire') return { ...NO_EFFECTS, fire: true }
  if (raw.kind === 'rain_thunder') return { ...NO_EFFECTS, rain: true, thunder: true }
  return NO_EFFECTS
}

export default function QuranPlayer({ pageSurah, format, apiRef, onPlayingChange }: QuranPlayerProps) {
  const tr = useTr()
  const brand = useSiteBrand()
  const [reciterId, setReciterId] = useState(DEFAULT_RECITER_ID)
  const [recitationId, setRecitationId] = useState<string | null>(null)
  const [surah, setSurah] = useState(pageSurah)
  const [isPlaying, setIsPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [sheet, setSheet] = useState<SheetKind>('none')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterKind>('all')
  const [effects, setEffects] = useState<QuranEffectsState>(NO_EFFECTS)
  const [effectVolume, setEffectVolume] = useState(0.4)
  const [isDragging, setIsDragging] = useState(false)
  const [isRestored, setIsRestored] = useState(false)

  const audioRef = useRef<HTMLAudioElement | null>(null)
  const effectsRef = useRef<AmbientSound | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)
  const pendingSeek = useRef(0)
  const intendToPlay = useRef(false)
  const lastSaved = useRef(0)
  const skipFirstSave = useRef(true)
  const surahRef = useRef(surah)

  const reciter = useMemo(
    () => findReciter(reciterId) ?? findReciter(DEFAULT_RECITER_ID) ?? QURAN_RECITERS[0],
    [reciterId]
  )

  const recitation = useMemo<QuranRecitation>(() => {
    const chosen = reciter.recitations.find(
      (item) => item.id === recitationId && recitationHasSurah(item, surah)
    )
    return chosen ?? defaultRecitation(reciter, surah) ?? reciter.recitations[0]
  }, [reciter, recitationId, surah])

  const surahName = QURAN_SURAHS[surah - 1]?.name ?? ''
  const src = useMemo(() => surahAudioUrl(recitation, surah), [recitation, surah])

  const getEffects = useCallback(() => {
    if (!effectsRef.current) effectsRef.current = new AmbientSound()
    return effectsRef.current
  }, [])

  const saveState = useCallback(
    (position: number) => {
      try {
        window.localStorage.setItem(
          PLAYER_KEY,
          JSON.stringify({
            reciterId: reciter.id,
            recitationId: recitation.id,
            surah,
            position: Math.round(position),
          })
        )
        window.localStorage.setItem(
          EFFECTS_KEY,
          JSON.stringify({ effects, volume: effectVolume })
        )
      } catch {
        // localStorage مش متاح — بنكمل عادي
      }
    },
    [reciter.id, recitation.id, surah, effects, effectVolume]
  )

  // استرجاع آخر قارئ وسورة وموضع + إعدادات المؤثرات
  useEffect(() => {
    let saved: StoredPlayer = {}
    let storedEffects: StoredEffects = {}
    try {
      saved = JSON.parse(window.localStorage.getItem(PLAYER_KEY) ?? '{}') as StoredPlayer
      storedEffects = JSON.parse(window.localStorage.getItem(EFFECTS_KEY) ?? '{}') as StoredEffects
    } catch {
      // تجاهل
    }
    const savedReciter = saved.reciterId ? findReciter(saved.reciterId) : null
    if (savedReciter) {
      setReciterId(savedReciter.id)
      if (saved.recitationId) setRecitationId(saved.recitationId)
    }
    if (saved.surah && saved.surah >= 1 && saved.surah <= 114) setSurah(saved.surah)
    if (saved.position && saved.position > 1) pendingSeek.current = saved.position
    setEffects(parseStoredEffects(storedEffects))
    if (typeof storedEffects.volume === 'number') setEffectVolume(storedEffects.volume)
    setIsRestored(true)
  }, [])

  useEffect(() => {
    surahRef.current = surah
  }, [surah])

  // المشغّل بيتبع سورة الصفحة وهو واقف (لو مش شغّال)
  useEffect(() => {
    if (!isRestored || intendToPlay.current) return
    if (pageSurah === surahRef.current) return
    pendingSeek.current = 0
    lastSaved.current = 0
    setTime(0)
    setDuration(0)
    setSurah(pageSurah)
  }, [pageSurah, isRestored])

  // حفظ عند تغيير القارئ أو السورة
  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false
      return
    }
    saveState(pendingSeek.current)
  }, [reciter.id, recitation.id, surah, saveState])

  useEffect(() => {
    onPlayingChange?.(isPlaying)
  }, [isPlaying, onPlayingChange])

  useEffect(() => {
    return () => {
      effectsRef.current?.dispose()
      effectsRef.current = null
    }
  }, [])

  const updatePositionState = (position: number, total: number) => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    if (!Number.isFinite(total) || total <= 0) return
    try {
      navigator.mediaSession.setPositionState({
        duration: total,
        position: Math.min(Math.max(position, 0), total),
        playbackRate: 1,
      })
    } catch {
      // بعض المتصفحات بترفض الحالة دي
    }
  }

  const seekTo = useCallback(
    (value: number) => {
      const audio = audioRef.current
      if (!audio) return
      const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
      const clamped = Math.min(Math.max(value, 0), total || 0)
      try {
        audio.currentTime = clamped
      } catch {
        // تجاهل
      }
      setTime(clamped)
      lastSaved.current = clamped
      saveState(clamped)
    },
    [duration, saveState]
  )

  const seekBy = useCallback(
    (delta: number) => {
      const audio = audioRef.current
      if (!audio) return
      seekTo(audio.currentTime + delta)
    },
    [seekTo]
  )

  const changeSurah = useCallback(
    (direction: 1 | -1) => {
      const next = adjacentSurah(recitation, surah, direction)
      if (!next || next === surah) {
        setError('القارئ ده معندوش تسجيل تاني متاح')
        return
      }
      setError(null)
      pendingSeek.current = 0
      lastSaved.current = 0
      setTime(0)
      setDuration(0)
      setSurah(next)
    },
    [recitation, surah]
  )

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    setError(null)
    if (audio.paused) {
      intendToPlay.current = true
      // جوه نفس ضغطة المستخدم: نجهّز المؤثرات ونشغّلها، عشان الموبايل مايعتبرهاش autoplay ممنوع
      const engine = getEffects()
      engine.setVolume(effectVolume)
      engine.setState(effects)
      engine.playWithFade()
      void audio.play().catch(() => {
        intendToPlay.current = false
        setError('المتصفح منع التشغيل — دوس تشغيل تاني')
      })
    } else {
      intendToPlay.current = false
      audio.pause()
      saveState(audio.currentTime)
    }
  }, [effects, effectVolume, getEffects, saveState])

  useEffect(() => {
    if (!apiRef) return
    apiRef.current = { toggle }
    return () => {
      apiRef.current = null
    }
  }, [apiRef, toggle])

  // تغيير مصدر الصوت: نكمل التشغيل لو المستخدم كان شغّال
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    if (intendToPlay.current) void audio.play().catch(() => undefined)
  }, [src])

  // تحكم من شاشة القفل
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    try {
      session.metadata = new MediaMetadata({
        title: `سورة ${surahName}`,
        artist: reciter.name,
        album: `${typeof document !== 'undefined' && document.documentElement.lang === 'en' ? brand.en : brand.ar} — ${tr(RECITATION_STYLE_LABEL[recitation.style])}`,
      })
    } catch {
      // تجاهل
    }
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler]> = [
      [
        'play',
        () => {
          intendToPlay.current = true
          void audioRef.current?.play().catch(() => undefined)
        },
      ],
      [
        'pause',
        () => {
          intendToPlay.current = false
          audioRef.current?.pause()
        },
      ],
      ['nexttrack', () => changeSurah(1)],
      ['previoustrack', () => changeSurah(-1)],
      ['seekbackward', () => seekBy(-10)],
      ['seekforward', () => seekBy(10)],
      [
        'seekto',
        (details) => {
          if (typeof details.seekTime === 'number') seekTo(details.seekTime)
        },
      ],
    ]
    handlers.forEach(([action, handler]) => {
      try {
        session.setActionHandler(action, handler)
      } catch {
        // بعض الإجراءات مش مدعومة
      }
    })
    return () => {
      handlers.forEach(([action]) => {
        try {
          session.setActionHandler(action, null)
        } catch {
          // تجاهل
        }
      })
    }
  }, [brand.ar, surahName, reciter.name, recitation.style, changeSurah, seekBy, seekTo])

  const applyPendingSeek = useCallback(() => {
    const audio = audioRef.current
    if (!audio || pendingSeek.current <= 0) return
    try {
      audio.currentTime = pendingSeek.current
    } catch {
      return
    }
    setTime(pendingSeek.current)
    pendingSeek.current = 0
  }, [])

  // استكمال الموضع المحفوظ لو الميتاداتا وصلت قبل ما نسترجع الحالة
  useEffect(() => {
    const audio = audioRef.current
    if (!audio || !isRestored) return
    if (audio.readyState >= 1) applyPendingSeek()
  }, [isRestored, src, applyPendingSeek])

  const handleLoadedMetadata = () => {
    const audio = audioRef.current
    if (!audio) return
    setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    applyPendingSeek()
  }

  const handleTimeUpdate = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!isDragging) setTime(audio.currentTime)
    if (Math.abs(audio.currentTime - lastSaved.current) >= 5) {
      lastSaved.current = audio.currentTime
      saveState(audio.currentTime)
    }
    updatePositionState(audio.currentTime, audio.duration)
  }

  const selectRecitation = useCallback(
    (nextReciterId: string, style?: RecitationStyle) => {
      const nextReciter = findReciter(nextReciterId)
      if (!nextReciter) return
      const available = nextReciter.recitations.filter((item) => recitationHasSurah(item, surah))
      const pick =
        (style ? available.find((item) => item.style === style) : undefined) ??
        defaultRecitation(nextReciter, surah) ??
        available[0]
      if (!pick) return
      setReciterId(nextReciter.id)
      setRecitationId(pick.id)
      setTime(0)
      setDuration(0)
      pendingSeek.current = 0
      lastSaved.current = 0
      setError(null)
      setSheet('none')
    },
    [surah]
  )

  const toggleEffect = (id: QuranEffectId) => {
    const next = { ...effects, [id]: !effects[id] }
    setEffects(next)
    const engine = getEffects()
    engine.setVolume(effectVolume)
    engine.setState(next)
    try {
      window.localStorage.setItem(EFFECTS_KEY, JSON.stringify({ effects: next, volume: effectVolume }))
    } catch {
      // تجاهل
    }
  }

  const changeVolume = (value: number) => {
    setEffectVolume(value)
    getEffects().setVolume(value)
    try {
      window.localStorage.setItem(EFFECTS_KEY, JSON.stringify({ effects, volume: value }))
    } catch {
      // تجاهل
    }
  }

  const seekFromPointer = (clientX: number) => {
    const track = trackRef.current
    const audio = audioRef.current
    if (!track || !audio) return
    const rect = track.getBoundingClientRect()
    const ratio = Math.min(1, Math.max(0, (rect.right - clientX) / rect.width))
    const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration
    seekTo(ratio * total)
  }

  const clock = (value: number) => {
    const total = Number.isFinite(value) && value > 0 ? Math.floor(value) : 0
    const minutes = Math.floor(total / 60)
    const seconds = total % 60
    return format(`${minutes}:${String(seconds).padStart(2, '0')}`)
  }

  const progress = duration > 0 ? Math.min(100, (time / duration) * 100) : 0

  const reciterList = useMemo(() => {
    const query = normalizeArabic(search)
    return QURAN_RECITERS.map((item) => ({
      reciter: item,
      available: item.recitations.filter((recitationItem) => recitationHasSurah(recitationItem, surah)),
    }))
      .filter((entry) => entry.available.length > 0)
      .filter((entry) => {
        if (filter === 'all') return true
        if (filter === 'complete') return entry.available.some((item) => isCompleteRecitation(item))
        return entry.available.some((item) => item.style === filter)
      })
      .filter((entry) => !query || normalizeArabic(entry.reciter.name).includes(query))
  }, [search, filter, surah])

  const metaText = (item: QuranRecitation) => {
    const base = isCompleteRecitation(item) ? 'المصحف كامل' : 'سور مختارة'
    const rewaya = item.rewaya.includes('حفص') ? '' : ` · ${item.rewaya}`
    return `${base} · ${format(item.count)} سورة${rewaya}`
  }

  const activeIds = activeEffects(effects)
  const EffectIcon = activeIds.length ? EFFECT_ICON[activeIds[0]] : CloudOff

  return (
    <>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={() => {
          setIsPlaying(true)
          const engine = getEffects()
          engine.setVolume(effectVolume)
          engine.setState(effects)
          engine.playWithFade()
        }}
        onPause={() => {
          setIsPlaying(false)
          getEffects().pauseWithFade()
        }}
        onEnded={() => changeSurah(1)}
        onError={() => {
          intendToPlay.current = false
          setIsPlaying(false)
          setError(tr('تعذّر تشغيل التلاوة — جرّب قارئ تاني'))
        }}
        className="hidden"
      />

      {/* المشغّل الثابت تحت */}
      <div className="fixed inset-x-0 bottom-0 z-[75] px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-4">
        <div className="mx-auto w-full max-w-3xl rounded-[22px] border border-white/15 bg-slate-900/95 p-3 shadow-[0_26px_54px_-22px_rgba(0,0,0,0.95)] backdrop-blur-xl">
          <div
            ref={trackRef}
            role="slider"
            aria-label={tr('موضع التلاوة')}
            aria-valuemin={0}
            aria-valuemax={Math.round(duration)}
            aria-valuenow={Math.round(time)}
            tabIndex={0}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              setIsDragging(true)
              seekFromPointer(event.clientX)
            }}
            onPointerMove={(event) => {
              if (isDragging) seekFromPointer(event.clientX)
            }}
            onPointerUp={() => setIsDragging(false)}
            onPointerCancel={() => setIsDragging(false)}
            className="relative h-1.5 cursor-pointer touch-none rounded-full bg-slate-400/25"
          >
            <div
              className="absolute inset-y-0 right-0 rounded-full bg-gradient-to-l from-indigo-500 to-cyan-400"
              style={{ width: `${progress}%` }}
            />
            <div
              className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/2 rounded-full bg-sky-100 shadow-[0_0_0_3px_rgba(34,211,238,0.28)]"
              style={{ right: `${progress}%` }}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-400 font-cairo">
            <span>{clock(time)}</span>
            <span>{clock(duration)}</span>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <span className="grid h-9 w-9 flex-none place-items-center rounded-xl border border-white/15 bg-gradient-to-br from-emerald-500/45 to-cyan-400/20 text-sm font-extrabold text-emerald-50 font-cairo">
              {reciter.letter || reciter.name.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13.5px] font-bold text-white font-cairo">
                  {reciter.name}
                </span>
                <span
                  className={cn(
                    'flex-none rounded-full border px-1.5 py-[1px] text-[9.5px] font-bold font-cairo',
                    STYLE_BADGE[recitation.style]
                  )}
                >
                  {tr(RECITATION_STYLE_LABEL[recitation.style])}
                </span>
              </div>
              <p className="truncate text-[10.5px] text-slate-400 font-cairo">
                {tr('سورة')} {surahName} · {tr('تشغيل تلقائي للسورة اللي بعدها')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSheet('reciters')}
              className="flex flex-none items-center gap-1 rounded-full border border-indigo-500/35 bg-indigo-500/20 px-2.5 py-1 text-[9.5px] font-bold text-indigo-200 font-cairo transition-colors hover:bg-indigo-500/30"
            >
              <span>{tr('تغيير القارئ')}</span>
              <ChevronUp className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-2 flex items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => changeSurah(-1)}
              aria-label={tr('السورة السابقة')}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-slate-400/10 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
            >
              <SkipBack className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={isPlaying ? tr('إيقاف التلاوة') : tr('تشغيل التلاوة')}
              className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-cyan-400 text-slate-950 shadow-[0_12px_26px_-10px_rgba(34,211,238,0.85)] transition-transform active:scale-95"
            >
              {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => changeSurah(1)}
              aria-label={tr('السورة التالية')}
              className="grid h-8 w-8 place-items-center rounded-full border border-white/15 bg-slate-400/10 text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-cyan-300"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <p className="mt-1.5 text-center text-[10px] text-rose-300 font-cairo">{error}</p>
          )}

          <button
            type="button"
            onClick={() => setSheet('effects')}
            className={cn(
              'mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-[11px] font-bold font-cairo transition-colors',
              activeIds.length
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
                : 'border-white/10 bg-slate-400/10 text-slate-300 hover:bg-slate-400/15'
            )}
          >
            <EffectIcon className="h-3.5 w-3.5" />
            <span>{tr('المؤثرات:')} {describeEffects(effects, tr)}</span>
            <ChevronUp className="h-3 w-3 opacity-80" />
          </button>
        </div>
      </div>

      {/* شيت القرّاء */}
      {sheet === 'reciters' && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-[#030712]/70 backdrop-blur-sm"
          onClick={() => setSheet('none')}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="flex max-h-[86vh] w-full max-w-3xl flex-col rounded-t-[26px] border-t border-white/15 bg-gradient-to-b from-slate-900 to-slate-950 px-4 pb-5 pt-2.5"
          >
            <div className="mx-auto mb-3 h-1 w-11 flex-none rounded-full bg-slate-400/35" />
            <div className="flex items-start gap-2.5">
              <div className="flex-1">
                <h2 className="text-[16.5px] font-extrabold text-white font-cairo">اختر القارئ</h2>
                <p className="mt-1 text-[11px] leading-6 text-slate-400 font-cairo">
                  {format(QURAN_RECITER_TOTAL)} قارئ · {format(QURAN_RECITATION_TOTAL)} تلاوة، واللي متاح
                  لكل قارئ بس هو اللي بيظهر
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet('none')}
                aria-label="إغلاق"
                className="grid h-8 w-8 flex-none place-items-center rounded-xl border border-white/10 bg-slate-900/60 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 flex h-11 flex-none items-center gap-2.5 rounded-2xl border border-white/10 bg-slate-900/70 px-3.5 text-slate-400">
              <Search className="h-4 w-4 flex-none" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="ابحث باسم القارئ…"
                className="w-full bg-transparent text-[13px] text-white outline-none placeholder:text-slate-500 font-cairo"
              />
            </div>

            <div className="mt-2.5 flex flex-none gap-2 overflow-x-auto pb-1">
              {FILTERS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={cn(
                    'flex-none rounded-full border px-3.5 py-1.5 text-[12px] font-bold font-cairo transition-colors',
                    filter === item.id
                      ? 'border-transparent bg-gradient-to-br from-indigo-500 to-cyan-400 text-slate-950'
                      : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-white/20'
                  )}
                >
                  {tr(item.label)}
                </button>
              ))}
            </div>

            <div className="mt-2 flex-1 space-y-2 overflow-y-auto pb-2">
              {reciterList.length === 0 && (
                <p className="py-6 text-center text-[12px] text-slate-500 font-cairo">
                  مفيش قارئ بالاسم ده عنده تسجيل للسورة دي
                </p>
              )}
              {reciterList.map(({ reciter: item, available }) => {
                const active = item.id === reciter.id
                const primary =
                  available.find((entry) => entry.style === recitation.style) ?? available[0]
                return (
                  <div
                    key={item.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => selectRecitation(item.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        selectRecitation(item.id)
                      }
                    }}
                    className={cn(
                      'flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 transition-colors',
                      active
                        ? 'border-emerald-400/45 bg-gradient-to-l from-emerald-500/15 to-slate-900/70'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/20'
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-10 w-10 flex-none place-items-center rounded-xl border border-white/15 text-[15px] font-extrabold font-cairo',
                        active
                          ? 'bg-gradient-to-br from-emerald-500/45 to-cyan-400/20 text-emerald-50'
                          : 'bg-gradient-to-br from-indigo-500/35 to-cyan-400/20 text-slate-100'
                      )}
                    >
                      {item.letter || item.name.charAt(0)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-[13px] font-bold text-white font-cairo">
                          {item.name}
                        </span>
                        {available.map((entry) => (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation()
                              selectRecitation(item.id, entry.style)
                            }}
                            className={cn(
                              'rounded-full border px-1.5 py-[1px] text-[9.5px] font-bold font-cairo',
                              STYLE_BADGE[entry.style]
                            )}
                          >
                            {tr(RECITATION_STYLE_LABEL[entry.style])}
                          </button>
                        ))}
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 text-[10.5px] text-slate-400 font-cairo">
                        <BookOpen className="h-3 w-3 flex-none" />
                        <span className="truncate">{metaText(primary)}</span>
                      </p>
                    </div>
                    {active && <Check className="h-4 w-4 flex-none text-emerald-300" />}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* شيت المؤثرات */}
      {sheet === 'effects' && (
        <div
          className="fixed inset-0 z-[90] flex items-end justify-center bg-[#030712]/70 backdrop-blur-sm"
          onClick={() => setSheet('none')}
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="max-h-[86vh] w-full max-w-3xl overflow-y-auto rounded-t-[26px] border-t border-white/15 bg-gradient-to-b from-slate-900 to-slate-950 px-4 pb-5 pt-2.5"
          >
            <div className="mx-auto mb-3 h-1 w-11 rounded-full bg-slate-400/35" />
            <div className="flex items-start gap-2.5">
              <div className="flex-1">
                <h2 className="text-[16.5px] font-extrabold text-white font-cairo">
                  {tr('المؤثرات الصوتية')}
                </h2>
                <p className="mt-1 text-[11px] leading-6 text-slate-400 font-cairo">
                  تشتغل تحت التلاوة، اختيارية ومقفولة افتراضيًا، وتقدر تشغّل أكتر من مؤثر مع بعض.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet('none')}
                aria-label="إغلاق"
                className="grid h-8 w-8 flex-none place-items-center rounded-xl border border-white/10 bg-slate-900/60 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-2 space-y-2">
              {QURAN_EFFECT_ORDER.map((id) => {
                const Icon = EFFECT_ICON[id]
                const on = effects[id]
                return (
                  <button
                    key={id}
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={`تشغيل مؤثر ${QURAN_EFFECT_LABEL[id]}`}
                    onClick={() => toggleEffect(id)}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-2xl border p-3 text-right transition-colors',
                      on
                        ? 'border-emerald-400/45 bg-gradient-to-l from-emerald-500/15 to-slate-900/70'
                        : 'border-white/10 bg-slate-900/70 hover:border-white/20'
                    )}
                  >
                    <span
                      className={cn(
                        'grid h-9 w-9 flex-none place-items-center rounded-xl border',
                        on
                          ? 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300'
                          : 'border-indigo-500/25 bg-indigo-500/15 text-indigo-200'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-bold text-white font-cairo">
                        {QURAN_EFFECT_LABEL[id]}
                      </span>
                      <span className="mt-0.5 block text-[10px] text-slate-400 font-cairo">
                        {QURAN_EFFECT_DESC[id]}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'relative h-[22px] w-[38px] flex-none rounded-full border transition-colors',
                        on
                          ? 'border-emerald-400/60 bg-emerald-400/30'
                          : 'border-slate-400/40 bg-slate-400/15'
                      )}
                    >
                      <span
                        className={cn(
                          'absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition-all',
                          on ? 'left-0.5 bg-emerald-300' : 'right-0.5 bg-slate-300'
                        )}
                      />
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 rounded-2xl border border-white/10 bg-slate-900/70 p-3">
              <div className="flex items-center justify-between text-[12px] font-bold text-slate-200 font-cairo">
                <span className="flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5" />
                  {tr('مستوى المؤثرات')}
                </span>
                <span className="text-[11px] text-slate-400">{format(Math.round(effectVolume * 100))}٪</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(effectVolume * 100)}
                onChange={(event) => changeVolume(Number(event.target.value) / 100)}
                dir="rtl"
                aria-label={tr('مستوى صوت المؤثرات')}
                className="mt-3 h-1 w-full cursor-pointer appearance-none rounded-full outline-none [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-slate-100 [&::-webkit-slider-thumb]:shadow-md"
                style={{
                  background: `linear-gradient(to left, #6366f1 ${Math.round(
                    effectVolume * 100
                  )}%, rgba(148,163,184,0.22) ${Math.round(effectVolume * 100)}%)`,
                }}
              />
              <p className="mt-2 text-[10px] text-slate-500 font-cairo">
                {activeIds.length
                  ? tr('المستوى ده على كل المؤثرات اللي شغالة')
                  : 'اختار مؤثر الأول عشان يشتغل'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSheet('none')}
              className="mt-4 h-12 w-full rounded-2xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-[14px] font-extrabold text-slate-950 font-cairo shadow-[0_18px_34px_-16px_rgba(34,211,238,0.9)]"
            >
              تمام
            </button>
          </div>
        </div>
      )}
    </>
  )
            }
