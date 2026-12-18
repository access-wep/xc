'use client'

import React, { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/contexts/AuthContext'
import { Card } from '@/components/ui'
import { CheckCircle2, XCircle, Wallet, RefreshCw } from 'lucide-react'

interface PendingRequest {
  id: string
  user_id: string
  wallet_number: string
  amount: number
  transfer_date: string
  created_at: string
  profiles?: { full_name: string | null; email: string | null }[] | null
}

interface WalletNotification {
  id: string
  amount: number
  sender_number: string | null
  received_at: string
  raw_text: string
}

export function ActivationQueue() {
  const supabase = createClient()
  const { user } = useAuth()
  const [requests, setRequests] = useState<PendingRequest[]>([])
  const [notifications, setNotifications] = useState<WalletNotification[]>([])
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  const load = async () => {
    const [{ data: pending }, { data: unmatched }] = await Promise.all([
      supabase
        .from('activation_requests')
        .select('id, user_id, wallet_number, amount, transfer_date, created_at, profiles(full_name, email)')
        .eq('status', 'pending')
        .order('created_at', { ascending: true })
        .limit(20),
      supabase
        .from('wallet_notifications')
        .select('id, amount, sender_number, received_at, raw_text')
        .eq('status', 'unmatched')
        .order('received_at', { ascending: false })
        .limit(20),
    ])
    setRequests((pending as unknown as PendingRequest[]) || [])
    setNotifications((unmatched as WalletNotification[]) || [])
  }

  useEffect(() => {
    load()
  }, [])

  const approve = async (request: PendingRequest) => {
    if (!user) return
    setBusy(request.id)
    const { error } = await supabase.rpc('approve_activation_request', {
      p_request_id: request.id,
      p_reviewer: user.id,
      p_note: 'approved manually',
    })
    setBusy(null)
    setNote(error ? `تعذر التفعيل: ${error.message}` : 'تم تفعيل الاشتراك.')
    load()
  }

  const reject = async (request: PendingRequest) => {
    setBusy(request.id)
    const { error } = await supabase
      .from('activation_requests')
      .update({ status: 'rejected', reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString(), admin_note: 'rejected manually' })
      .eq('id', request.id)
    setBusy(null)
    setNote(error ? `تعذر الرفض: ${error.message}` : 'تم رفض الطلب.')
    load()
  }

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-emerald-500" />
          <h3 className="text-base font-bold text-gray-900 dark:text-white">طلبات تفعيل المحفظة</h3>
        </div>
        <button onClick={load} className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-gray-800 dark:hover:text-white">
          <RefreshCw className="w-3.5 h-3.5" />
          تحديث
        </button>
      </div>

      {note && <p className="mb-3 text-xs font-semibold text-gray-600 dark:text-gray-300">{note}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div>
          <p className="text-xs font-bold text-gray-500 mb-2">طلبات قيد المراجعة ({requests.length})</p>
          {requests.length === 0 ? (
            <p className="text-xs text-gray-400">مفيش طلبات معلّقة.</p>
          ) : (
            <div className="space-y-2">
              {requests.map(request => (
                <div key={request.id} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs">
                      <p className="font-bold text-gray-900 dark:text-white">{request.amount} جنيه · {request.wallet_number}</p>
                      <p className="text-gray-500">{request.profiles?.[0]?.full_name || request.profiles?.[0]?.email || request.user_id.slice(0, 8)}</p>
                      <p className="text-gray-400">{request.transfer_date}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => approve(request)}
                        disabled={busy === request.id}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white disabled:opacity-50"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> موافق
                      </button>
                      <button
                        onClick={() => reject(request)}
                        disabled={busy === request.id}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-2.5 py-1.5 text-[11px] font-bold text-red-600 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" /> رفض
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-xs font-bold text-gray-500 mb-2">إشعارات محفظة غير مطابقة ({notifications.length})</p>
          {notifications.length === 0 ? (
            <p className="text-xs text-gray-400">مفيش إشعارات معلّقة.</p>
          ) : (
            <div className="space-y-2">
              {notifications.map(item => (
                <div key={item.id} className="rounded-xl border border-gray-200 dark:border-gray-700 p-3">
                  <p className="text-xs font-bold text-gray-900 dark:text-white">
                    {item.amount} جنيه {item.sender_number ? `· من ${item.sender_number}` : ''}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{item.raw_text}</p>
                  <p className="text-[10px] text-gray-400 mt-1">{new Date(item.received_at).toLocaleString('ar-EG')}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Card>
  )
}
