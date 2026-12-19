'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, Button, Input, Textarea, Modal, Badge } from '@/components/ui'
import { AdminHubSettingsModal } from '@/components/habits/AdminHubSettingsModal'
import {
  Sparkles,
  Plus,
  Edit2,
  Trash2,
  Image as ImageIcon,
  Check,
  AlertCircle,
  Eye,
  Sliders,
  Volume2,
  Settings,
  Layers,
  Calendar,
  Sun,
} from 'lucide-react'
import type { MotivationalContent, MonthlyHabitsHubAdminConfig } from '@/types/database'

const DEFAULT_HUB_CONFIG: MonthlyHabitsHubAdminConfig = {
  hero_banner: {
    image_url:
      'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=95',
    badge_text: 'يوم جديد. فرصة جديدة',
    title: 'ما تزرعه اليوم تحصده غداً',
    subtitle: 'التخطيط هو الجسر الواصل بين أحلامك وإنجازاتك الحقيقية',
    height_px: 350,
    overlay_opacity: 10,
    blur_level: 0,
    show_badge: true,
  },
  daily_commitment: {
    enabled: true,
    title: 'الإلتزام اليومي',
    custom_helper_text: '',
  },
  monthly_commitment: {
    enabled: true,
    title: 'الإلتزام الشهري',
    custom_helper_text: '',
  },
  features: {
    allow_ai_advisor: true,
    allow_sound_effects: true,
    allow_bottom_carousel: true,
    allow_analytics_row: true,
  },
}

export default function AdminMotivationPage() {
  const supabase = createClient()
  const [items, setItems] = useState<MotivationalContent[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Hub Admin Config State
  const [hubConfig, setHubConfig] = useState<MonthlyHabitsHubAdminConfig>(DEFAULT_HUB_CONFIG)
  const [isHubModalOpen, setIsHubModalOpen] = useState(false)

  // Edit / Add Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<MotivationalContent | null>(null)
  const [title, setTitle] = useState('')
  const [titleEn, setTitleEn] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [category, setCategory] = useState<'nature' | 'cosmic' | 'cinematic' | 'fantasy' | 'mixed'>('cinematic')
  const [quoteAr, setQuoteAr] = useState('')
  const [quoteEn, setQuoteEn] = useState('')
  const [quoteSubtext, setQuoteSubtext] = useState('')
  const [quoteSubtextEn, setQuoteSubtextEn] = useState('')
  const [milestoneTrigger, setMilestoneTrigger] = useState<'start_of_day' | 'progress_50' | 'completed_100' | 'streak' | 'returning' | 'all'>('all')
  const [isActive, setIsActive] = useState(true)
  const [sortOrder, setSortOrder] = useState(1)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Load Motivational Items
  const loadContent = async () => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase
        .from('motivational_content')
        .select('*')
        .order('sort_order', { ascending: true })

      if (error) throw error
      setItems(data || [])

      // Load Hub Admin Settings
      const { data: hubData } = await supabase
        .from('site_settings')
        .select('value')
        .eq('key', 'monthly_habits_hub')
        .maybeSingle()

      if (hubData?.value) {
        setHubConfig((prev) => ({
          ...prev,
          ...(hubData.value as MonthlyHabitsHubAdminConfig),
          hero_banner: {
            ...prev.hero_banner,
            ...((hubData.value as any)?.hero_banner || {}),
          },
          daily_commitment: {
            ...prev.daily_commitment,
            ...((hubData.value as any)?.daily_commitment || {}),
          },
          monthly_commitment: {
            ...prev.monthly_commitment,
            ...((hubData.value as any)?.monthly_commitment || {}),
          },
          features: {
            ...prev.features,
            ...((hubData.value as any)?.features || {}),
          },
        }))
      }
    } catch (err) {
      console.error('Error fetching motivational content:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadContent()
  }, [])

  const handleOpenAdd = () => {
    setEditingItem(null)
    setTitle('')
    setImageUrl('')
    setCategory('cinematic')
    setQuoteAr('')
    setQuoteSubtext('')
    setMilestoneTrigger('all')
    setIsActive(true)
    setSortOrder(items.length + 1)
    setIsModalOpen(true)
  }

  const handleOpenEdit = (item: MotivationalContent) => {
    setEditingItem(item)
    setTitle(item.title)
    setTitleEn(item.title_en || '')
    setImageUrl(item.image_url)
    setCategory(item.category)
    setQuoteAr(item.quote_ar)
    setQuoteEn(item.quote_en || '')
    setQuoteSubtext(item.quote_subtext || '')
    setQuoteSubtextEn(item.quote_subtext_en || '')
    setMilestoneTrigger(item.milestone_trigger)
    setIsActive(item.is_active)
    setSortOrder(item.sort_order)
    setIsModalOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('motivational_content')
          .update({
            title,
            image_url: imageUrl,
            category,
            quote_ar: quoteAr,
            quote_en: quoteEn || null,
            quote_subtext: quoteSubtext || null,
            quote_subtext_en: quoteSubtextEn || null,
            title_en: titleEn || null,
            milestone_trigger: milestoneTrigger,
            is_active: isActive,
            sort_order: Number(sortOrder),
          })
          .eq('id', editingItem.id)

        if (error) throw error
      } else {
        const { error } = await supabase.from('motivational_content').insert({
          title,
          image_url: imageUrl,
          category,
          quote_ar: quoteAr,
          quote_en: quoteEn || null,
          quote_subtext: quoteSubtext || null,
          quote_subtext_en: quoteSubtextEn || null,
          title_en: titleEn || null,
          milestone_trigger: milestoneTrigger,
          is_active: isActive,
          sort_order: Number(sortOrder),
        })

        if (error) throw error
      }

      await loadContent()
      setIsModalOpen(false)
    } catch (err) {
      console.error('Failed to save motivational item:', err)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذه البطاقة التحفيزية؟')) return

    try {
      const { error } = await supabase
        .from('motivational_content')
        .delete()
        .eq('id', id)

      if (error) throw error
      setItems((prev) => prev.filter((item) => item.id !== id))
    } catch (err) {
      console.error('Failed to delete motivational content:', err)
    }
  }

  return (
    <div className="space-y-6 font-cairo text-right">
      {/* 1. Hub Master Configuration Card (Hero Banner, Cards & Features) */}
      <div className="rounded-2xl border border-cyan-500/30 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-6 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-400/30">
              <Settings className="w-3.5 h-3.5 text-cyan-400 animate-spin-slow" />
              <span>التحكم المباشر في مركز متابعة العادات الشهرية</span>
            </div>
            <h2 className="text-xl font-black mt-2 text-white">
              إعدادات البانر والصورة التحفيزية وبطاقات الالتزام
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              تحكم كامل في صورة البانر وارتفاعها ونقائها، والنصوص المعروضة، وإظهار أو إخفاء بطاقتي الالتزام والمميزات.
            </p>
          </div>

          <Button
            onClick={() => setIsHubModalOpen(true)}
            className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-5 shadow-[0_0_20px_rgba(34,211,238,0.35)] flex items-center gap-2"
          >
            <Sliders className="w-4 h-4" />
            <span>تخصيص الواجهة والتحكم الشامل</span>
          </Button>
        </div>

        {/* Live Status Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          {/* Banner Status */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
            <span className="text-[11px] text-gray-400 block font-bold">الصورة والارتفاع الحالي:</span>
            <div className="text-sm font-black text-cyan-300">
              {hubConfig.hero_banner.height_px || 350}px (تعتيم: {hubConfig.hero_banner.overlay_opacity || 0}%)
            </div>
            <div className="text-[11px] text-gray-300 truncate" title={hubConfig.hero_banner.title}>
              «{hubConfig.hero_banner.title}»
            </div>
          </div>

          {/* Daily Card Status */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
            <span className="text-[11px] text-gray-400 block font-bold">بطاقة «الالتزام اليومي»:</span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  hubConfig.daily_commitment.enabled !== false ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
              <span className="text-sm font-black text-white">
                {hubConfig.daily_commitment.enabled !== false ? 'مفعلة وظاهرة' : 'مخفية'}
              </span>
            </div>
            <div className="text-[11px] text-gray-400">{hubConfig.daily_commitment.title || 'الإلتزام اليومي'}</div>
          </div>

          {/* Monthly Card Status */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
            <span className="text-[11px] text-gray-400 block font-bold">بطاقة «الالتزام الشهري»:</span>
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full ${
                  hubConfig.monthly_commitment.enabled !== false ? 'bg-emerald-400' : 'bg-red-400'
                }`}
              />
              <span className="text-sm font-black text-white">
                {hubConfig.monthly_commitment.enabled !== false ? 'مفعلة وظاهرة' : 'مخفية'}
              </span>
            </div>
            <div className="text-[11px] text-gray-400">{hubConfig.monthly_commitment.title || 'الإلتزام الشهري'}</div>
          </div>

          {/* Features Status */}
          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 space-y-1">
            <span className="text-[11px] text-gray-400 block font-bold">المميزات المفعلة:</span>
            <div className="text-[11px] text-gray-300 space-y-0.5">
              <div>ذكاء اصطناعي AI: {hubConfig.features.allow_ai_advisor !== false ? '✅' : '❌'}</div>
              <div>نغمات صوتية: {hubConfig.features.allow_sound_effects !== false ? '✅' : '❌'}</div>
              <div>تحليلات ورسوم: {hubConfig.features.allow_analytics_row !== false ? '✅' : '❌'}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Motivational Cards Library Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="text-lg font-black text-gray-900 dark:text-white flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-cyan-500" />
            <span>مكتبة البطاقات والصور التحفيزية</span>
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            البطاقات التي تتناوب تلقائياً في شريط الكروت التحفيزية السفلي مع كل 30 ثانية أو عند تحقيق إنجاز.
          </p>
        </div>

        <Button
          onClick={handleOpenAdd}
          className="bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs"
        >
          <Plus className="w-4 h-4 ml-1.5" />
          <span>إضافة بطاقة تحفيزية جديدة</span>
        </Button>
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 overflow-hidden shadow-sm flex flex-col justify-between"
          >
            {/* Image Preview Banner */}
            <div
              className="h-44 w-full bg-cover bg-center relative flex flex-col justify-between p-3"
              style={{ backgroundImage: `url('${item.image_url}')` }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="relative z-10 flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-black/60 text-white text-[10px] font-bold backdrop-blur-md">
                  الترتيب: {item.sort_order}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    item.is_active
                      ? 'bg-emerald-500 text-white'
                      : 'bg-gray-600 text-gray-200'
                  }`}
                >
                  {item.is_active ? 'نشط' : 'معطل'}
                </span>
              </div>

              <div className="relative z-10">
                <span className="text-[10px] text-cyan-300 font-bold block">
                  {item.category.toUpperCase()}
                </span>
                <h4 className="text-sm font-black text-white line-clamp-1 drop-shadow">
                  {item.title}
                </h4>
              </div>
            </div>

            {/* Quote details */}
            <div className="p-4 space-y-2 flex-1">
              <p className="text-xs font-bold text-gray-800 dark:text-gray-200 leading-snug">
                «{item.quote_ar}»
              </p>
              {item.quote_subtext && (
                <p className="text-[11px] text-gray-500 dark:text-gray-400">
                  {item.quote_subtext}
                </p>
              )}
              <div className="pt-2 flex items-center justify-between text-[11px] text-gray-500 border-t border-gray-100 dark:border-gray-800">
                <span>محفز الظهور:</span>
                <Badge variant="cyan" size="sm">
                  {item.milestone_trigger}
                </Badge>
              </div>
            </div>

            {/* Actions Footer */}
            <div className="p-3 bg-gray-50 dark:bg-gray-800/50 border-t border-gray-100 dark:border-gray-800 flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenEdit(item)}
                className="text-xs"
              >
                <Edit2 className="w-3.5 h-3.5 ml-1" />
                <span>تعديل</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleDelete(item.id)}
                className="text-xs text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 border-red-200"
              >
                <Trash2 className="w-3.5 h-3.5 ml-1" />
                <span>حذف</span>
              </Button>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'تعديل البطاقة التحفيزية' : 'إضافة بطاقة تحفيزية جديدة'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-right font-cairo">
          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              عنوان المشهد / الصورة *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: شروق الأمل في قمة الجبل"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              العنوان بالإنجليزي (English title)
            </label>
            <Input
              value={titleEn}
              onChange={(e) => setTitleEn(e.target.value)}
              placeholder="Mountain peak at sunrise"
              dir="ltr"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              رابط الصورة (Image URL) *
            </label>
            <Input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://images.unsplash.com/..."
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                التصنيف
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-bold"
              >
                <option value="cinematic">سينمائي (Cinematic)</option>
                <option value="cosmic">فضائي كوني (Cosmic)</option>
                <option value="nature">طبيعي (Nature)</option>
                <option value="fantasy">خيالي ملهم (Fantasy)</option>
                <option value="mixed">مختلط (Mixed)</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                مستوى الإنجاز المرتبط
              </label>
              <select
                value={milestoneTrigger}
                onChange={(e) => setMilestoneTrigger(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-xs font-bold"
              >
                <option value="all">في جميع الأوقات (All)</option>
                <option value="start_of_day">بداية اليوم (Start of Day)</option>
                <option value="progress_50">عند إنجاز 50%</option>
                <option value="completed_100">عند إتمام 100%</option>
                <option value="streak">سلسلة متواصلة (Streaks)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              الجملة التحفيزية الرئيسية *
            </label>
            <Input
              value={quoteAr}
              onChange={(e) => setQuoteAr(e.target.value)}
              placeholder="أنت أقوى من أعذارك واستمر في رحلتك نحو الأفضل"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              الجملة التحفيزية بالإنجليزي (English quote)
            </label>
            <Input
              value={quoteEn}
              onChange={(e) => setQuoteEn(e.target.value)}
              placeholder="You are stronger than your excuses"
              dir="ltr"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              النص التوضيحي الثانوي
            </label>
            <Textarea
              value={quoteSubtext}
              onChange={(e) => setQuoteSubtext(e.target.value)}
              placeholder="كل إنجاز صغير يقربك من النسخة التي تحلم بها."
              rows={2}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              النص التوضيحي بالإنجليزي (English subtext)
            </label>
            <Textarea
              value={quoteSubtextEn}
              onChange={(e) => setQuoteSubtextEn(e.target.value)}
              placeholder="Every small win brings you closer"
              rows={2}
              dir="ltr"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                ترتيب العرض
              </label>
              <Input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                min={1}
              />
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="activeItem"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-600 focus:ring-0 accent-cyan-600"
              />
              <label htmlFor="activeItem" className="text-xs font-bold text-gray-700 dark:text-gray-300">
                تفعيل البطاقة للمستخدمين
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              إلغاء
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-cyan-600 text-white font-bold">
              {isSubmitting ? 'جاري الحفظ...' : 'حفظ البطاقة التحفيزية'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Admin Hub Live Settings Modal */}
      <AdminHubSettingsModal
        isOpen={isHubModalOpen}
        onClose={() => setIsHubModalOpen(false)}
        currentConfig={hubConfig}
        onConfigSaved={(newCfg) => setHubConfig(newCfg)}
      />
    </div>
  )
}
