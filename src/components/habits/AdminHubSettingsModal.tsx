'use client'

import React, { useState } from 'react'
import { Modal, Button, Input, Textarea, Badge } from '@/components/ui'
import { createClient } from '@/lib/supabase/client'
import {
  Settings,
  Image as ImageIcon,
  Sliders,
  Eye,
  EyeOff,
  Sparkles,
  Save,
  Check,
  Upload,
  Layers,
  Volume2,
  Bot,
  BarChart3,
  Calendar,
  Sun,
  Palette,
} from 'lucide-react'
import type { MonthlyHabitsHubAdminConfig } from '@/types/database'

interface AdminHubSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  currentConfig: MonthlyHabitsHubAdminConfig
  onConfigSaved: (newConfig: MonthlyHabitsHubAdminConfig) => void
}

const PRESET_LANDSCAPES = [
  {
    name: 'شروق الجبال وقمة المجد',
    url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=95',
  },
  {
    name: 'سديم كوني وحلقات النجوم',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=2400&q=95',
  },
  {
    name: 'شلال الغابة الطبيعي النقي',
    url: 'https://images.unsplash.com/photo-1432405972618-c60b0225b8f9?auto=format&fit=crop&w=2400&q=95',
  },
  {
    name: 'مجرة لولبية متوهجة بالبنفسجي',
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=2400&q=95',
  },
  {
    name: 'سفينة تبحر نحو شمس الأصيل',
    url: 'https://images.unsplash.com/photo-1498084393753-b411b2d26b34?auto=format&fit=crop&w=2400&q=95',
  },
  {
    name: 'سلاسل جبال شامخة عند الغسق',
    url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=2400&q=95',
  },
]

export function AdminHubSettingsModal({
  isOpen,
  onClose,
  currentConfig,
  onConfigSaved,
}: AdminHubSettingsModalProps) {
  const supabase = createClient()
  const [activeTab, setActiveTab] = useState<'banner' | 'cards' | 'features'>('banner')

  // Banner State
  const [imageUrl, setImageUrl] = useState(currentConfig.hero_banner.image_url)
  const [badgeText, setBadgeText] = useState(currentConfig.hero_banner.badge_text)
  const [badgeTextEn, setBadgeTextEn] = useState(currentConfig.hero_banner.badge_text_en || '')
  const [title, setTitle] = useState(currentConfig.hero_banner.title)
  const [titleEn, setTitleEn] = useState(currentConfig.hero_banner.title_en || '')
  const [subtitle, setSubtitle] = useState(currentConfig.hero_banner.subtitle)
  const [subtitleEn, setSubtitleEn] = useState(currentConfig.hero_banner.subtitle_en || '')
  const [heightPx, setHeightPx] = useState(currentConfig.hero_banner.height_px || 350)
  const [overlayOpacity, setOverlayOpacity] = useState(
    currentConfig.hero_banner.overlay_opacity !== undefined
      ? currentConfig.hero_banner.overlay_opacity
      : 10
  )
  const [blurLevel, setBlurLevel] = useState(currentConfig.hero_banner.blur_level || 0)
  const [showBadge, setShowBadge] = useState(
    currentConfig.hero_banner.show_badge !== false
  )

  // Cards State
  const [dailyEnabled, setDailyEnabled] = useState(
    currentConfig.daily_commitment.enabled !== false
  )
  const [dailyTitle, setDailyTitle] = useState(
    currentConfig.daily_commitment.title || 'الإلتزام اليومي'
  )
  const [dailyTitleEn, setDailyTitleEn] = useState(
    currentConfig.daily_commitment.title_en || ''
  )
  const [dailyHelper, setDailyHelper] = useState(
    currentConfig.daily_commitment.custom_helper_text || ''
  )
  const [dailyHelperEn, setDailyHelperEn] = useState(
    currentConfig.daily_commitment.custom_helper_text_en || ''
  )

  const [monthlyEnabled, setMonthlyEnabled] = useState(
    currentConfig.monthly_commitment.enabled !== false
  )
  const [monthlyTitle, setMonthlyTitle] = useState(
    currentConfig.monthly_commitment.title || 'الإلتزام الشهري'
  )
  const [monthlyTitleEn, setMonthlyTitleEn] = useState(
    currentConfig.monthly_commitment.title_en || ''
  )
  const [monthlyHelper, setMonthlyHelper] = useState(
    currentConfig.monthly_commitment.custom_helper_text || ''
  )
  const [monthlyHelperEn, setMonthlyHelperEn] = useState(
    currentConfig.monthly_commitment.custom_helper_text_en || ''
  )

  // Features State
  const [allowAi, setAllowAi] = useState(
    currentConfig.features.allow_ai_advisor !== false
  )
  const [allowSound, setAllowSound] = useState(
    currentConfig.features.allow_sound_effects !== false
  )
  const [allowAnalytics, setAllowAnalytics] = useState(
    currentConfig.features.allow_analytics_row !== false
  )
  const [allowCarousel, setAllowCarousel] = useState(
    currentConfig.features.allow_bottom_carousel !== false
  )

  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)

  // Handle local image file upload
  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setUploadingImage(true)
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `banner_${Date.now()}.${fileExt}`
      const filePath = `hero/${fileName}`

      const { data, error } = await supabase.storage
        .from('motivation_images')
        .upload(filePath, file, { upsert: true })

      if (error) {
        // Fallback to FileReader base64 if storage is restricted
        const reader = new FileReader()
        reader.onloadend = () => {
          if (reader.result) {
            setImageUrl(reader.result as string)
          }
        }
        reader.readAsDataURL(file)
      } else {
        const { data: pubData } = supabase.storage
          .from('motivation_images')
          .getPublicUrl(filePath)
        if (pubData?.publicUrl) {
          setImageUrl(pubData.publicUrl)
        }
      }
    } catch (err) {
      console.error('Image upload failed, falling back to base64:', err)
      const reader = new FileReader()
      reader.onloadend = () => {
        if (reader.result) {
          setImageUrl(reader.result as string)
        }
      }
      reader.readAsDataURL(file)
    } finally {
      setUploadingImage(false)
    }
  }

  // Save Settings to Supabase site_settings
  const handleSave = async () => {
    setIsSaving(true)
    setSaveSuccess(false)

    const updatedConfig: MonthlyHabitsHubAdminConfig = {
      hero_banner: {
        image_url: imageUrl,
        badge_text: badgeText,
        badge_text_en: badgeTextEn,
        title,
        title_en: titleEn,
        subtitle,
        subtitle_en: subtitleEn,
        height_px: Number(heightPx),
        overlay_opacity: Number(overlayOpacity),
        blur_level: Number(blurLevel),
        show_badge: showBadge,
      },
      daily_commitment: {
        enabled: dailyEnabled,
        title: dailyTitle,
        title_en: dailyTitleEn,
        custom_helper_text: dailyHelper,
        custom_helper_text_en: dailyHelperEn,
      },
      monthly_commitment: {
        enabled: monthlyEnabled,
        title: monthlyTitle,
        title_en: monthlyTitleEn,
        custom_helper_text: monthlyHelper,
        custom_helper_text_en: monthlyHelperEn,
      },
      features: {
        allow_ai_advisor: allowAi,
        allow_sound_effects: allowSound,
        allow_analytics_row: allowAnalytics,
        allow_bottom_carousel: allowCarousel,
      },
    }

    try {
      const { error } = await supabase.from('site_settings').upsert(
        {
          key: 'monthly_habits_hub',
          value: updatedConfig as any,
          description:
            'التحكم الكامل للأدمن في مركز متابعة العادات الشهرية (البانر، النصوص، البطاقات، والمميزات)',
        },
        { onConflict: 'key' }
      )

      if (error) throw error

      setSaveSuccess(true)
      onConfigSaved(updatedConfig)
      setTimeout(() => {
        setSaveSuccess(false)
        onClose()
      }, 1000)
    } catch (err) {
      console.error('Failed to save monthly habits hub settings:', err)
      alert('حدث خطأ أثناء حفظ الإعدادات، يرجى المحاولة مرة أخرى.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="لوحة تحكم الأدمن: مركز متابعة العادات الشهرية"
      size="xl"
    >
      <div className="space-y-6 font-cairo text-right">
        {/* Navigation Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-800 pb-2 gap-2">
          <button
            onClick={() => setActiveTab('banner')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'banner'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-400/40 shadow-[0_0_15px_rgba(34,211,238,0.2)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <ImageIcon className="w-4 h-4 text-cyan-400" />
            <span>الصورة التحفيزية والوضوح</span>
          </button>

          <button
            onClick={() => setActiveTab('cards')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'cards'
                ? 'bg-purple-500/20 text-purple-400 border border-purple-400/40 shadow-[0_0_15px_rgba(168,85,247,0.2)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4 text-purple-400" />
            <span>بطاقات الالتزام اليومي والشهري</span>
          </button>

          <button
            onClick={() => setActiveTab('features')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'features'
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/40 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>التحكم في المميزات المتاحة</span>
          </button>
        </div>

        {/* TAB 1: BANNER, CLARITY, TEXTS */}
        {activeTab === 'banner' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Live Preview Card */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-300">معاينة مباشرة للصورة الحالية:</label>
              <div
                className="relative w-full rounded-2xl overflow-hidden border border-cyan-500/30 bg-slate-950 flex items-center p-6 bg-cover bg-center transition-all duration-300"
                style={{
                  backgroundImage: `url('${imageUrl}')`,
                  minHeight: `${Math.min(260, heightPx)}px`,
                  filter: blurLevel > 0 ? `blur(${blurLevel}px)` : 'none',
                }}
              >
                {overlayOpacity > 0 && (
                  <div
                    className="absolute inset-0 bg-slate-950 pointer-events-none transition-opacity"
                    style={{ opacity: overlayOpacity / 100 }}
                  />
                )}
                <div className="absolute inset-y-0 right-0 w-2/3 bg-gradient-to-l from-slate-950/85 via-slate-950/40 to-transparent z-10 pointer-events-none" />

                <div className="relative z-20 text-right space-y-2">
                  {showBadge && (
                    <span className="inline-block px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold">
                      {badgeText}
                    </span>
                  )}
                  <h3 className="text-xl font-black text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
                    {title}
                  </h3>
                  <p className="text-xs text-gray-200 drop-shadow max-w-md">
                    {subtitle}
                  </p>
                </div>
              </div>
            </div>

            {/* Image URL & Upload */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300">رابط الصورة (URL مباشر):</label>
                <Input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="text-left font-mono text-xs"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-300">أو رفع صورة من جهازك:</label>
                <div className="flex items-center gap-2">
                  <label className="flex-1 cursor-pointer flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-cyan-500/40 bg-cyan-950/20 hover:bg-cyan-900/30 text-cyan-300 text-xs font-bold transition-all">
                    <Upload className="w-4 h-4 text-cyan-400" />
                    <span>{uploadingImage ? 'جاري الرفع...' : 'اختر ملف صورة'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                      disabled={uploadingImage}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400">نماذج صور عالية الدقة (4K Presets):</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PRESET_LANDSCAPES.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setImageUrl(p.url)}
                    className={`p-2 rounded-xl border text-right transition-all flex items-center gap-2 ${
                      imageUrl === p.url
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-white/10 bg-slate-900/40 text-gray-300 hover:border-cyan-500/30'
                    }`}
                  >
                    <div
                      className="w-8 h-8 rounded-lg bg-cover bg-center border border-white/10 flex-shrink-0"
                      style={{ backgroundImage: `url('${p.url}')` }}
                    />
                    <span className="text-[11px] font-medium truncate">{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders: Height, Clarity / Opacity, Blur */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-cyan-400">{heightPx} بكسل</span>
                  <span className="text-gray-300">ارتفاع الصورة (Height):</span>
                </div>
                <input
                  type="range"
                  min="260"
                  max="520"
                  step="10"
                  value={heightPx}
                  onChange={(e) => setHeightPx(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-cyan-400">{overlayOpacity}%</span>
                  <span className="text-gray-300">نسبة التعتيم (0% نقاء كامل):</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="60"
                  step="5"
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span className="text-cyan-400">{blurLevel}px</span>
                  <span className="text-gray-300">الضبابية (0px صورة طبيعية حادة):</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="1"
                  value={blurLevel}
                  onChange={(e) => setBlurLevel(Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {/* Texts Editing */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-white/10">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-200">شارة الإنجاز العلوية (Badge):</label>
                <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                  <input
                    type="checkbox"
                    checked={showBadge}
                    onChange={(e) => setShowBadge(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>إظهار الشارة</span>
                </label>
              </div>
              <Input
                value={badgeText}
                onChange={(e) => setBadgeText(e.target.value)}
                placeholder="يوم جديد. فرصة جديدة"
              />
              <Input
                value={badgeTextEn}
                onChange={(e) => setBadgeTextEn(e.target.value)}
                placeholder="A new day. A new chance"
                dir="ltr"
              />

              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-gray-200">العنوان الرئيسي المكتوب على الصورة:</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="ما تزرعه اليوم تحصده غداً"
                />
                <Input
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="What you plant today, you harvest tomorrow"
                  dir="ltr"
                />
              </div>

              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-gray-200">الوصف التحفيزي الفرعي:</label>
                <Textarea
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  rows={2}
                  placeholder="التخطيط هو الجسر الواصل بين أحلامك وإنجازاتك الحقيقية"
                />
                <Textarea
                  value={subtitleEn}
                  onChange={(e) => setSubtitleEn(e.target.value)}
                  rows={2}
                  placeholder="Planning is the bridge between your dreams and your achievements"
                  dir="ltr"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CARDS CONTROL */}
        {activeTab === 'cards' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Daily Commitment Card Settings */}
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-cyan-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sun className="w-5 h-5 text-cyan-400" />
                  <span className="font-bold text-sm text-white">بطاقة «الالتزام اليومي»</span>
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-cyan-300">
                  <input
                    type="checkbox"
                    checked={dailyEnabled}
                    onChange={(e) => setDailyEnabled(e.target.checked)}
                    className="w-4 h-4 accent-cyan-400 cursor-pointer"
                  />
                  <span>{dailyEnabled ? 'ظاهرة للمستخدمين' : 'مخفية'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-bold">عنوان البطاقة:</label>
                  <Input
                    value={dailyTitle}
                    onChange={(e) => setDailyTitle(e.target.value)}
                    placeholder="الإلتزام اليومي"
                  />
                  <Input
                    value={dailyTitleEn}
                    onChange={(e) => setDailyTitleEn(e.target.value)}
                    placeholder="Daily commitment"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-bold">نص إرشادي مخصص (اختياري):</label>
                  <Input
                    value={dailyHelper}
                    onChange={(e) => setDailyHelper(e.target.value)}
                    placeholder="اتركه فارغاً للاعتماد على الحساب التلقائي"
                  />
                  <Input
                    value={dailyHelperEn}
                    onChange={(e) => setDailyHelperEn(e.target.value)}
                    placeholder="Leave empty for the automatic calculation"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            {/* Monthly Commitment Card Settings */}
            <div className="p-4 rounded-2xl bg-slate-900/60 border border-purple-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-purple-400" />
                  <span className="font-bold text-sm text-white">بطاقة «الالتزام الشهري»</span>
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-purple-300">
                  <input
                    type="checkbox"
                    checked={monthlyEnabled}
                    onChange={(e) => setMonthlyEnabled(e.target.checked)}
                    className="w-4 h-4 accent-purple-400 cursor-pointer"
                  />
                  <span>{monthlyEnabled ? 'ظاهرة للمستخدمين' : 'مخفية'}</span>
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-bold">عنوان البطاقة:</label>
                  <Input
                    value={monthlyTitle}
                    onChange={(e) => setMonthlyTitle(e.target.value)}
                    placeholder="الإلتزام الشهري"
                  />
                  <Input
                    value={monthlyTitleEn}
                    onChange={(e) => setMonthlyTitleEn(e.target.value)}
                    placeholder="Monthly commitment"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs text-gray-400 font-bold">نص إرشادي مخصص (اختياري):</label>
                  <Input
                    value={monthlyHelper}
                    onChange={(e) => setMonthlyHelper(e.target.value)}
                    placeholder="اتركه فارغاً للاعتماد على الحساب التلقائي"
                  />
                  <Input
                    value={monthlyHelperEn}
                    onChange={(e) => setMonthlyHelperEn(e.target.value)}
                    placeholder="Leave empty for the automatic calculation"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FEATURES TOGGLE */}
        {activeTab === 'features' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <p className="text-xs text-gray-400">
              يمكنك تفعيل أو تعطيل أي من المميزات الحالية لمركز العادات الشهرية لجميع المستخدمين:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* AI Advisor */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-cyan-400" />
                  <div>
                    <div className="text-xs font-bold text-white">المساعد الذكي (AI Advisor)</div>
                    <div className="text-[11px] text-gray-400">زر التحليل الذكي للعادات في أعلى الصفحة</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowAi}
                  onChange={(e) => setAllowAi(e.target.checked)}
                  className="w-5 h-5 accent-cyan-400 cursor-pointer"
                />
              </div>

              {/* Sound Effects */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Volume2 className="w-5 h-5 text-amber-400" />
                  <div>
                    <div className="text-xs font-bold text-white">المؤثرات الصوتية (Chimes)</div>
                    <div className="text-[11px] text-gray-400">النغمات التوافقية عند إنجاز عادة</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowSound}
                  onChange={(e) => setAllowSound(e.target.checked)}
                  className="w-5 h-5 accent-amber-400 cursor-pointer"
                />
              </div>

              {/* Analytics Row */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BarChart3 className="w-5 h-5 text-indigo-400" />
                  <div>
                    <div className="text-xs font-bold text-white">كروت التحليلات الأربعة</div>
                    <div className="text-[11px] text-gray-400">رسم بياني، خريطة نشاط، وتوزيع الإنجاز</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowAnalytics}
                  onChange={(e) => setAllowAnalytics(e.target.checked)}
                  className="w-5 h-5 accent-indigo-400 cursor-pointer"
                />
              </div>

              {/* Bottom Carousel */}
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ImageIcon className="w-5 h-5 text-pink-400" />
                  <div>
                    <div className="text-xs font-bold text-white">شريط الكروت التحفيزية السفلي</div>
                    <div className="text-[11px] text-gray-400">الصور الدوارة مع مؤقت الـ 30 ثانية</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowCarousel}
                  onChange={(e) => setAllowCarousel(e.target.checked)}
                  className="w-5 h-5 accent-pink-400 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-800">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSaving}
          >
            إلغاء
          </Button>

          <Button
            type="button"
            variant="primary"
            onClick={handleSave}
            disabled={isSaving}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold px-6 shadow-[0_0_20px_rgba(34,211,238,0.3)] flex items-center gap-2"
          >
            {saveSuccess ? (
              <>
                <Check className="w-4 h-4" />
                <span>تم الحفظ في قاعدة البيانات!</span>
              </>
            ) : isSaving ? (
              <span>جاري الحفظ السحابي...</span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>حفظ التعديلات في Supabase</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
