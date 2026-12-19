// كتالوج صلاحيات الأدمن: التعريف الوحيد اللي بيستخدمه الكود كله
// (صفحة إدارة المستخدمين + قائمة اللوحة + حماية المسارات في middleware)

export type AdminPermissionKey =
  | 'content.home'
  | 'content.motivation'
  | 'content.legal'
  | 'users.manage'
  | 'users.assign_admin'
  | 'money.payments'
  | 'money.plans'
  | 'analytics.stats'
  | 'settings.payment'

export interface AdminPermissionDef {
  key: AdminPermissionKey
  group: string
  title: string
  desc: string
  // المسار اللي الصلاحية بتفتحه في لوحة التحكم
  href?: string
  // صلاحية المسؤول الأعلى بس: مش بتتحدد لمشرف
  superOnly?: boolean
}

export const ADMIN_PERMISSION_GROUPS: { group: string; items: AdminPermissionDef[] }[] = [
  {
    group: 'المحتوى',
    items: [
      { key: 'content.home', group: 'المحتوى', title: 'محتوى الصفحة الرئيسية', desc: 'تعديل نصوص وصور الصفحة العامة', href: '/admin/content' },
      { key: 'content.motivation', group: 'المحتوى', title: 'المحتوى التحفيزي', desc: 'بانرات ورسائل التحفيز اليومية', href: '/admin/motivation' },
      { key: 'content.legal', group: 'المحتوى', title: 'الصفحات القانونية', desc: 'الشروط وسياسة الخصوصية', href: '/admin/legal' },
    ],
  },
  {
    group: 'المستخدمون',
    items: [
      { key: 'users.manage', group: 'المستخدمون', title: 'إدارة المستخدمين', desc: 'عرض البيانات وتعديل الحالة', href: '/admin/users' },
      { key: 'users.assign_admin', group: 'المستخدمون', title: 'تعيين وسحب الأدمن', desc: 'مسؤول أعلى فقط', superOnly: true },
    ],
  },
  {
    group: 'المال',
    items: [
      { key: 'money.payments', group: 'المال', title: 'طلبات المدفوعات', desc: 'مراجعة وقبول طلبات الدفع', href: '/admin/payments' },
      { key: 'money.plans', group: 'المال', title: 'الباقات والأسعار', desc: 'تعديل باقات الاشتراك', href: '/admin/subscriptions' },
    ],
  },
  {
    group: 'التحليلات والإعدادات',
    items: [
      { key: 'analytics.stats', group: 'التحليلات والإعدادات', title: 'إحصائيات المنصة والعادات', desc: 'أرقام الاستخدام والالتزام', href: '/admin/analytics' },
      { key: 'settings.payment', group: 'التحليلات والإعدادات', title: 'إعدادات وطرق الدفع', desc: 'بيانات الدفع والتفعيل', href: '/admin/settings' },
    ],
  },
]

export const ADMIN_PERMISSIONS: AdminPermissionDef[] = ADMIN_PERMISSION_GROUPS.flatMap((g) => g.items)

export const ADMIN_PERMISSION_KEYS: AdminPermissionKey[] = ADMIN_PERMISSIONS.map((p) => p.key)

// المسارات اللي محتاجة صلاحية معيّنة (الأطول الأول عشان المطابقة الصح)
const PATH_PERMISSION_MAP = ([
  { prefix: '/admin/users', key: 'users.manage' },
  { prefix: '/admin/content', key: 'content.home' },
  { prefix: '/admin/motivation', key: 'content.motivation' },
  { prefix: '/admin/legal', key: 'content.legal' },
  { prefix: '/admin/payments', key: 'money.payments' },
  { prefix: '/admin/subscriptions', key: 'money.plans' },
  { prefix: '/admin/analytics', key: 'analytics.stats' },
  { prefix: '/admin/settings', key: 'settings.payment' },
] as { prefix: string; key: AdminPermissionKey }[]).sort((a, b) => b.prefix.length - a.prefix.length)

/** الصلاحية المطلوبة لمسار في لوحة التحكم، أو null لو المسار مفتوح لأي أدمن */
export function adminPermissionForPath(pathname: string): AdminPermissionKey | null {
  const match = PATH_PERMISSION_MAP.find(
    (p) => pathname === p.prefix || pathname.startsWith(p.prefix + '/')
  )
  return match ? match.key : null
}

export function permissionLabel(key: string): string {
  return ADMIN_PERMISSIONS.find((p) => p.key === key)?.title || key
}

// مستوى كل صلاحية: ممنوع، قراءة فقط، أو كامل
export type AdminLevel = 'none' | 'read' | 'full'

export const ADMIN_LEVEL_LABELS: Record<AdminLevel, string> = {
  none: 'ممنوع',
  read: 'قراءة',
  full: 'كامل',
}

/** المستوى الفعلي لصلاحية من خريطة المستويات (الافتراضي: ممنوع) */
export function levelOf(levels: Record<string, string> | null | undefined, key: string): AdminLevel {
  const value = levels?.[key]
  return value === 'read' || value === 'full' ? value : 'none'
}

/** ملخص جملة واحدة لصلاحيات مشرف */
export function summarizeLevels(levels: Record<string, string> | null | undefined): string {
  const parts = ADMIN_PERMISSIONS.filter((p) => !p.superOnly).map((p) => {
    const level = levelOf(levels, p.key)
    return `${p.title} (${ADMIN_LEVEL_LABELS[level]})`
  })
  return parts.join(' · ')
}
