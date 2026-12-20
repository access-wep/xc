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
    } catch (err: any) {
      console.error('Failed to gift subscription:', err)
      setActionErrorMessage(err?.message || 'حدث خطأ أثناء إهداء الاشتراك.')
    } finally {
      setIsGifting(false)
    }
  }

  const adminsCount = useMemo(() => users.filter((u) => isAdminRole(u.role)).length, [users])
  const usersCount = users.length - adminsCount
  const subscribedCount = useMemo(
    () => users.filter((u) => !!overview[u.id]?.planName).length,
    [users, overview]
  )
  const freeCount = users.length - subscribedCount

  const visibleUsers = useMemo(() => {
    if (filter === 'admins') return users.filter((u) => isAdminRole(u.role))
    if (filter === 'users') return users.filter((u) => !isAdminRole(u.role))
    if (filter === 'subscribed') return users.filter((u) => !!overview[u.id]?.planName)
    if (filter === 'free') return users.filter((u) => !overview[u.id]?.planName)
    return users
  }, [users, filter, overview])

  const assignableUsers = useMemo(() => {
    const term = assignSearch.trim().toLowerCase()
    return users
      .filter((u) => u.role === 'user')
      .filter(
        (u) =>
          !term ||
          (u.full_name || '').toLowerCase().includes(term) ||
          (u.email || '').toLowerCase().includes(term)
      )
  }, [users, assignSearch])

  return (
    <div className="space-y-5">
      {actionSuccessMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-xs font-bold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="text-xs underline cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      )}

      {actionErrorMessage && (
        <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 text-xs font-bold flex items-center justify-between">
          <span>{actionErrorMessage}</span>
          <button onClick={() => setActionErrorMessage(null)} className="text-xs underline cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-amber-500" />
            <span>إدارة المستخدمين</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            الأدوار والصلاحيات: المسؤول الأعلى هو اللي يعيّن ويشيل، وهو اللي يحدد كل مشرف يتحكم في إيه.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <Input
              placeholder="ابحث بالاسم أو الإيميل…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              icon={<Search className="w-4 h-4" />}
            />
          </div>
          {isSuperAdmin && (
            <Button
              variant="primary"
              onClick={() => {
                setAssignSearch('')
                setIsAssignOpen(true)
              }}
              className="text-xs font-bold gap-1.5 bg-amber-500 hover:bg-amber-600 text-gray-950"
            >
              <Plus className="w-4 h-4" />
              <span>تعيين أدمن جديد</span>
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'إجمالي المستخدمين', value: users.length, tone: 'text-gray-900 dark:text-white' },
          { label: 'مشتركون', value: subscribedCount, tone: 'text-emerald-600 dark:text-emerald-400' },
          { label: 'باقة مجانية', value: freeCount, tone: 'text-gray-500' },
          { label: 'أدمن', value: adminsCount, tone: 'text-amber-600 dark:text-amber-400' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 px-4 py-3"
          >
            <div className={`text-xl font-black ${stat.tone}`}>{isLoading ? '—' : stat.value}</div>
            <div className="text-[11px] font-bold text-gray-500 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-4 border-b border-gray-200 dark:border-gray-800 overflow-x-auto">
        {[
          { key: 'all' as const, label: 'الكل', count: users.length },
          { key: 'subscribed' as const, label: 'مشتركون', count: subscribedCount },
          { key: 'free' as const, label: 'مجاني', count: freeCount },
          { key: 'admins' as const, label: 'مسؤولون', count: adminsCount },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`flex items-center gap-1.5 pb-2.5 text-xs font-bold whitespace-nowrap border-b-2 transition-colors ${
              filter === tab.key
                ? 'text-gray-900 dark:text-white border-amber-500'
                : 'text-gray-500 border-transparent hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <span>{tab.label}</span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300">
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Users list */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="text-center py-14 text-xs text-gray-500">جاري تحميل قائمة المستخدمين…</div>
        ) : visibleUsers.length === 0 ? (
          <div className="text-center py-14 text-xs text-gray-500">مفيش مستخدمين مطابقين.</div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {visibleUsers.map((u) => {
              const isSelf = u.id === currentUserId
              const canWithdraw = isSuperAdmin && !isSelf && isAdminRole(u.role) && u.role !== 'super_admin'
              return (
                <div key={u.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 px-4 py-3">
                  <button
                    onClick={() => openUser(u)}
                    className="flex items-center gap-3 flex-1 min-w-0 text-start cursor-pointer"
                  >
                    <UserAvatar
                      src={u.avatar_url}
                      name={u.full_name}
                      fallback="؟"
                      className={`w-9 h-9 flex-none rounded-xl text-xs font-bold ${
                        u.role === 'super_admin'
                          ? 'bg-amber-500 text-gray-950'
                          : u.role === 'admin'
                          ? 'bg-indigo-500 text-white'
                          : 'bg-cyan-500 text-gray-950'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                          {u.full_name || 'بدون اسم'}
                        </span>
                        {isSelf && (
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                            أنت
                          </span>
                        )}
                      </span>
                      <span className="block text-[10px] text-gray-400 font-mono truncate" dir="ltr">
                        {u.email}
                      </span>
                      <span className="block sm:hidden text-[10px] text-gray-400 font-bold mt-0.5">
                        {overview[u.id]?.lastSignInAt
                          ? `آخر دخول ${fmtDate(new Date(overview[u.id]!.lastSignInAt as string))}`
                          : 'لم يدخل بعد'}
                      </span>
                    </span>
                  </button>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap flex-none sm:ps-0">
                    <Badge variant={overview[u.id]?.planName ? 'success' : 'outline'} className="text-[10px]">
                      {overview[u.id]?.planName
                        ? overview[u.id]?.planIsYearly
                          ? 'برو سنوي'
                          : 'برو شهري'
                        : 'مجاني'}
                    </Badge>
                    {(() => {
                      const left = trialDaysLeft(u.id)
                      if (left === null || left <= 0) return null
                      return (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                          تجربة {left} {left === 1 ? 'يوم' : 'أيام'}
                        </span>
                      )
                    })()}
                    <span className="text-[10px] text-gray-400 font-bold hidden sm:inline">
                      {overview[u.id]?.lastSignInAt
                        ? `آخر دخول ${fmtDate(new Date(overview[u.id]!.lastSignInAt as string))}`
                        : 'لم يدخل بعد'}
                    </span>
                    {canWithdraw && (
                      <button
                        onClick={() => handleChangeRole(u, 'user')}
                        disabled={isTogglingRole}
                        className="text-[10px] font-bold px-2 py-1 rounded-md border border-red-300 text-red-600 dark:border-red-900 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 disabled:opacity-50 cursor-pointer"
                      >
                        سحب الإدارة
                      </button>
                    )}
                    <Badge variant={roleBadgeVariant(u.role) as any}>{roleLabel(u.role)}</Badge>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        u.is_active
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : 'bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400'
                      }`}
                    >
                      {u.is_active ? 'نشط' : 'موقوف'}
                    </span>
                    <button
                      onClick={() => openUser(u)}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-md border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
                    >
                      فتح
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Card>

      {/* User detail + permissions */}
      <Modal isOpen={!!selectedUser} onClose={() => setSelectedUser(null)} title="بيانات المستخدم وصلاحياته">
        {selectedUser && (
          <div className="space-y-4 text-xs">
            <div>
              <p className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                {selectedUser.full_name}
                {selectedIsSelf && (
                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-md bg-cyan-100 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
                    أنت
                  </span>
                )}
              </p>
              <p className="text-[10px] text-gray-400 font-mono mt-0.5" dir="ltr">
                {selectedUser.email}
              </p>
            </div>

            <div className="border-y border-gray-100 dark:border-gray-800 divide-y divide-gray-100 dark:divide-gray-800">
              <div className="py-2 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">الدور</span>
                  <Badge variant={roleBadgeVariant(selectedUser.role) as any}>{roleLabel(selectedUser.role)}</Badge>
                </div>
                {isSuperAdmin && !selectedIsSelf && !selectedIsSuperAdmin && (
                  <div className="flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
                    {(['user', 'admin'] as const).map((role) => (
                      <button
                        key={role}
                        type="button"
                        disabled={isTogglingRole}
                        onClick={() => {
                          if (selectedUser.role === role) return
                          handleChangeRole(selectedUser, role)
                        }}
                        className={`flex-1 text-[11px] font-bold py-1.5 rounded-lg transition-colors cursor-pointer disabled:opacity-60 ${
                          selectedUser.role === role
                            ? 'bg-white dark:bg-gray-900 text-gray-900 dark:text-white shadow-sm'
                            : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                        }`}
                      >
                        {role === 'user' ? 'مستخدم' : 'مشرف'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-500">تاريخ التسجيل</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {fmtDate(new Date(selectedUser.created_at))}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-500">الفترة المجانية</span>
                {(() => {
                  const left = trialDaysLeft(selectedUser.id)
                  if (left === null) {
                    return <span className="text-[11px] text-gray-400">مفيش تجربة</span>
                  }
                  if (left <= 0) {
                    return <span className="font-bold text-gray-400">خلصت</span>
                  }
                  return (
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-20 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                        <span
                          className="block h-full rounded-full bg-amber-500"
                          style={{ width: `${Math.min(100, Math.round((left / 7) * 100))}%` }}
                        />
                      </span>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        فاضل {left} {left === 1 ? 'يوم' : 'أيام'}
                      </span>
                    </span>
                  )
                })()}
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-500">الحالة</span>
                <span className={`font-bold ${selectedUser.is_active ? 'text-emerald-600' : 'text-red-500'}`}>
                  {selectedUser.is_active ? 'نشط' : 'موقوف'}
                </span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-gray-500">الاشتراك</span>
                {isLoadingSub ? (
                  <span className="text-[11px] text-gray-400">جاري التحميل…</span>
                ) : selectedSub ? (
                  <span className="font-bold text-emerald-600 text-end">
                    {selectedSub.is_yearly ? 'برو سنوي' : 'برو شهري'}
                    <span className="block text-[10px] font-normal text-gray-500">
                      ينتهي في {fmtDate(new Date(selectedSub.end_date))}
                    </span>
                  </span>
                ) : (
                  <span className="font-bold text-gray-500">مفيش اشتراك</span>
                )}
              </div>
            </div>

            {selectedIsSuperAdmin ? (
              <div className="space-y-3">
                <div className="p-3 rounded-xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-[11px] font-bold text-gray-600 dark:text-gray-300 leading-relaxed">
                  {selectedIsSelf
                    ? 'أنت المالك. كل الصلاحيات مفعّلة دايمًا على حسابك، ومفيش حد يقدر يسحبها منك.'
                    : 'المسؤول الأعلى عنده كل الصلاحيات تلقائيًا، ومفيش حد يقدر يغيّرها.'}
                </div>
                <div>
                  {ADMIN_PERMISSION_GROUPS.map((group) => (
                    <div key={group.group}>
                      <p className="text-[10px] font-bold text-gray-400 mt-2 mb-1">{group.group}</p>
                      {group.items.map((permission) => (
                        <PermissionSwitch key={permission.key} permission={permission} checked locked />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : selectedIsAdmin ? (
              <div className="space-y-3">
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  فعّل اللي تحبه، وأي حاجة مش مفعّلة بتتقفل عليه في لوحة التحكم.
                </p>
                {isLoadingPermissions ? (
                  <p className="text-[11px] text-gray-500 py-6 text-center">جاري تحميل الصلاحيات…</p>
                ) : (
                  <div>
                    {ADMIN_PERMISSION_GROUPS.map((group) => (
                      <div key={group.group}>
                        <p className="text-[10px] font-bold text-gray-400 mt-2 mb-1">{group.group}</p>
                        {group.items.map((permission) => {
                          const locked = permission.superOnly || !isSuperAdmin
                          const current = levelOf(selectedLevels, permission.key)
                          return (
                            <div
                              key={permission.key}
                              className="py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0"
                            >
                              <p className={`text-[11.5px] font-bold ${locked ? 'text-gray-400' : 'text-gray-900 dark:text-white'}`}>
                                {permission.title}
                              </p>
                              <p className="text-[10px] text-gray-500 mt-0.5">{permission.desc}</p>
                              <div className="flex items-center gap-1 mt-1.5 p-1 rounded-xl bg-gray-100 dark:bg-gray-800">
                                {(['none', 'read', 'full'] as AdminLevel[]).map((level) => (
                                  <button
                                    key={level}
                                    type="button"
                                    disabled={locked}
                                    onClick={() => setPermissionLevel(permission.key, level)}
                                    className={`flex-1 text-[10.5px] font-bold py-1.5 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                                      current === level
                                        ? level === 'full'
                                          ? 'bg-emerald-500 text-white shadow-sm'
                                          : level === 'read'
                                            ? 'bg-amber-500 text-gray-950 shadow-sm'
                                            : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 shadow-sm'
                                        : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
                                    }`}
                                  >
                                    {ADMIN_LEVEL_LABELS[level]}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    ))}
                    <p className="text-[10.5px] text-gray-500 leading-relaxed mt-3 p-2 rounded-lg bg-gray-50 dark:bg-gray-900">
                      {summarizeLevels(selectedLevels)}
                    </p>
                  </div>
                )}

                {isSuperAdmin ? (
                  <Button
                    variant="primary"
                    isLoading={isSavingPermissions}
                    onClick={handleSavePermissions}
                    className="w-full text-xs font-bold gap-1.5 bg-amber-500 hover:bg-amber-600 text-gray-950"
                  >
                    <Check className="w-4 h-4" />
                    <span>حفظ الصلاحيات</span>
                  </Button>
                ) : (
                  <p className="text-[11px] text-gray-500 text-center py-2">
                    تعديل الصلاحيات متاح للمسؤول الأعلى بس.
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  مستخدم عادي: مفيش وصول للوحة التحكم. لو عيّنته مشرف هتقدر تحدد صلاحياته.
                </p>
                {isSuperAdmin && (
                  <Button
                    variant="outline"
                    isLoading={isTogglingRole}
                    onClick={() => handleChangeRole(selectedUser, 'admin')}
                    className="w-full text-xs font-bold gap-1.5"
                  >
                    <Crown className="w-4 h-4 text-amber-500" />
                    <span>تعيين كمشرف (Admin)</span>
                  </Button>
                )}
              </div>
            )}

            {!selectedIsSelf && (
              <div className="space-y-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                <div className="flex items-center gap-1.5 font-bold text-gray-900 dark:text-white">
                  <Gift className="w-4 h-4 text-amber-600" />
                  <span>إهداء اشتراك برو</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isGifting}
                    onClick={() => handleGiftSubscription(selectedUser, 1)}
                    className="text-[11px] gap-1"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>شهر برو</span>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isGifting}
                    onClick={() => handleGiftSubscription(selectedUser, 12)}
                    className="text-[11px] gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>سنة برو</span>
                  </Button>
                </div>

                {selectedSub && (
                  <Button
                    variant="danger"
                    size="sm"
                    isLoading={isCancellingSub}
                    onClick={() => handleCancelSubscription(selectedUser)}
                    className="w-full text-[11px] gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>إلغاء الاشتراك</span>
                  </Button>
                )}

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-gray-500">
                    {selectedUser.is_active ? 'الحساب نشط' : 'الحساب موقوف'}
                  </span>
                  <Button
                    variant={selectedUser.is_active ? 'danger' : 'secondary'}
                    size="sm"
                    isLoading={isTogglingStatus}
                    onClick={() => handleToggleActive(selectedUser)}
                    className="text-[11px] gap-1"
                  >
                    {selectedUser.is_active ? (
                      <>
                        <UserX className="w-3.5 h-3.5" />
                        <span>تعطيل الحساب</span>
                      </>
                    ) : (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>تفعيل الحساب</span>
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-gray-800">
              <Button variant="outline" onClick={() => setSelectedUser(null)}>
                إغلاق
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Assign new admin */}
      <Modal isOpen={isAssignOpen} onClose={() => setIsAssignOpen(false)} title="تعيين أدمن جديد">
        <div className="space-y-3 text-xs">
          <p className="text-[11px] text-gray-500 leading-relaxed">
            اختار مستخدم وعيّنه مشرف، وبعدها حدد له الصلاحيات من صفحته.
          </p>
          <Input
            placeholder="ابحث بالاسم أو الإيميل…"
            value={assignSearch}
            onChange={(e) => setAssignSearch(e.target.value)}
            icon={<Search className="w-4 h-4" />}
          />
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-gray-800">
            {assignableUsers.length === 0 ? (
              <p className="text-[11px] text-gray-500 py-6 text-center">مفيش مستخدمين مطابقين.</p>
            ) : (
              assignableUsers.map((u) => (
                <div key={u.id} className="flex items-center gap-2 py-2.5">
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                      {u.full_name || 'بدون اسم'}
                    </p>
                    <p className="text-[10px] text-gray-400 font-mono truncate" dir="ltr">
                      {u.email}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    isLoading={isTogglingRole}
                    onClick={() => handleChangeRole(u, 'admin')}
                    className="text-[10px] gap-1 flex-none"
                  >
                    <Crown className="w-3 h-3 text-amber-500" />
                    <span>تعيين أدمن</span>
                  </Button>
                </div>
              ))
            )}
          </div>
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setIsAssignOpen(false)}>
              إغلاق
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
