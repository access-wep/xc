import { NextResponse } from 'next/server'

export const runtime = 'edge'

/**
 * Wallet notification webhook for the admin's phone automation.
 *
 * POST /api/wallet-notifications
 *   header: x-wallet-secret: <the secret stored in app_settings>
 *   body:   { "text": "<notification text>", "received_at": "<ISO time>" }
 *           or just the raw notification text (no JSON needed)
 *
 * The secret check, duplicate check, per-minute limit, insert and matching all
 * happen inside the database function ingest_wallet_notification, so this route
 * needs no service-role key and no extra environment variable.
 */
const STATUS_BY_CODE: Record<string, number> = {
  unauthorized: 401,
  empty_text: 400,
  text_too_long: 413,
  no_amount: 422,
  duplicate: 409,
  rate_limited: 429,
}

export async function POST(request: Request) {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!projectUrl || !anonKey) {
    return NextResponse.json({ error: 'supabase is not configured' }, { status: 503 })
  }

  const secret = request.headers.get('x-wallet-secret') || ''
  if (!secret) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })

  // The phone automation can send either JSON or the raw notification text.
  const rawBody = (await request.text()).trim()
  let payload: { text?: string; received_at?: string } = {}
  try {
    const parsed = JSON.parse(rawBody)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      payload = parsed as { text?: string; received_at?: string }
    } else {
      payload = { text: rawBody }
    }
  } catch {
    payload = { text: rawBody }
  }

  const text = (payload.text || '').trim()
  if (!text) return NextResponse.json({ error: 'text is required' }, { status: 400 })

  const receivedAt = payload.received_at && !Number.isNaN(Date.parse(payload.received_at))
    ? new Date(payload.received_at).toISOString()
    : new Date().toISOString()

  const response = await fetch(`${projectUrl}/rest/v1/rpc/ingest_wallet_notification`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ p_secret: secret, p_text: text, p_ts: receivedAt }),
  })

  if (!response.ok) {
    return NextResponse.json({ error: 'ingestion failed' }, { status: 502 })
  }

  const result = (await response.json()) as { ok: boolean; code?: string; [key: string]: unknown }
  if (!result.ok) {
    const status = STATUS_BY_CODE[result.code || ''] ?? 400
    return NextResponse.json(result, { status })
  }
  return NextResponse.json(result)
}
