'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button, Modal } from '@/components/ui'
import { AlertTriangle, Power, ShieldAlert } from 'lucide-react'
import {
  DEFAULT_SUBSCRIPTIONS_MASTER,
  SUBSCRIPTIONS_MASTER_KEY,
  mergeSubscriptionsMaster,
  type SubscriptionsMasterState,
} from '@/lib/subscriptionsPolicy'

interface ToggleResult {
  enabled?: boolean
  paused_at?: string | null
  shifted_subscriptions?: number
  shifted_trials?: number
  shifted_days?: number
}

/**
 * The one switch that turns the whole subscription system on or off.
 *
 * Lives at the top of the admin overview, guarded by the money permission, and
 * asks for confirmation before it flips: switching it off makes the site free
 * for everybody, and switching it back on moves every paused subscription
 * forward by the paused time.
 */
export function SubscriptionsMasterSwitch() {
  const supabase = createClient()
  const [state, setState] = useState<SubscriptionsMasterState>(DEFAULT_SUBSCRIPTIONS_MASTER)
  const [canToggle, setCanToggle] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [confirmNext, setConfirmNext] = useState<boolean | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)

  const load = useCallback(async () => {
    try {
      const [policyRes, levelRes] = await Promise.all([
        supabase.from('site_settings').select('value').eq('key', SUBSCRIPTIONS_MASTER_KEY).maybeSingle(),
        supabase.rpc('admin_level', { p_key: 'money.plans' }),
      ])
      setState(mergeSubscriptionsMaster(policyRes.data?.value))
      setCanToggle(levelRes.data === 'full')
    } catch {
      // Leave the switch locked if we cannot prove the permission.
    } finally {
      setIsLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    load()
  }, [load])

  const apply = async (next: boolean) => {
    setIsSaving(true)
    setMessage(null)
    try {
      const { data, error } = await supabase.rpc('set_subscriptions_enabled', { p_enabled: next })
      if (error) throw error
      const result = (data || {}) as ToggleResult
      setState(mergeSubscriptionsMaster(result))
      if (next) {
        const days = Math.round(Number(result.shifted_days || 0))
        const subs = Number(result.shifted_subscriptions || 0)
        setMessage({
          tone: 'ok',
          text: subs > 0
            ? `الاشتراكات رجعت شغالة. اتزحزح ${subs} اشتراك بمقدار ${days} يوم (مدة القفل).`
            : 'الاشتراكات رجعت شغالة. مفيش اشتراكات كانت محتاجة تتزحزح.',
        })
      } else {
        setMessage({ tone: 'ok', text: 'الاشتراكات اتقفلت. الموقع كله مجاني للجميع دلوقتي.' })
      }
    } catch (err: any) {
      setMessage({
        tone: 'error',
        text: err?.message?.includes('not allowed')
          ? 'مش مسموح لك تغيّر الزرار ده. محتاج صلاحية كاملة على «الباقات والأسعار».'
          : 'التغيير ما تمّش. اتأكد إن قاعدة البيانات متحدّثة وجرّب تاني.',
      })
    } finally {
      setIsSaving(false)
      setConfirmNext(null)
    }
  }

  const on = state.enabled
  const pausedSince = state.paused_at ? new Date(state.paused_at) : null

  return (
    <>
      <div
        className={`relative rounded-2xl p-5 border shadow-sm ${
          on
            ? 'bg-emerald-50/60 border-emerald-200 dark:bg-emerald-950/25 dark:border-emerald-900/60'
            : 'bg-amber-50/60 border-amber-200 dark:bg-amber-950/25 dark:border-amber-900/60'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                on
                  ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400'
                  : 'bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400'
              }`}
            >
              <Power className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900 dark:text-white">الاشتراكات في المنصة</h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                زرار واحد بيشغّل أو يقفل نظام الاشتراكات في الموقع كله.
              </p>
              <p className={`text-xs font-bold mt-1.5 ${on ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                {on ? 'الاشتراكات شغالة على الموقع' : 'الموقع مجاني للجميع دلوقتي'}
                {!on && pausedSince ? ` — مقفول من ${pausedSince.toLocaleDateString('ar-EG')}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className={`text-sm font-black ${on ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
              {on ? 'مفتوح' : 'مقفول'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="تشغيل أو إلغاء الاشتراكات"
              disabled={!canToggle || isLoading || isSaving}
              onClick={() => setConfirmNext(!on)}
              className={`relative w-[68px] h-[38px] rounded-full transition-colors duration-200 flex-shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${
                on ? 'bg-emerald-500' : 'bg-gray-400 dark:bg-gray-600'
              }`}
            >
              <span
                className={`absolute top-[3px] w-[30px] h-[30px] rounded-full bg-white shadow-md transition-all duration-200 ${
                  on ? 'end-[3px]' : 'start-[3px]'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-white/70 dark:bg-gray-900/60 px-3.5 py-2.5 text-xs leading-relaxed text-gray-600 dark:text-gray-300">
          {on ? (
            <span>
              <b className="text-gray-900 dark:text-white">لما يكون مفتوح:</b> الباقات والأسعار ظاهرة، وصفحة التفعيل شغالة، وأي تحويل جديد بيفعّل الاشتراك. المستخدم اللي مش دافع بيفضل على الخطة المجانية.
            </span>
          ) : (
            <span>
              <b className="text-gray-900 dark:text-white">لما يكون مقفول:</b> الموقع كله مجاني وكل المميزات مفتوحة للجميع، وصفحات الباقات والدفع والتفعيل بتختفي، وتحويلات المحفظة الجديدة مش بتفعّل اشتراك. اشتراكات الناس الحالية بتفضل مسجلة، وعداد أيامها واقف لحد ما ترجّع تشغّله.
            </span>
          )}
        </div>

        {!canToggle && !isLoading && (
          <p className="mt-3 text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5" />
            الزرار ده متاح لصاحب صلاحية «الباقات والأسعار» بس.
          </p>
        )}

        {message && (
          <p
            className={`mt-3 text-[11px] font-bold flex items-center gap-1.5 ${
              message.tone === 'ok' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
            }`}
          >
            {message.tone === 'error' && <AlertTriangle className="w-3.5 h-3.5" />}
            {message.text}
          </p>
        )}
      </div>

      <Modal
        isOpen={confirmNext !== null}
        onClose={() => setConfirmNext(null)}
        title={confirmNext ? 'ترجّع تشغّل الاشتراكات؟' : 'متأكد إنك هتقفل الاشتراكات؟'}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">
            {confirmNext
              ? 'الموقع هيرجع يطلب اشتراك، وعداد أيام الاشتراكات اللي كانت شغالة هيكمل من نفس الرقم اللي وقف عنده.'
              : 'الموقع هيبقى مجاني للجميع وكل المميزات هتتفتح، وصفحات الباقات والدفع هتختفي. مفيش بيانات هتتمسح.'}
          </p>
          <div className="flex items-center gap-2 justify-end">
            <Button type="button" variant="outline" size="sm" onClick={() => setConfirmNext(null)} disabled={isSaving}>
              رجوع
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={isSaving}
              onClick={() => apply(!!confirmNext)}
            >
              {isSaving ? 'بيتحفظ...' : confirmNext ? 'شغّل الاشتراكات' : 'أيوه، اقفلها'}
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
