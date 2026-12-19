'use client'

import React, { useEffect, useState, useMemo, useCallback } from 'react'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { useAuth } from '@/contexts/AuthContext'
import { createClient } from '@/lib/supabase/client'
import { audioChime } from '@/lib/audioChime'
import { reminderEngine } from '@/lib/reminderEngine'
import { DailyScheduleDaysBar, DayProgress } from '@/components/daily-schedule/DailyScheduleDaysBar'
import { DailyScheduleTasksTable } from '@/components/daily-schedule/DailyScheduleTasksTable'
import { DailyScheduleAnalyticsPanel } from '@/components/daily-schedule/DailyScheduleAnalyticsPanel'
import { DailyScheduleWeeklyQuickBar } from '@/components/daily-schedule/DailyScheduleWeeklyQuickBar'
import { AddEditDailyTaskModal } from '@/components/daily-schedule/AddEditDailyTaskModal'
import { DailyScheduleSettingsModal } from '@/components/daily-schedule/DailyScheduleSettingsModal'
import { Modal, Button } from '@/components/ui'
import { useUserPagesPolicy } from '@/lib/userPagesPolicy'
import { PageAnnouncement, PagePausedView } from '@/components/PagePolicyNotices'
import {
  CalendarDays,
  Plus,
  Settings,
  AlertTriangle,
  Sparkles,
} from 'lucide-react'
import type {
  Task,
  Schedule,
  Habit,
  DailyScheduleSettings,
  DailyScheduleAdminConfig,
  TaskExecutionLog,
} from '@/types/database'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { PaywallLockedCard } from '@/components/dashboard/PaywallLockedCard'
import { useTr } from '@/contexts/LanguageContext'

const DEFAULT_ADMIN_CONFIG: DailyScheduleAdminConfig = {
  allow_custom_recurrence: true,
  allow_task_rollover: true,
  allow_habit_linking: true,
  allow_audio_reminders: true,
  allow_browser_notifications: true,
  max_daily_tasks: 50,
  default_reminder_timings: ['-15', '-5', '0'],
  motivational_quotes: [
    'يلا يا بطل، فاضل وقت قليل على مهمتك!',
    'الانضباط اليوم هو الحرية غداً',
    'حان وقت الإنجاز، أنت قدها!',
    'خطوة صغيرة اليوم تصنع فرقاً كبيراً غداً',
  ],
}

const DEFAULT_USER_SETTINGS: DailyScheduleSettings = {
  user_id: '',
  preferred_view: 'today',
  notifications_enabled: true,
  sound_enabled: true,
  sound_volume: 0.5,
  quiet_hours_start: '23:00',
  quiet_hours_end: '07:00',
  auto_rollover: true,
  default_timings: ['-15', '-5', '0'],
  created_at: new Date().toISOString(),
  updated_at: new Date().toISOString(),
}

// Arabic Day Names in Saturday -> Friday order
const ARABIC_DAYS_ORDER = [
  'السبت',
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
]

export default function TodaySchedulePage() {
  const tr = useTr()
  const { fmtDate } = useDateFormat()
  const { user, isAdmin } = useAuth()
  const policy = useUserPagesPolicy()
  const brand = useSiteBrand()
  const { hasPlan, isLoading: isPlanLoading } = usePlanFeatures()
  const supabase = createClient()

  // Active Date & Week State
  const [activeDate, setActiveDate] = useState<Date>(new Date())
  const [viewMode, setViewMode] = useState<'today' | 'week'>('today')

  // Data States
  const [tasks, setTasks] = useState<Task[]>([])
  const [allWeekTasks, setAllWeekTasks] = useState<Task[]>([])
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [activeScheduleId, setActiveScheduleId] = useState<string>('')
  const [userHabits, setUserHabits] = useState<Habit[]>([])
  const [executionLogs, setExecutionLogs] = useState<Record<string, TaskExecutionLog>>({})
  const [isLoading, setIsLoading] = useState(true)

  // Settings
  const [userSettings, setUserSettings] = useState<DailyScheduleSettings>(DEFAULT_USER_SETTINGS)
  const [adminConfig, setAdminConfig] = useState<DailyScheduleAdminConfig>(DEFAULT_ADMIN_CONFIG)

  // Modals
  const [isAddEditOpen, setIsAddEditOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Selected date string (YYYY-MM-DD)
  const activeDateStr = useMemo(() => {
    return activeDate.toISOString().split('T')[0]
  }, [activeDate])

  // Get Saturday of the active week (Arab week starts Saturday)
  const getSaturdayOfWeek = (d: Date) => {
    const date = new Date(d)
    const day = date.getDay() // 0 = Sunday, 6 = Saturday
    const diff = (day + 1) % 7 // Distance from Saturday
    date.setDate(date.getDate() - diff)
    date.setHours(0, 0, 0, 0)
    return date
  }

  // 7 Days of active week
  const weekDays = useMemo(() => {
    const saturday = getSaturdayOfWeek(activeDate)
    const list: Array<{ date: Date; dateStr: string; dayName: string; formattedDate: string }> = []

    for (let i = 0; i < 7; i++) {
      const d = new Date(saturday)
      d.setDate(saturday.getDate() + i)
      const dStr = d.toISOString().split('T')[0]
      const dayName = tr(ARABIC_DAYS_ORDER[i])
      const formattedDate = fmtDate(d, { day: 'numeric', month: 'long' })

      list.push({ date: d, dateStr: dStr, dayName, formattedDate })
    }
    return list
  }, [activeDate])

  // The day strip shows the whole month of the active date, with the month
  // before and after attached so scrolling continues into the next month.
  const stripDays = useMemo(() => {
    const list: Array<{ date: Date; dateStr: string; dayName: string; formattedDate: string }> = []
    const monthStart = new Date(activeDate.getFullYear(), activeDate.getMonth(), 1)
    const first = new Date(monthStart.getFullYear(), monthStart.getMonth() - 1, 1)
    const last = new Date(monthStart.getFullYear(), monthStart.getMonth() + 2, 0)

    for (let d = new Date(first); d <= last; d.setDate(d.getDate() + 1)) {
      const day = new Date(d)
      const dateStr = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`
      list.push({
        date: day,
        dateStr,
        dayName: tr(ARABIC_DAYS_ORDER[(day.getDay() + 1) % 7]),
        formattedDate: fmtDate(day, { day: 'numeric', month: 'long' }),
      })
    }
    return list
  }, [activeDate])

  // =========================================================================
  // 1. DATA HYDRATION (Schedules, Tasks, Habits, Logs, Settings)
  // =========================================================================
  const loadDailyScheduleData = useCallback(async () => {
    if (!user) return
    setIsLoading(true)

    try {
      // 1. Load user schedules
      let { data: userSchedules } = await supabase
        .from('schedules')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (!userSchedules || userSchedules.length === 0) {
        // Create default master daily schedule if none exists
        const { data: newSchedule } = await supabase
          .from('schedules')
          .insert({
            user_id: user.id,
            name: tr('جدولي اليومي العام'),
            type: 'daily',
            start_date: activeDateStr,
            end_date: activeDateStr,
            is_active: true,
          })
          .select()
          .single()

        if (newSchedule) {
          userSchedules = [newSchedule]
        }
      }

      setSchedules(userSchedules || [])
      const schedId = userSchedules?.[0]?.id || ''
      setActiveScheduleId(schedId)

      // 2. Load user habits for optional linking
      const { data: habitsData } = await supabase
        .from('habits')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      setUserHabits(habitsData || [])

      // 3. Load user settings & admin config
      try {
        const { data: uSettings } = await supabase
          .from('daily_schedule_settings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()

        if (uSettings) {
          setUserSettings(uSettings)
          if (uSettings.preferred_view) {
            setViewMode(uSettings.preferred_view)
          }
        }

        const { data: admSetting } = await supabase
          .from('site_settings')
          .select('value')
          .eq('key', 'daily_schedule_config')
          .maybeSingle()

        if (admSetting?.value) {
          setAdminConfig((prev) => ({ ...prev, ...(admSetting.value as any) }))
        }
      } catch {}

      // 4. Ensure schedule_day exists for all 7 days of the active week
      const weekDateStrings = weekDays.map((w) => w.dateStr)
      const stripDateStrings = stripDays.map((w) => w.dateStr)

      let { data: existingDays } = await supabase
        .from('schedule_days')
        .select('id, date, schedule_id')
        .eq('schedule_id', schedId)
        .in('date', stripDateStrings)

      const existingDateMap = new Map((existingDays || []).map((d) => [d.date, d.id]))
      const missingDays = weekDays.filter((w) => !existingDateMap.has(w.dateStr))

      if (missingDays.length > 0 && schedId) {
        const daysToInsert = missingDays.map((m, idx) => ({
          schedule_id: schedId,
          date: m.dateStr,
          day_name: m.dayName,
          is_completed: false,
          sort_order: idx + 1,
        }))

        const { data: newlyCreatedDays } = await supabase
          .from('schedule_days')
          .insert(daysToInsert)
          .select('id, date')

        ;(newlyCreatedDays || []).forEach((nd) => {
          existingDateMap.set(nd.date, nd.id)
        })
      }

      // 5. Fetch all tasks for the week
      const allDayIds = Array.from(existingDateMap.values())
      let weekTasksList: Task[] = []

      if (allDayIds.length > 0) {
        const { data: fetchedTasks } = await supabase
          .from('tasks')
          .select('*')
          .in('schedule_day_id', allDayIds)
          .order('sort_order', { ascending: true })

        weekTasksList = fetchedTasks || []
      }

      // 6. Fetch task execution logs for the week
      const { data: logsData } = await supabase
        .from('task_execution_logs')
        .select('*')
        .eq('user_id', user.id)
        .in('execution_date', stripDateStrings)

      const logsMap: Record<string, TaskExecutionLog> = {}
      ;(logsData || []).forEach((l) => {
        logsMap[`${l.task_id}_${l.execution_date}`] = l
      })
      setExecutionLogs(logsMap)

      // Apply task completion state for the active date
      const activeDayId = existingDateMap.get(activeDateStr)
      const activeDayTasks = weekTasksList.filter((t) => t.schedule_day_id === activeDayId)

      setTasks(activeDayTasks)
      setAllWeekTasks(weekTasksList)
    } catch (err) {
      console.error('Error hydrating daily schedule:', err)
    } finally {
      setIsLoading(false)
    }
  }, [user, activeDateStr, weekDays, stripDays])

  useEffect(() => {
    loadDailyScheduleData()
  }, [loadDailyScheduleData])

  // =========================================================================
  // 2. STATS & PROGRESS COMPUTATIONS
  // =========================================================================
  // Days progress list for the continuous day strip
  const daysProgressList: DayProgress[] = useMemo(() => {
    return stripDays.map((w) => {
      // Find tasks assigned to this date
      const dayTasks = allWeekTasks.filter((t) => {
        const logKey = `${t.id}_${w.dateStr}`
        return t.execution_cycle_date === w.dateStr || (!t.execution_cycle_date && t.created_at.startsWith(w.dateStr))
      })

      // Count tasks & completions
      const activeTasks = allWeekTasks.filter((t) => {
        // If task is daily or recurring for this day of week
        if (t.recurrence_type === 'daily') return true
        if (t.recurrence_type === 'specific_days' && t.recurrence_days_json) {
          const dayIndex = String(w.date.getDay())
          return t.recurrence_days_json.includes(dayIndex)
        }
        return t.schedule_day_id && dayTasks.some((dt) => dt.id === t.id)
      })

      const total = activeTasks.length > 0 ? activeTasks.length : dayTasks.length
      let completed = 0

      activeTasks.forEach((t) => {
        const log = executionLogs[`${t.id}_${w.dateStr}`]
        if (log?.status === 'completed' || t.is_completed) {
          completed++
        }
      })

      const rate = total > 0 ? Math.round((completed / total) * 100) : 0

      return {
        date: w.dateStr,
        dayName: w.dayName,
        formattedDate: w.formattedDate,
        totalTasks: total,
        completedTasks: completed,
        rate,
      }
    })
  }, [stripDays, allWeekTasks, executionLogs])

  // Active day stats
  const activeDayProgress = useMemo(() => {
    return (
      daysProgressList.find((d) => d.date === activeDateStr) || {
        date: activeDateStr,
        dayName: '',
        formattedDate: '',
        totalTasks: tasks.length,
        completedTasks: tasks.filter((t) => t.is_completed).length,
        rate: tasks.length > 0 ? Math.round((tasks.filter((t) => t.is_completed).length / tasks.length) * 100) : 0,
      }
    )
  }, [daysProgressList, activeDateStr, tasks])

  // Time calculations
  const timeMetrics = useMemo(() => {
    let spentMinutes = 0
    let remainingMinutes = 0
    let hasHighPriority = false

    tasks.forEach((t) => {
      const dur = t.duration_minutes || 60
      if (t.is_completed) {
        spentMinutes += dur
      } else {
        remainingMinutes += dur
      }
      if (t.priority === 'high' || t.priority === 'urgent') {
        hasHighPriority = true
      }
    })

    const formatM = (mins: number) => {
      const h = Math.floor(mins / 60)
      const m = mins % 60
      if (h > 0 && m > 0) return `${h} ${tr('س')} ${m} ${tr('د')}`
      if (h > 0) return `${h} ${tr('س')}`
      return `${m} ${tr('د')}`
    }

    return {
      spentFormatted: spentMinutes > 0 ? formatM(spentMinutes) : `0 ${tr('د')}`,
      remainingFormatted: remainingMinutes > 0 ? formatM(remainingMinutes) : `0 ${tr('د')}`,
      highestPriorityLabel: hasHighPriority ? tr('عالية') : tr('متوسطة'),
    }
  }, [tasks, tr])

  // Weekly aggregate metrics
  const weeklyMetrics = useMemo(() => {
    let totalCompleted = 0
    let totalRemaining = 0
    let totalHours = 0

    daysProgressList.forEach((d) => {
      totalCompleted += d.completedTasks
      totalRemaining += Math.max(0, d.totalTasks - d.completedTasks)
      totalHours += d.totalTasks
    })

    return {
      completed: totalCompleted,
      remaining: totalRemaining,
      hours: Math.max(1, totalHours),
    }
  }, [daysProgressList])

  // =========================================================================
  // 3. TASK ACTIONS (Toggle, Save, Delete, Habit Integration, Audio Chime)
  // =========================================================================
  const handleToggleTask = async (task: Task) => {
    if (!user) return

    const nextCompleted = !task.is_completed
    const nextStatus = nextCompleted ? 'completed' : 'not_started'

    // Optimistic UI Update
    setTasks((prev) =>
      prev.map((t) =>
        t.id === task.id ? { ...t, is_completed: nextCompleted, status: nextStatus as any } : t
      )
    )

    // Audio chime feedback
    if (nextCompleted && userSettings.sound_enabled && adminConfig.allow_audio_reminders !== false) {
      audioChime.playHabitComplete(userSettings.sound_volume || 0.4)
    }

    try {
      // 1. Update task record
      await supabase
        .from('tasks')
        .update({
          is_completed: nextCompleted,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('id', task.id)

      // 2. Record in task_execution_logs
      if (nextCompleted) {
        await supabase.from('task_execution_logs').upsert(
          {
            task_id: task.id,
            user_id: user.id,
            execution_date: activeDateStr,
            completed_at: new Date().toISOString(),
            status: 'completed',
          },
          { onConflict: 'task_id,execution_date' }
        )
      } else {
        await supabase
          .from('task_execution_logs')
          .delete()
          .eq('task_id', task.id)
          .eq('execution_date', activeDateStr)
      }

      // 3. Integration with Monthly Habits (if linked)
      if (task.linked_habit_id && adminConfig.allow_habit_linking !== false) {
        if (nextCompleted) {
          await supabase.from('habit_logs').upsert(
            {
              habit_id: task.linked_habit_id,
              user_id: user.id,
              date: activeDateStr,
              is_completed: true,
            },
            { onConflict: 'habit_id,date' }
          )
        } else {
          await supabase
            .from('habit_logs')
            .delete()
            .eq('habit_id', task.linked_habit_id)
            .eq('date', activeDateStr)
            .eq('user_id', user.id)
        }
      }
    } catch (err) {
      console.error('Failed to toggle task completion:', err)
      loadDailyScheduleData()
    }
  }

  // Create or Update Task
  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (!user || !activeScheduleId) return

    try {
      if (editingTask) {
        // Update existing task
        await supabase
          .from('tasks')
          .update({
            ...taskData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingTask.id)
      } else {
        // Find or create schedule_day for the active date
        let { data: day } = await supabase
          .from('schedule_days')
          .select('id')
          .eq('schedule_id', activeScheduleId)
          .eq('date', activeDateStr)
          .maybeSingle()

        if (!day) {
          const dayName = new Intl.DateTimeFormat('ar-SA', { weekday: 'long' }).format(activeDate)
          const { data: newDay } = await supabase
            .from('schedule_days')
            .insert({
              schedule_id: activeScheduleId,
              date: activeDateStr,
              day_name: dayName,
              sort_order: 1,
            })
            .select('id')
            .single()

          day = newDay
        }

        if (day) {
          await supabase.from('tasks').insert({
            ...taskData,
            schedule_day_id: day.id,
            schedule_id: activeScheduleId,
            user_id: user.id,
            is_completed: false,
            status: 'not_started',
            sort_order: tasks.length + 1,
            execution_cycle_date: activeDateStr,
          })
        }
      }

      await loadDailyScheduleData()
      setIsAddEditOpen(false)
      setEditingTask(null)
    } catch (err) {
      console.error('Failed to save task:', err)
    }
  }

  // Delete Task
  const handleDeleteTask = async () => {
    if (!taskToDelete) return
    setIsDeleting(true)

    try {
      await supabase.from('tasks').delete().eq('id', taskToDelete.id)
      setTaskToDelete(null)
      await loadDailyScheduleData()
    } catch (err) {
      console.error('Failed to delete task:', err)
    } finally {
      setIsDeleting(false)
    }
  }

  // Save User Settings
  const handleSaveUserSettings = async (newSettings: Partial<DailyScheduleSettings>) => {
    if (!user) return

    try {
      const updated = {
        ...userSettings,
        ...newSettings,
        user_id: user.id,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from('daily_schedule_settings').upsert(updated)
      if (error) throw error

      setUserSettings(updated)
      if (updated.preferred_view) {
        setViewMode(updated.preferred_view)
      }
    } catch (err) {
      console.error('Failed to save daily schedule settings:', err)
    }
  }

  if (isPlanLoading) {
    return (
      <div className="py-20 text-center text-slate-400">
        <div className="w-10 h-10 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs font-medium">{tr('جاري التحميل...')}</p>
      </div>
    )
  }

  if (!hasPlan) {
    return (
      <PaywallLockedCard
        badge="plan"
        title={tr('الجدول اليومي ومتابعة المهام')}
        description={tr('لازم تشترك الأول: الجدول اليومي والمهام والعادات الشهرية متاحة لمشتركي {brand}، بدءًا من الباقة الأساسية.').replace('{brand}', brand.ar)}
        features={[
          tr('الجدول اليومي الكامل والمهام'),
          tr('متابعة العادات الشهرية'),
          tr('إحصائيات الأداء ومعدل الاستمرارية'),
        ]}
      />
    )
  }

  if (policy.pause.daily_paused && !isAdmin) {
    return <PagePausedView message={policy.pause.message} />
  }

  return (
    <div className="space-y-6 font-cairo text-right animate-in fade-in duration-300 pb-20 max-w-7xl mx-auto">
      {/* ========================================================================= */}
      <PageAnnouncement policy={policy} page="daily" />

      {/* 1. TOP BAR: BREADCRUMB, TITLE, ACTION BUTTONS                             */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Title & Subtitle */}
        <div>
          <div className="text-[11px] text-gray-400 font-medium mb-1">
            <span>{tr('الرئيسية')}</span> / <span className="text-cyan-400 font-bold">{tr('الجدول اليومي')}</span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-cyan-500/20 to-teal-500/10 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]">
              <CalendarDays className="w-5 h-5 text-cyan-300" />
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl font-black text-white">{tr('الجدول اليومي')}</h1>
              <p className="text-xs text-gray-400 font-medium">{tr('خطتك اليومية .. تصنع مستقبلك')}</p>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto flex-wrap">
          {/* User Settings Button */}
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900/80 border border-white/10 hover:border-cyan-500/30 text-gray-300 hover:text-white text-xs font-bold transition-all shadow-sm"
          >
            <Settings className="w-4 h-4 text-gray-400" />
            <span>{tr('إعدادات المستخدم')}</span>
          </button>

          {/* Add New Task Button (Cyan Glowing Pill) */}
          <button
            type="button"
            onClick={() => {
              setEditingTask(null)
              setIsAddEditOpen(true)
            }}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-teal-500 text-slate-950 font-black text-xs shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:brightness-110 active:scale-95 transition-all"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>{tr('إضافة مهمة جديدة')}</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. 7-DAYS ROW WITH CIRCULAR COMPLETION GAUGES                             */}
      {/* ========================================================================= */}
      <DailyScheduleDaysBar
        days={daysProgressList}
        selectedDate={activeDateStr}
        onSelectDate={(dStr) => setActiveDate(new Date(dStr))}
      />

      {/* ========================================================================= */}
      {/* 3. MAIN SECTION: TASKS TABLE (70%) + SIDE ANALYTICS (30%)                 */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Tasks Table (Right in RTL - 8 Cols) */}
        <div className="lg:col-span-8 w-full">
          <DailyScheduleTasksTable
            tasks={tasks}
            currentDateFormatted={`${activeDayProgress.dayName} ${activeDayProgress.formattedDate}`}
            completedCount={activeDayProgress.completedTasks}
            totalCount={activeDayProgress.totalTasks}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            onToggleTask={handleToggleTask}
            onEditTask={(t) => {
              setEditingTask(t)
              setIsAddEditOpen(true)
            }}
            onDeleteTask={(t) => {
              if (!policy.daily.allow_task_delete && !isAdmin) {
                alert(tr('حذف المهام متوقف من الإدارة.'))
                return
              }
              setTaskToDelete(t)
            }}
            onOpenAddModal={() => {
              setEditingTask(null)
              setIsAddEditOpen(true)
            }}
          />
        </div>

        {/* Side Analytics Panel (Left in RTL - 4 Cols) */}
        {(policy.daily.show_analytics_panel || isAdmin) && (
        <div className="lg:col-span-4 w-full">
          <DailyScheduleAnalyticsPanel
            todayRate={activeDayProgress.rate}
            todayCompleted={activeDayProgress.completedTasks}
            todayTotal={activeDayProgress.totalTasks}
            timeSpentFormatted={timeMetrics.spentFormatted}
            timeRemainingFormatted={timeMetrics.remainingFormatted}
            highestPriorityLabel={timeMetrics.highestPriorityLabel}
            weeklyCompleted={weeklyMetrics.completed}
            weeklyRemaining={weeklyMetrics.remaining}
            weeklyTotalHours={weeklyMetrics.hours}
          />
        </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 4. BOTTOM WEEKLY QUICK SUMMARY ROW                                        */}
      {/* ========================================================================= */}
      {(policy.daily.show_weekly_summary || isAdmin) && (
      <DailyScheduleWeeklyQuickBar
        days={daysProgressList}
        selectedDate={activeDateStr}
        onSelectDate={(dStr) => setActiveDate(new Date(dStr))}
        onOpenDetails={() => setViewMode('week')}
      />
      )}

      {/* ========================================================================= */}
      {/* 5. MODALS (Add/Edit Task, User Settings, Admin Controls, Delete Confirm)  */}
      {/* ========================================================================= */}
      <AddEditDailyTaskModal
        isOpen={isAddEditOpen}
        onClose={() => {
          setIsAddEditOpen(false)
          setEditingTask(null)
        }}
        onSave={handleSaveTask}
        initialData={editingTask}
        existingHabits={userHabits}
      />

      <DailyScheduleSettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={userSettings}
        onSaveSettings={handleSaveUserSettings}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!taskToDelete}
        onClose={() => setTaskToDelete(null)}
        title={tr('تأكيد حذف المهمة')}
        size="sm"
      >
        <div className="space-y-4 text-right font-cairo">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300">
            <AlertTriangle className="w-5 h-5 flex-shrink-0" />
            <p className="text-xs leading-relaxed">
              {tr('هل أنت متأكد من حذف مهمة «{title}»؟ لن يتم حذف سجلات إنجازها السابقة.').replace('{title}', taskToDelete?.title || '')}
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setTaskToDelete(null)}
              disabled={isDeleting}
            >
{tr('إلغاء')}
</Button>
            <Button
              type="button"
              onClick={handleDeleteTask}
              disabled={isDeleting}
              className="bg-red-600 hover:bg-red-500 text-white font-bold"
            >
              {isDeleting ? tr('جاري الحذف...') : tr('نعم، حذف المهمة')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
