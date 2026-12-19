'use client'

import React, { useCallback, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

export interface DayProgress {
  date: string // YYYY-MM-DD
  dayName: string
  formattedDate: string // e.g. "15 نوفمبر"
  totalTasks: number
  completedTasks: number
  rate: number // 0 to 100
}

interface DailyScheduleDaysBarProps {
  days: DayProgress[]
  selectedDate: string // YYYY-MM-DD
  onSelectDate: (date: string) => void
}

/**
 * A continuous strip of days. The arrows glide one day at a time and the strip
 * can be dragged with a finger or a mouse; nothing about the cards themselves
 * changes.
 */
export function DailyScheduleDaysBar({
  days,
  selectedDate,
  onSelectDate,
}: DailyScheduleDaysBarProps) {
  const tr = useTr()
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const dragState = useRef<{ startX: number; startLeft: number; moved: boolean } | null>(null)

  const isRtl = () => {
    const el = scrollerRef.current
    if (!el || typeof window === 'undefined') return true
    return window.getComputedStyle(el).direction === 'rtl'
  }

  // One card width + the gap between cards.
  const stepSize = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return 96
    const card = el.querySelector<HTMLElement>('[data-day-card]')
    if (!card) return 96
    const styles = window.getComputedStyle(el)
    const gap = parseFloat(styles.columnGap || styles.gap || '8') || 8
    return card.offsetWidth + gap
  }, [])

  const scrollByDays = useCallback(
    (direction: 1 | -1) => {
      const el = scrollerRef.current
      if (!el) return
      const delta = stepSize() * direction * (isRtl() ? -1 : 1)
      el.scrollBy({ left: delta, behavior: 'smooth' })
    },
    [stepSize]
  )

  // Keep the selected day in view without yanking the strip on every click.
  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const card = el.querySelector<HTMLElement>(`[data-day="${selectedDate}"]`)
    if (!card) return
    const elRect = el.getBoundingClientRect()
    const cardRect = card.getBoundingClientRect()
    const outOfView = cardRect.left < elRect.left + 4 || cardRect.right > elRect.right - 4
    if (outOfView) {
      const delta = cardRect.left - elRect.left - (elRect.width - cardRect.width) / 2
      el.scrollBy({ left: delta, behavior: 'auto' })
    }
  }, [selectedDate])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return // native touch scrolling already has momentum
    const el = scrollerRef.current
    if (!el) return
    dragState.current = { startX: event.clientX, startLeft: el.scrollLeft, moved: false }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current
    const state = dragState.current
    if (!el || !state) return
    const dx = event.clientX - state.startX
    if (!state.moved && Math.abs(dx) > 6) {
      // Only capture once it is a real drag, so a plain click still reaches the card.
      state.moved = true
      el.setPointerCapture(event.pointerId)
    }
    if (state.moved) el.scrollLeft = state.startLeft - dx
  }

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current
    if (el && el.hasPointerCapture(event.pointerId)) el.releasePointerCapture(event.pointerId)
    // Keep the "moved" flag for the click that follows a drag, then clear it.
    const moved = dragState.current?.moved ?? false
    window.setTimeout(() => {
      dragState.current = null
    }, moved ? 250 : 0)
  }

  const handleCardClick = (date: string) => {
    if (dragState.current?.moved) return
    onSelectDate(date)
  }

  return (
    <div className="relative w-full rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-slate-950/70 border border-cyan-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
      <div className="flex items-center justify-between gap-2">
        {/* Navigation arrow right (in RTL: one day further) */}
        <button
          onClick={() => scrollByDays(1)}
          className="p-2 sm:p-2.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-slate-800 text-gray-400 hover:text-white transition-all flex-shrink-0"
          title={tr('اليوم التالي')}
          aria-label={tr('اليوم التالي')}
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Continuous day strip: 7 cards visible, scrollable by one day at a time */}
        <div
          ref={scrollerRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="flex-1 flex gap-2 overflow-x-auto pb-1 scrollbar-none overscroll-x-contain touch-pan-x select-none"
        >
          {days.map((d) => {
            const isSelected = d.date === selectedDate
            // Circular SVG calculations
            const radius = 18
            const circ = 2 * Math.PI * radius
            const strokeDashoffset = circ - (d.rate / 100) * circ

            return (
              <button
                key={d.date}
                type="button"
                data-day-card
                data-day={d.date}
                onClick={() => handleCardClick(d.date)}
                style={{ width: 'calc((100% - 3rem) / 7)' }}
                className={`relative flex-none flex flex-col items-center justify-between p-2.5 sm:p-3 rounded-2xl border transition-all duration-300 text-center min-w-[80px] ${
                  isSelected
                    ? 'border-cyan-400/80 bg-gradient-to-b from-cyan-950/60 via-slate-900/80 to-slate-950 shadow-[0_0_25px_rgba(34,211,238,0.3)] scale-[1.02]'
                    : 'border-white/10 bg-slate-900/40 hover:border-cyan-500/30 hover:bg-slate-900/70'
                }`}
              >
                {/* Day Name */}
                <span
                  className={`text-xs sm:text-sm font-black font-cairo ${
                    isSelected ? 'text-white' : 'text-gray-300'
                  }`}
                >
                  {d.dayName}
                </span>

                {/* Formatted Date */}
                <span className="text-[10px] text-gray-400 font-medium font-cairo my-0.5">
                  {d.formattedDate}
                </span>

                {/* Circular Gauge */}
                <div className="relative w-11 h-11 flex items-center justify-center mt-1">
                  <svg className="w-11 h-11 transform -rotate-90">
                    <circle
                      cx="22"
                      cy="22"
                      r={radius}
                      stroke="rgba(255,255,255,0.1)"
                      strokeWidth="3.5"
                      fill="transparent"
                    />
                    <circle
                      cx="22"
                      cy="22"
                      r={radius}
                      stroke={
                        d.rate >= 100
                          ? '#10b981'
                          : d.rate >= 70
                          ? '#22d3ee'
                          : d.rate > 0
                          ? '#38bdf8'
                          : 'rgba(255,255,255,0.15)'
                      }
                      strokeWidth="3.5"
                      strokeDasharray={circ}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-700 ease-out"
                    />
                  </svg>
                  <span
                    className={`absolute text-[11px] font-black font-cairo ${
                      isSelected ? 'text-cyan-300' : 'text-gray-300'
                    }`}
                  >
                    {d.rate}%
                  </span>
                </div>
              </button>
            )
          })}
        </div>

        {/* Navigation arrow left (in RTL: one day back) */}
        <button
          onClick={() => scrollByDays(-1)}
          className="p-2 sm:p-2.5 rounded-xl border border-white/10 bg-slate-900/60 hover:bg-slate-800 text-gray-400 hover:text-white transition-all flex-shrink-0"
          title={tr('اليوم السابق')}
          aria-label={tr('اليوم السابق')}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
