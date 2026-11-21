'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ChevronRight, ChevronLeft } from 'lucide-react'
import type { MotivationalContent } from '@/types/database'

interface MotivationalHeroBannerProps {
  currentContent: MotivationalContent | null
  todayRate?: number
  todayCompletedCount?: number
  todayTotalHabits?: number
  onNext?: () => void
  onPrev?: () => void
  reducedMotion?: boolean
}

export function MotivationalHeroBanner({
  currentContent,
  onNext,
  onPrev,
  reducedMotion = false,
}: MotivationalHeroBannerProps) {
  const defaultImage =
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1600&q=80'

  const activeImage = currentContent?.image_url || defaultImage
  const quoteTitle =
    currentContent?.quote_ar || 'أنت أقوى من أعذارك واستمر في رحلتك نحو الأفضل'
  const quoteSub =
    currentContent?.quote_subtext || 'كل إنجاز صغير يقربك من النسخة التي تحلم بها.'

  return (
    <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-cyan-500/30 bg-slate-950/80 shadow-[0_12px_40px_rgba(0,0,0,0.7)] min-h-[200px] sm:min-h-[220px] flex items-center group">
      {/* Background Image Layer with Cinematic Darkness Blend */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeImage}
            initial={{ opacity: 0, scale: reducedMotion ? 1 : 1.05 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: 'easeInOut' }}
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url('${activeImage}')` }}
          />
        </AnimatePresence>

        {/* Ambient Dark Gradient & Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/70 to-slate-950/90 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/40 z-10" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(2,6,23,0.85)_100%)] z-10" />
      </div>

      {/* Manual Switch Arrows (Hover Overlay) */}
      {onPrev && onNext && (
        <div className="absolute inset-y-0 inset-x-2 z-30 flex items-center justify-between pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onPrev}
            className="p-2 rounded-xl bg-slate-950/70 border border-white/10 text-white/70 hover:text-white pointer-events-auto backdrop-blur-md transition-all hover:scale-110 shadow-lg"
            title="الصورة السابقة"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            onClick={onNext}
            className="p-2 rounded-xl bg-slate-950/70 border border-white/10 text-white/70 hover:text-white pointer-events-auto backdrop-blur-md transition-all hover:scale-110 shadow-lg"
            title="الصورة التالية"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Foreground Content */}
      <div className="relative z-20 w-full px-6 py-6 sm:px-10 sm:py-8 flex items-center justify-between gap-6">
        {/* Right Side in RTL: The Dynamic Quote & Milestone Pill */}
        <div className="text-right space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 text-emerald-300 text-xs font-bold shadow-[0_0_15px_rgba(16,185,129,0.25)]">
            <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            <span>يوم جديد. فرصة جديدة</span>
          </div>

          <h2 className="text-xl sm:text-3xl font-black text-white tracking-tight leading-snug drop-shadow-[0_2px_15px_rgba(0,0,0,0.8)] font-cairo">
            {quoteTitle}
          </h2>

          <p className="text-xs sm:text-sm text-gray-300/90 leading-relaxed drop-shadow font-cairo">
            {quoteSub}
          </p>
        </div>
      </div>
    </div>
  )
}
