import {
  BookMarked,
  BookOpen,
  CalendarCheck2,
  CalendarDays,
  CalendarRange,
  Clock3,
  Heart,
  Layers,
  PlusCircle,
  Sparkles,
  Sun,
  type LucideIcon,
} from 'lucide-react'

/**
 * The eleven sections that can remind the user, in the order the settings page
 * shows them: «خطتي» first, then «الروحانيات». `key` is what the database
 * stores; the label and the href are the only presentation.
 */
export type SectionKey =
  | 'daily_schedule'
  | 'monthly_habits'
  | 'schedules'
  | 'templates'
  | 'quran'
  | 'wird'
  | 'adhkar'
  | 'prayers'
  | 'fasting'
  | 'charity'
  | 'ramadan'

export type SectionGroup = 'plan' | 'spirit'

export type TargetKind = 'task' | 'habit' | 'schedule' | 'template' | 'wird' | 'prayer' | 'adhkar' | 'custom'

export interface SectionDef {
  key: SectionKey
  group: SectionGroup
  href: string
  icon: LucideIcon
  ar: string
  en: string
  targetKind: TargetKind
}

export const SECTIONS: SectionDef[] = [
  { key: 'daily_schedule', group: 'plan', href: '/dashboard/today', icon: CalendarCheck2, ar: 'الجدول اليومي', en: 'Daily schedule', targetKind: 'task' },
  { key: 'monthly_habits', group: 'plan', href: '/dashboard/monthly-habits', icon: CalendarDays, ar: 'متابعة العادات الشهرية', en: 'Monthly habits', targetKind: 'habit' },
  { key: 'schedules', group: 'plan', href: '/dashboard/schedules', icon: Layers, ar: 'إدارة الجداول', en: 'Schedules', targetKind: 'schedule' },
  { key: 'templates', group: 'plan', href: '/dashboard/templates', icon: PlusCircle, ar: 'القوالب الجاهزة', en: 'Ready templates', targetKind: 'template' },
  { key: 'quran', group: 'spirit', href: '/dashboard/spirituality/quran', icon: BookOpen, ar: 'المصحف', en: 'Quran', targetKind: 'custom' },
  { key: 'wird', group: 'spirit', href: '/dashboard/spirituality/wird', icon: BookMarked, ar: 'الورد والختمة', en: 'Wird & khatma', targetKind: 'wird' },
  { key: 'adhkar', group: 'spirit', href: '/dashboard/spirituality/adhkar', icon: Sparkles, ar: 'الأذكار', en: 'Adhkar', targetKind: 'adhkar' },
  { key: 'prayers', group: 'spirit', href: '/dashboard/spirituality/prayers', icon: Clock3, ar: 'الصلوات', en: 'Prayers', targetKind: 'prayer' },
  { key: 'fasting', group: 'spirit', href: '/dashboard/spirituality/fasting', icon: Sun, ar: 'الصيام والسنن', en: 'Fasting & sunnah', targetKind: 'custom' },
  { key: 'charity', group: 'spirit', href: '/dashboard/spirituality/charity', icon: Heart, ar: 'الصدقة', en: 'Charity', targetKind: 'custom' },
  { key: 'ramadan', group: 'spirit', href: '/dashboard/spirituality/ramadan', icon: CalendarRange, ar: 'جدول رمضان', en: 'Ramadan plan', targetKind: 'custom' },
]

export const SECTION_KEYS = SECTIONS.map(section => section.key)

export const GROUP_LABEL: Record<SectionGroup, { ar: string; en: string }> = {
  plan: { ar: 'خطتي', en: 'My plan' },
  spirit: { ar: 'الروحانيات', en: 'Spirituality' },
}

export function sectionDef(key: string): SectionDef {
  return SECTIONS.find(section => section.key === key) ?? SECTIONS[0]
}

export function isSectionKey(key: string): key is SectionKey {
  return SECTION_KEYS.includes(key as SectionKey)
}
