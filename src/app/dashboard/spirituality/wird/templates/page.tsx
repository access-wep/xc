'use client'

import React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarDays, ChevronLeft, Moon, Plus, Sparkles, Sun, Sunrise } from 'lucide-react'
import { formatNumber } from '@/lib/spiritualityStore'
import { useWirds } from '@/lib/wirdsStore'
import {
  DAILY_TEMPLATES,
  KHATMA_TEMPLATES,
  wirdFromTemplate,
  type TemplateIcon,
  type WirdTemplate,
} from '@/lib/wirdTemplates'

const ICONS: Record<TemplateIcon, typeof Sun> = {
  sunrise: Sunrise,
  moon: Moon,
  sun: Sun,
  calendar: CalendarDays,
  sparkles: Sparkles,
}

export default function WirdTemplatesPage() {
  const router = useRouter()
  const { upsert } = useWirds()

  const useTemplate = (template: WirdTemplate) => {
    upsert(wirdFromTemplate(template))
    router.push('/dashboard/spirituality/wird')
  }

  return (
    <div className="space-y-4 animate-in fade-in duration-300 pb-16 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/dashboard/spirituality/wird"
          className="inline-flex items-center gap-1 text-[11px] font-cairo text-slate-400 hover:text-cyan-300 transition-colors"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          وردي
        </Link>
        <span className="rounded-lg border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-1 text-[10px] font-bold text-indigo-200 font-cairo">
          قوالب
        </span>
      </div>

      <div>
        <h1 className="text-2xl font-black text-white font-cairo">قوالب جاهزة</h1>
        <p className="text-[11px] sm:text-xs text-slate-400 mt-1 font-cairo">
          اختار قالب وابدأ في ثانية، وبعدين عدّله زي ما تحب
        </p>
      </div>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-bold text-white font-cairo">ختمة كاملة</h2>
          <span className="text-[10px] text-slate-500 font-cairo">604 صفحة</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {KHATMA_TEMPLATES.map((template) => {
            const Icon = ICONS[template.icon]
            const stripes = template.id === 'khatma-60' ? 60 : 30
            return (
              <div
                key={template.id}
                className="rounded-2xl border border-cyan-500/20 bg-gradient-to-b from-cyan-500/10 to-slate-900/40 backdrop-blur-xl p-3"
              >
                <div className="flex items-center gap-1.5">
                  <Icon className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="text-[10px] text-slate-300 font-cairo">
                    {template.label ?? template.name}
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-slate-300 font-cairo">
                  <span className="text-2xl font-light text-white font-cairo align-middle">
                    {formatNumber(template.pagesPerDay)}
                  </span>{' '}
                  صفحة كل يوم
                </p>
                <span className="mt-2.5 flex h-3.5 items-stretch gap-[2px] overflow-hidden" aria-hidden>
                  {Array.from({ length: stripes }).map((_, index) => (
                    <span
                      key={index}
                      className={`flex-1 rounded-full ${
                        template.id === 'khatma-60' ? 'bg-emerald-500/60' : 'bg-cyan-400/60'
                      }`}
                    />
                  ))}
                </span>
                <button
                  type="button"
                  onClick={() => useTemplate(template)}
                  className="mt-3 w-full rounded-xl border border-cyan-500/30 bg-cyan-500/15 py-2 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/25 transition-colors"
                >
                  استخدم القالب
                </button>
              </div>
            )
          })}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-bold text-white font-cairo">ورد يومي</h2>
          <span className="text-[10px] text-slate-500 font-cairo">تعدّله بعد ما تختاره</span>
        </div>
        <div className="space-y-2">
          {DAILY_TEMPLATES.map((template) => {
            const Icon = ICONS[template.icon]
            return (
              <div
                key={template.id}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-3"
              >
                <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-white/10 bg-slate-950/50 text-cyan-300 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[13px] font-bold text-white font-cairo">
                    {template.name}
                    {template.badge && (
                      <span className="rounded-md border border-amber-400/35 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold text-amber-200 font-cairo">
                        {template.badge}
                      </span>
                    )}
                  </p>
                  <p className="text-[10px] text-slate-400 font-cairo mt-0.5">{template.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => useTemplate(template)}
                  className="flex-shrink-0 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/20 transition-colors"
                >
                  استخدم
                </button>
              </div>
            )
          })}
        </div>
      </section>

      <section className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-[13px] font-bold text-white font-cairo">من الصفر</h2>
          <span className="text-[10px] text-slate-500 font-cairo">لو عايز وردك بنفسك</span>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl p-3">
          <span className="w-9 h-9 flex-shrink-0 rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-indigo-300 flex items-center justify-center">
            <Plus className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-white font-cairo">ورد مخصص</p>
            <p className="text-[10px] text-slate-400 font-cairo mt-0.5">
              إنت تحدد من صفحة كام لصفحة كام، وكام في اليوم
            </p>
          </div>
          <Link
            href="/dashboard/spirituality/wird/edit"
            className="flex-shrink-0 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold text-cyan-200 font-cairo hover:bg-cyan-500/20 transition-colors"
          >
            ابدأ
          </Link>
        </div>
      </section>

      <p className="text-center text-[10px] text-slate-500 font-cairo">
        أي قالب بيتحول لورد عادي تقدر تغيّر صفحاته ونطاقه في أي وقت
      </p>
    </div>
  )
}
