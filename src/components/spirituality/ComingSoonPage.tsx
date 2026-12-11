import React from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

interface ComingSoonPageProps {
  title: string
  description: string
  icon: LucideIcon
}

export function ComingSoonPage({ title, description, icon: Icon }: ComingSoonPageProps) {
  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2 font-cairo">
          <Icon className="w-6 h-6 text-cyan-400" />
          <span>{title}</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1 font-cairo">{description}</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-slate-900/40 backdrop-blur-xl px-6 py-16 text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 flex items-center justify-center">
          <Icon className="w-7 h-7" />
        </div>
        <p className="mt-4 text-lg font-black text-white font-cairo">قريباً</p>
        <p className="mt-1 text-xs sm:text-sm text-slate-400 font-cairo">
          هذا القسم قيد التطوير وسيكون متاحاً قريباً
        </p>
        <Link
          href="/dashboard/spirituality"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-slate-950/60 px-4 py-2.5 text-xs font-bold text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300 transition-colors font-cairo"
        >
          <ChevronRight className="w-4 h-4" />
          <span>رجوع للروحانيات</span>
        </Link>
      </div>
    </div>
  )
}
