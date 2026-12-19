'use client'

import React from 'react'
import Link from 'next/link'
import {
  BookOpen,
  BookMarked,
  Sparkles,
  Clock,
  Sun,
  Heart,
  CalendarDays,
  ChevronLeft,
} from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'

const SPIRITUALITY_ENTRIES = [
  {
    href: '/dashboard/spirituality/quran',
    title: 'المصحف',
    description: 'مصحف المدينة كامل — 604 صفحة، تنقّل بالسحب والأزرار',
    icon: BookOpen,
  },
  {
    href: '/dashboard/spirituality/wird',
    title: 'الورد والختمة',
    description: 'خطة وردك اليومي وموعد ختمتك',
    icon: BookMarked,
  },
  {
    href: '/dashboard/spirituality/adhkar',
    title: 'الأذكار',
    description: 'أذكار الصباح والمساء وأذكار اليوم',
    icon: Sparkles,
  },
  {
    href: '/dashboard/spirituality/prayers',
    title: 'الصلوات',
    description: 'مواقيت الصلاة ومتابعة الفروض',
    icon: Clock,
  },
  {
    href: '/dashboard/spirituality/fasting',
    title: 'الصيام والسنن',
    description: 'صيام النوافل والسنن اليومية',
    icon: Sun,
  },
  {
    href: '/dashboard/spirituality/charity',
    title: 'الصدقة',
    description: 'متابعة صدقاتك اليومية والشهرية',
    icon: Heart,
  },
  {
    href: '/dashboard/spirituality/ramadan',
    title: 'جدول رمضان',
    description: 'خطة متكاملة لشهر رمضان',
    icon: CalendarDays,
  },
]

export default function SpiritualityPage() {
  const tr = useTr()
  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <BookOpen className="w-6 h-6 text-cyan-400" />
          <span>{tr('الروحانيات')}</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">
{tr('وردك وعباداتك اليومية في مكان واحد')}
</p>
      </div>

      {/* Entries: simple rows, no cards, no numbers */}
      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl overflow-hidden divide-y divide-white/10">
        {SPIRITUALITY_ENTRIES.map((entry) => {
          const Icon = entry.icon
          return (
            <Link
              key={entry.href}
              href={entry.href}
              className="flex items-center gap-3.5 px-4 sm:px-5 py-4 hover:bg-white/5 transition-colors group"
            >
              <span className="w-10 h-10 flex-shrink-0 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 flex items-center justify-center group-hover:bg-cyan-500/20 transition-colors">
                <Icon className="w-5 h-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm sm:text-base font-bold text-white font-cairo">
                  {tr(entry.title)}
                </span>
                <span className="block text-[11px] sm:text-xs text-slate-400 mt-0.5 font-cairo">
                  {tr(entry.description)}
                </span>
              </span>
              <ChevronLeft className="w-4 h-4 flex-shrink-0 text-slate-500 group-hover:text-cyan-300 transition-colors" />
            </Link>
          )
        })}
      </div>
    </div>
  )
}
