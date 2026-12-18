'use client'

import { useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { reminderEngine } from '@/lib/reminderEngine'
import { readNotificationPrefs } from '@/lib/notificationPrefs'

/**
 * Sends task reminders while the app is open: every minute it looks at today's
 * scheduled tasks and alerts for any task starting within the user's lead time.
 * The reminder engine de-duplicates, so a task is never announced twice.
 */
export function ReminderRunner() {
  const { user } = useAuth()
  const supabase = createClient()

  useEffect(() => {
    if (!user) return
    if (typeof window === 'undefined' || !('Notification' in window)) return

    let cancelled = false

    const tick = async () => {
      const prefs = readNotificationPrefs()
      reminderEngine.configure({ enabled: prefs.enabled, sound: prefs.sound })
      if (!prefs.enabled || document.visibilityState !== 'visible') return
      if (Notification.permission !== 'granted') return

      try {
        const today = new Date().toISOString().slice(0, 10)
        const { data: schedules } = await supabase
          .from('schedules')
          .select('id')
          .eq('user_id', user.id)
          .eq('is_active', true)
        if (cancelled || !schedules?.length) return

        const { data: days } = await supabase
          .from('schedule_days')
          .select('id')
          .in('schedule_id', schedules.map((s: { id: string }) => s.id))
          .eq('date', today)
        if (cancelled || !days?.length) return

        const { data: tasks } = await supabase
          .from('tasks')
          .select('id, title, start_time, is_completed')
          .in('schedule_day_id', days.map((d: { id: string }) => d.id))
          .eq('is_completed', false)
          .not('start_time', 'is', null)
        if (cancelled || !tasks?.length) return

        const now = new Date()
        const nowMinutes = now.getHours() * 60 + now.getMinutes()

        for (const task of tasks as { id: string; title: string; start_time: string }[]) {
          const [h, m] = String(task.start_time).split(':').map(Number)
          if (Number.isNaN(h)) continue
          const diff = h * 60 + (m || 0) - nowMinutes
          if (diff >= 0 && diff <= prefs.leadMinutes) {
            reminderEngine.triggerNotification(task.id, task.title, `بعد ${diff} دقيقة`, {
              soundEnabled: prefs.sound,
            })
          }
        }
      } catch {
        // A failed check is not worth interrupting the user; the next tick retries.
      }
    }

    tick()
    const id = window.setInterval(tick, 60_000)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [user, supabase])

  return null
}
