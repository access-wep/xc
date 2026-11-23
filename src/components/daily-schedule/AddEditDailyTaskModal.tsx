'use client'

import React, { useState, useEffect } from 'react'
import { Modal, Button, Input, Textarea, Select } from '@/components/ui'
import {
  Sparkles,
  Clock,
  Calendar,
  Layers,
  Repeat,
  Bell,
  Link2,
  Check,
  CheckCircle2,
} from 'lucide-react'
import { TaskIconRenderer } from './TaskIconRenderer'
import type { Task, TaskPriority, Habit } from '@/types/database'

interface AddEditDailyTaskModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (taskData: Partial<Task>) => Promise<void>
  initialData?: Task | null
  existingHabits: Habit[]
}

const CATEGORIES = [
  'دراسة',
  'رياضة',
  'قراءة',
  'شخصي',
  'عمل',
  'تطوير ذات',
  'عبادات',
  'عام',
]

const AVAILABLE_ICONS = [
  'BookOpen',
  'Dumbbell',
  'Book',
  'Moon',
  'Briefcase',
  'FileText',
  'HelpCircle',
  'Sun',
  'Coffee',
  'Code',
  'Laptop',
  'Heart',
  'Droplets',
  'PenTool',
  'Music',
  'Compass',
  'Smile',
]

const DAYS_OF_WEEK = [
  { id: '6', name: 'السبت' },
  { id: '0', name: 'الأحد' },
  { id: '1', name: 'الإثنين' },
  { id: '2', name: 'الثلاثاء' },
  { id: '3', name: 'الأربعاء' },
  { id: '4', name: 'الخميس' },
  { id: '5', name: 'الجمعة' },
]

export function AddEditDailyTaskModal({
  isOpen,
  onClose,
  onSave,
  initialData,
  existingHabits,
}: AddEditDailyTaskModalProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [startTime, setStartTime] = useState('08:00')
  const [endTime, setEndTime] = useState('09:30')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [category, setCategory] = useState('دراسة')
  const [icon, setIcon] = useState('BookOpen')
  const [color, setColor] = useState('#22d3ee')

  // Recurrence
  const [recurrenceType, setRecurrenceType] = useState<
    'once' | 'daily' | 'specific_days' | 'weekly' | 'monthly' | 'custom'
  >('daily')
  const [recurrenceDays, setRecurrenceDays] = useState<string[]>([
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
  ])
  const [recurrenceActive, setRecurrenceActive] = useState(true)

  // Habit Linking
  const [linkedHabitId, setLinkedHabitId] = useState<string>('')

  // Reminders
  const [reminderEnabled, setReminderEnabled] = useState(false)
  const [reminderTimings, setReminderTimings] = useState<string[]>([
    '-15',
    '-5',
    '0',
  ])
  const [snoozeMinutes, setSnoozeMinutes] = useState(5)
  const [motivationalMessage, setMotivationalMessage] = useState(true)

  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title || '')
      setDescription(initialData.description || '')
      setStartTime(initialData.start_time?.substring(0, 5) || '08:00')
      setEndTime(initialData.end_time?.substring(0, 5) || '09:30')
      setPriority(initialData.priority || 'medium')
      setCategory(initialData.category || 'دراسة')
      setIcon(initialData.icon || 'BookOpen')
      setColor(initialData.color || '#22d3ee')
      setRecurrenceType(initialData.recurrence_type || 'once')
      setRecurrenceDays(initialData.recurrence_days_json || ['0', '1', '2', '3', '4', '5', '6'])
      setRecurrenceActive(initialData.recurrence_active !== false)
      setLinkedHabitId(initialData.linked_habit_id || '')

      if (initialData.reminder_settings) {
        setReminderEnabled(initialData.reminder_settings.enabled ?? false)
        setReminderTimings(initialData.reminder_settings.timings || ['-15', '-5', '0'])
        setSnoozeMinutes(initialData.reminder_settings.snooze_minutes || 5)
        setMotivationalMessage(initialData.reminder_settings.motivational_message ?? true)
      } else {
        setReminderEnabled(false)
      }
    } else {
      setTitle('')
      setDescription('')
      setStartTime('08:00')
      setEndTime('09:30')
      setPriority('medium')
      setCategory('دراسة')
      setIcon('BookOpen')
      setColor('#22d3ee')
      setRecurrenceType('daily')
      setRecurrenceDays(['0', '1', '2', '3', '4', '5', '6'])
      setRecurrenceActive(true)
      setLinkedHabitId('')
      setReminderEnabled(false)
      setReminderTimings(['-15', '-5', '0'])
      setSnoozeMinutes(5)
      setMotivationalMessage(true)
    }
  }, [initialData, isOpen])

  const toggleDay = (dayId: string) => {
    setRecurrenceDays((prev) =>
      prev.includes(dayId) ? prev.filter((d) => d !== dayId) : [...prev, dayId]
    )
  }

  const toggleTiming = (val: string) => {
    setReminderTimings((prev) =>
      prev.includes(val) ? prev.filter((t) => t !== val) : [...prev, val]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return

    setIsSubmitting(true)
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || null,
        start_time: startTime || null,
        end_time: endTime || null,
        priority,
        category,
        icon,
        color,
        recurrence_type: recurrenceType,
        recurrence_days_json: recurrenceDays,
        is_recurring: recurrenceType !== 'once',
        recurrence_active: recurrenceActive,
        linked_habit_id: linkedHabitId || null,
        reminder_settings: {
          enabled: reminderEnabled,
          timings: reminderTimings,
          sound_enabled: true,
          snooze_minutes: Number(snoozeMinutes),
          motivational_message: motivationalMessage,
        },
      })
      onClose()
    } catch (err) {
      console.error('Failed to save task:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'تعديل المهمة اليومية' : 'إضافة مهمة جديدة للجدول اليومي'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 font-cairo text-right">
        {/* Title & Category */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-bold text-gray-300">اسم المهمة *</label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: مراجعة محاضرة القانون المدني"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-300">الفئة</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-white text-xs font-bold cursor-pointer"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Times & Priority */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-300">وقت البداية</label>
            <Input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-300">وقت النهاية</label>
            <Input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-300">الأولوية</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-white text-xs font-bold cursor-pointer"
            >
              <option value="high">عالية (أولوية قصوى)</option>
              <option value="medium">متوسطة</option>
              <option value="low">منخفضة</option>
            </select>
          </div>
        </div>

        {/* Icon & Color Selector */}
        <div className="space-y-2 p-3 rounded-2xl bg-slate-900/60 border border-white/10">
          <label className="text-xs font-bold text-gray-300 block">
            أيقونة المهمة ولونها المميز:
          </label>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {AVAILABLE_ICONS.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => setIcon(ic)}
                className={`p-2 rounded-xl border transition-all flex-shrink-0 ${
                  icon === ic
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-300 scale-110 shadow-[0_0_12px_rgba(34,211,238,0.3)]'
                    : 'border-white/10 bg-slate-900/80 text-gray-400 hover:text-white'
                }`}
              >
                <TaskIconRenderer iconName={ic} className="w-4 h-4" />
              </button>
            ))}
          </div>
        </div>

        {/* Recurrence System (نظام التكرار والدورات) */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-blue-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat className="w-4 h-4 text-cyan-400" />
              <span className="text-xs font-bold text-white">نظام التكرار والدورات</span>
            </div>

            <select
              value={recurrenceType}
              onChange={(e) => setRecurrenceType(e.target.value as any)}
              className="px-2.5 py-1 rounded-xl bg-slate-900 border border-white/10 text-cyan-300 text-xs font-bold cursor-pointer"
            >
              <option value="once">مرة واحدة (غير مكررة)</option>
              <option value="daily">يومي (كل الأيام)</option>
              <option value="specific_days">أيام محددة من الأسبوع</option>
              <option value="weekly">أسبوعي</option>
              <option value="monthly">شهري</option>
            </select>
          </div>

          {recurrenceType === 'specific_days' && (
            <div className="pt-2 border-t border-white/5 space-y-1.5">
              <span className="text-[11px] text-gray-400 block">حدد أيام التكرار:</span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {DAYS_OF_WEEK.map((day) => (
                  <button
                    key={day.id}
                    type="button"
                    onClick={() => toggleDay(day.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      recurrenceDays.includes(day.id)
                        ? 'bg-cyan-500 text-slate-950 shadow-[0_0_10px_rgba(34,211,238,0.4)]'
                        : 'bg-slate-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {day.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {recurrenceType !== 'once' && (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-gray-400">حالة التكرار المستقبلية:</span>
              <label className="flex items-center gap-2 text-xs font-bold text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={recurrenceActive}
                  onChange={(e) => setRecurrenceActive(e.target.checked)}
                  className="accent-cyan-400"
                />
                <span>{recurrenceActive ? 'التكرار نشط' : 'التكرار متوقف مؤقتاً'}</span>
              </label>
            </div>
          )}
        </div>

        {/* Link with Monthly Habits (الربط مع متابعة العادات الشهرية) */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-purple-500/30 space-y-2">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-bold text-white">الربط مع متابعة العادات الشهرية</span>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-gray-400 block">
              اختر عادة لربطها بهذه المهمة (اختياري):
            </label>
            <select
              value={linkedHabitId}
              onChange={(e) => setLinkedHabitId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs font-bold text-white"
            >
              <option value="">-- بدون ربط (مهمة مستقلة) --</option>
              {existingHabits.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.category || 'عام'})
                </option>
              ))}
            </select>
          </div>

          {linkedHabitId && (
            <p className="text-[10px] text-purple-300 leading-relaxed bg-purple-950/30 p-2 rounded-lg border border-purple-400/20">
              💡 عند إنجاز هذه المهمة في الجدول اليومي، سيتم تسجيل إنجاز تلقائي للعادة المرتبطة بها في قسم متابعة العادات الشهرية دون احتساب مزدوج.
            </p>
          )}
        </div>

        {/* Reminders & Notifications (نظام التنبيهات والتذكيرات) */}
        <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-emerald-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-white">التنبيهات والتذكيرات الذكية</span>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-400"
              />
              <span>تفعيل التنبيه للمهمة</span>
            </label>
          </div>

          {reminderEnabled && (
            <div className="space-y-2 pt-2 border-t border-white/5">
              <span className="text-[11px] text-gray-400 block">مواعيد إرسال التنبيه:</span>
              <div className="flex items-center gap-2 flex-wrap text-xs">
                {[
                  { id: '-30', label: 'قبل بـ 30 دقيقة' },
                  { id: '-15', label: 'قبل بـ 15 دقيقة' },
                  { id: '-5', label: 'قبل بـ 5 دقائق' },
                  { id: '0', label: 'عند بداية المهمة' },
                  { id: 'end', label: 'عند انتهاء الوقت' },
                ].map((tim) => (
                  <button
                    key={tim.id}
                    type="button"
                    onClick={() => toggleTiming(tim.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      reminderTimings.includes(tim.id)
                        ? 'bg-emerald-500 text-slate-950 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                        : 'bg-slate-800 text-gray-400 hover:text-white'
                    }`}
                  >
                    {tim.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-gray-400">مدة التأجيل (Snooze):</span>
                <select
                  value={snoozeMinutes}
                  onChange={(e) => setSnoozeMinutes(Number(e.target.value))}
                  className="px-2 py-1 rounded-lg bg-slate-900 border border-white/10 text-xs text-white"
                >
                  <option value={5}>5 دقائق</option>
                  <option value={10}>10 دقائق</option>
                  <option value={15}>15 دقيقة</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={motivationalMessage}
                  onChange={(e) => setMotivationalMessage(e.target.checked)}
                  className="accent-emerald-400"
                />
                <span>إرفاق جملة تحفيزية لطيفة مع التنبيه</span>
              </label>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-300">ملاحظات أو وصف إضافي</label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="اكتب أي تعليمات أو أفكار لتنفيذ المهمة..."
          />
        </div>

        {/* Submit Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            إلغاء
          </Button>

          <Button
            type="submit"
            variant="primary"
            disabled={isSubmitting}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            {isSubmitting ? 'جاري الحفظ...' : initialData ? 'حفظ التعديلات' : 'إضافة المهمة للجدول'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
