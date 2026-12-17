'use client'

import React, { useState } from 'react'
import { Modal, Button, Input } from '@/components/ui'
import { createClient } from '@/lib/supabase/client'
import { ShieldCheck, Sliders, Save, Check, Layers, Bell, Repeat, Link2 } from 'lucide-react'
import type { DailyScheduleAdminConfig } from '@/types/database'
import { useSiteBrand } from '@/contexts/SiteBrandContext'

interface AdminDailyScheduleModalProps {
  isOpen: boolean
  onClose: () => void
  currentConfig: DailyScheduleAdminConfig
  onConfigSaved: (newConfig: DailyScheduleAdminConfig) => void
}

export function AdminDailyScheduleModal({
  isOpen,
  onClose,
  currentConfig,
  onConfigSaved,
}: AdminDailyScheduleModalProps) {
  const brand = useSiteBrand()
  const supabase = createClient()

  const [allowCustomRecurrence, setAllowCustomRecurrence] = useState(
    currentConfig.allow_custom_recurrence !== false
  )
  const [allowTaskRollover, setAllowTaskRollover] = useState(
    currentConfig.allow_task_rollover !== false
  )
  const [allowHabitLinking, setAllowHabitLinking] = useState(
    currentConfig.allow_habit_linking !== false
  )
  const [allowAudioReminders, setAllowAudioReminders] = useState(
    currentConfig.allow_audio_reminders !== false
  )
  const [allowBrowserNotifications, setAllowBrowserNotifications] = useState(
    currentConfig.allow_browser_notifications !== false
  )
  const [maxDailyTasks, setMaxDailyTasks] = useState(currentConfig.max_daily_tasks || 50)

  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)

    const updatedConfig: DailyScheduleAdminConfig = {
      allow_custom_recurrence: allowCustomRecurrence,
      allow_task_rollover: allowTaskRollover,
      allow_habit_linking: allowHabitLinking,
      allow_audio_reminders: allowAudioReminders,
      allow_browser_notifications: allowBrowserNotifications,
      max_daily_tasks: Number(maxDailyTasks),
      default_reminder_timings: currentConfig.default_reminder_timings || ['-15', '-5', '0'],
      motivational_quotes: currentConfig.motivational_quotes || [],
    }

    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          key: 'daily_schedule_config',
          value: updatedConfig as any,
          description:
            'التحكم الكامل للأدمن في قسم الجدول اليومي (التكرار، الترحيل، التنبيهات، والربط مع العادات)',
        },
        { onConflict: 'key' }
      )

      if (error) throw error

      setSaveSuccess(true)
      onConfigSaved(updatedConfig)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose()
      }, 700)
    } catch (err) {
      console.error('Failed to save daily schedule admin config:', err)
      alert('حدث خطأ أثناء حفظ إعدادات الأدمن.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="لوحة تحكم الأدمن: إعدادات الجدول اليومي" size="lg">
      <form onSubmit={handleSave} className="space-y-4 font-cairo text-right">
        <p className="text-xs text-gray-400">
          يمكنك كأدمن إدارة المميزات والحدود المسموح بها لجميع مستخدمي منصة {brand.ar} في الجدول اليومي:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Allow Custom Recurrence */}
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Repeat className="w-4 h-4 text-cyan-400" />
              <div>
                <span className="text-xs font-bold text-white block">نظام التكرار المخصص</span>
                <span className="text-[10px] text-gray-400">السماح بتكرار المهام أسبوعياً وشهرياً</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={allowCustomRecurrence}
              onChange={(e) => setAllowCustomRecurrence(e.target.checked)}
              className="w-4 h-4 accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Allow Task Rollover */}
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-xs font-bold text-white block">ترحيل المهام غير المكتملة</span>
                <span className="text-[10px] text-gray-400">نقل المهام المتبقية للأسبوع الجديد</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={allowTaskRollover}
              onChange={(e) => setAllowTaskRollover(e.target.checked)}
              className="w-4 h-4 accent-emerald-400 cursor-pointer"
            />
          </div>

          {/* Allow Habit Linking */}
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Link2 className="w-4 h-4 text-purple-400" />
              <div>
                <span className="text-xs font-bold text-white block">الربط مع العادات الشهرية</span>
                <span className="text-[10px] text-gray-400">تسجيل تلقائي لإنجاز العادات عند إكمال المهمة</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={allowHabitLinking}
              onChange={(e) => setAllowHabitLinking(e.target.checked)}
              className="w-4 h-4 accent-purple-400 cursor-pointer"
            />
          </div>

          {/* Allow Browser Notifications */}
          <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-xs font-bold text-white block">التنبيهات وإشعارات المتصفح</span>
                <span className="text-[10px] text-gray-400">تفعيل نظام التذكيرات الفورية</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={allowBrowserNotifications}
              onChange={(e) => setAllowBrowserNotifications(e.target.checked)}
              className="w-4 h-4 accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Max Daily Tasks */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-white block">الحد الأقصى للمهام اليومية للمستخدم:</span>
            <span className="text-[10px] text-gray-400">الحد الأقصى لعدد المهام المسجلة في اليوم الواحد</span>
          </div>
          <div className="w-24">
            <Input
              type="number"
              min={5}
              max={200}
              value={maxDailyTasks}
              onChange={(e) => setMaxDailyTasks(Number(e.target.value))}
              className="font-mono text-center text-xs"
            />
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            إلغاء
          </Button>

          <Button
            type="submit"
            variant="primary"
            disabled={isSaving}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 shadow-[0_0_15px_rgba(34,211,238,0.3)] flex items-center gap-2"
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>تم الحفظ في قاعدة البيانات!</span>
              </>
            ) : isSaving ? (
              <span>جاري الحفظ...</span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات (Supabase)</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
