'use client'

import React, { useState, useEffect } from 'react'
import { Modal, Button, Input } from '@/components/ui'
import { Settings, Bell, Volume2, Moon, Clock, Save, Check } from 'lucide-react'
import { reminderEngine } from '@/lib/reminderEngine'
import type { DailyScheduleSettings } from '@/types/database'

interface DailyScheduleSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  settings: Partial<DailyScheduleSettings>
  onSaveSettings: (newSettings: Partial<DailyScheduleSettings>) => Promise<void>
}

export function DailyScheduleSettingsModal({
  isOpen,
  onClose,
  settings,
  onSaveSettings,
}: DailyScheduleSettingsModalProps) {
  const [preferredView, setPreferredView] = useState<'today' | 'week'>('today')
  const [notificationsEnabled, setNotificationsEnabled] = useState(true)
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [soundVolume, setSoundVolume] = useState(0.5)
  const [quietHoursStart, setQuietHoursStart] = useState('23:00')
  const [quietHoursEnd, setQuietHoursEnd] = useState('07:00')
  const [autoRollover, setAutoRollover] = useState(true)

  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)

  useEffect(() => {
    if (settings) {
      setPreferredView(settings.preferred_view || 'today')
      setNotificationsEnabled(settings.notifications_enabled !== false)
      setSoundEnabled(settings.sound_enabled !== false)
      setSoundVolume(settings.sound_volume ?? 0.5)
      setQuietHoursStart(settings.quiet_hours_start?.substring(0, 5) || '23:00')
      setQuietHoursEnd(settings.quiet_hours_end?.substring(0, 5) || '07:00')
      setAutoRollover(settings.auto_rollover !== false)
    }
  }, [settings, isOpen])

  const handleRequestBrowserPerm = async () => {
    const granted = await reminderEngine.requestPermission()
    if (granted) {
      alert('تم تفعيل إشعارات المتصفح بنجاح! ستصلك تنبيهات المهام بمواعيدها.')
    } else {
      alert('لم يتم منح الإذن، يرجى تفعيل الإشعارات من إعدادات المتصفح.')
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    try {
      await onSaveSettings({
        preferred_view: preferredView,
        notifications_enabled: notificationsEnabled,
        sound_enabled: soundEnabled,
        sound_volume: Number(soundVolume),
        quiet_hours_start: quietHoursStart,
        quiet_hours_end: quietHoursEnd,
        auto_rollover: autoRollover,
      })
      setSaveSuccess(true)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose()
      }, 700)
    } catch (err) {
      console.error('Failed to save daily schedule settings:', err)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="إعدادات وتفضيلات الجدول اليومي" size="md">
      <form onSubmit={handleSubmit} className="space-y-4 font-cairo text-right">
        {/* Preferred View */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-white/10 space-y-2">
          <label className="text-xs font-bold text-gray-300 block">العرض الافتراضي للجدول:</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPreferredView('today')}
              className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                preferredView === 'today'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                  : 'border-white/10 text-gray-400 hover:text-white'
              }`}
            >
              عرض اليوم التفصيلي
            </button>
            <button
              type="button"
              onClick={() => setPreferredView('week')}
              className={`py-2 rounded-xl text-xs font-bold transition-all border ${
                preferredView === 'week'
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300'
                  : 'border-white/10 text-gray-400 hover:text-white'
              }`}
            >
              عرض الأسبوع الكامل
            </button>
          </div>
        </div>

        {/* Notifications & Sound */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">إشعارات وتنبيهات المهام</span>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="accent-emerald-400"
              />
              <span>تفعيل</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleRequestBrowserPerm}
            className="w-full py-1.5 px-3 rounded-lg bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 hover:bg-emerald-500/20 text-[11px] font-bold transition-all text-center"
          >
            🔔 طلب إذن إشعارات المتصفح الفورية (Push)
          </button>

          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-2">
              <Volume2 className="w-4 h-4 text-amber-400" />
              <span className="text-xs font-bold text-gray-300">نغمة الإنجاز والتنبيه</span>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-amber-300 cursor-pointer">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="accent-amber-400"
              />
              <span>تفعيل الصوت</span>
            </label>
          </div>
        </div>

        {/* Quiet Hours */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-purple-500/30 space-y-3">
          <div className="flex items-center gap-2">
            <Moon className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold text-white">ساعات عدم الإزعاج (Quiet Hours)</span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="space-y-1">
              <label className="text-gray-400">من الساعة:</label>
              <Input
                type="time"
                value={quietHoursStart}
                onChange={(e) => setQuietHoursStart(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
            <div className="space-y-1">
              <label className="text-gray-400">حتى الساعة:</label>
              <Input
                type="time"
                value={quietHoursEnd}
                onChange={(e) => setQuietHoursEnd(e.target.value)}
                className="font-mono text-xs"
              />
            </div>
          </div>
        </div>

        {/* Rollover Settings */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-cyan-500/30 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-white block">
              ترحيل المهام غير المكتملة تلقائياً
            </span>
            <span className="text-[11px] text-gray-400">
              نقل المهام المتبقية إلى الأسبوع الجديد مع الاحتفاظ بتاريخ الأسبوع السابق
            </span>
          </div>
          <input
            type="checkbox"
            checked={autoRollover}
            onChange={(e) => setAutoRollover(e.target.checked)}
            className="w-5 h-5 accent-cyan-400 cursor-pointer"
          />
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
                <span>تم الحفظ بنجاح!</span>
              </>
            ) : isSaving ? (
              <span>جاري الحفظ...</span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>حفظ التفضيلات</span>
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
