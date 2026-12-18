// Mirrors the SQL in supabase/migrations/17_wallet_activation.sql so the matching
// rules can be exercised without a database. Keep the predicates in sync.
import assert from 'node:assert/strict'

const digits = (v) => String(v ?? '').replace(/\D/g, '')
const HOUR = 60 * 60 * 1000

function matches(request, notification) {
  return request.status === 'pending'
    && notification.status === 'unmatched'
    && Math.abs(notification.amount - request.amount) < 0.01
    && request.plan_id
    && Math.abs(request.amount - (request.is_yearly ? request.plan.price_yearly : request.plan.price_monthly)) < 0.01
    && digits(notification.sender_number) === digits(request.wallet_number)
    && digits(request.wallet_number) !== ''
    && notification.received_at.getTime() >= request.created_at.getTime() - 48 * HOUR
    && notification.received_at.getTime() <= request.created_at.getTime() + 48 * HOUR
}

function approve(request, reviewer = 'admin') {
  if (request.status === 'approved') return request
  const base = request.subscription.end_date.getTime() > request.now.getTime() ? request.subscription.end_date : request.now
  request.subscription.end_date = new Date(base.getTime() + 30 * 24 * HOUR)
  request.subscription.status = 'active'
  request.status = 'approved'
  request.reviewed_by = reviewer
  return request
}

function runMatcher(requests, notifications) {
  const matched = []
  for (const request of [...requests].sort((a, b) => a.created_at - b.created_at)) {
    if (request.status !== 'pending') continue
    const notification = [...notifications]
      .filter(n => matches(request, n))
      .sort((a, b) => a.received_at - b.received_at)[0]
    if (!notification) continue
    approve(request)
    notification.status = 'matched'
    notification.matched_request_id = request.id
    request.matched_notification_id = notification.id
    matched.push({ request: request.id, notification: notification.id })
  }
  return matched
}

const now = new Date('2026-12-18T10:00:00Z')
const PLAN = { price_monthly: 100, price_yearly: 1000 }
const makeRequest = (id, wallet, amount, opts = {}) => ({
  id, wallet_number: wallet, amount, status: 'pending',
  plan_id: opts.plan_id === undefined ? 'p1' : opts.plan_id,
  is_yearly: opts.is_yearly ?? false,
  plan: PLAN,
  created_at: opts.created_at ?? new Date(now.getTime() - 2 * HOUR),
  now,
  subscription: { end_date: opts.end_date ?? new Date('2026-12-25T00:00:00Z'), status: 'active' },
  matched_notification_id: null,
})
const makeNotification = (id, sender, amount, opts = {}) => ({
  id, sender_number: sender, amount, status: 'unmatched',
  received_at: opts.received_at ?? new Date(now.getTime() - 1 * HOUR),
  matched_request_id: null,
})

const results = {}

{
  const r = makeRequest('r1', '01012345678', 100)
  const n = makeNotification('n1', '01012345678', 100)
  const before = r.subscription.end_date.toISOString()
  const matched = runMatcher([r], [n])
  results.match = { matched: matched.length, status: r.status, notification: n.status, endBefore: before, endAfter: r.subscription.end_date.toISOString() }
  assert.equal(r.status, 'approved'); assert.equal(n.status, 'matched'); assert.equal(matched.length, 1)
}

{
  const r = makeRequest('r2', '01012345678', 100)
  const n = makeNotification('n2', '01012345678', 120)
  runMatcher([r], [n])
  results.wrongAmount = { status: r.status, notification: n.status }
  assert.equal(r.status, 'pending'); assert.equal(n.status, 'unmatched')
}

{
  const r = makeRequest('r3', '01012345678', 100)
  const n = makeNotification('n3', '01099999999', 100)
  runMatcher([r], [n])
  results.wrongNumber = { status: r.status, notification: n.status }
  assert.equal(r.status, 'pending')
}

{
  const r1 = makeRequest('r4a', '01012345678', 100)
  const r2 = makeRequest('r4b', '01012345678', 100, { created_at: new Date(now.getTime() - 1 * HOUR) })
  const n = makeNotification('n4', '01012345678', 100)
  const matched = runMatcher([r1, r2], [n])
  const endAfterFirst = r1.subscription.end_date.toISOString()
  approve(r1)
  results.duplicate = { matched: matched.length, first: r1.status, second: r2.status, notification: n.status, endStable: endAfterFirst === r1.subscription.end_date.toISOString() }
  assert.equal(matched.length, 1); assert.equal(r2.status, 'pending'); assert.ok(endAfterFirst === r1.subscription.end_date.toISOString())
}

{
  const r = makeRequest('r5', '01012345678', 300, { created_at: new Date(now.getTime() - 72 * HOUR) })
  const n = makeNotification('n5', '01012345678', 300, { received_at: new Date(now.getTime() - 1 * HOUR) })
  runMatcher([r], [n])
  results.outsideWindow = { status: r.status }
  assert.equal(r.status, 'pending')
}

// 7. المبلغ مش مطابق لسعر الباقة (الطلب 80 والباقة 100) — يروح للمراجعة
{
  const r = makeRequest('r7', '01012345678', 80)
  const n = makeNotification('n7', '01012345678', 80)
  runMatcher([r], [n])
  results.priceMismatch = { status: r.status, notification: n.status }
  assert.equal(r.status, 'pending')
}

// 8. مبلغ مطابق لسعر الباقة السنوية
{
  const r = makeRequest('r8', '01012345678', 1000, { is_yearly: true })
  const n = makeNotification('n8', '01012345678', 1000)
  runMatcher([r], [n])
  results.yearlyPrice = { status: r.status }
  assert.equal(r.status, 'approved')
}

console.log(JSON.stringify(results, null, 1))
