'use client'

import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Browser push plumbing: permission, service worker, subscription, and keeping
 * the row in `push_subscriptions` in step with the browser.
 *
 * The VAPID public key is public by design (it is the key the browser hands to
 * the push service); only the private half stays in the edge function secrets.
 */
export const VAPID_PUBLIC_KEY =
  'BO2a6l8DILdJlKIh0uhcG7UQ_gNmwH_pUTiM02sYwLUMZwl11CuO7Y3kb7ALacSsR3duujfM3h_Zjq8QBRooPjc'

export type PushPermission = 'unsupported' | 'default' | 'granted' | 'denied'

export function pushSupported(): boolean {
  if (typeof window === 'undefined') return false
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
}

export function readPermission(): PushPermission {
  if (!pushSupported()) return 'unsupported'
  return Notification.permission as PushPermission
}

export function deviceLabel(): string {
  if (typeof navigator === 'undefined') return ''
  const ua = navigator.userAgent
  const os = /Android/i.test(ua)
    ? 'أندرويد'
    : /iPhone|iPad|iPod/i.test(ua)
      ? 'آيفون'
      : /Windows/i.test(ua)
        ? 'ويندوز'
        : /Mac OS X/i.test(ua)
          ? 'ماك'
          : 'لينكس'
  const browser = /Edg\//.test(ua)
    ? 'إيدج'
    : /OPR\//.test(ua)
      ? 'أوبرا'
      : /Chrome\//.test(ua)
        ? 'كروم'
        : /Firefox\//.test(ua)
          ? 'فايرفوكس'
          : /Safari\//.test(ua)
            ? 'سفاري'
            : 'المتصفح'
  return `${browser} · ${os}`
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4)
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/')
  const raw = window.atob(base64)
  const output = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i)
  return output
}

async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!pushSupported()) return null
  try {
    const existing = await navigator.serviceWorker.getRegistration('/')
    if (existing) return existing
    await navigator.serviceWorker.register('/sw.js')
    return await navigator.serviceWorker.ready
  } catch {
    return null
  }
}

export async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await registration()
  if (!reg) return null
  try {
    return await reg.pushManager.getSubscription()
  } catch {
    return null
  }
}

function serialize(subscription: PushSubscription) {
  const json = subscription.toJSON() as {
    endpoint?: string
    keys?: { p256dh?: string; auth?: string }
  }
  return {
    endpoint: json.endpoint ?? '',
    p256dh: json.keys?.p256dh ?? '',
    auth: json.keys?.auth ?? '',
  }
}

/** Ask the browser for permission, subscribe, and store the endpoint on the account. */
export async function enablePush(
  supabase: SupabaseClient,
  userId: string
): Promise<{ ok: boolean; permission: PushPermission; reason?: string }> {
  if (!pushSupported()) return { ok: false, permission: 'unsupported', reason: 'unsupported' }

  let permission = Notification.permission as PushPermission
  if (permission === 'default') {
    permission = (await Notification.requestPermission()) as PushPermission
  }
  if (permission !== 'granted') return { ok: false, permission, reason: 'denied' }

  const reg = await registration()
  if (!reg) return { ok: false, permission, reason: 'no-worker' }

  try {
    let subscription = await reg.pushManager.getSubscription()
    if (!subscription) {
      subscription = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        // The DOM types want a view over a plain ArrayBuffer; the bytes are the same.
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as unknown as BufferSource,
      })
    }
    const payload = serialize(subscription)
    if (!payload.endpoint || !payload.p256dh || !payload.auth) {
      return { ok: false, permission, reason: 'bad-subscription' }
    }
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: payload.endpoint,
        p256dh: payload.p256dh,
        auth: payload.auth,
        user_agent: navigator.userAgent.slice(0, 400),
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' }
    )
    if (error) return { ok: false, permission, reason: error.message }
    return { ok: true, permission }
  } catch (err) {
    return { ok: false, permission, reason: err instanceof Error ? err.message : 'subscribe-failed' }
  }
}

/** Remove this device's subscription (both in the browser and on the account). */
export async function disablePush(supabase: SupabaseClient, userId: string): Promise<void> {
  const subscription = await currentSubscription()
  if (!subscription) return
  const { endpoint } = serialize(subscription)
  try {
    await subscription.unsubscribe()
  } catch {
    // the browser may already have dropped it
  }
  if (endpoint) {
    await supabase.from('push_subscriptions').delete().eq('user_id', userId).eq('endpoint', endpoint)
  }
}

/**
 * Subscribe this browser when the permission is already granted, and keep the
 * stored endpoint fresh. Safe to call on every page load: it does nothing when
 * the permission is not granted yet, and it retries once when the push service
 * answers with a temporary failure.
 */
export async function syncPush(
  supabase: SupabaseClient,
  userId: string
): Promise<{ ok: boolean; reason?: string }> {
  if (!pushSupported() || Notification.permission !== 'granted') {
    return { ok: false, reason: 'not-granted' }
  }
  const reg = await registration()
  if (!reg) return { ok: false, reason: 'no-worker' }

  try {
    let subscription = await reg.pushManager.getSubscription()
    if (!subscription) {
      const options: PushSubscriptionOptionsInit = {
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY) as unknown as BufferSource,
      }
      try {
        subscription = await reg.pushManager.subscribe(options)
      } catch {
        // A push service hiccup is worth one retry before we give up.
        await new Promise(resolve => setTimeout(resolve, 1500))
        subscription = await reg.pushManager.subscribe(options)
      }
    }
    const payload = serialize(subscription)
    if (!payload.endpoint) return { ok: false, reason: 'bad-subscription' }
    const { error } = await supabase.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: payload.endpoint,
        p256dh: payload.p256dh,
        auth: payload.auth,
        user_agent: navigator.userAgent.slice(0, 400),
        last_seen_at: new Date().toISOString(),
      },
      { onConflict: 'endpoint' }
    )
    if (error) return { ok: false, reason: error.message }
    return { ok: true }
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'subscribe-failed' }
  }
}

/** A notification the user can see right now, to prove the browser is wired up. */
export async function sendTestPush(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== 'granted') return false
  const reg = await registration()
  if (!reg) return false
  try {
    await reg.showNotification('جرس نظامي', {
      body: 'كده تمام، التذكيرات هتوصل على الجهاز ده في وقتها.',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      tag: 'nezami-test',
    })
    return true
  } catch {
    return false
  }
}
