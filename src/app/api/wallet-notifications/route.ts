import { NextResponse } from 'next/server'
import { parseWalletMessage, walletFingerprint } from '@/lib/walletMessage'

export const runtime = 'edge'

/** Compares two strings without leaking where they differ (constant time). */
async function secretMatches(provided: string, expected: string): Promise<boolean> {
  const encoder = new TextEncoder()
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(provided)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ])
  const left = new Uint8Array(a)
  const right = new Uint8Array(b)
  let diff = 0
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i]
  return diff === 0
}

/**
 * Receives a wallet notification (Vodafone Cash / any wallet) from the admin's
 * phone connector, stores it, then runs the automatic matcher.
 *
 * POST /api/wallet-notifications
 *   header: x-wallet-secret: <WALLET_WEBHOOK_SECRET>
 *   body:   { "text": "<notification text>", "received_at": "<ISO time>" }
 */
export async function POST(request: Request) {
  const secret = process.env.WALLET_WEBHOOK_SECRET
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

  if (!secret || !serviceKey || !projectUrl) {
    return NextResponse.json({ error: 'wallet ingestion is not configured' }, { status: 503 })
  }
  if (secret.length < 32) {
    return NextResponse.json({ error: 'wallet secret is too short' }, { status: 503 })
  }

  const provided = request.headers.get('x-wallet-secret') || ''
  if (!(await secretMatches(provided, secret))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  let payload: { text?: string; received_at?: string; provider?: string } = {}
  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid json' }, { status: 400 })
  }

  const text = (payload.text || '').trim()
  if (!text) return NextResponse.json({ error: 'text is required' }, { status: 400 })
  if (text.length > 1000) return NextResponse.json({ error: 'text is too long' }, { status: 413 })

  const parsed = parseWalletMessage(text)
  if (!parsed.amount) {
    return NextResponse.json({ error: 'no amount found in the message', stored: false }, { status: 422 })
  }

  const receivedAt = payload.received_at && !Number.isNaN(Date.parse(payload.received_at))
    ? new Date(payload.received_at).toISOString()
    : new Date().toISOString()

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'content-type': 'application/json',
    Prefer: 'return=representation',
  }

  // Same message twice: the fingerprint is derived from the text itself, so an
  // exact repeat is rejected before it can touch the matching rules.
  const transactionRef = await walletFingerprint([parsed.sender || '', parsed.amount.toFixed(2), receivedAt.slice(0, 16)])
  const duplicateChecks = [
    `${projectUrl}/rest/v1/wallet_notifications?select=id&transaction_ref=eq.${transactionRef}&limit=1`,
    `${projectUrl}/rest/v1/wallet_notifications?select=id&raw_text=eq.${encodeURIComponent(text)}&limit=1`,
  ]
  for (const url of duplicateChecks) {
    const duplicateResponse = await fetch(url, { headers })
    if (!duplicateResponse.ok) continue
    const duplicate = (await duplicateResponse.json()) as { id: string }[]
    if (duplicate.length) {
      return NextResponse.json({ stored: false, duplicate: true, id: duplicate[0].id }, { status: 409 })
    }
  }

  // At most one notification per wallet number per minute.
  if (parsed.sender) {
    const since = new Date(Date.now() - 60_000).toISOString()
    const recentResponse = await fetch(
      `${projectUrl}/rest/v1/wallet_notifications?select=id&sender_number=eq.${encodeURIComponent(parsed.sender)}&created_at=gte.${since}&limit=1`,
      { headers },
    )
    if (recentResponse.ok) {
      const recent = (await recentResponse.json()) as { id: string }[]
      if (recent.length) {
        return NextResponse.json({ error: 'rate limited: one notification per number per minute', stored: false }, { status: 429 })
      }
    }
  }

  const insertResponse = await fetch(`${projectUrl}/rest/v1/wallet_notifications`, {
    method: 'POST',
    headers,
    body: JSON.stringify([{
      provider: payload.provider || null,
      amount: parsed.amount,
      sender_number: parsed.sender || null,
      received_at: receivedAt,
      raw_text: text,
      transaction_ref: transactionRef,
    }]),
  })

  if (!insertResponse.ok) {
    const detail = await insertResponse.text()
    return NextResponse.json({ error: 'could not store the notification', detail }, { status: 502 })
  }

  const stored = (await insertResponse.json()) as { id: string }[]
  if (!stored.length) {
    return NextResponse.json({ stored: false, duplicate: true, amount: parsed.amount, sender: parsed.sender })
  }

  const matchResponse = await fetch(`${projectUrl}/rest/v1/rpc/match_wallet_notifications`, {
    method: 'POST',
    headers,
    body: '{}',
  })
  const matches = matchResponse.ok ? await matchResponse.json() : null

  return NextResponse.json({
    stored: true,
    id: stored[0].id,
    amount: parsed.amount,
    sender: parsed.sender,
    matches: matches ?? [],
  })
}
