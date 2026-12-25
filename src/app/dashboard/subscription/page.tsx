'use client'

import React, { useEffect, useState } from 'react'
import { ActivationEntry } from '@/components/subscriptions/ActivationEntry'
import { FreeModeNotice } from '@/components/subscriptions/FreeModeNotice'
import { useDateFormat } from '@/contexts/DateFormatContext'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { CurrencySelector } from '@/components/CurrencySelector'
import { createClient } from '@/lib/supabase/client'
import {
  Card,
  Button,
  Input,
  Modal,
  Badge,
  Select,
} from '@/components/ui'
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Upload,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Tag,
  ArrowRight,
  FileCheck,
  XCircle,
} from 'lucide-react'
import type {
  SubscriptionPlan,
  PaymentMethod,
  PaymentRequest,
  Subscription,
  Coupon,
} from '@/types/database'
import { useLanguage, useTr } from '@/contexts/LanguageContext'
import { usePlanFeatures } from '@/hooks/usePlanFeatures'
import { useSubscriptionsMaster } from '@/lib/subscriptionsPolicy'

export default function SubscriptionPage() {
  const tr = useTr()
  const { locale } = useLanguage()
  const dayNumber = (n: number) => new Intl.NumberFormat(locale === 'ar' ? 'ar-EG' : 'en').format(n)
  const { fmtDate } = useDateFormat()
  const { user } = useAuth()
  const { currentCountry, formatPrice, convertFromBaseUSD } = useCurrency()
  const { isTrial, trialDaysLeft, trialEndsAt, hasPlan } = usePlanFeatures()
  const { enabled: subscriptionsEnabled } = useSubscriptionsMaster()
  const supabase = createClient()

  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [activeSubscription, setActiveSubscription] = useState<Subscription | null>(null)
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Payment Checkout Modal State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [isYearly, setIsYearly] = useState(false)
  // Two plans only: the basic plan (daily schedule + monthly habits) and pro (+ spirituality).
  const [selectedTier, setSelectedTier] = useState<'basic' | 'pro'>('pro')
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null)

  // Coupon State
  const [couponCode, setCouponCode] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null)
  const [couponError, setCouponError] = useState<string | null>(null)

  // Proof Upload State
  const [proofFile, setProofFile] = useState<File | null>(null)
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false)
  const [submissionSuccess, setSubmissionSuccess] = useState(false)
  const [paymentError, setPaymentError] = useState<string | null>(null)

  // Load Data
  const loadSubscriptionData = async () => {
    if (!user) return
    setIsLoading(true)

    try {
      // 1. Fetch Plans
      const { data: plansData } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)

      const activePlans = (plansData || []).slice().sort((a: any, b: any) => Number(a.price_monthly) - Number(b.price_monthly))
      setPlans(activePlans)
      if (activePlans.length > 0) {
        setSelectedPlan(selectedTier === 'pro' ? activePlans[activePlans.length - 1] : activePlans[0])
      }

      // 2. Fetch Active Payment Methods
      const { data: methodsData } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      setPaymentMethods(methodsData || [])
      if (methodsData && methodsData.length > 0) {
        setSelectedMethod(methodsData[0])
      }

      // 3. Fetch User Active Subscription (Safe limit 1)
      const { data: subData } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('end_date', { ascending: false })
        .limit(1)

      setActiveSubscription(subData && subData.length > 0 ? subData[0] : null)

      // 4. Fetch User Payment Requests
      const { data: requestsData } = await supabase
        .from('payment_requests')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      setPaymentRequests(requestsData || [])
    } catch (err) {
      console.error('Error fetching subscription data:', err)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSubscriptionData()
  }, [user])

  useEffect(() => {
    if (plans.length === 0) return
    const sorted = plans.slice().sort((a: any, b: any) => Number(a.price_monthly) - Number(b.price_monthly))
    setSelectedPlan(selectedTier === 'pro' ? sorted[sorted.length - 1] : sorted[0])
  }, [selectedTier, plans])

  // Price Calculation tailored to user's Arab country with Coupon
  const tierPlans = currentCountry.plans
  const countryMonthly = selectedTier === 'pro' ? tierPlans.proMonthly : tierPlans.basicMonthly
  const countryYearly = selectedTier === 'pro' ? tierPlans.proYearly : tierPlans.basicYearly
  const rawPrice = isYearly ? countryYearly : countryMonthly

  let discountAmount = 0
  if (appliedCoupon) {
    if (appliedCoupon.discount_type === 'percentage') {
      discountAmount = (rawPrice * appliedCoupon.discount_value) / 100
    } else {
      discountAmount = appliedCoupon.discount_value
    }
  }
  const finalPrice = Math.max(0, rawPrice - discountAmount)

  // Apply Coupon Code
  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return
    setCouponError(null)

    try {
      const { data: coupon, error } = await supabase
        .from('coupons')
        .select('*')
        .eq('code', couponCode.trim().toUpperCase())
        .eq('is_active', true)
        .single()

      if (error || !coupon) {
        setCouponError(tr('رمز الكوبون غير صحيح أو منتهي الصلاحية.'))
        return
      }

      // Check max uses
      if (coupon.max_uses && coupon.used_count >= coupon.max_uses) {
        setCouponError(tr('عذرًا، لقد تم استنفاد الحد الأقصى لاستخدام هذا الكوبون.'))
        return
      }

      setAppliedCoupon(coupon)
    } catch (err) {
      setCouponError(tr('تعذر التحقق من الكوبون.'))
    }
  }

  // Convert image file to optimized Base64 Data URL (ensures image is ALWAYS viewable)
  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const rawUrl = e.target?.result as string
        if (file.type.startsWith('image/')) {
          const img = new Image()
          img.onload = () => {
            const maxDim = 1200
            let w = img.width
            let h = img.height
            if (w > maxDim || h > maxDim) {
              if (w > h) {
                h = Math.round((h * maxDim) / w)
                w = maxDim
              } else {
                w = Math.round((w * maxDim) / h)
                h = maxDim
              }
            }
            const canvas = document.createElement('canvas')
            canvas.width = w
            canvas.height = h
            const ctx = canvas.getContext('2d')
            if (ctx) {
              ctx.drawImage(img, 0, 0, w, h)
              resolve(canvas.toDataURL('image/jpeg', 0.85))
              return
            }
            resolve(rawUrl)
          }
          img.onerror = () => resolve(rawUrl)
          img.src = rawUrl
        } else {
          resolve(rawUrl)
        }
      }
      reader.onerror = () => resolve('')
      reader.readAsDataURL(file)
    })
  }

  // State for image preview before upload
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null)

  // Submit Payment Request with Proof
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedPlan || !selectedMethod) return

    if (!proofFile) {
      setPaymentError(tr('يرجى إرفاق صورة إيصال التحويل أو لقطة الشاشة لإتمام الطلب.'))
      return
    }

    const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
    if (!ALLOWED_TYPES.includes(proofFile.type)) {
      setPaymentError(tr('صيغة الملف غير مدعومة. يرجى رفع صورة بصيغة JPG أو PNG أو WEBP فقط.'))
      return
    }

    if (proofFile.size > 5 * 1024 * 1024) {
      setPaymentError(tr('حجم الملف كبير جداً. الحد الأقصى المسموح به هو 5 ميجابايت.'))
      return
    }

    setIsSubmittingPayment(true)
    setPaymentError(null)

    try {
      // 1. Generate guaranteed high-res Base64 Data URL (Never 404s!)
      const base64Data = await convertFileToBase64(proofFile)
      let proofUrl = base64Data || ''

      // 2. Attempt Supabase Storage upload as primary if bucket exists
      try {
        const fileExt = proofFile.name.split('.').pop() || 'jpg'
        const fileName = `${user.id}/${Date.now()}.${fileExt}`

        const { data: uploadData, error: uploadErr } = await supabase.storage
          .from('payment_proofs')
          .upload(fileName, proofFile, {
            cacheControl: '3600',
            upsert: true,
          })

        if (!uploadErr && uploadData) {
          const { data: publicUrl } = supabase.storage
            .from('payment_proofs')
            .getPublicUrl(fileName)
          if (publicUrl?.publicUrl) {
            proofUrl = publicUrl.publicUrl
          }
        }
      } catch (storageErr) {
        console.warn('Supabase storage upload bypassed; saved base64 image directly:', storageErr)
      }

      // 2. Insert into payment_requests table with 'pending' status
      const { data: newPaymentReq, error: requestError } = await supabase
        .from('payment_requests')
        .insert({
          user_id: user.id,
          plan_id: selectedPlan.id,
          is_yearly: isYearly,
          coupon_id: appliedCoupon?.id || null,
          payment_method_id: selectedMethod.id,
          amount: finalPrice,
          currency: currentCountry.currencySymbol || 'SAR',
          proof_url: proofUrl,
          status: 'pending',
        })
        .select()
        .single()

      if (requestError) throw requestError

      setSubmissionSuccess(true)
      if (newPaymentReq) {
        setPaymentRequests((prev) => [newPaymentReq, ...prev])
      }
      await loadSubscriptionData()
    } catch (err: any) {
      setPaymentError(err.message || tr('حدث خطأ أثناء إرسال طلب الدفع.'))
    } finally {
      setIsSubmittingPayment(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Page Header with Country & Currency Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug flex items-start gap-2">
            <CreditCard className="w-6 h-6 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span className="min-w-0">{tr('الاشتراكات وخطط الأسعار للوطن العربي')}</span>
          </h1>
          <p className="text-sm text-gray-300 mt-1.5">
{tr('اختر الباقة المناسبة وقم بالدفع بالعملة والوسيلة المحلية في دولتك')}
</p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span className="text-xs text-gray-500 hidden sm:inline">{tr('دولة الدفع:')}</span>
          <CurrencySelector />
        </div>
      </div>

      {!subscriptionsEnabled && <FreeModeNotice />}

      {subscriptionsEnabled && <ActivationEntry endDate={activeSubscription?.end_date ?? null} />}

      {/* Country Notice Strip */}
      <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center justify-between gap-3 text-xs text-emerald-900 dark:text-emerald-200">
        <div className="flex items-center gap-2">
          <span className="text-xl">{currentCountry.flag}</span>
          <span>
            <strong>{tr('الأسعار معروضة بـ')} {tr(currentCountry.currencyName)} ({tr(currentCountry.currencySymbol)}):</strong>{' '}
            {tr('طرق الدفع المتاحة في')} {tr(currentCountry.name)}: {currentCountry.paymentMethods.map((m) => tr(m)).join(' • ')}
          </span>
        </div>
      </div>

      {/* Active Subscription Banner */}
      {activeSubscription ? (
        <Card className="p-6 bg-gradient-to-l from-emerald-600 to-teal-700 text-white shadow-lg shadow-emerald-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-emerald-200" />
                <h3 className="text-xl font-bold">{tr('اشتراكك مفعل حاليًا!')}</h3>
              </div>
              <p className="text-sm text-emerald-100 mt-1">
                {tr('ينتهي اشتراكك في:')} {fmtDate(new Date(activeSubscription.end_date))}
              </p>
            </div>
            <Badge variant="outline" className="bg-white/20 text-white border-white/40 self-start sm:self-auto">
              {activeSubscription.is_yearly ? 'اشتراك سنوي' : 'اشتراك شهري'}
            </Badge>
          </div>
        </Card>
      ) : (
        isTrial ? (
          <Card className="p-6 bg-gradient-to-l from-indigo-600 to-purple-700 text-white shadow-lg shadow-indigo-500/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-6 h-6 text-indigo-200" />
                  <h3 className="text-lg font-bold">{tr('أنت في تجربة برو المجانية')}</h3>
                </div>
                <p className="text-sm text-indigo-100 mt-1">
                  {tr('فاضل')} <strong>{dayNumber(trialDaysLeft)}</strong> {trialDaysLeft === 1 ? tr('يوم') : tr('أيام')}
                  {trialEndsAt ? ` — ${tr('تنتهي في')} ${fmtDate(new Date(trialEndsAt))}` : ''}
                </p>
                <p className="text-xs text-indigo-200 mt-1.5">
                  {tr('بعد كده تختار باقتك (٣٠ أو ٥٠ ج.م) — مفيش تجديد أوتوماتيك ومفيش أي خصم من غير موافقتك.')}
                </p>
              </div>
              <Badge variant="outline" className="bg-white/20 text-white border-white/40 self-start sm:self-auto whitespace-nowrap">
                {tr('٧ أيام برو مجانًا')}
              </Badge>
            </div>
          </Card>
        ) : (
          <Card className="p-5 bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/40 flex items-start gap-3 text-amber-800 dark:text-amber-300">
            <Clock className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm leading-relaxed">
              {tr('مفيش اشتراك نشط على حسابك دلوقتي. اختار باقتك من تحت (الأساسية ٣٠ ج.م أو برو ٥٠ ج.م) والروحانيات والجداول هتفتح فور التفعيل.')}
            </p>
          </Card>
        )
      )}

      {/* Billing period toggle */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-900/70 border border-white/10">
          <button
            type="button"
            onClick={() => setIsYearly(false)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
              !isYearly ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:text-white'
            }`}
          >
            {tr('شهري')}
          </button>
          <button
            type="button"
            onClick={() => setIsYearly(true)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
              isYearly ? 'bg-indigo-600 text-white' : 'text-gray-300 hover:text-white'
            }`}
          >
            {tr('سنوي')}
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black">
              {tr('شهرين هدية')}
            </span>
          </button>
        </div>
      </div>

      {/* Two plans: basic and pro */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {([
          {
            key: 'basic' as const,
            name: tr('الباقة الأساسية'),
            tag: tr('لتنظيم يومك'),
            desc: tr('الجدول اليومي والعادات الشهرية'),
            monthly: tierPlans.basicMonthly,
            yearly: tierPlans.basicYearly,
            features: [
              tr('الجدول اليومي الكامل'),
              tr('العادات الشهرية'),
              tr('إحصائيات الأداء ومعدل الاستمرارية'),
            ],
          },
          {
            key: 'pro' as const,
            name: tr('باقة برو'),
            tag: tr('كل حاجة + الروحانيات'),
            desc: tr('كل مميزات الأساسية مع الروحانيات كاملة'),
            monthly: tierPlans.proMonthly,
            yearly: tierPlans.proYearly,
            features: [
              tr('كل مميزات الباقة الأساسية'),
              tr('الروحانيات كاملة (القرآن، الأذكار، الورد، الصيام، الصدقة)'),
              tr('أولوية في الدعم الفني'),
            ],
          },
        ]).map((tier) => {
          const price = isYearly ? tier.yearly : tier.monthly
          const fullPrice = isYearly ? tier.monthly * 12 : null
          const isPro = tier.key === 'pro'
          return (
            <Card
              key={tier.key}
              className={`p-8 flex flex-col justify-between border-2 transition-all ${
                isPro ? 'border-indigo-600 relative shadow-xl' : 'border-transparent hover:border-indigo-500'
              }`}
            >
              {isPro && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-l from-indigo-600 to-purple-600 text-white text-[11px] font-bold shadow-md">
                  {tr('الأكثر شمولاً')}
                </div>
              )}
              <div>
                <div className="flex justify-between items-center mb-4 mt-1">
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white">{tier.name}</h3>
                  <Badge variant={isPro ? 'success' : 'info'}>{tier.tag}</Badge>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{tier.desc}</p>

                <div className="flex items-baseline gap-1 mb-2">
                  {subscriptionsEnabled ? (
                    <>
                      <span className="text-4xl font-black text-gray-900 dark:text-white">{formatPrice(price)}</span>
                      <span className="text-sm text-gray-500">{isYearly ? tr('/ سنوياً') : tr('/ شهرياً')}</span>
                      {fullPrice != null && (
                        <span className="text-xs text-gray-400 line-through ms-2">{formatPrice(fullPrice)}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-4xl font-black text-emerald-600 dark:text-emerald-400">{tr('مجاني')}</span>
                  )}
                </div>
                {isYearly && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mb-4">
                    {tr('توفير شهرين')}
                  </p>
                )}

                <ul className="space-y-3 text-xs text-gray-700 dark:text-gray-200 mb-8 mt-4">
                  {tier.features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <CheckCircle2 className={`w-4 h-4 flex-shrink-0 ${isPro ? 'text-indigo-600' : 'text-emerald-500'}`} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                variant={isPro ? 'primary' : 'outline'}
                fullWidth
                disabled={!subscriptionsEnabled}
                onClick={() => {
                  setSelectedTier(tier.key)
                  setSubmissionSuccess(false)
                  setIsCheckoutOpen(true)
                }}
              >
                {subscriptionsEnabled ? `${tr('اختيار')} ${tier.name}` : tr('مفتوحة للجميع مجانًا')}
              </Button>
            </Card>
          )
        })}
      </div>

      {/* Payment Requests History */}
      <Card className="p-6">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-4">
{tr('سجل طلبات الدفع والتحويل')}
</h3>

        {paymentRequests.length === 0 ? (
          <p className="text-xs text-gray-500 text-center py-6">
{tr('لا توجد طلبات دفع مسجلة مسبقًا.')}
</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {paymentRequests.map((req) => (
              <div key={req.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-gray-900 dark:text-white">
                      {tr('طلب اشتراك')} {req.is_yearly ? tr('سنوي') : tr('شهري')}
                    </span>
                    <Badge
                      variant={
                        req.status === 'approved'
                          ? 'success'
                          : req.status === 'rejected'
                          ? 'danger'
                          : 'warning'
                      }
                    >
                      {req.status === 'approved'
                        ? 'معتمد ومفعل'
                        : req.status === 'rejected'
                        ? 'مرفوض'
                        : 'قيد المراجعة'}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {tr('المبلغ:')} {req.amount} {req.currency || 'SAR'} | {tr('التاريخ:')}{' '}
                    {fmtDate(new Date(req.created_at))}
                  </p>
                  {req.rejection_reason && (
                    <p className="text-xs text-red-500 mt-1">
                      {tr('سبب الرفض:')} {req.rejection_reason}
                    </p>
                  )}
                </div>

                {req.proof_url && (
                  <span className="text-xs text-indigo-600 dark:text-indigo-400">
{tr('تم إرفاق الإيصال بنجاح')}
</span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Manual Payment Checkout Modal */}
      <Modal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        title={tr('تأكيد الاشتراك والدفع اليدوي')}
        size="lg"
      >
        {submissionSuccess ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <FileCheck className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
{tr('تم استلام إيصال التحويل بنجاح!')}
</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-6">
{tr('طلبك الآن قيد المراجعة لدى فريق الإدارة. بنراجع الإيصال يدويًا وبعدها بنفعّل اشتراكك، ومش بنخصم أي حاجة قبل التأكد.')}
</p>
            <Button variant="primary" onClick={() => setIsCheckoutOpen(false)}>
{tr('تم، العودة إلى لوحة التحكم')}
</Button>
          </div>
        ) : (
          <form onSubmit={handleSubmitPayment} className="space-y-5">
            {paymentError && (
              <div className="p-3.5 rounded-xl bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{paymentError}</span>
              </div>
            )}

            {/* Plan Summary */}
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
              <div className="flex justify-between items-center text-sm mb-2">
                <span className="text-gray-600 dark:text-gray-400">{tr('الباقة المختارة:')}</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {selectedTier === 'pro' ? tr('باقة برو') : tr('الباقة الأساسية')} · {isYearly ? tr('سنوي') : tr('شهري')}
                </span>
              </div>
              <div className="flex justify-between items-center text-sm mb-2">
                <span className="text-gray-600 dark:text-gray-400">{tr('السعر الأساسي:')}</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {formatPrice(rawPrice)}
                </span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between items-center text-sm mb-2 text-emerald-600">
                  <span>{tr('الخصم المطبق')} ({appliedCoupon.code}):</span>
                  <span>- {formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-base font-bold pt-2 border-t border-gray-200 dark:border-gray-700 text-indigo-600 dark:text-indigo-400">
                <span>{tr('المبلغ المطلوب تحويله:')}</span>
                <span className="text-xl font-extrabold">{formatPrice(finalPrice)}</span>
              </div>
            </div>

            {/* Coupon Code Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
{tr('هل لديك كود خصم أو كوبون؟')}
</label>
              <div className="flex gap-2">
                <Input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder={tr('أدخل رمز الكوبون...')}
                  className="uppercase text-xs"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleApplyCoupon}
                  className="flex-shrink-0"
                >
{tr('تطبيق')}
</Button>
              </div>
              {couponError && <p className="text-xs text-red-500">{couponError}</p>}
              {appliedCoupon && (
                <p className="text-xs text-emerald-600 font-semibold">
{tr('تم تطبيق الخصم بنجاح!')}
</p>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
{tr('اختر طريقة التحويل المناسبة لك *')}
</label>
              <div className="space-y-2">
                {paymentMethods.map((method) => (
                  <label
                    key={method.id}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      selectedMethod?.id === method.id
                        ? 'border-indigo-600 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-gray-200 dark:border-gray-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_method"
                      checked={selectedMethod?.id === method.id}
                      onChange={() => setSelectedMethod(method)}
                      className="mt-1 text-indigo-600 focus:ring-indigo-500"
                    />
                    <div>
                      <p className="text-sm font-bold text-gray-900 dark:text-white">
                        {method.name_ar}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                        {method.instructions}
                      </p>
                      {/* Account Details Box */}
                      {method.account_details && (
                        <div className="mt-2 p-2.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 text-xs space-y-1">
                          {Object.entries(method.account_details).map(([k, v]) => (
                            <div key={k} className="flex justify-between">
                              <span className="text-gray-400">{k}:</span>
                              <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                                {String(v)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Receipt Upload Input */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
{tr('رفع صورة إيصال التحويل البنكي أو لقطة الشاشة *')}
</label>
              <div className="border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-2xl p-6 text-center hover:border-indigo-400 transition-colors">
                <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  onChange={async (e) => {
                    const f = e.target.files?.[0] || null
                    if (f) {
                      const ALLOWED = ['image/jpeg', 'image/png', 'image/webp']
                      if (!ALLOWED.includes(f.type)) {
                        setPaymentError(tr('يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP فقط.'))
                        e.target.value = ''
                        setProofFile(null)
                        setProofPreviewUrl(null)
                        return
                      }
                      if (f.size > 5 * 1024 * 1024) {
                        setPaymentError(tr('حجم الصورة كبير جداً، الحد الأقصى هو 5 ميجابايت.'))
                        e.target.value = ''
                        setProofFile(null)
                        setProofPreviewUrl(null)
                        return
                      }
                      setPaymentError(null)
                      setProofFile(f)
                      const prev = await convertFileToBase64(f)
                      setProofPreviewUrl(prev)
                    } else {
                      setProofFile(null)
                      setProofPreviewUrl(null)
                    }
                  }}
                  className="text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                />
                {proofFile && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-semibold text-emerald-600">
                      ✓ {tr('تم اختيار الملف:')} {proofFile.name} ({(proofFile.size / 1024).toFixed(0)} {tr('ك.ب')})
                    </p>
                    {proofPreviewUrl && (
                      <div className="inline-block p-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden shadow-sm">
                        <img
                          src={proofPreviewUrl}
                          alt={tr('معاينة إيصال التحويل')}
                          className="h-28 max-w-xs object-contain rounded-lg mx-auto"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCheckoutOpen(false)}
              >
{tr('إلغاء')}
</Button>
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmittingPayment}
              >
{tr('تأكيد وإرسال طلب الدفع')}
</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
