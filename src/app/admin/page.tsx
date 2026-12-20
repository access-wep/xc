'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { createClient } from '@/lib/supabase/client'
import { Card, Button, Input, Badge, Modal } from '@/components/ui'
import {
  Users,
  Search,
  Shield,
  UserCheck,
  UserX,
  Sparkles,
  Gift,
  Crown,
  XCircle,
  Check,
  Lock,
  Plus,
  Sliders,
  Settings,
  BarChart3,
  FileText,
  Image as ImageIcon,
} from 'lucide-react'
import type { Profile } from '@/types/database'
import {
  ADMIN_PERMISSION_GROUPS,
  ADMIN_PERMISSIONS,
  ADMIN_PERMISSION_KEYS,
  ADMIN_LEVEL_LABELS,
  levelOf,
  summarizeLevels,
  type AdminPermissionDef,
  type AdminLevel,
} from '@/lib/adminPermissions'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { UserAvatar } from '@/components/ui/UserAvatar'

// أي دور إداري (مشرف أو مسؤول أعلى) بيتعامل معاملة الأدمن في كل مكان
const isAdminRole = (role?: string | null) => role === 'admin' || role === 'super_admin'

const roleLabel = (role?: string | null) =>
  role === 'super_admin' ? 'مسؤول أعلى' : role === 'admin' ? 'مشرف' : 'مستخدم'

const roleBadgeVariant = (role?: string | null) =>
  role === 'super_admin' ? 'warning' : role === 'admin' ? 'purple' : 'outline'

const permissionIcon = (key: string) => {
  if (key.startsWith('content.home')) return Sparkles
  if (key.startsWith('content.motivation')) return ImageIcon
  if (key.startsWith('content.legal')) return FileText
  if (key.startsWith('users.manage')) return Users
  if (key.startsWith('users.assign_admin')) return Crown
  if (key.startsWith('money.payments')) return Shield
  if (key.startsWith('money.plans')) return Sliders
  if (key.startsWith('analytics.stats')) return BarChart3
  return Settings
}

function PermissionSwitch({
  permission,
  checked,
  locked,
  disabled,
  onToggle,
}: {
  permission: AdminPermissionDef
  checked: boolean
  locked?: boolean
  disabled?: boolean
  onToggle?: () => void
}) {
  const Icon = permissionIcon(permission.key)
  const isOn = locked ? true : checked
  const isDisabled = locked || disabled

  return (
    <div className="flex items-center gap-3 py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div className="w-8 h-8 flex-none rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 grid place-items-center text-gray-500 dark:text-gray-300">
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-xs font-bold ${locked ? 'text-gray-400 dark:text-gray-500' : 'text-gray-900 dark:text-white'}`}>
          {permission.title}
        </p>
        <p className="text-[10px] text-gray-500 mt-0.5">{permission.desc}</p>
      </div>
      {locked ? (
        <span className="text-[10px] font-bold px-2 py-1 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center gap-1">
          <Lock className="w-3 h-3" />
          مقفول
        </span>
      ) : (
        <button
          type="button"
          role="switch"
          aria-checked={isOn}
          aria-label={permission.title}
          disabled={isDisabled}
          onClick={onToggle}
          className={`relative w-10 h-5 flex-none rounded-full transition-colors ${
            isOn ? 'bg-amber-500' : 'bg-gray-300 dark:bg-gray-700'
          } ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        >
          <span
            className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${
              isOn ? 'start-0.5' : 'start-[22px]'
            }`}
          />
        </button>
      )}
    </div>
  )
}

export default function AdminUsersPage() {
  const { fmtDate } = useDateFormat()
  const brand = useSiteBrand()
  const supabase = createClient()

  const [users, setUsers] = useState<Profile[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState<'all' | 'admins' | 'users' | 'subscribed' | 'free'>('all')
  const [overview, setOverview] = useState<Record<string, {
    planName: string | null
    planIsYearly: boolean | null
    lastSignInAt: string | null
    trialEndsAt: string | null
  }>>({})
  const [isLoading, setIsLoading] = useState(true)

  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [currentRole, setCurrentRole] = useState<string | null>(null)

  const [selectedUser, setSelectedUser] = useState<Profile | null>(null)
  const [selectedLevels, setSelectedLevels] = useState<Record<string, AdminLevel>>({})
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false)
  const [isSavingPermissions, setIsSavingPermissions] = useState(false)

  const [isTogglingStatus, setIsTogglingStatus] = useState(false)
  const [isTogglingRole, setIsTogglingRole] = useState(false)
  const [isGifting, setIsGifting] = useState(false)
  const [selectedSub, setSelectedSub] = useState<{
    id: string
    is_yearly: boolean
    end_date: string
  } | null>(null)
  const [isLoadingSub, setIsLoadingSub] = useState(false)
  const [isCancellingSub, setIsCancellingSub] = useState(false)

  const [isAssignOpen, setIsAssignOpen] = useState(false)
  const [assignSearch, setAssignSearch] = useState('')

  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null)
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null)

  const isSuperAdmin = currentRole === 'super_admin'
  const selectedIsAdmin = isAdminRole(selectedUser?.role)
  const selectedIsSuperAdmin = selectedUser?.role === 'super_admin'
  const selectedIsSelf = !!selectedUser && selectedUser.id === currentUserId

  // الأيام الباقية من التجربة المجانية: null معناها إن الحساب مالوش تجربة،
  // وصفر أو أقل معناها إن التجربة خلصت.
  const trialDaysLeft = (userId: string): number | null => {
    const endsAt = overview[userId]?.trialEndsAt
    if (!endsAt) return null
    return Math.ceil((new Date(endsAt).getTime() - Date.now()) / 86400000)
  }

  const loadCurrentUser = async () => {
    const { data } = await supabase.auth.getUser()
    const authUser = data?.user
    if (!authUser) return
    setCurrentUserId(authUser.id)
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', authUser.id)
      .maybeSingle()
    setCurrentRole(profile?.role ?? null)
  }

  const loadUsers = async () => {
    setIsLoading(true)
    try {
      let query = supabase.from('profiles').select('*').order('created_at', { ascending: false })

      if (searchTerm.trim()) {
        const cleanTerm = searchTerm.replace(/[,()"'\\%*]/g, '').trim()
        if (cleanTerm) {
          query = query.or(`full_name.ilike.%${cleanTerm}%,email.ilike.%${cleanTerm}%`)
        }
      }

      const { data, error } = await query
      if (error) throw error
      setUsers(data || [])

      // Plan + last login come from a security-definer RPC (auth.users is not readable client-side).
      const { data: rows } = await supabase.rpc('admin_users_overview')
      const map: Record<string, { planName: string | null; planIsYearly: boolean | null; lastSignInAt: string | null; trialEndsAt: string | null }> = {}
      for (const row of (rows || []) as any[]) {
        map[row.id] = {
          planName: row.plan_name_ar || row.plan_name || null,
          planIsYearly: row.plan_is_yearly ?? null,
          lastSignInAt: row.last_sign_in_at ?? null,
          trialEndsAt: row.trial_ends_at ?? null,
        }
      }
      setOverview(map)
    } catch (err) {
      console.error('Error fetching users:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadCurrentUser()
  }, [])

  useEffect(() => {
    loadUsers()
  }, [searchTerm])

  const loadPermissions = async (userId: string) => {
    setIsLoadingPermissions(true)
    setSelectedLevels({})
    try {
      const { data, error } = await supabase
        .from('admin_permissions')
        .select('permissions, levels')
        .eq('user_id', userId)
        .maybeSingle()
      if (error) throw error
      const stored = (data?.levels ?? {}) as Record<string, string>
      const list = Array.isArray(data?.permissions) ? (data?.permissions as string[]) : []
      const next: Record<string, AdminLevel> = {}
      for (const permission of ADMIN_PERMISSIONS) {
        next[permission.key] = stored[permission.key]
          ? levelOf(stored, permission.key)
          : list.includes(permission.key)
            ? 'full'
            : 'none'
      }
      setSelectedLevels(next)
    } catch (err) {
      console.error('Failed to load admin permissions:', err)
    } finally {
      setIsLoadingPermissions(false)
    }
  }

  const openUser = (user: Profile) => {
    setSelectedUser(user)
    setActionErrorMessage(null)
    setSelectedSub(null)
    loadSelectedSubscription(user.id)
    if (isAdminRole(user.role) && user.role !== 'super_admin') {
      loadPermissions(user.id)
    } else {
      setSelectedLevels({})
    }
  }

  const setPermissionLevel = (key: string, level: AdminLevel) => {
    setSelectedLevels((prev) => ({ ...prev, [key]: level }))
  }

  const handleSavePermissions = async () => {
    if (!selectedUser) return
    if (selectedUser.role !== 'admin') {
      setActionErrorMessage('الصلاحيات بتتحدد للمشرفين بس.')
      return
    }
    setIsSavingPermissions(true)
    setActionErrorMessage(null)
    try {
      const { error } = await supabase.from('admin_permissions').upsert(
        {
          user_id: selectedUser.id,
          levels: selectedLevels,
          permissions: ADMIN_PERMISSIONS.filter((p) => levelOf(selectedLevels, p.key) !== 'none').map((p) => p.key),
          updated_at: new Date().toISOString(),
          updated_by: currentUserId,
        },
        { onConflict: 'user_id' }
      )
      if (error) throw error

      setActionSuccessMessage(`تم حفظ صلاحيات ${selectedUser.full_name} بنجاح!`)
      setTimeout(() => setActionSuccessMessage(null), 4000)
    } catch (err: any) {
      console.error('Failed to save admin permissions:', err)
      setActionErrorMessage(err?.message || 'حدث خطأ أثناء حفظ الصلاحيات.')
    } finally {
      setIsSavingPermissions(false)
    }
  }

  const handleChangeRole = async (targetUser: Profile, nextRole: 'admin' | 'user') => {
    if (!isSuperAdmin) {
      setActionErrorMessage('تعيين وسحب الأدمن متاح للمسؤول الأعلى بس.')
      return
    }
    if (targetUser.role === 'super_admin') {
      setActionErrorMessage('مفيش حد يقدر يغيّر دور المسؤول الأعلى.')
      return
    }
    const confirmPrompt =
      nextRole === 'user'
        ? `هل أنت متأكد من سحب صلاحيات الإدارة من ${targetUser.full_name} وإرجاعه لمستخدم عادي؟ حسابه هيفضل شغال عادي.`
        : `هل أنت متأكد من ترقية ${targetUser.full_name} إلى مشرف (Admin)؟ هتقدر بعدها تحدد له الصلاحيات.`

    if (!confirm(confirmPrompt)) return

    setIsTogglingRole(true)
    setActionErrorMessage(null)
    try {
      // Server-side function: writes profiles.role and the auth metadata together,
      // and refuses unless the caller is the owner account.
      const { error } = await supabase.rpc('admin_set_role', {
        p_user_id: targetUser.id,
        p_role: nextRole,
      })

      if (error) throw error

      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u)))
      setSelectedUser((prev) => (prev && prev.id === targetUser.id ? { ...prev, role: nextRole } : prev))

      if (nextRole === 'user') {
        await supabase.from('admin_permissions').delete().eq('user_id', targetUser.id)
        setSelectedLevels({})
      } else {
        setSelectedLevels({})
      }

      setActionSuccessMessage(
        nextRole === 'admin'
          ? `تم ترقية ${targetUser.full_name} إلى مشرف. حدد صلاحياته دلوقتي.`
          : `تم سحب صلاحيات الإدارة من ${targetUser.full_name}، وحسابه بقى مستخدم عادي.`
      )
      setTimeout(() => setActionSuccessMessage(null), 4000)
    } catch (err: any) {
      console.error('Failed to change user role:', err)
      setActionErrorMessage(err?.message || 'حدث خطأ أثناء تعديل دور المستخدم.')
    } finally {
      setIsTogglingRole(false)
    }
  }

  const handleToggleActive = async (targetUser: Profile) => {
    setIsTogglingStatus(true)
    try {
      const nextActive = !targetUser.is_active
      const { error } = await supabase
        .from('profiles')
        .update({ is_active: nextActive, updated_at: new Date().toISOString() })
        .eq('id', targetUser.id)

      if (error) throw error

      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? { ...u, is_active: nextActive } : u)))
      setSelectedUser((prev) => (prev && prev.id === targetUser.id ? { ...prev, is_active: nextActive } : prev))
    } catch (err) {
      console.error('Failed to toggle user status:', err)
    } finally {
      setIsTogglingStatus(false)
    }
  }

  const loadSelectedSubscription = async (userId: string) => {
    setIsLoadingSub(true)
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('id, is_yearly, end_date')
        .eq('user_id', userId)
        .eq('status', 'active')
        .gt('end_date', new Date().toISOString())
        .order('end_date', { ascending: false })
        .limit(1)

      if (error) throw error
      setSelectedSub(data && data.length > 0 ? data[0] : null)
    } catch (err) {
      console.error('Failed to load user subscription:', err)
      setSelectedSub(null)
    } finally {
      setIsLoadingSub(false)
    }
  }

  const handleCancelSubscription = async (targetUser: Profile) => {
    const confirmPrompt = `هل تريد إلغاء اشتراك ${targetUser.full_name} فوراً؟ المستخدم هيرجع للباقة المجانية على طول.`
    if (!confirm(confirmPrompt)) return

    setIsCancellingSub(true)
    try {
      const { error } = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('user_id', targetUser.id)
        .eq('status', 'active')
        .gt('end_date', new Date().toISOString())

      if (error) throw error

      setSelectedSub(null)
      setActionSuccessMessage(`تم إلغاء اشتراك المستخدم ${targetUser.full_name}، ورجع للباقة المجانية.`)
      setTimeout(() => setActionSuccessMessage(null), 4000)
    } catch (err: any) {
      console.error('Failed to cancel subscription:', err)
      setActionErrorMessage(err?.message || 'حدث خطأ أثناء إلغاء الاشتراك.')
    } finally {
      setIsCancellingSub(false)
    }
  }

  const addMonths = (from: Date, months: number) => {
    const d = new Date(from)
    const day = d.getDate()
    d.setMonth(d.getMonth() + months)
    if (d.getDate() < day) d.setDate(0)
    return d
  }

  const handleGiftSubscription = async (targetUser: Profile, durationMonths: number) => {
    const isYearly = durationMonths >= 12
    const confirmPrompt = `هل تريد إهداء ${targetUser.full_name} اشتراك ${brand.ar} برو (${isYearly ? 'سنة كاملة' : 'شهر واحد'}) مجاناً وتفعيله فوراً؟`
    if (!confirm(confirmPrompt)) return

    setIsGifting(true)
    try {
      const now = new Date()

      // نفس منطق منح الاشتراك المستخدم في باقي الموقع: الباقة من آخر اشتراك للمستخدم، وإلا أرخص باقة
      const { data: lastSubs } = await supabase
        .from('subscriptions')
        .select('id, plan_id, start_date, end_date')
        .eq('user_id', targetUser.id)
        .order('end_date', { ascending: false, nullsFirst: false })
        .limit(1)

      const lastSub = lastSubs && lastSubs.length > 0 ? lastSubs[0] : null

      let planId: string | null = lastSub?.plan_id ?? null
      if (!planId) {
        const { data: plans } = await supabase
          .from('subscription_plans')
          .select('id')
          .order('price_monthly', { ascending: true })
          .limit(1)
        planId = plans && plans.length > 0 ? plans[0].id : null
      }
      if (!planId) throw new Error('مفيش باقة متاحة في النظام لإهدائها.')

      const currentEnd = lastSub?.end_date ? new Date(lastSub.end_date) : null

      if (lastSub && currentEnd && currentEnd.getTime() >= now.getTime()) {
        // عنده اشتراك ساري: نمدّه بنفس الباقة الحالية
        const { error } = await supabase
          .from('subscriptions')
          .update({
            end_date: addMonths(currentEnd, durationMonths).toISOString(),
            status: 'active',
            updated_at: now.toISOString(),
          })
          .eq('id', lastSub.id)

        if (error) throw error
      } else if (lastSub) {
        // عنده اشتراك قديم منتهي: نعيد تفعيله بفترة جديدة
        const { error } = await supabase
          .from('subscriptions')
          .update({
            plan_id: planId,
            status: 'active',
            start_date: now.toISOString(),
            end_date: addMonths(now, durationMonths).toISOString(),
            is_yearly: isYearly,
            amount_paid: 0,
            updated_at: now.toISOString(),
          })
          .eq('id', lastSub.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('subscriptions').insert({
          user_id: targetUser.id,
          plan_id: planId,
          status: 'active',
          is_yearly: isYearly,
          amount_paid: 0,
          start_date: now.toISOString(),
          end_date: addMonths(now, durationMonths).toISOString(),
        })

        if (error) throw error
      }

      loadSelectedSubscription(targetUser.id)
      setActionSuccessMessage(
        `تم تفعيل اشتراك برو بنجاح للمستخدم ${targetUser.full_name} لمدة ${isYearly ? 'سنة كاملة' : 'شهر واحد'}!`
      )
      setTimeout(() => setActionSuccessMessage(null), 4000)

import React, { useEffect, useState } from 'react'
import { useDateFormat } from '@/contexts/DateFormatContext'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, Badge, Button } from '@/components/ui'
import {
  Users,
  CreditCard,
  FileCheck2,
  DollarSign,
  ArrowUpRight,
  Clock,
  ShieldCheck,
  AlertTriangle,
} from 'lucide-react'
import type { PaymentRequest, Profile } from '@/types/database'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { UserAvatar } from '@/components/ui/UserAvatar'

export default function AdminOverviewPage() {
  const { fmtDate } = useDateFormat()
  const brand = useSiteBrand()
  const supabase = createClient()
  const [stats, setStats] = useState({
    usersCount: 0,
    pendingPaymentsCount: 0,
    activeSubsCount: 0,
    totalRevenue: 0,
  })
  const [pendingRequests, setPendingRequests] = useState<PaymentRequest[]>([])
  const [recentUsers, setRecentUsers] = useState<Profile[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadAdminStats = async () => {
    setIsLoading(true)
    try {
      // 1. Total users
      const { count: usersCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })

      // 2. Pending payments
      const { count: pendingCount, data: pendingData } = await supabase
        .from('payment_requests')
        .select('*', { count: 'exact' })
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5)

      // 3. Active subscriptions
      const { count: activeCount } = await supabase
        .from('subscriptions')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')

      // 4. Approved payments sum (revenue)
      const { data: approvedPayments } = await supabase
        .from('payment_requests')
        .select('amount')
        .eq('status', 'approved')

      const revenue = (approvedPayments || []).reduce((acc, p) => acc + (p.amount || 0), 0)

      // 5. Recent registered users
      const { data: usersData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5)

      setStats({
        usersCount: usersCount || 0,
        pendingPaymentsCount: pendingCount || 0,
        activeSubsCount: activeCount || 0,
        totalRevenue: revenue,
      })

      setPendingRequests(pendingData || [])
      setRecentUsers(usersData || [])
    } catch (err) {
      console.error('Error loading admin stats:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadAdminStats()
  }, [])

  return (
    <div className="space-y-8">
      {/* Top Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white">
            لوحة الإحصائيات والإدارة العامة
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            متابعة المشتركين والمدفوعات ومعدلات النمو في منصة {brand.ar}
          </p>
        </div>

        <Button
          onClick={loadAdminStats}
          variant="outline"
          size="sm"
          className="self-start sm:self-auto"
        >
          تحديث البيانات
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Users */}
        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center flex-shrink-0">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">إجمالي المستخدمين</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
              {stats.usersCount}
            </h3>
          </div>
        </Card>

        {/* Pending Payments Alert */}
        <Card className="p-5 flex items-center gap-4 border-amber-300 dark:border-amber-700 bg-amber-50/20">
          <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center flex-shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs text-gray-600 font-medium">طلبات دفع معلقة</p>
            <div className="flex items-center justify-between">
              <h3 className="text-2xl font-black text-amber-600 mt-0.5">
                {stats.pendingPaymentsCount}
              </h3>
              {stats.pendingPaymentsCount > 0 && (
                <Link
                  href="/admin/payments"
                  className="text-xs text-amber-700 font-bold hover:underline"
                >
                  مراجعة الآن
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* Active Subscriptions */}
        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">الاشتراكات النشطة</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
              {stats.activeSubsCount}
            </h3>
          </div>
        </Card>

        {/* Revenue */}
        <Card className="p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 flex items-center justify-center flex-shrink-0">
            <DollarSign className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs text-gray-500 font-medium">إجمالي الإيرادات</p>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mt-0.5">
              {stats.totalRevenue.toLocaleString()} <span className="text-xs text-gray-400">ر.س</span>
            </h3>
          </div>
        </Card>
      </div>

      {/* Main Grid: Pending Payment Requests & Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Payments Table Card */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileCheck2 className="w-5 h-5 text-amber-500" />
              <span>طلبات الدفع المعلقة (تتطلب مراجعة)</span>
            </h3>
            <Link
              href="/admin/payments"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              <span>عرض الكل</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          {pendingRequests.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-8">
              لا توجد طلبات دفع جديدة بانتظار المراجعة.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {pendingRequests.map((req) => (
                <div key={req.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      مبلغ: {req.amount} ر.س ({req.is_yearly ? 'سنوي' : 'شهري'})
                    </p>
                    <p className="text-[11px] text-gray-400">
                      التاريخ: {fmtDate(new Date(req.created_at))}
                    </p>
                  </div>

                  <Link
                    href={`/admin/payments?id=${req.id}`}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-gray-950 font-bold text-xs hover:bg-amber-400 transition-colors"
                  >
                    مراجعة الإيصال
                  </Link>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Registered Users */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-500" />
              <span>أحدث المستخدمين المسجلين</span>
            </h3>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1"
            >
              <span>إدارة المستخدمين</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {recentUsers.map((u) => (
              <div key={u.id} className="py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    src={u.avatar_url}
                    name={u.full_name}
                    fallback="م"
                    className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 font-bold text-xs"
                  />
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      {u.full_name}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {u.email} | العمر: {u.age}
                    </p>
                  </div>
                </div>

                <Badge variant={u.is_active ? 'success' : 'danger'}>
                  {u.is_active ? 'مفعل' : 'موقوف'}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
