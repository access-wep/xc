'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, Button } from '@/components/ui'
import { CalendarClock, LayoutDashboard } from 'lucide-react'
import { AdminDailyScheduleModal } from '@/components/daily-schedule/AdminDailyScheduleModal'
import { AdminHubSettingsModal } from '@/components/habits/AdminHubSettingsModal'
import { AdminPolicyControls } from '@/components/admin/AdminPolicyControls'
import { DEFAULT_ADMIN_CONFIG, DEFAULT_HUB_ADMIN_CONFIG } from '@/lib/adminDefaults'
import type { DailyScheduleAdminConfig, MonthlyHabitsHubAdminConfig } from '@/types/database'

export default function AdminUserPagesControl() {
  const supabase = createClient()
  const [loaded, setLoaded] = useState(false)
  const [dailyConfig, setDailyConfig] = useState<DailyScheduleAdminConfig>(DEFAULT_ADMIN_CONFIG)
  const [hubConfig, setHubConfig] = useState<MonthlyHabitsHubAdminConfig>(DEFAULT_HUB_ADMIN_CONFIG)
  const [dailyOpen, setDailyOpen] = useState(false)
  const [hubOpen, setHubOpen] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        const { data: d } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'daily_schedule_config')
          .maybeSingle()
        if (d?.value) setDailyConfig((prev) => ({ ...prev, ...(d.value as any) }))

        const { data: h } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'monthly_habits_hub')
          .maybeSingle()
        if (h?.value) {
          const val = h.value as any
          setHubConfig((prev) => ({
            hero_banner: { ...prev.hero_banner, ...(val.hero_banner || {}) },
            daily_commitment: { ...prev.daily_commitment, ...(val.daily_commitment || {}) },
            monthly_commitment: { ...prev.monthly_commitment, ...(val.monthly_commitment || {}) },
            features: { ...prev.features, ...(val.features || {}) },
          }))
        }
      } catch {}
      setLoaded(true)
    }
    load()
  }, [])

  return (
    <div className="space-y-6 text-right font-cairo">
      <div>
        <h1 className="text-xl font-black text-gray-900 dark:text-white">تحكم صفحات المستخدم</h1>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          كل ما يتحكم فيه الأدمن في الجدول اليومي والعادات الشهرية لجميع المستخدمين.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-5 h-5 text-cyan-500" />
            <h2 className="font-bold">الجدول اليومي</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            التكرار، ترحيل المهام، الربط بالعادات، التنبيهات، والحد الأقصى للمهام.
          </p>
          <Button type="button" disabled={!loaded} onClick={() => setDailyOpen(true)}>
            فتح التحكم
          </Button>
        </Card>

        <Card className="p-5 space-y-3">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-cyan-500" />
            <h2 className="font-bold">العادات الشهرية</h2>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            صورة البانر، النصوص، البطاقات، والمميزات المتاحة.
          </p>
          <Button type="button" disabled={!loaded} onClick={() => setHubOpen(true)}>
            فتح التحكم
          </Button>
        </Card>
      </div>

      <AdminPolicyControls />

      {loaded && (
        <>
          <AdminDailyScheduleModal
            isOpen={dailyOpen}
            onClose={() => setDailyOpen(false)}
            currentConfig={dailyConfig}
            onConfigSaved={(c) => setDailyConfig(c)}
          />
          <AdminHubSettingsModal
            isOpen={hubOpen}
            onClose={() => setHubOpen(false)}
            currentConfig={hubConfig}
            onConfigSaved={(c) => setHubConfig(c)}
          />
        </>
      )}
    </div>
  )
}
