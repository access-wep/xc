'use client'

import React, { useState } from 'react'
import {
  CheckCircle2,
  Circle,
  MoreVertical,
  Clock,
  Sparkles,
  Edit2,
  Trash2,
  Bell,
  BellOff,
  Filter,
  Calendar,
  Layers,
  ChevronDown,
} from 'lucide-react'
import { TaskIconRenderer } from './TaskIconRenderer'
import type { Task, TaskPriority } from '@/types/database'
import { useTr } from '@/contexts/LanguageContext'

interface DailyScheduleTasksTableProps {
  tasks: Task[]
  currentDateFormatted: string
  completedCount: number
  totalCount: number
  viewMode: 'today' | 'week'
  onChangeViewMode: (mode: 'today' | 'week') => void
  onToggleTask: (task: Task) => void
  onEditTask: (task: Task) => void
  onDeleteTask: (task: Task) => void
  onOpenAddModal: () => void
}

export function DailyScheduleTasksTable({
  tasks,
  currentDateFormatted,
  completedCount,
  totalCount,
  viewMode,
  onChangeViewMode,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onOpenAddModal,
}: DailyScheduleTasksTableProps) {
  const tr = useTr()
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const [filterPriority, setFilterPriority] = useState<string>('all')

  const filteredTasks = tasks.filter((t) => {
    if (filterPriority === 'all') return true
    return t.priority === filterPriority
  })

  // Priority Badge Styling
  const getPriorityBadge = (p: TaskPriority) => {
    switch (p) {
      case 'urgent':
      case 'high':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-400/40 text-pink-300 text-[11px] font-bold">
{tr('عالية')}
</span>
        )
      case 'medium':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
{tr('متوسطة')}
</span>
        )
      case 'low':
      default:
        return (
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold">
{tr('منخفضة')}
</span>
        )
    }
  }

  // Recurrence Label
  const getRecurrenceBadge = (t: Task) => {
    const type = t.recurrence_type || 'once'
    switch (type) {
      case 'daily':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-medium">
{tr('يومي')}
</span>
        )
      case 'specific_days':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[11px] font-medium">
{tr('أيام معينة')}
</span>
        )
      case 'weekly':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-[11px] font-medium">
{tr('أسبوعي')}
</span>
        )
      case 'monthly':
        return (
          <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-400/30 text-purple-300 text-[11px] font-medium">
{tr('شهري')}
</span>
        )
      case 'once':
      default:
        return (
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-gray-400 text-[11px] font-medium">
{tr('مرة واحدة')}
</span>
        )
    }
  }

  // Category Badge Styling
  const getCategoryBadge = (cat?: string | null) => {
    const c = cat || 'دراسة'
    let style = 'bg-blue-500/20 text-blue-300 border-blue-400/30'
    if (c === 'رياضة') style = 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30'
    if (c === 'قراءة') style = 'bg-purple-500/20 text-purple-300 border-purple-400/30'
    if (c === 'شخصي') style = 'bg-teal-500/20 text-teal-300 border-teal-400/30'
    if (c === 'عمل') style = 'bg-amber-600/20 text-amber-300 border-amber-500/30'
    if (c === 'تطوير ذات') style = 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/30'

    return (
      <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${style}`}>
        {tr(c)}
      </span>
    )
  }

  // Format Duration
  const formatDuration = (mins?: number | null, start?: string | null, end?: string | null) => {
    if (mins && mins > 0) {
      const h = Math.floor(mins / 60)
      const m = mins % 60
      if (h > 0 && m > 0) return `${h} ${tr('س')} ${m} ${tr('د')}`
      if (h > 0) return `${h} ${tr('س')}`
      return `${m} ${tr('د')}`
    }
    if (start && end) {
      const [sh, sm] = start.split(':').map(Number)
      const [eh, em] = end.split(':').map(Number)
      const totalMins = (eh * 60 + em) - (sh * 60 + sm)
      if (totalMins > 0) {
        const h = Math.floor(totalMins / 60)
        const m = totalMins % 60
        if (h > 0 && m > 0) return `${h} ${tr('س')} ${m} ${tr('د')}`
        if (h > 0) return `${h} ${tr('س')}`
        return `${m} ${tr('د')}`
      }
    }
    return `1 ${tr('س')}`
  }

  // Format Time
  const formatTimeRange = (start?: string | null, end?: string | null) => {
    if (start && end) {
      return `${start.substring(0, 5)} - ${end.substring(0, 5)}`
    }
    if (start) return `${start.substring(0, 5)}`
    return tr('مرن')
  }

  return (
    <div className="w-full rounded-2xl sm:rounded-3xl bg-slate-950/70 border border-cyan-500/20 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.5)] overflow-hidden font-cairo">
      {/* Table Header Bar */}
      <div className="px-5 py-4 border-b border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-slate-900/40">
        {/* Right in RTL: Title & Completed Badge */}
        <div className="flex items-center gap-3">
          <h2 className="text-base sm:text-lg font-black text-white">
            {tr('مهام اليوم -')} {currentDateFormatted}
          </h2>
          <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 text-xs font-bold shadow-[0_0_12px_rgba(34,211,238,0.25)]">
            {tr('{done} مهام مكتملة من {total}').replace('{done}', String(completedCount)).replace('{total}', String(totalCount))}
          </span>
        </div>

        {/* Left in RTL: View Switchers & Controls */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {/* Priority filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-gray-300 text-xs font-bold cursor-pointer"
          >
            <option value="all">{tr('كل الأولويات')}</option>
            <option value="high">{tr('عالية')}</option>
            <option value="medium">{tr('متوسطة')}</option>
            <option value="low">{tr('منخفضة')}</option>
          </select>

          {/* Today vs Week buttons */}
          <div className="flex items-center p-0.5 rounded-xl bg-slate-900/80 border border-white/10">
            <button
              onClick={() => onChangeViewMode('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'today'
                  ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
{tr('عرض اليوم')}
</button>
            <button
              onClick={() => onChangeViewMode('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'week'
                  ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(34,211,238,0.4)]'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
{tr('عرض الأسبوع')}
</button>
          </div>
        </div>
      </div>

      {/* Main Table Layout */}
      <div className="overflow-x-auto">
        <table className="w-full text-right border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-white/10 text-[11px] font-bold text-gray-400 bg-slate-900/60">
              <th className="py-3 px-4 text-center w-12">{tr('الحالة')}</th>
              <th className="py-3 px-4 min-w-[160px]">{tr('المهمة')}</th>
              <th className="py-3 px-4">{tr('الوقت')}</th>
              <th className="py-3 px-4">{tr('المدة')}</th>
              <th className="py-3 px-4">{tr('الأولوية')}</th>
              <th className="py-3 px-4">{tr('التكرار')}</th>
              <th className="py-3 px-4">{tr('الفئة')}</th>
              <th className="py-3 px-3 text-center w-10">{tr('إجراءات')}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/5">
            {filteredTasks.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-gray-400 text-xs">
                  <div className="max-w-xs mx-auto space-y-3">
                    <Sparkles className="w-8 h-8 text-cyan-400 mx-auto animate-pulse" />
                    <p className="font-bold text-white">{tr('لا توجد مهام مسجلة لهذا اليوم حتى الآن')}</p>
                    <p className="text-[11px] text-gray-400">
{tr('ابدأ بإضافة أول مهمة لتنظيم يومك وزيادة إنتاجيتك!')}
</p>
                    <button
                      type="button"
                      onClick={onOpenAddModal}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-[0_0_15px_rgba(34,211,238,0.3)] transition-all"
                    >
{tr('+ إضافة مهمة الآن')}
</button>
                  </div>
                </td>
              </tr>
            ) : (
              filteredTasks.map((task) => {
                const isCompleted = task.is_completed

                return (
                  <tr
                    key={task.id}
                    className={`transition-colors duration-200 group ${
                      isCompleted ? 'bg-slate-950/40 hover:bg-slate-900/40' : 'hover:bg-slate-900/60'
                    }`}
                  >
                    {/* 1. Status Checkmark */}
                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        onClick={() => onToggleTask(task)}
                        className="transition-transform active:scale-90"
                        title={isCompleted ? tr('إلغاء الإنجاز') : tr('تحديد كمكتملة')}
                      >
                        {isCompleted ? (
                          <div className="w-6 h-6 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                            <CheckCircle2 className="w-4 h-4 fill-emerald-500 text-slate-950 stroke-[3]" />
                          </div>
                        ) : (
                          <div className="w-6 h-6 rounded-full border-2 border-white/20 hover:border-cyan-400 flex items-center justify-center transition-all group-hover:border-cyan-400/60" />
                        )}
                      </button>
                    </td>

                    {/* 2. Task Name & Icon (moved next to status so it is visible on small screens) */}
                    <td className="py-3.5 px-4 min-w-[160px]">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-7 h-7 rounded-lg bg-slate-900/80 border border-white/10 flex items-center justify-center text-cyan-400 flex-shrink-0"
                          style={{ color: task.color || '#22d3ee' }}
                        >
                          <TaskIconRenderer iconName={task.icon} className="w-3.5 h-3.5" />
                        </div>
                        <span
                          className={`text-xs font-bold leading-snug line-clamp-1 ${
                            isCompleted ? 'text-gray-400 line-through' : 'text-white'
                          }`}
                        >
                          {task.title}
                        </span>
                      </div>
                    </td>

                    {/* 2. Time */}
                    <td className="py-3.5 px-4 text-xs font-mono font-medium text-gray-300">
                      {formatTimeRange(task.start_time, task.end_time)}
                    </td>

                    {/* 3. Duration */}
                    <td className="py-3.5 px-4 text-xs font-medium text-gray-400">
                      {formatDuration(task.duration_minutes, task.start_time, task.end_time)}
                    </td>

                    {/* 4. Priority */}
                    <td className="py-3.5 px-4">{getPriorityBadge(task.priority)}</td>

                    {/* 5. Recurrence */}
                    <td className="py-3.5 px-4">{getRecurrenceBadge(task)}</td>

                    {/* 6. Category */}
                    <td className="py-3.5 px-4">{getCategoryBadge(task.category)}</td>

                    {/* 8. Actions Menu */}
                    <td className="py-3.5 px-3 text-center relative">
                      <button
                        type="button"
                        onClick={() =>
                          setActiveMenuId(activeMenuId === task.id ? null : task.id)
                        }
                        className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-slate-800/60 transition-all"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>

                      {/* Dropdown Menu */}
                      {activeMenuId === task.id && (
                        <div
                          className="absolute left-4 top-10 w-36 rounded-xl bg-slate-900 border border-white/10 shadow-2xl p-1 z-30 text-right space-y-0.5 animate-in fade-in zoom-in-95 duration-150"
                          onMouseLeave={() => setActiveMenuId(null)}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onEditTask(task)
                              setActiveMenuId(null)
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-gray-300 hover:bg-cyan-500/20 hover:text-cyan-300 text-right"
                          >
                            <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                            <span>{tr('تعديل المهمة')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteTask(task)
                              setActiveMenuId(null)
                            }}
                            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-red-400 hover:bg-red-500/20 text-right"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-red-400" />
                            <span>{tr('حذف المهمة')}</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
