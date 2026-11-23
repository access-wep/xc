-- Migration: 09_daily_schedule_system.sql
-- Fekrto (فكرتو): Daily Schedule Master System (الجدول اليومي)
-- Safe, additive enhancements for Tasks, Recurrence, Cycles, Reminders, Execution Logs, Habit Linking & Admin Control

-- 1. Extend public.tasks safely
ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS recurrence_type text DEFAULT 'once' CHECK (recurrence_type IN ('once', 'daily', 'specific_days', 'weekly', 'monthly', 'custom')),
  ADD COLUMN IF NOT EXISTS recurrence_days_json jsonb DEFAULT '["0","1","2","3","4","5","6"]'::jsonb,
  ADD COLUMN IF NOT EXISTS is_recurring boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS recurrence_active boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS parent_task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS category text DEFAULT 'دراسة',
  ADD COLUMN IF NOT EXISTS icon text DEFAULT 'BookOpen',
  ADD COLUMN IF NOT EXISTS color text DEFAULT '#22d3ee',
  ADD COLUMN IF NOT EXISTS linked_habit_id uuid REFERENCES public.habits(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reminder_settings jsonb DEFAULT '{"enabled": false, "timings": ["-15", "-5", "0"], "sound_enabled": true, "snooze_minutes": 5, "motivational_message": true}'::jsonb,
  ADD COLUMN IF NOT EXISTS execution_cycle_date date,
  ADD COLUMN IF NOT EXISTS rollover_from_date date;

CREATE INDEX IF NOT EXISTS tasks_recurrence_type_idx ON public.tasks(recurrence_type);
CREATE INDEX IF NOT EXISTS tasks_parent_task_id_idx ON public.tasks(parent_task_id);
CREATE INDEX IF NOT EXISTS tasks_linked_habit_id_idx ON public.tasks(linked_habit_id);
CREATE INDEX IF NOT EXISTS tasks_execution_cycle_date_idx ON public.tasks(execution_cycle_date);

-- 2. Task Execution Logs Table (سجل الإنجازات الموثوق لكل دورة تنفيذ)
CREATE TABLE IF NOT EXISTS public.task_execution_logs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id uuid REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  execution_date date NOT NULL,
  completed_at timestamp with time zone,
  status text DEFAULT 'completed' CHECK (status IN ('completed', 'in_progress', 'skipped', 'postponed', 'cancelled')),
  week_number integer,
  year integer,
  notes text,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  CONSTRAINT task_execution_logs_unique_task_date UNIQUE (task_id, execution_date)
);

CREATE INDEX IF NOT EXISTS task_execution_logs_user_date_idx ON public.task_execution_logs(user_id, execution_date);
CREATE INDEX IF NOT EXISTS task_execution_logs_task_id_idx ON public.task_execution_logs(task_id);

ALTER TABLE public.task_execution_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own task execution logs" ON public.task_execution_logs;
CREATE POLICY "Users can manage own task execution logs"
  ON public.task_execution_logs FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all task execution logs" ON public.task_execution_logs;
CREATE POLICY "Admins can view all task execution logs"
  ON public.task_execution_logs FOR SELECT
  USING (public.is_admin(auth.uid()));

-- 3. User Daily Schedule Settings (تفضيلات المستخدم للجدول اليومي)
CREATE TABLE IF NOT EXISTS public.daily_schedule_settings (
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  preferred_view text DEFAULT 'today' CHECK (preferred_view IN ('today', 'week')),
  notifications_enabled boolean DEFAULT true,
  sound_enabled boolean DEFAULT true,
  sound_volume numeric(3,2) DEFAULT 0.5,
  quiet_hours_start time DEFAULT '23:00',
  quiet_hours_end time DEFAULT '07:00',
  auto_rollover boolean DEFAULT true,
  default_timings jsonb DEFAULT '["-15", "-5", "0"]'::jsonb,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.daily_schedule_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own daily schedule settings" ON public.daily_schedule_settings;
CREATE POLICY "Users can manage own daily schedule settings"
  ON public.daily_schedule_settings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Global Admin Daily Schedule Configuration in site_settings
INSERT INTO public.site_settings (key, value, description)
VALUES
  (
    'daily_schedule_config',
    '{
      "allow_custom_recurrence": true,
      "allow_task_rollover": true,
      "allow_habit_linking": true,
      "allow_audio_reminders": true,
      "allow_browser_notifications": true,
      "max_daily_tasks": 50,
      "default_reminder_timings": ["-15", "-5", "0"],
      "motivational_quotes": [
        "يلا يا بطل، فاضل وقت قليل على مهمتك!",
        "الانضباط اليوم هو الحرية غداً",
        "حان وقت الإنجاز، أنت قدها!",
        "خطوة صغيرة اليوم تصنع فرقاً كبيراً غداً",
        "برافو عليك! مهمة خلصت، مستعد للي بعدها؟"
      ]
    }'::jsonb,
    'التحكم الكامل للأدمن في قسم الجدول اليومي (التكرار، الترحيل، التنبيهات، والربط مع العادات)'
  )
ON CONFLICT (key) DO UPDATE
SET description = EXCLUDED.description;
