'use client'

import React, { useMemo, useState } from 'react'
import {
  CalendarCheck2,
  CalendarDays,
  Layers,
  PlusCircle,
  BookOpen,
  BarChart3,
  CreditCard,
  User,
  Compass,
  ChevronDown,
  Check,
  Info,
  type LucideIcon,
} from 'lucide-react'
import { useLanguage, useTr } from '@/contexts/LanguageContext'
import { GUIDE_CONTENT, type GuideMode, type GuideSectionId } from '@/lib/guideContent'
import { cn } from '@/lib/utils'

type Accent = 'cyan' | 'emerald' | 'indigo'

interface SectionMeta {
  id: GuideSectionId
  icon: LucideIcon
  accent: Accent
}

interface GroupMeta {
  id: 'plan' | 'spirit' | 'account'
  title: string
  sections: SectionMeta[]
}

const ACCENT: Record<Accent, { tile: string; dot: string; heading: string; rule: string }> = {
  cyan: {
    tile: 'bg-cyan-500/10 border-cyan-500/25 text-cyan-300',
    dot: 'bg-cyan-400',
    heading: 'text-cyan-300',
    rule: 'border-cyan-500/25',
  },
  emerald: {
    tile: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300',
    dot: 'bg-emerald-400',
    heading: 'text-emerald-300',
    rule: 'border-emerald-500/25',
  },
  indigo: {
    tile: 'bg-indigo-500/10 border-indigo-500/25 text-indigo-300',
    dot: 'bg-indigo-400',
    heading: 'text-indigo-300',
    rule: 'border-indigo-500/25',
  },
}

/** The first sentence of an intro makes the one-line teaser under each row. */
function teaser(text: string): string {
  const cut = text.indexOf('.')
  const first = cut > 20 ? text.slice(0, cut + 1) : text
  return first.length > 150 ? `${first.slice(0, 147).trimEnd()}…` : first
}

export default function GuidePage() {
  const { t, locale } = useLanguage()
  const tr = useTr()
  const [mode, setMode] = useState<GuideMode>('simple')
  const [openId, setOpenId] = useState<GuideSectionId | null>(null)

  const content = GUIDE_CONTENT[locale === 'en' ? 'en' : 'ar'][mode]

  const sectionTitles = useMemo<Record<GuideSectionId, string>>(
    () => ({
      daily: t('dash.daily'),
      monthlyHabits: t('dash.monthlyHabits'),
      schedules: t('dash.schedules'),
      templates: t('dash.templates'),
      spirituality: t('dash.spirituality'),
      analytics: t('dash.analytics'),
      subscription: t('dash.subscription'),
      profile: t('dash.profile'),
    }),
    [t]
  )

  const groups: GroupMeta[] = [
    {
      id: 'plan',
      title: t('dash.myPlan'),
      sections: [
        { id: 'daily', icon: CalendarCheck2, accent: 'cyan' },
        { id: 'monthlyHabits', icon: CalendarDays, accent: 'cyan' },
        { id: 'schedules', icon: Layers, accent: 'cyan' },
        { id: 'templates', icon: PlusCircle, accent: 'cyan' },
      ],
    },
    {
      id: 'spirit',
      title: t('dash.spirituality'),
      sections: [{ id: 'spirituality', icon: BookOpen, accent: 'emerald' }],
    },
    {
      id: 'account',
      title: t('guide.groupAccount'),
      sections: [
        { id: 'analytics', icon: BarChart3, accent: 'indigo' },
        { id: 'subscription', icon: CreditCard, accent: 'indigo' },
        { id: 'profile', icon: User, accent: 'indigo' },
      ],
    },
  ]

  const toggle = (id: GuideSectionId) => setOpenId(current => (current === id ? null : id))

  return (
    <div className="max-w-3xl mx-auto pb-20 animate-in fade-in duration-300">
      {/* Page header */}
      <div className="mb-5">
        <h1 className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2.5 font-cairo">
          <Compass className="w-6 h-6 text-cyan-400 shrink-0" />
          <span>{t('guide.title')}</span>
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed font-cairo">
          {t('guide.subtitle')}
        </p>
      </div>

      {/* Reading-style switch — stays reachable while the page scrolls */}
      <div className="sticky top-16 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-4 bg-[#020617]/95 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[11px] font-bold text-slate-400 font-cairo">{t('guide.style')}</span>
          </div>
          <div role="tablist" aria-label={t('guide.style')} className="grid grid-cols-2 gap-1 p-1 rounded-2xl border border-white/10 bg-white/5">
            {(['simple', 'formal'] as GuideMode[]).map(value => {
              const active = mode === value
              return (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMode(value)}
                  className={cn(
                    'py-2 rounded-xl text-xs sm:text-sm font-bold transition-all font-cairo cursor-pointer',
                    active
                      ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 shadow-lg shadow-cyan-500/25'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  )}
                >
                  {t(value === 'simple' ? 'guide.mode.simple' : 'guide.mode.formal')}
                </button>
              )
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-400 leading-relaxed font-cairo">
            {t(mode === 'simple' ? 'guide.hint.simple' : 'guide.hint.formal')}
          </p>
        </div>
      </div>

      {/* Groups */}
      <div className="space-y-6">
        {groups.map(group => (
          <section key={group.id}>
            <h2 className="flex items-center gap-2 px-1 mb-2 text-[11px] sm:text-xs font-black uppercase tracking-wide text-slate-400 font-cairo">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              {group.title}
            </h2>

            <div className="rounded-2xl border border-white/10 bg-slate-950/40 divide-y divide-white/5 overflow-hidden">
              {group.sections.map(({ id, icon: Icon, accent }) => {
                const open = openId === id
                const body = content[id]
                const tone = ACCENT[accent]
                return (
                  <div key={id}>
                    <button
                      type="button"
                      onClick={() => toggle(id)}
                      aria-expanded={open}
                      className={cn(
                        'w-full flex items-center gap-3 px-3.5 sm:px-4 py-3.5 text-start transition-colors cursor-pointer',
                        open ? 'bg-white/[0.04]' : 'hover:bg-white/[0.03]'
                      )}
                    >
                      <span className={cn('w-10 h-10 rounded-xl border flex items-center justify-center shrink-0', tone.tile)}>
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold text-white font-cairo">{sectionTitles[id]}</span>
                        <span className="block mt-0.5 text-[11px] sm:text-xs text-slate-400 leading-relaxed font-cairo">
                          {teaser(body.intro)}
                        </span>
                      </span>
                      <ChevronDown
                        className={cn(
                          'w-4 h-4 shrink-0 transition-transform text-slate-500',
                          open && 'rotate-180 text-cyan-300'
                        )}
                      />
                    </button>

                    {open && (
                      <div className={cn('px-3.5 sm:px-4 pb-5 pt-1 border-t border-white/5 bg-white/[0.015]')}>
                        {/* What this section does */}
                        <p className="mt-3 text-xs sm:text-sm text-slate-300 leading-7 font-cairo">{body.intro}</p>

                        {/* What is inside */}
                        <h3 className={cn('mt-5 mb-1 text-[11px] font-black font-cairo', tone.heading)}>
                          {t('guide.whatInside')}
                        </h3>
                        <ul className="space-y-2.5">
                          {body.items.map(item => (
                            <li key={item.name || item.text} className="flex gap-2.5">
                              <span className={cn('mt-2 w-1.5 h-1.5 rounded-full shrink-0', tone.dot)} />
                              <div className="min-w-0">
                                {item.name && (
                                  <p className="text-xs sm:text-[13px] font-bold text-white font-cairo">
                                    {tr(item.name)}
                                  </p>
                                )}
                                <p className="text-[11px] sm:text-xs text-slate-400 leading-6 font-cairo">{item.text}</p>
                              </div>
                            </li>
                          ))}
                        </ul>

                        {/* What happens when you use it */}
                        <h3 className={cn('mt-5 mb-1.5 text-[11px] font-black font-cairo', tone.heading)}>
                          {t('guide.whatHappens')}
                        </h3>
                        <ul className="space-y-2">
                          {body.effects.map(effect => (
                            <li key={effect} className="flex gap-2.5">
                              <span className="mt-0.5 w-5 h-5 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                                <Check className="w-3 h-3 text-cyan-300" />
                              </span>
                              <p className="text-[11px] sm:text-xs text-slate-300 leading-6 font-cairo">{effect}</p>
                            </li>
                          ))}
                        </ul>

                        {/* Related sections and how they connect */}
                        <h3 className={cn('mt-5 mb-1.5 text-[11px] font-black font-cairo', tone.heading)}>
                          {t('guide.related')}
                        </h3>
                        <ul className={cn('rounded-xl border-e-2 ps-3 space-y-2.5 py-1', tone.rule)}>
                          {body.related.map(link => (
                            <li key={link.section}>
                              <p className="text-xs font-bold text-slate-200 font-cairo">{sectionTitles[link.section]}</p>
                              <p className="text-[11px] sm:text-xs text-slate-400 leading-6 font-cairo">{link.text}</p>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Explaining only — nothing here navigates */}
      <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-3">
        <Info className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
        <p className="text-[11px] sm:text-xs text-slate-400 leading-6 font-cairo">{t('guide.note')}</p>
      </div>
    </div>
  )
}
