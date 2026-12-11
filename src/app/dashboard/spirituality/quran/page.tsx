'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react'
import {
  QURAN_LAST_PAGE_KEY,
  QURAN_PAGES_TOTAL,
  QURAN_SURAHS,
  clampQuranPage,
  quranPageUrl,
  surahForPage,
} from '@/lib/quran'
import { pageForGlobalAyah, quranPageMeta } from '@/lib/quranPages'
import { cn } from '@/lib/utils'

const NIGHT_KEY = 'fekrto-quran-night'
const NUMERALS_KEY = 'fekrto-quran-numerals'
const BOOKMARK_KEY = 'fekrto-quran-bookmark'
const AUDIO_BASE = 'https://everyayah.com/data/Alafasy_128kbps'
const PAGE_VIEWBOX_OFFSET: Record<number, [number, number]> = {
  1: [-53.3109, -198.4777],
  2: [-53.3109, -198.4777],
}
const PAGE_VIEWBOX_SIZE: [number, number] = [345, 550]

const SURAH_OFFSETS: number[] = (() => {
  let total = 0
  return QURAN_SURAHS.map((surah) => {
    const start = total
    total += surah.ayahCount
    return start
  })
})()

function toGlobalAyah(surah: number, ayah: number): number {
  return (SURAH_OFFSETS[surah - 1] ?? 0) + ayah
}

function fromGlobalAyah(globalAyah: number): { surah: number; ayah: number } {
  let index = QURAN_SURAHS.length - 1
  while (index > 0 && SURAH_OFFSETS[index] >= globalAyah) index -= 1
  return { surah: QURAN_SURAHS[index].number, ayah: globalAyah - SURAH_OFFSETS[index] }
}

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

type Numerals = 'ar' | 'en'

function arabicDigits(value: string): string {
  return value.replace(/[0-9]/g, (digit) => ARABIC_DIGITS[Number(digit)])
}

interface AyahPoint {
  surah: number
  ayah: number
  x: number
  y: number
}

interface TafsirState {
  surah: number
  ayah: number
  tab: 'muyassar' | 'jalalayn'
  loading: boolean
  error: string | null
  muyassar: string
  jalalayn: string
}

interface SearchHit {
  surah: number
  ayah: number
  page: number
  text: string
}

export default function QuranReaderPage() {
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [isJumpOpen, setIsJumpOpen] = useState(false)
  const [pageInput, setPageInput] = useState('1')
  const [resumedFrom, setResumedFrom] = useState<number | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [numerals, setNumerals] = useState<Numerals>('en')
  const [isNight, setIsNight] = useState(false)
  const [bookmark, setBookmark] = useState<number | null>(null)
  const [fullscreenMode, setFullscreenMode] = useState<'native' | 'overlay' | null>(null)
  const [tafsir, setTafsir] = useState<TafsirState | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<SearchHit[]>([])
  const [searchTotal, setSearchTotal] = useState(0)
  const [isSearching, setIsSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [playingIndex, setPlayingIndex] = useState<number | null>(null)

  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const viewerRef = useRef<HTMLDivElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const ayahPointsCache = useRef<Map<number, AyahPoint[]>>(new Map())

  // استرجاع الإعدادات وآخر صفحة من localStorage
  useEffect(() => {
    try {
      const savedPage = window.localStorage.getItem(QURAN_LAST_PAGE_KEY)
      if (savedPage) {
        const parsed = parseInt(savedPage, 10)
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= QURAN_PAGES_TOTAL) {
          setPage(parsed)
          setPageInput(String(parsed))
          setResumedFrom(parsed)
        }
      }
      const savedNumerals = window.localStorage.getItem(NUMERALS_KEY)
      if (savedNumerals === 'ar' || savedNumerals === 'en') setNumerals(savedNumerals)
      if (window.localStorage.getItem(NIGHT_KEY) === '1') setIsNight(true)
      const savedBookmark = window.localStorage.getItem(BOOKMARK_KEY)
      if (savedBookmark) {
        const parsedBookmark = parseInt(savedBookmark, 10)
        if (Number.isFinite(parsedBookmark) && parsedBookmark >= 1 && parsedBookmark <= QURAN_PAGES_TOTAL) {
          setBookmark(parsedBookmark)
        }
      }
    } catch (error) {
      // localStorage غير متاح — نبدأ بالإعدادات الافتراضية
    }
    setIsReady(true)
  }, [])

  const goToPage = useCallback((nextPage: number) => {
    const target = clampQuranPage(nextPage)
    setPage(target)
    setPageInput(String(target))
    setIsLoading(true)
    setHasError(false)
  }, [])

  // حفظ آخر صفحة + تجهيز الصفحتين المجاورتين
  useEffect(() => {
    if (!isReady) return
    try {
      window.localStorage.setItem(QURAN_LAST_PAGE_KEY, String(page))
      window.localStorage.setItem(NUMERALS_KEY, numerals)
      window.localStorage.setItem(NIGHT_KEY, isNight ? '1' : '0')
    } catch (error) {
      // تجاهل
    }
    ;[page + 1, page - 1].forEach((neighbour) => {
      if (neighbour >= 1 && neighbour <= QURAN_PAGES_TOTAL) {
        const img = new Image()
        img.src = quranPageUrl(neighbour)
      }
    })
  }, [page, isReady, numerals, isNight])

  // لو الصفحة محفوظة في الكاش، onLoad مش بيتنادى
  useEffect(() => {
    const image = imgRef.current
    if (image && image.complete && image.naturalWidth > 0) setIsLoading(false)
  }, [page, reloadKey])

  // مزامنة وضع ملء الشاشة مع المتصفح
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) {
        setFullscreenMode((current) => (current === 'native' ? null : current))
      }
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  // إيقاف الصوت عند تغيير الصفحة أو الخروج
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
        audioRef.current = null
      }
    }
  }, [page])

  const format = useCallback(
    (value: number | string) => {
      const text = String(value)
      return numerals === 'ar' ? arabicDigits(text) : text
    },
    [numerals]
  )

  const pageMeta = useMemo(() => quranPageMeta(page), [page])
  const currentSurah = useMemo(() => surahForPage(page), [page])
  const previousSurah = currentSurah.number > 1 ? QURAN_SURAHS[currentSurah.number - 2] : null
  const nextSurah = currentSurah.number < QURAN_SURAHS.length ? QURAN_SURAHS[currentSurah.number] : null
  const pageAyahs = useMemo(() => {
    const list: Array<{ surah: number; ayah: number }> = []
    for (let globalAyah = pageMeta.firstAyah; globalAyah <= pageMeta.lastAyah; globalAyah += 1) {
      list.push(fromGlobalAyah(globalAyah))
    }
    return list
  }, [pageMeta])

  const goNext = useCallback(() => goToPage(page + 1), [goToPage, page])
  const goPrev = useCallback(() => goToPage(page - 1), [goToPage, page])

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
    setPlayingIndex(null)
  }, [])

  const playAyahAt = useCallback(
    (index: number) => {
      const ayah = pageAyahs[index]
      if (!ayah) {
        stopAudio()
        return
      }
      if (audioRef.current) audioRef.current.pause()
      const url = `${AUDIO_BASE}/${String(ayah.surah).padStart(3, '0')}${String(ayah.ayah).padStart(3, '0')}.mp3`
      const audio = new Audio(url)
      audioRef.current = audio
      setPlayingIndex(index)
      audio.onended = () => {
        if (index + 1 < pageAyahs.length) playAyahAt(index + 1)
        else stopAudio()
      }
      audio.onerror = () => stopAudio()
      audio.play().catch(() => stopAudio())
    },
    [pageAyahs, stopAudio]
  )

  const toggleRecitation = () => {
    if (playingIndex !== null) stopAudio()
    else playAyahAt(0)
  }

  const openTafsir = useCallback(async (surah: number, ayah: number) => {
    setTafsir({ surah, ayah, tab: 'muyassar', loading: true, error: null, muyassar: '', jalalayn: '' })
    try {
      const [muyassarRes, jalalaynRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ar.muyassar`),
        fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/ar.jalalayn`),
      ])
      const muyassarJson = await muyassarRes.json()
      const jalalaynJson = await jalalaynRes.json()
      setTafsir((current) =>
        current && current.surah === surah && current.ayah === ayah
          ? {
              ...current,
              loading: false,
              muyassar: muyassarJson?.data?.text || '',
              jalalayn: jalalaynJson?.data?.text || '',
              error: !muyassarJson?.data?.text && !jalalaynJson?.data?.text ? 'تعذّر تحميل التفسير' : null,
            }
          : current
      )
    } catch (error) {
      setTafsir((current) =>
        current && current.surah === surah && current.ayah === ayah
          ? { ...current, loading: false, error: 'تعذّر تحميل التفسير — تحقق من الاتصال' }
          : current
      )
    }
  }, [])

  const getAyahPoints = useCallback(async (targetPage: number): Promise<AyahPoint[]> => {
    const cached = ayahPointsCache.current.get(targetPage)
    if (cached) return cached
    const response = await fetch(quranPageUrl(targetPage).replace(/\.svg$/, '.json'))
    const data = await response.json()
    const points: AyahPoint[] = Array.isArray(data)
      ? data.map((item: { surahNumber: number; ayahNumber: number; x: number; y: number }) => ({
          surah: item.surahNumber,
          ayah: item.ayahNumber,
          x: item.x,
          y: item.y,
        }))
      : []
    ayahPointsCache.current.set(targetPage, points)
    return points
  }, [])

  const handlePageTap = useCallback(
    async (clientX: number, clientY: number) => {
      const image = imgRef.current
      if (!image) return
      const rect = image.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const [offsetX, offsetY] = PAGE_VIEWBOX_OFFSET[page] ?? [0, 0]
      const svgX = offsetX + ((clientX - rect.left) / rect.width) * PAGE_VIEWBOX_SIZE[0]
      const svgY = offsetY + ((clientY - rect.top) / rect.height) * PAGE_VIEWBOX_SIZE[1]
      try {
        const points = await getAyahPoints(page)
        let nearest: AyahPoint | undefined
        let nearestDistance = Number.POSITIVE_INFINITY
        for (const point of points) {
          const distance = Math.hypot(point.x - svgX, point.y - svgY)
          if (distance < nearestDistance) {
            nearest = point
            nearestDistance = distance
          }
        }
        if (nearest && nearestDistance < 70) {
          openTafsir(nearest.surah, nearest.ayah)
        }
      } catch (error) {
        // لا يوجد اتصال ببيانات الآيات
      }
    },
    [getAyahPoints, openTafsir, page]
  )

  const handleTouchStart = (event: React.TouchEvent) => {
    const touch = event.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }

  const handleTouchEnd = (event: React.TouchEvent) => {
    const start = touchStartRef.current
    touchStartRef.current = null
    if (!start) return
    const touch = event.changedTouches[0]
    const deltaX = touch.clientX - start.x
    const deltaY = touch.clientY - start.y
    if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.4) {
      if (deltaX > 0) goNext()
      else goPrev()
      return
    }
    if (Math.abs(deltaX) < 12 && Math.abs(deltaY) < 12) {
      handlePageTap(touch.clientX, touch.clientY)
    }
  }

  const handleClick = (event: React.MouseEvent) => {
    handlePageTap(event.clientX, event.clientY)
  }

  const toggleBookmark = () => {
    const next = bookmark === page ? null : page
    setBookmark(next)
    try {
      if (next) window.localStorage.setItem(BOOKMARK_KEY, String(next))
      else window.localStorage.removeItem(BOOKMARK_KEY)
    } catch (error) {
      // تجاهل
    }
  }

  const toggleFullscreen = async () => {
    if (fullscreenMode) {
      if (fullscreenMode === 'native' && document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {})
      }
      setFullscreenMode(null)
      return
    }
    const element = viewerRef.current
    if (element && typeof element.requestFullscreen === 'function') {
      try {
        await element.requestFullscreen()
        setFullscreenMode('native')
        return
      } catch (error) {
        // نكمل بالوضع البديل
      }
    }
    setFullscreenMode('overlay')
  }

  useEffect(() => {
    if (fullscreenMode !== 'overlay') return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFullscreenMode(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fullscreenMode])

  const runSearch = async (event: React.FormEvent) => {
    event.preventDefault()
    const query = searchQuery.trim()
    if (query.length < 2) return
    setIsSearching(true)
    setSearchError(null)
    setSearchResults([])
    setSearchTotal(0)
    try {
      const response = await fetch(
        `https://api.alquran.cloud/v1/search/${encodeURIComponent(query)}/all/quran-uthmani`
      )
      const json = await response.json()
      const matches = Array.isArray(json?.data?.matches) ? json.data.matches : []
      const hits: SearchHit[] = matches.slice(0, 20).map(
        (match: { surah: { number: number }; numberInSurah: number; text: string }) => ({
          surah: match.surah.number,
          ayah: match.numberInSurah,
          page: pageForGlobalAyah(toGlobalAyah(match.surah.number, match.numberInSurah)),
          text: match.text.replace(/^\uFEFF/, ''),
        })
      )
      setSearchTotal(matches.length)
      setSearchResults(hits)
      if (!hits.length) setSearchError('مفيش نتائج للبحث ده')
    } catch (error) {
      setSearchError('تعذّر البحث — تحقق من الاتصال')
    } finally {
      setIsSearching(false)
    }
  }

  const submitJump = (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = parseInt(pageInput, 10)
    if (!Number.isFinite(parsed)) return
    goToPage(parsed)
    setIsJumpOpen(false)
  }

  const retry = () => {
    setIsLoading(true)
    setHasError(false)
    setReloadKey((value) => value + 1)
  }

  return (
    <div className="space-y-3 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2 font-cairo">
            <BookOpen className="w-6 h-6 text-cyan-400" />
            <span>المصحف</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-cairo">
            مصحف المدينة — {format(QURAN_PAGES_TOTAL)} صفحة
          </p>
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsSearchOpen((value) => !value)}
            aria-label="بحث في المصحف"
            className={cn(
              'p-2 rounded-xl border transition-colors',
              isSearchOpen
                ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300'
            )}
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsJumpOpen((value) => !value)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 transition-colors font-cairo"
          >
            <span>انتقال سريع</span>
          </button>
        </div>
      </div>

      {/* Search */}
      {isSearchOpen && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-3 space-y-2">
          <form onSubmit={runSearch} className="flex items-center gap-2">
            <input
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="ابحث في المصحف…"
              className="flex-1 rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white font-cairo placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 disabled:opacity-50 transition-colors font-cairo"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              <span>بحث</span>
            </button>
          </form>
          {searchError && <p className="text-[11px] text-rose-300 font-cairo">{searchError}</p>}
          {searchResults.length > 0 && (
            <div className="rounded-xl border border-white/10">
              <p className="px-3 py-1.5 text-[10px] text-slate-500 font-cairo border-b border-white/10">
                {format(searchTotal)} نتيجة — بنعرض أول {format(searchResults.length)}
              </p>
              <div className="max-h-64 overflow-y-auto divide-y divide-white/10">
              {searchResults.map((hit) => (
                <button
                  key={`${hit.surah}-${hit.ayah}`}
                  type="button"
                  onClick={() => {
                    goToPage(hit.page)
                    setIsSearchOpen(false)
                  }}
                  className="w-full text-right px-3 py-2 hover:bg-white/5 transition-colors"
                >
                  <span className="block text-[11px] font-bold text-cyan-300 font-cairo">
                    سورة {QURAN_SURAHS[hit.surah - 1].name} — آية {format(hit.ayah)}
                    <span className="text-slate-500 font-normal"> (صفحة {format(hit.page)})</span>
                  </span>
                  <span className="block text-[11px] text-slate-400 mt-0.5 leading-5">{hit.text}</span>
                </button>
              ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick jump */}
      {isJumpOpen && (
        <div className="rounded-2xl border border-white/10 bg-slate-900/60 backdrop-blur-xl p-3 sm:p-4 grid gap-3 sm:grid-cols-2">
          <form onSubmit={submitJump} className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-300 whitespace-nowrap font-cairo" htmlFor="quran-page-input">
              صفحة
            </label>
            <input
              id="quran-page-input"
              type="number"
              min={1}
              max={QURAN_PAGES_TOTAL}
              value={pageInput}
              onChange={(event) => setPageInput(event.target.value)}
              className="w-24 rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-cyan-400/60"
            />
            <button
              type="submit"
              className="rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 transition-colors font-cairo"
            >
              انتقل
            </button>
            <span className="text-[11px] text-slate-500 font-cairo">من {format(QURAN_PAGES_TOTAL)}</span>
          </form>

          <select
            value=""
            onChange={(event) => {
              const value = event.target.value
              if (!value) return
              goToPage(Number(value))
              setIsJumpOpen(false)
            }}
            className="w-full rounded-xl bg-slate-950/70 border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-cyan-400/60 font-cairo"
            aria-label="انتقال إلى سورة"
          >
            <option value="">انتقل إلى سورة…</option>
            {QURAN_SURAHS.map((surah) => (
              <option key={surah.number} value={surah.page}>
                {format(surah.number)}. سورة {surah.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Viewer */}
      <div
        ref={viewerRef}
        className={cn(
          'space-y-3',
          fullscreenMode === 'overlay' && 'fixed inset-0 z-[70] overflow-y-auto bg-[#020617] p-3 sm:p-6'
        )}
      >
        {/* Info bar */}
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 backdrop-blur-xl px-3 py-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-slate-300 font-cairo">
            <span className="font-bold text-cyan-300">صفحة {format(page)}</span>
            <span className="text-slate-600">|</span>
            <span>الجزء {format(pageMeta.juz)}</span>
            <span>الحزب {format(pageMeta.hizb)}</span>
            <span className="text-slate-600">|</span>
            <span className="font-bold text-white">سورة {currentSurah.name}</span>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-bold text-cyan-200">
              {currentSurah.type}
            </span>
            <span>{format(currentSurah.ayahCount)} آية</span>
          </div>
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsNight((value) => !value)}
            aria-label={isNight ? 'الوضع النهاري' : 'الوضع الليلي'}
            className={cn(
              'p-2.5 rounded-xl border transition-colors',
              isNight
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300'
            )}
          >
            {isNight ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setNumerals((value) => (value === 'ar' ? 'en' : 'ar'))}
            aria-label="تغيير نظام الأرقام"
            className="px-2.5 py-1.5 rounded-xl border border-white/10 bg-slate-900/60 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors font-cairo"
          >
            {numerals === 'ar' ? '١٢٣' : '123'}
          </button>

          <button
            type="button"
            onClick={toggleBookmark}
            aria-label={bookmark === page ? 'حذف الإشارة المرجعية' : 'إشارة مرجعية'}
            className={cn(
              'p-2 rounded-xl border transition-colors',
              bookmark === page
                ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
            )}
          >
            {bookmark === page ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleRecitation}
            aria-label={playingIndex !== null ? 'إيقاف التلاوة' : 'تلاوة الصفحة'}
            className={cn(
              'p-2 rounded-xl border transition-colors',
              playingIndex !== null
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-emerald-400/40 hover:text-emerald-200'
            )}
          >
            {playingIndex !== null ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={fullscreenMode ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
            className={cn(
              'p-2 rounded-xl border transition-colors',
              fullscreenMode
                ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                : 'border-white/10 bg-slate-900/60 text-slate-300 hover:border-cyan-400/40 hover:text-cyan-300'
            )}
          >
            {fullscreenMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <span className="ms-auto text-[10px] text-slate-500 font-cairo truncate">
            {playingIndex !== null
              ? `تلاوة: آية ${format(pageAyahs[playingIndex]?.ayah ?? 0)}`
              : 'دوس على آية لتفسيرها'}
          </span>
        </div>

        {/* Surah navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={!previousSurah}
            onClick={() => previousSurah && goToPage(previousSurah.page)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
          >
            <ChevronRight className="w-4 h-4 flex-shrink-0" />
            <span className="truncate max-w-[7.5rem]">
              {previousSurah ? `السورة السابقة: ${previousSurah.name}` : 'السورة السابقة'}
            </span>
          </button>
          <button
            type="button"
            disabled={!nextSurah}
            onClick={() => nextSurah && goToPage(nextSurah.page)}
            className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-slate-900/60 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
          >
            <span className="truncate max-w-[7.5rem]">
              {nextSurah ? `السورة التالية: ${nextSurah.name}` : 'السورة التالية'}
            </span>
            <ChevronLeft className="w-4 h-4 flex-shrink-0" />
          </button>
        </div>

        {/* Bookmark chip */}
        {bookmark !== null && bookmark !== page && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            <span className="text-[11px] text-amber-200 font-cairo">إشارة مرجعية عند صفحة {format(bookmark)}</span>
            <span className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => goToPage(bookmark)}
                className="text-[11px] font-bold text-amber-200 hover:text-amber-100 font-cairo"
              >
                اذهب
              </button>
              <button
                type="button"
                aria-label="حذف الإشارة المرجعية"
                onClick={() => {
                  setBookmark(null)
                  try {
                    window.localStorage.removeItem(BOOKMARK_KEY)
                  } catch (error) {
                    // تجاهل
                  }
                }}
                className="text-amber-300/70 hover:text-amber-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          </div>
        )}

        {/* Resume chip */}
        {resumedFrom !== null && resumedFrom === page && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2">
            <span className="text-[11px] text-slate-400 font-cairo">
              تابعت من آخر صفحة وقفت عندها: صفحة {format(resumedFrom)}
            </span>
            <button
              type="button"
              onClick={() => {
                setResumedFrom(null)
                goToPage(1)
              }}
              className="text-[11px] font-bold text-cyan-300 hover:text-cyan-200 font-cairo"
            >
              من البداية
            </button>
          </div>
        )}

        {/* Mushaf page */}
        <div className="mx-auto w-full max-w-[560px]">
          <div
            style={{
              maxWidth: `calc((100dvh - ${fullscreenMode ? '13rem' : '22rem'}) * 0.6273)`,
            }}
            className={cn(
              'relative mx-auto w-full rounded-2xl p-1.5 sm:p-2 shadow-[0_16px_50px_rgba(0,0,0,0.55)] ring-1 touch-pan-y select-none',
              isNight ? 'bg-[#0b1220] ring-white/10' : 'bg-white ring-white/20'
            )}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={handleClick}
          >
            {hasError ? (
              <div className="flex flex-col items-center justify-center gap-3 py-24 text-slate-300">
                <AlertTriangle className="w-8 h-8 text-amber-500" />
                <p className="text-sm font-bold font-cairo">تعذّر تحميل الصفحة</p>
                <button
                  type="button"
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 transition-colors font-cairo"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>إعادة المحاولة</span>
                </button>
              </div>
            ) : (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={`${page}-${reloadKey}`}
                  ref={imgRef}
                  src={quranPageUrl(page)}
                  alt={`صفحة ${page} من المصحف`}
                  draggable={false}
                  onLoad={() => setIsLoading(false)}
                  onError={() => {
                    setIsLoading(false)
                    setHasError(true)
                  }}
                  className={cn('w-full h-auto block rounded-xl', isNight && 'invert')}
                />
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/85">
                    <Loader2 className="w-7 h-7 text-slate-500 animate-spin" />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Page navigation */}
        <div className="mx-auto w-full max-w-[560px] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={goPrev}
            disabled={page <= 1}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
          >
            <ChevronRight className="w-4 h-4" />
            <span>السابقة</span>
          </button>

          <span className="text-xs sm:text-sm font-bold text-cyan-300 font-cairo" aria-live="polite">
            صفحة {format(page)} من {format(QURAN_PAGES_TOTAL)}
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={page >= QURAN_PAGES_TOTAL}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-900/60 px-3.5 py-2.5 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors font-cairo"
          >
            <span>التالية</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <p className="text-center text-[11px] text-slate-500 font-cairo">
          اسحب لليمين للصفحة التالية، وليسار للسابقة • دوس على أي آية يفتح تفسيرها
        </p>
      </div>

      {/* Tafsir sheet */}
      {tafsir && (
        <div
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-6"
          onClick={() => setTafsir(null)}
        >
          <div
            className="w-full sm:max-w-lg max-h-[80vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-white/10 bg-slate-950 p-4"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-black text-white font-cairo">
                سورة {QURAN_SURAHS[tafsir.surah - 1]?.name} — آية {format(tafsir.ayah)}
              </p>
              <button
                type="button"
                onClick={() => setTafsir(null)}
                aria-label="إغلاق"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTafsir((current) => (current ? { ...current, tab: 'muyassar' } : current))}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-[11px] font-bold font-cairo transition-colors',
                  tafsir.tab === 'muyassar'
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                    : 'border border-white/10 text-slate-300 hover:bg-white/5'
                )}
              >
                التفسير الميسر
              </button>
              <button
                type="button"
                onClick={() => setTafsir((current) => (current ? { ...current, tab: 'jalalayn' } : current))}
                className={cn(
                  'rounded-xl px-3 py-1.5 text-[11px] font-bold font-cairo transition-colors',
                  tafsir.tab === 'jalalayn'
                    ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                    : 'border border-white/10 text-slate-300 hover:bg-white/5'
                )}
              >
                الجلالين
              </button>
            </div>

            <div className="mt-3 text-sm leading-8 text-slate-200 font-cairo">
              {tafsir.loading ? (
                <span className="inline-flex items-center gap-2 text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري تحميل التفسير…
                </span>
              ) : tafsir.error ? (
                <span className="text-rose-300 text-xs">{tafsir.error}</span>
              ) : (
                <span>{tafsir.tab === 'muyassar' ? tafsir.muyassar : tafsir.jalalayn}</span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
    }
