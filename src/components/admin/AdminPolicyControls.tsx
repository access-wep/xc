'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, Button } from '@/components/ui'
import { ShieldCheck, Megaphone, PauseCircle, CalendarClock, LayoutDashboard, Check } from 'lucide-react'
import {
  DEFAULT_USER_PAGES_POLICY,
  USER_PAGES_POLICY_KEY,
  mergePolicy,
  type UserPagesPolicy,
} from '@/lib/userPagesPolicy'

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-center justify-between gap-3 py-2 cursor-pointer">
      <span>
        <span className="block text-sm font-bold">{label}</span>
        {hint && <span className="block text-[11px] text-gray-500 dark:text-gray-400">{hint}</span>}
      </span>
      <input
        type="checkbox"
        className="w-5 h-5 accent-cyan-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  )
}

const fieldCls =
  'w-full rounded-xl border border-gray-300 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-right'

export function AdminPolicyControls() {
  const supabase = createClient()
  const [policy, setPolicy] = useState<UserPagesPolicy>(DEFAULT_USER_PAGES_POLICY)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    ;(async () => {
      try {
        const { data } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', USER_PAGES_POLICY_KEY)
          .maybeSingle()
        if (data?.value) setPolicy(mergePolicy(data.value))
      } catch {}
      setLoaded(true)
    })()
  }, [])

  const save = async () => {
    setSaving(true)
    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          key: USER_PAGES_POLICY_KEY,
          value: policy as any,
          description: 'تحكم الأدمن الشامل في صفحات المستخدم (إعلان، إيقاف مؤقت، حدود، إظهار/إخفاء). لا يظهر للمستخدم.',
        },
        { onConflict: 'key' }
      )
      if (error) throw error
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      console.error('Failed to save user pages policy:', err)
      alert('حدث خطأ أثناء حفظ تحكم الأدمن.')
    } finally {
      setSaving(false)
    }
  }

  const set = <K extends keyof UserPagesPolicy>(k: K, patch: Partial<UserPagesPolicy[K]>) =>
    setPolicy((p) => ({ ...p, [k]: { ...p[k], ...patch } }))

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="w-5 h-5 text-cyan-500" />
        <h2 className="text-lg font-black">تحكم الأدمن الشامل (المستخدم مايشوفوش)</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-cyan-500" />
            <h3 className="font-bold">إعلان أعلى الصفحات</h3>
          </div>
          <Toggle
            label="تفعيل الإعلان"
            checked={policy.announcement.enabled}
            onChange={(v) => set('announcement', { enabled: v })}
          />
          <textarea
            className={fieldCls}
            rows={2}
            placeholder="نص الإعلان اللي هيظهر للمستخدمين"
            value={policy.announcement.text}
            onChange={(e) => set('announcement', { text: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              className={fieldCls}
              value={policy.announcement.tone}
              onChange={(e) => set('announcement', { tone: e.target.value as any })}
            >
              <option value="info">معلومة (أزرق)</option>
              <option value="warning">تنبيه (أصفر)</option>
              <option value="success">خبر حلو (أخضر)</option>
            </select>
            <select
              className={fieldCls}
              value={policy.announcement.target}
              onChange={(e) => set('announcement', { target: e.target.value as any })}
            >
              <option value="both">الصفحتين</option>
              <option value="daily">الجدول اليومي بس</option>
              <option value="monthly">العادات الشهرية بس</option>
            </select>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <PauseCircle className="w-5 h-5 text-amber-500" />
            <h3 className="font-bold">إيقاف مؤقت (صيانة)</h3>
          </div>
          <Toggle
            label="إيقاف الجدول اليومي"
            hint="الأدمن يفضل يشوفها عادي"
            checked={policy.pause.daily_paused}
            onChange={(v) => set('pause', { daily_paused: v })}
          />
          <Toggle
            label="إيقاف العادات الشهرية"
            checked={policy.pause.monthly_paused}
            onChange={(v) => set('pause', { monthly_paused: v })}
          />
          <textarea
            className={fieldCls}
            rows={2}
            placeholder="رسالة الإيقاف"
            value={policy.pause.message}
            onChange={(e) => set('pause', { message: e.target.value })}
          />
        </Card>

        <Card className="p-5 space-y-1">
          <div className="flex items-center gap-2 mb-1">
            <CalendarClock className="w-5 h-5 text-cyan-500" />
            <h3 className="font-bold">الجدول اليومي: إظهار وصلاحيات</h3>
          </div>
          <Toggle
            label="إظهار لوحة التحليلات الجانبية"
            checked={policy.daily.show_analytics_panel}
            onChange={(v) => set('daily', { show_analytics_panel: v })}
          />
          <Toggle
            label="إظهار شريط الملخص الأسبوعي"
            checked={policy.daily.show_weekly_summary}
            onChange={(v) => set('daily', { show_weekly_summary: v })}
          />
          <Toggle
            label="السماح للمستخدم بحذف المهام"
            checked={policy.daily.allow_task_delete}
            onChange={(v) => set('daily', { allow_task_delete: v })}
          />
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 mb-1">
            <LayoutDashboard className="w-5 h-5 text-cyan-500" />
            <h3 className="font-bold">العادات الشهرية: حدود وصلاحيات</h3>
          </div>
          <div>
            <span className="block text-sm font-bold">أقصى عدد عادات لكل مستخدم</span>
            <span className="block text-[11px] text-gray-500 dark:text-gray-400 mb-1">0 معناها بلا حد</span>
            <input
              type="number"
              min={0}
              max={500}
              className={fieldCls}
              value={policy.monthly.max_habits}
              onChange={(e) => set('monthly', { max_habits: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <Toggle
            label="السماح للمستخدم بحذف العادات"
            checked={policy.monthly.allow_habit_delete}
            onChange={(v) => set('monthly', { allow_habit_delete: v })}
          />
        </Card>
      </div>

      <div className="flex items-center gap-3">
        <Button type="button" disabled={!loaded || saving} onClick={save}>
          {saving ? 'جاري الحفظ...' : 'حفظ تحكم الأدمن'}
        </Button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-sm text-emerald-500 font-bold">
            <Check className="w-4 h-4" /> اتحفظ
          </span>
        )}
      </div>
    </div>
  )
    }
