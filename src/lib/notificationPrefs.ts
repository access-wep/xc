'use client'

export interface NotificationPrefs {
  /** Master switch: reminders and alerts are off when false. */
  enabled: boolean
  /** Play the chime with a reminder. */
  sound: boolean
  /** How many minutes before a task starts to remind. */
  leadMinutes: number
}

export const NOTIFICATION_PREFS_KEY = 'fekrto-notifications'

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  enabled: true,
  sound: true,
  leadMinutes: 15,
}

export const LEAD_OPTIONS = [5, 10, 15, 30, 60]

export function readNotificationPrefs(): NotificationPrefs {
  if (typeof window === 'undefined') return DEFAULT_NOTIFICATION_PREFS
  try {
    const raw = localStorage.getItem(NOTIFICATION_PREFS_KEY)
    if (!raw) return DEFAULT_NOTIFICATION_PREFS
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>
    return {
      enabled: parsed.enabled !== false,
      sound: parsed.sound !== false,
      leadMinutes: LEAD_OPTIONS.includes(Number(parsed.leadMinutes)) ? Number(parsed.leadMinutes) : DEFAULT_NOTIFICATION_PREFS.leadMinutes,
    }
  } catch {
    return DEFAULT_NOTIFICATION_PREFS
  }
}

export function writeNotificationPrefs(prefs: NotificationPrefs) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs))
  } catch {
    // storage guard
  }
}
