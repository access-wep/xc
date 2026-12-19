import type { DailyScheduleAdminConfig, MonthlyHabitsHubAdminConfig } from '@/types/database'

export const DEFAULT_ADMIN_CONFIG: DailyScheduleAdminConfig = {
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

export const DEFAULT_HUB_ADMIN_CONFIG: MonthlyHabitsHubAdminConfig = {
  hero_banner: {
    image_url:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=95',
    badge_text: 'يوم جديد. فرصة جديدة',
    badge_text_en: 'A new day. A new chance',
    title: 'ما تزرعه اليوم تحصده غداً',
    title_en: 'What you plant today, you harvest tomorrow',
    subtitle: 'التخطيط هو الجسر الواصل بين أحلامك وإنجازاتك الحقيقية',
    subtitle_en: 'Planning is the bridge between your dreams and what you actually achieve',
    height_px: 350,
    overlay_opacity: 10,
    blur_level: 0,
    show_badge: true,
  },
  daily_commitment: {
    enabled: true,
    title: 'الإلتزام اليومي',
    title_en: 'Daily commitment',
    custom_helper_text: '',
    custom_helper_text_en: '',
  },
  monthly_commitment: {
    enabled: true,
    title: 'الإلتزام الشهري',
    title_en: 'Monthly commitment',
    custom_helper_text: '',
    custom_helper_text_en: '',
  },
  features: {
    allow_ai_advisor: true,
    allow_sound_effects: true,
    allow_bottom_carousel: true,
    allow_analytics_row: true,
  },
}
