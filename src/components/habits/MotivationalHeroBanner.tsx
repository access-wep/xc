'use client'

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ChevronRight, ChevronLeft } from 'lucide-react'
import { useLanguage } from '@/contexts/LanguageContext'
import { biText } from '@/lib/bilingual'
import type { MotivationalContent, MonthlyHabitsHubAdminConfig } from '@/types/database'

interface MotivationalHeroBannerProps {
  currentContent: MotivationalContent | null
  adminConfig?: MonthlyHabitsHubAdminConfig['hero_banner']
  onNext?: () => void
  onPrev?: () => void
  reducedMotion?: boolean
}

export function MotivationalHeroBanner({
  currentContent,
  adminConfig,
  onNext,
  onPrev,
  reducedMotion = false,
}: MotivationalHeroBannerProps) {
  const { locale, tr } = useLanguage()
  const defaultImage =
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=95'

  const activeImage = adminConfig?.image_url || currentContent?.image_url || defaultImage
  const quoteTitle =
    biText(locale, adminConfig?.title || currentContent?.quote_ar, adminConfig?.title_en || currentContent?.quote_en) ||
    (locale === 'en' ? 'What you plant today, you harvest tomorrow' : 'ما تزرعه اليوم تحصده غداً')
  const quoteSub =
    biText(locale, adminConfig?.subtitle || currentContent?.quote_subtext, adminConfig?.subtitle_en || currentContent?.quote_subtext_en) ||
    (locale === 'en' ? 'Planning is the bridge between your dreams and what you actually achieve' : 'التخطيط هو الجسر الواصل بين أحلامك وإنجازاتك الحقيقية')
  const badgeText =
    biText(locale, adminConfig?.badge_text, adminConfig?.badge_text_en) ||
    (locale === 'en' ? 'A new day. A new chance' : 'يوم جديد. فرصة جديدة')
  const showBadge = adminConfig?.show_badge !== false

  const bannerHeight = adminConfig?.height_px || 340
  const overlayOpacity =
    adminConfig?.overlay_opacity !== undefined
      ? Math.max(0, Math.min(100, adminConfig.overlay_opacity)) / 100
      : 0.1
  const blurFilter =
    adminConfig?.blur_level && adminConfig.blur_level > 0
      ? `blur(${adminConfig.blur_level}px)`
      : 'none'

  return (
    <div
      className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-cyan-500/30 bg-slate-950/80 shadow-[0_16px_50px_rgba(0,0,0,0.7)] flex items-center group transition-all duration-300"
      style={{ minHeight: `${bannerHeight}px` }}
    >
      {/* Background Image Layer: Crisp, Natural Clarity & High Resolution */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeImage}
            initial={{ opacity: 0, scale: reducedMotion ? 1 : 1.03 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="absolute inset-0 bg-cover bg-center"
            style={{
              backgroundImage: `url('${activeImage}')`,
              filter: blurFilter,
            }}
          />
        </AnimatePresence>

        {/* Optional Admin Tint Overlay (Defaults to ultra-light 10% or 0% for pure clarity) */}
        {overlayOpacity > 0 && (
          <div
            className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity duration-300"
            style={{ opacity: overlayOpacity }}
          />
        )}

        {/* Soft, Directional Vignette behind Text Only (Ensures Left/Center Landscape is 100% Crisp) */}
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 bg-gradient-to-l from-slate-950/85 via-slate-950/45 to-transparent z-10 pointer-events-none" />
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 to-transparent z-10 pointer-events-none" />
      </div>

      {/* Manual Switch Arrows (Hover Overlay) */}
      {onPrev && onNext && (
        <div className="absolute inset-y-0 inset-x-3 z-30 flex items-center justify-between pointer-events-none opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
          <button
            onClick={onPrev}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-white/20 text-white/80 hover:text-white pointer-events-auto backdrop-blur-md transition-all hover:scale-110 shadow-xl"
            title={tr('الصورة السابقة')}
          >
            <ChevronRight className="w-5 h-5" />
          </button>
          <button
            onClick={onNext}
            className="p-2.5 rounded-xl bg-slate-950/80 border border-white/20 text-white/80 hover:text-white pointer-events-auto backdrop-blur-md transition-all hover:scale-110 shadow-xl"
            title={tr('الصورة التالية')}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Foreground Content */}
      <div className="relative z-20 w-full px-6 py-8 sm:px-12 sm:py-10 flex items-center justify-between gap-6">
        {/* Right Side in RTL: The Dynamic Quote & Milestone Pill */}
        <div className="text-right space-y-3.5 max-w-2xl">
          {showBadge && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-bold shadow-[0_0_20px_rgba(16,185,129,0.35)] backdrop-blur-md">
              <Sparkles className="w-3.5 h-3.5 animate-pulse text-emerald-300" />
              <span>{badgeText}</span>
            </div>
          )}

          <h2 className="text-2xl sm:text-4xl md:text-4xl font-black text-white tracking-tight leading-snug drop-shadow-[0_4px_16px_rgba(0,0,0,0.95)] font-cairo">
            {quoteTitle}
          </h2>

          <p className="text-sm sm:text-base text-gray-200 leading-relaxed drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] font-cairo max-w-xl">
            {quoteSub}
          </p>
        </div>
      </div>
    </div>
  )
}
