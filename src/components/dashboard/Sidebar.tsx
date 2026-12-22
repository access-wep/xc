'use client'

import { BrandIcon } from '@/components/BrandIcon'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { WhatsAppSupportLink } from '@/components/WhatsAppSupportButton'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { useTheme } from '@/contexts/ThemeContext'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  BookOpen,
  CalendarDays,
  CalendarCheck2,
  BarChart3,
  CreditCard,
  User,
  Bell,
  LogOut,
  Sun,
  Moon,
  Shield,
  X,
  PlusCircle,
  Route,
  ChevronDown,
  Compass,
} from 'lucide-react'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { UserAvatar } from '@/components/ui/UserAvatar'

interface SidebarProps {
  isOpen?: boolean
  onClose?: () => void
}

interface NavChild {
  title: string
  href: string
  icon: React.ComponentType<{ className?: string }>
}

interface NavItem {
  title: string
  href?: string
  icon: React.ComponentType<{ className?: string }>
  children?: NavChild[]
}

export function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const { t, locale } = useLanguage()
  const brand = useSiteBrand()
  const pathname = usePathname()
  const [planOpen, setPlanOpen] = React.useState(true)
  const { user, profile, isAdmin, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const planChildren: NavChild[] = [
    { title: t('dash.daily'), href: '/dashboard/today', icon: CalendarCheck2 },
    { title: t('dash.monthlyHabits'), href: '/dashboard/monthly-habits', icon: CalendarDays },
    { title: t('dash.schedules'), href: '/dashboard/schedules', icon: CalendarDays },
    { title: t('dash.templates'), href: '/dashboard/templates', icon: PlusCircle },
  ]

  const navItems: NavItem[] = [
    {
      title: t('dash.home'),
      href: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      title: t('dash.myPlan'),
      icon: Route,
      children: planChildren,
    },
    {
      title: t('dash.spirituality'),
      href: '/dashboard/spirituality',
      icon: BookOpen,
    },
    {
      title: t('dash.analytics'),
      href: '/dashboard/stats',
      icon: BarChart3,
    },
    {
      title: t('dash.subscription'),
      href: '/dashboard/subscription',
      icon: CreditCard,
    },
    {
      title: t('dash.profile'),
      href: '/dashboard/profile',
      icon: User,
    },
    {
      title: t('dash.notificationsSettings'),
      href: '/dashboard/profile/notifications',
      icon: Bell,
    },
    {
      title: t('dash.guide'),
      href: '/dashboard/guide',
      icon: Compass,
    },
  ]

  return (
    <>
      {/* Backdrop for all screen sizes */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md transition-opacity duration-300"
        />
      )}

      {/* Sliding HUD Navigation Drawer */}
      <aside
        className={cn(
          'fixed top-0 bottom-0 start-0 z-50 w-80 bg-slate-950/95 backdrop-blur-2xl border-s border-white/15 shadow-[0_0_50px_rgba(0,0,0,0.85)] flex flex-col transition-transform duration-300 ease-in-out text-white max-lg:[@media(max-height:500px)]:overflow-y-auto',
          isOpen ? 'translate-x-0' : '-translate-x-full rtl:translate-x-full'
        )}
      >
        {/* Brand / Logo + Close Button */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/10">
          <Link
            href="/dashboard"
            onClick={onClose}
            className="flex items-center gap-2.5 group"
          >
            <BrandIcon size={36} className="rounded-xl shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform" />
            <div className="flex flex-col">
              <span className="font-black text-lg text-white leading-tight font-cairo">
                {locale === 'ar' ? brand.ar : brand.en}
              </span>
              <span className="text-[10px] text-cyan-300 font-bold tracking-wider">{t('dash.tagline')}</span>
            </div>
          </Link>

          {/* Close button */}
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title={t("dash.closeMenu")}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Card */}
        <div className="p-4 mx-4 my-3 rounded-2xl bg-slate-900/70 border border-white/10 shadow-inner">
          <div className="flex items-center gap-3">
            <UserAvatar
              src={profile?.avatar_url}
              name={profile?.full_name}
              className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500 to-indigo-600 text-slate-950 font-black text-sm shadow-md shadow-cyan-500/20 flex-shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white truncate font-cairo">
                {profile?.full_name || user?.email?.split('@')[0] || t('profile.user')}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                <span className="text-xs text-cyan-300 font-medium truncate font-cairo">
                  {isAdmin ? t('dash.admin') : t('dash.member')}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-1 max-lg:[@media(max-height:500px)]:flex-none max-lg:[@media(max-height:500px)]:overflow-visible">
          {navItems.map((item) => {
            const Icon = item.icon
            const children = item.children ?? []
            const hasChildren = children.length > 0
            const childActive = children.some(
              (child) => pathname === child.href || pathname.startsWith(`${child.href}/`)
            )
            const isActive = hasChildren
              ? childActive
              : pathname === item.href ||
                (item.href !== '/dashboard' && Boolean(item.href) && pathname.startsWith(`${item.href}/`))

            if (hasChildren) {
              return (
                <div key={item.title}>
                  <button
                    type="button"
                    onClick={() => setPlanOpen((current) => !current)}
                    aria-expanded={planOpen}
                    className={cn(
                      'w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all group cursor-pointer font-cairo',
                      isActive
                        ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 shadow-lg shadow-cyan-500/25 scale-[1.02]'
                        : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/5'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Icon
                        className={cn(
                          'w-4 h-4 transition-transform group-hover:scale-110',
                          isActive ? 'text-slate-950 stroke-[2.5]' : 'text-slate-400 group-hover:text-cyan-400'
                        )}
                      />
                      <span>{item.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ChevronDown
                        className={cn(
                          'w-3.5 h-3.5 transition-transform',
                          planOpen ? 'rotate-180' : '',
                          isActive ? 'text-slate-950' : 'text-slate-500'
                        )}
                      />
                    </div>
                  </button>
                  {planOpen && (
                    <div className="mt-1 ms-4 ps-2 border-s border-white/10 space-y-0.5">
                      {children.map((child) => {
                        const ChildIcon = child.icon
                        const childIsActive =
                          pathname === child.href || pathname.startsWith(`${child.href}/`)
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={onClose}
                            className={cn(
                              'flex items-center gap-2.5 px-3 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-all cursor-pointer font-cairo',
                              childIsActive
                                ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/30'
                                : 'text-slate-400 hover:bg-white/5 hover:text-white border border-transparent'
                            )}
                          >
                            <ChildIcon className="w-3.5 h-3.5" />
                            <span>{child.title}</span>
                          </Link>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            }

            return (
              <Link
                key={item.href}
                href={item.href ?? '/dashboard'}
                onClick={onClose}
                className={cn(
                  'flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all group cursor-pointer font-cairo',
                  isActive
                    ? 'bg-gradient-to-r from-cyan-500 to-indigo-600 text-slate-950 shadow-lg shadow-cyan-500/25 scale-[1.02]'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent hover:border-white/5'
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={cn(
                      'w-4 h-4 transition-transform group-hover:scale-110',
                      isActive ? 'text-slate-950 stroke-[2.5]' : 'text-slate-400 group-hover:text-cyan-400'
                    )}
                  />
                  <span>{item.title}</span>
                </div>
              </Link>
            )
          })}

          {/* Admin link */}
          {isAdmin && (
            <Link
              href="/admin"
              onClick={onClose}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-amber-300 bg-amber-500/10 border border-amber-500/20 hover:bg-amber-500/20 transition-all font-cairo mt-3"
            >
              <Shield className="w-4 h-4 text-amber-400" />
              <span>{t('dash.adminHub')}</span>
            </Link>
          )}
        </div>

        {/* Quick Action: New Schedule */}
        <div className="p-4 border-t border-white/10">
          <Link
            href="/dashboard/schedules"
            onClick={onClose}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/10 text-xs font-bold transition-all shadow-[0_0_15px_rgba(34,211,238,0.15)] font-cairo"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t('dash.newSchedule')}</span>
          </Link>
        </div>

        {/* Support belongs to the menu, not the page. */}
        <WhatsAppSupportLink onClick={onClose} tabIndex={isOpen ? 0 : -1} className="mx-4 my-1.5 min-h-11 flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-slate-300 hover:bg-white/5 hover:text-white font-cairo focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400" />

        {/* Footer controls: Logout */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between text-xs">
          <button
            onClick={() => signOut()}
            className="flex items-center gap-1.5 text-rose-400 hover:text-rose-300 transition-colors font-bold font-cairo"
          >
            <LogOut className="w-4 h-4" />
            <span>{t('dash.signOut')}</span>
          </button>
          <span className="text-[11px] text-slate-500 font-mono">{brand.en} v2.0</span>
        </div>
      </aside>
    </>
  )
}
