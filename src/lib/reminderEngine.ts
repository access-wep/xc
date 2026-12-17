'use client'

import { audioChime } from '@/lib/audioChime'
import { DEFAULT_SITE_BRAND } from '@/lib/siteBrand'

export interface NotificationPayload {
  taskId: string
  taskTitle: string
  message: string
  timing: string
}

const MOTIVATIONAL_MESSAGES = [
  'يلا يا بطل، وقت مهمتك اقترب وأنت قدها!',
  'حان وقت الإنجاز، خطوة اليوم تصنع فرق الغد!',
  'إيه الأخبار؟ جاهز تبدأ مهمتك وتحقق تقدمك؟',
  'الانضباط اليوم هو الحرية غداً، استعن بالله وابدأ!',
  'كل دقيقة تستثمرها في خطتك تقربك من هدفك الكبير!',
  'برافو عليك للاستمرار والالتزام، الإنجاز بانتظارك!',
]

export class ReminderEngine {
  private static instance: ReminderEngine
  private brandName = DEFAULT_SITE_BRAND.ar
  private enabled = true
  private soundEnabled = true

  /** Apply the user's notification preferences (settings page). */
  public configure(prefs: { enabled: boolean; sound: boolean }) {
    this.enabled = prefs.enabled
    this.soundEnabled = prefs.sound
  }

  public setBrandName(name: string) {
    this.brandName = name
  }

  private notifiedSet = new Set<string>()

  private constructor() {}

  public static getInstance(): ReminderEngine {
    if (!ReminderEngine.instance) {
      ReminderEngine.instance = new ReminderEngine()
    }
    return ReminderEngine.instance
  }

  // Request native browser notification permission
  public async requestPermission(): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return false
    }

    if (Notification.permission === 'granted') {
      return true
    }

    if (Notification.permission !== 'denied') {
      const res = await Notification.requestPermission()
      return res === 'granted'
    }

    return false
  }

  // Check if current time is within quiet hours
  public isQuietHours(start = '23:00', end = '07:00'): boolean {
    const now = new Date()
    const currentMinutes = now.getHours() * 60 + now.getMinutes()

    const [startH, startM] = start.split(':').map(Number)
    const [endH, endM] = end.split(':').map(Number)

    const startTotal = (startH || 23) * 60 + (startM || 0)
    const endTotal = (endH || 7) * 60 + (endM || 0)

    if (startTotal > endTotal) {
      // Over midnight (e.g. 23:00 to 07:00)
      return currentMinutes >= startTotal || currentMinutes < endTotal
    } else {
      return currentMinutes >= startTotal && currentMinutes < endTotal
    }
  }

  // Pick random supportive motivational quote
  public getRandomMotivation(): string {
    const idx = Math.floor(Math.random() * MOTIVATIONAL_MESSAGES.length)
    return MOTIVATIONAL_MESSAGES[idx]
  }

  // Trigger alert
  public triggerNotification(
    taskId: string,
    title: string,
    timingLabel: string,
    options: {
      soundEnabled?: boolean
      soundVolume?: number
      quietHours?: { start: string; end: string }
    } = {}
  ) {
    if (!this.enabled) return
    const key = `${taskId}_${timingLabel}_${new Date().toDateString()}_${new Date().getHours()}`
    if (this.notifiedSet.has(key)) return
    this.notifiedSet.add(key)

    if (options.quietHours && this.isQuietHours(options.quietHours.start, options.quietHours.end)) {
      return
    }

    // Sound
    if (this.soundEnabled && options.soundEnabled !== false) {
      audioChime.playHabitComplete(options.soundVolume || 0.4)
    }

    const motivation = this.getRandomMotivation()
    const body = `${timingLabel}: «${title}»\n${motivation}`

    // Browser Notification
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(`${this.brandName} - تنبيه المهمة ⏰`, {
          body,
          icon: '/favicon.ico',
        })
      } catch (e) {
        console.error('Notification error:', e)
      }
    }
  }
}

export const reminderEngine = ReminderEngine.getInstance()
