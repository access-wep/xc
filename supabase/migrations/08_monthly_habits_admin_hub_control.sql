-- Migration: 08_monthly_habits_admin_hub_control.sql
-- Fekrto (فكرتو): Full Admin Control for Monthly Habits Hub (Hero Banner, Clarity, Texts, Cards, Features)

-- 1. Insert or update default admin configuration for the monthly habits hub in public.site_settings
INSERT INTO public.site_settings (key, value, description)
VALUES
  (
    'monthly_habits_hub',
    '{
      "hero_banner": {
        "image_url": "https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2000&q=95",
        "badge_text": "يوم جديد. فرصة جديدة",
        "title": "ما تزرعه اليوم تحصده غداً",
        "subtitle": "التخطيط هو الجسر الواصل بين أحلامك وإنجازاتك الحقيقية",
        "height_px": 350,
        "overlay_opacity": 10,
        "blur_level": 0,
        "show_badge": true
      },
      "daily_commitment": {
        "enabled": true,
        "title": "الإلتزام اليومي",
        "custom_helper_text": ""
      },
      "monthly_commitment": {
        "enabled": true,
        "title": "الإلتزام الشهري",
        "custom_helper_text": ""
      },
      "features": {
        "allow_ai_advisor": true,
        "allow_sound_effects": true,
        "allow_bottom_carousel": true,
        "allow_analytics_row": true
      }
    }'::jsonb,
    'التحكم الكامل للأدمن في مركز متابعة العادات الشهرية (البانر، النصوص، البطاقات، والمميزات)'
  )
ON CONFLICT (key) DO UPDATE
SET description = EXCLUDED.description;

-- 2. Storage bucket for motivation and banner images
INSERT INTO storage.buckets (id, name, public)
VALUES ('motivation_images', 'motivation_images', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage policies
DROP POLICY IF EXISTS "Admins can upload motivation images" ON storage.objects;
CREATE POLICY "Admins can upload motivation images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'motivation_images' AND (auth.role() = 'authenticated'));

DROP POLICY IF EXISTS "Anyone can read motivation images" ON storage.objects;
CREATE POLICY "Anyone can read motivation images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'motivation_images');
