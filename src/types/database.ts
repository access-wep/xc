export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type TaskStatus = 'not_started' | 'in_progress' | 'completed' | 'postponed' | 'cancelled'
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent'
export type ScheduleType = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom'
export type SubscriptionStatus = 'active' | 'expired' | 'cancelled' | 'pending'
export type PaymentStatus = 'pending' | 'approved' | 'rejected'
export type UserRole = 'user' | 'admin' | 'super_admin'

export interface Profile {
  id: string
  full_name: string
  email: string
  phone: string | null
  age: number
  avatar_url: string | null
  role: UserRole
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface AdminPermission {
  user_id: string
  permissions: string[]
  updated_at: string
  updated_by: string | null
}

export interface SubscriptionPlan {
  id: string
  name: string
  name_ar?: string
  description: string | null
  price_monthly: number
  price_yearly: number
  price_original_yearly?: number | null
  features: Json
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface Subscription {
  id: string
  user_id: string
  plan_id: string
  status: SubscriptionStatus
  start_date: string
  end_date: string
  is_yearly: boolean
  amount_paid: number
  discount_amount: number
  coupon_id: string | null
  created_at: string
  updated_at: string
}

export interface PaymentMethod {
  id: string
  name: string
  name_ar: string
  description: string | null
  instructions: string | null
  account_details: Json | null
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface PaymentRequest {
  id: string
  user_id: string
  subscription_id: string | null
  plan_id?: string | null
  is_yearly?: boolean
  coupon_id?: string | null
  payment_method_id: string
  amount: number
  currency: string
  proof_url: string | null
  status: PaymentStatus
  admin_note: string | null
  rejection_reason: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export interface Coupon {
  id: string
  code: string
  discount_type: 'percentage' | 'fixed'
  discount_value: number
  max_uses: number | null
  used_count: number
  min_amount: number | null
  start_date: string | null
  end_date: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CouponUsage {
  id: string
  coupon_id: string
  user_id: string
  used_at: string
}

export interface Schedule {
  id: string
  user_id: string
  name: string
  description: string | null
  type: ScheduleType
  start_date: string
  end_date: string
  is_active: boolean
  color: string | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ScheduleDay {
  id: string
  schedule_id: string
  date: string
  day_name: string | null
  notes: string | null
  is_completed: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface TaskReminderSettings {
  enabled: boolean
  timings: string[] // e.g. ["-30", "-15", "-5", "-1", "0", "during", "end", "overdue"]
  sound_enabled: boolean
  snooze_minutes: number
  motivational_message: boolean
  custom_message?: string
}

export interface Task {
  id: string
  schedule_day_id: string
  schedule_id: string
  user_id: string
  title: string
  description: string | null
  start_time: string | null
  end_time: string | null
  duration_minutes: number | null
  priority: TaskPriority
  status: TaskStatus
  is_completed: boolean
  notes: string | null
  category_id?: string | null
  color?: string | null
  sort_order: number
  // Recurrence & Enhanced Daily Hub
  recurrence_type?: 'once' | 'daily' | 'specific_days' | 'weekly' | 'monthly' | 'custom'
  recurrence_days_json?: string[] | null
  is_recurring?: boolean
  recurrence_active?: boolean
  parent_task_id?: string | null
  category?: string | null
  icon?: string | null
  linked_habit_id?: string | null
  reminder_settings?: TaskReminderSettings | null
  execution_cycle_date?: string | null
  rollover_from_date?: string | null
  created_at: string
  updated_at: string
}

export interface TaskExecutionLog {
  id: string
  task_id: string
  user_id: string
  execution_date: string
  completed_at: string | null
  status: 'completed' | 'in_progress' | 'skipped' | 'postponed' | 'cancelled'
  week_number?: number | null
  year?: number | null
  notes?: string | null
  created_at: string
}

export interface DailyScheduleSettings {
  user_id: string
  preferred_view: 'today' | 'week'
  notifications_enabled: boolean
  sound_enabled: boolean
  sound_volume: number
  quiet_hours_start: string
  quiet_hours_end: string
  auto_rollover: boolean
  default_timings: string[]
  created_at: string
  updated_at: string
}

export interface DailyScheduleAdminConfig {
  allow_custom_recurrence: boolean
  allow_task_rollover: boolean
  allow_habit_linking: boolean
  allow_audio_reminders: boolean
  allow_browser_notifications: boolean
  max_daily_tasks: number
  default_reminder_timings: string[]
  motivational_quotes: string[]
}

export interface Habit {
  id: string
  user_id: string
  name: string
  icon: string | null
  color: string | null
  target_days_per_week: number
  is_active: boolean
  sort_order: number
  description?: string | null
  category?: string | null
  recurrence_type?: 'daily' | 'specific_days' | 'times_per_week' | 'times_per_month' | 'custom'
  target_days_json?: string[] | null
  monthly_target?: number
  weekly_target?: number
  rest_days_json?: string[] | null
  start_date?: string | null
  end_date?: string | null
  is_archived?: boolean
  custom_unit?: string | null
  created_at: string
  updated_at: string
}

export interface MonthlyHabitSettings {
  user_id: string
  preferred_view: 'original' | 'enhanced'
  auto_rotate_images: boolean
  rotate_interval_seconds: number
  sound_enabled: boolean
  sound_volume: number
  favorite_images: string[]
  reduced_motion: boolean
  locked_months: string[]
  created_at: string
  updated_at: string
}

export interface MonthlyHabitsHubAdminConfig {
  hero_banner: {
    image_url: string
    badge_text: string
    badge_text_en?: string
    title: string
    title_en?: string
    subtitle: string
    subtitle_en?: string
    height_px: number
    overlay_opacity: number
    blur_level: number
    show_badge: boolean
  }
  daily_commitment: {
    enabled: boolean
    title: string
    title_en?: string
    custom_helper_text?: string
    custom_helper_text_en?: string
  }
  monthly_commitment: {
    enabled: boolean
    title: string
    title_en?: string
    custom_helper_text?: string
    custom_helper_text_en?: string
  }
  features: {
    allow_ai_advisor: boolean
    allow_sound_effects: boolean
    allow_bottom_carousel: boolean
    allow_analytics_row: boolean
  }
}

export interface MotivationalContent {
  id: string
  title: string
  image_url: string
  category: 'nature' | 'cosmic' | 'cinematic' | 'fantasy' | 'mixed'
  quote_ar: string
  quote_en?: string | null
  quote_subtext?: string | null
  quote_subtext_en?: string | null
  title_en?: string | null
  milestone_trigger: 'start_of_day' | 'progress_50' | 'completed_100' | 'streak' | 'returning' | 'all'
  is_active: boolean
  sort_order: number
  created_at: string
  updated_at?: string
}

export interface HabitTemplate {
  id: string
  user_id: string | null
  title: string
  description: string | null
  category: 'worship' | 'study' | 'health' | 'lifestyle' | 'daily' | 'custom' | 'blank'
  icon: string
  color: string
  is_system: boolean
  habits_data: Array<{
    name: string
    icon: string
    color: string
    category?: string
    weekly_target?: number
    monthly_target?: number
    recurrence_type?: string
    target_days_json?: string[]
    rest_days_json?: string[]
    description?: string
  }>
  created_at: string
}

export interface HabitLog {
  id: string
  habit_id: string
  user_id: string
  date: string
  is_completed: boolean
  created_at: string
}

export interface ScheduleTemplate {
  id: string
  user_id: string | null
  name: string
  description: string | null
  category: 'blank' | 'work' | 'study' | 'balanced' | 'custom'
  color: string
  icon: string
  is_system: boolean
  structure: Json
  created_at: string
}

export interface TaskCategory {
  id: string
  user_id: string
  name: string
  color: string
  icon: string | null
  created_at: string
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  type: string
  is_read: boolean
  action_url: string | null
  created_at: string
}

export interface SiteSetting {
  id: string
  key: string
  value: Json
  description: string | null
  updated_at: string
  updated_by: string | null
}

export interface LegalPage {
  id: string
  slug: string
  title: string
  content: string
  is_published: boolean
  updated_at: string
  updated_by: string | null
}

export interface ActivityLog {
  id: string
  user_id: string | null
  action: string
  entity_type: string
  entity_id: string | null
  details: Json | null
  ip_address: string | null
  created_at: string
}
