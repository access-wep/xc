'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { useCurrency } from '@/contexts/CurrencyContext'
import { Card, Button, Input, Badge } from '@/components/ui'
import { Wallet, CheckCircle2, Clock, XCircle, ArrowRight } from 'lucide-react'
import { useTr } from '@/contexts/LanguageContext'
import { FreeModeNotice } from '@/components/subscriptions/FreeModeNotice'
import { useSubscriptionsMaster } from '@/lib/subscriptionsPolicy'

interface ActivationRequest {
  id: string
  wallet_number: string
  amount: number
  transfer_date: string
  status: 'pending' | 'approved' | 'rejected'
  admin_note: string | null
  created_at: string
}

export default function ActivateSubscriptionPage() {
  const tr = useTr()
  const { user } = useAuth()
  const { currentCountry, formatPrice } = useCurrency()
  const supabase = createClient()
  const [walletNumber, setWalletNumber] = useState('')
  const [amount, setAmount] = useState('')
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10))
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'ok' | 'error'; text: string } | null>(null)
  const [requests, setRequests] = useState<ActivationRequest[]>([])
  const [plan, setPlan] = useState<{ id: string; price_monthly: number; price_yearly: number } | null>(null)
  const [isYearly, setIsYearly] = useState(false)
  const [payTo, setPayTo] = useState<{ label: string; number: string; instructions: string | null } | null>(null)
  const { enabled: subscriptionsEnabled } = useSubscriptionsMaster()

  const loadRequests = async () => {
    if (!user) return
    const { data } = await supabase
      .from('activation_requests')
      .select('id, wallet_number, amount, transfer_date, status, admin_note, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)
    setRequests((data as ActivationRequest[]) || [])
  }

  useEffect(() => {
    loadRequests()
    supabase
      .from('subscription_plans')
      .select('id, price_monthly, price_yearly')
      .eq('is_active', true)
      .order('price_monthly', { ascending: true })
      .limit(1)
      .then(({ data }) => setPlan(data && data[0] ? data[0] : null))

    // رقم الاستلام بيتقرأ من وسائل الدفع النشطة، ولو مفيش بيرجع للرقم المعتمد
    supabase
      .from('payment_methods')
      .select('name_ar, instructions, account_details')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .limit(1)
      .then(({ data }) => {
        const method = data && data[0] ? data[0] : null
        if (method) {
          const details = (method.account_details || {}) as Record<string, string>
          const number = details.phone_number || details.wallet_number || ''
          if (number) {
            setPayTo({ label: method.name_ar || 'المحفظة', number, instructions: method.instructions || null })
          }
        }
      })
  }, [user])

  const requiredAmount = isYearly ? currentCountry.yearlyPrice : currentCountry.monthlyPrice

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setMessage(null)

    const value = Number(amount.replace(',', '.'))
    if (!walletNumber.trim() || walletNumber.replace(/\D/g, '').length < 6) {
      setMessage({ type: 'error', text: tr('اكتب رقم المحفظة اللي حوّلت منه بشكل صحيح.') })
      return
    }
    if (!value || value <= 0) {
      setMessage({ type: 'error', text: tr('اكتب المبلغ اللي حوّلته.') })
      return
    }

    setSaving(true)
    const { error } = await supabase.from('activation_requests').insert({
      user_id: user.id,
      wallet_number: walletNumber.trim(),
      amount: value,
      transfer_date: transferDate,
      plan_id: plan?.id ?? null,
      is_yearly: isYearly,
      country_code: currentCountry.code,
    })
    setSaving(false)

    if (error) {
      setMessage({ type: 'error', text: error.message })
      return
    }
    setMessage({ type: 'ok', text: tr('تم إرسال الطلب. لو التحويل وصلك، التفعيل بيتم تلقائيًا خلال دقايق.') })
    setAmount('')
    loadRequests()
  }

  const statusBadge = (status: ActivationRequest['status']) => {
    if (status === 'approved') return <Badge variant="success">{tr('مفعّل')}</Badge>
    if (status === 'rejected') return <Badge variant="danger">{tr('مرفوض')}</Badge>
    return <Badge variant="warning">{tr('قيد المراجعة')}</Badge>
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {!subscriptionsEnabled ? (
        <>
          <FreeModeNotice />
          <Card className="p-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {tr('صفحة التفعيل متوقفة دلوقتي لأن الاشتراكات مقفولة. كل المميزات مفتوحة لك مجانًا، ومش محتاج تحوّل أي فلوس.')}
            </p>
            <Link
              href="/dashboard/subscription"
              className="inline-flex items-center gap-1 mt-4 text-sm font-bold text-[var(--brand-400)]"
            >
              {tr('رجوع للاشتراكات')}
              <ArrowRight className="w-4 h-4 rtl:rotate-180" />
            </Link>
          </Card>
        </>
      ) : (
      <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug flex items-center gap-2">
            <Wallet className="w-6 h-6 text-[var(--brand-400)] flex-shrink-0" />
{tr('تفعيل الاشتراك')}
</h1>
          <p className="text-sm text-gray-300 mt-1.5">
{tr('حوّل على رقم المحفظة، وبعدها اكتب بيانات التحويل هنا.')}
</p>
        </div>
        <Link href="/dashboard/subscription" className="text-sm font-bold text-[var(--brand-400)] inline-flex items-center gap-1 flex-shrink-0">
{tr('رجوع')}
<ArrowRight className="w-4 h-4 rtl:rotate-180" />
        </Link>
      </div>

      <Card className="p-5 border-2 border-[var(--brand-600)] bg-white">
        <p className="text-xs font-bold text-gray-700 mb-1">{tr('حوّل على')}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-2xl font-black text-gray-900 tracking-wide" dir="ltr">
            {payTo?.number || '01108584054'}
          </span>
          <span className="rounded-lg bg-[var(--brand-600)]/10 px-2 py-1 text-[11px] font-bold text-[var(--brand-700)]">
            {tr(payTo?.label || 'اتصالات كاش')}
          </span>
        </div>
        <ul className="mt-2 space-y-1 text-xs text-gray-700">
          <li>{tr('• حوّل المبلغ بالظبط زي ما هو مكتوب تحت (نفس الجنيه، من غير زيادة أو نقص).')}</li>
          <li>{tr('• بعد التحويل اكتب رقمك والمبلغ هنا، والتفعيل بيتم تلقائيًا خلال دقايق.')}</li>
        </ul>
      </Card>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <Input
            label={tr('رقم المحفظة اللي حوّلت منه')}
            value={walletNumber}
            onChange={e => setWalletNumber(e.target.value)}
            placeholder="01012345678"
            required
          />
          <div>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-300 mb-2">{tr('نوع الاشتراك')}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setIsYearly(false)}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${!isYearly ? 'border-[var(--brand-600)] bg-[var(--brand-600)]/10 text-[var(--brand-700)]' : 'border-gray-200 text-gray-500'}`}
              >
{tr('شهري')}
</button>
              <button
                type="button"
                onClick={() => setIsYearly(true)}
                className={`flex-1 rounded-xl border px-3 py-2 text-xs font-bold ${isYearly ? 'border-[var(--brand-600)] bg-[var(--brand-600)]/10 text-[var(--brand-700)]' : 'border-gray-200 text-gray-500'}`}
              >
{tr('سنوي')}
</button>
            </div>
          </div>

          {requiredAmount !== null && (
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
              {tr('المطلوب تحويله:')} <span className="font-black text-gray-900 dark:text-white">{formatPrice(requiredAmount)}</span>
              {' '}— {tr('أي مبلغ مختلف بيروح للمراجعة اليدوية.')}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={tr('المبلغ (جنيه)')}
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="100"
              inputMode="decimal"
              required
            />
            <Input
              label={tr('تاريخ التحويل')}
              type="date"
              value={transferDate}
              onChange={e => setTransferDate(e.target.value)}
              required
            />
          </div>

          {message && (
            <div className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs ${
              message.type === 'ok'
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                : 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
            }`}>
              {message.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              {message.text}
            </div>
          )}

          <Button type="submit" variant="primary" isLoading={saving}>{tr('إرسال الطلب')}</Button>
        </form>
      </Card>

      <Card className="p-6">
        <h3 className="text-base font-bold text-gray-900 dark:text-white mb-3">{tr('طلباتي')}</h3>
        {requests.length === 0 ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">{tr('مفيش طلبات لسه.')}</p>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {requests.map(request => (
              <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <div className="text-sm text-gray-700 dark:text-gray-200">
                  <span className="font-bold">{request.amount} {tr('جنيه')}</span>
                  <span className="text-gray-500 dark:text-gray-400"> · {request.wallet_number} · {request.transfer_date}</span>
                  {request.admin_note && (
                    <span className="block text-xs text-gray-500 dark:text-gray-400 mt-0.5">{request.admin_note}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {request.status === 'pending' && <Clock className="w-3.5 h-3.5 text-amber-500" />}
                  {statusBadge(request.status)}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
      </div>
      )}
    </div>
  )
}
