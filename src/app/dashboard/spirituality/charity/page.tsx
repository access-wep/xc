'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { Eye, EyeOff, Heart, Lock, Plus, Trash2 } from 'lucide-react'
import { dateKey, formatDateLong, hijriMonthName, hijriParts, useStoredState } from '@/lib/spiritualityStore'
import { createClient } from '@/lib/supabase/client'
import { useTr } from '@/contexts/LanguageContext'

interface CharityEntry {
  id: string
  date: string
  amount: number
  note: string
}

interface CharityState {
  entries: CharityEntry[]
}

interface LockRow {
  password_hash: string
  hint: string | null
}

type Phase = 'loading' | 'setup' | 'locked' | 'open' | 'change'

const digits = {
  format: (value: number) =>
    new Intl.NumberFormat(
      typeof document !== 'undefined' && document.documentElement.lang === 'en'
        ? 'en-US'
        : 'ar-EG-u-nu-arab'
    ).format(value),
}
const n = (value: number) => digits.format(value)

const HAS_SUPABASE = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')
)
const LOCAL_LOCK_KEY = 'charity-lock-local'
const PBKDF2_ITERATIONS = 150000

function toBase64(bytes: Uint8Array) {
  let text = ''
  bytes.forEach((byte) => {
    text += String.fromCharCode(byte)
  })
  return btoa(text)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  const raw = atob(value)
  const bytes = new Uint8Array(raw.length)
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index)
  return bytes
}

async function deriveBits(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256
  )
  return new Uint8Array(bits)
}

async function hashPassword(password: string) {
  const salt: Uint8Array<ArrayBuffer> = crypto.getRandomValues(new Uint8Array(16))
  const bits = await deriveBits(password, salt, PBKDF2_ITERATIONS)
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(bits)}`
}

async function checkPassword(password: string, stored: string) {
  const [scheme, iterations, salt, hash] = stored.split('$')
  if (scheme !== 'pbkdf2' || !iterations || !salt || !hash) return false
  const bits = await deriveBits(password, fromBase64(salt), Number(iterations))
  const current = toBase64(bits)
  if (current.length !== hash.length) return false
  let diff = 0
  for (let index = 0; index < current.length; index += 1) {
    diff |= current.charCodeAt(index) ^ hash.charCodeAt(index)
  }
  return diff === 0
}

function PasswordField({
  id,
  value,
  onChange,
  placeholder,
  autoComplete,
  visible,
  onToggle,
  ariaLabel,
  spaced,
}: {
  id?: string
  value: string
  onChange: (value: string) => void
  placeholder: string
  autoComplete: string
  visible: boolean
  onToggle: () => void
  ariaLabel?: string
  spaced?: boolean
}) {
  const tr = useTr()
  return (
    <div className={spaced ? 'ch4-pw ch4-pw-gap' : 'ch4-pw'}>
      <input
        id={id}
        className="ch4-field ch4-field-pw"
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        className="ch4-eye"
        onClick={onToggle}
        aria-label={visible ? tr('إخفاء كلمة المرور') : tr('إظهار كلمة المرور')}
        aria-pressed={visible}
      >
        {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
      </button>
    </div>
  )
}

export default function CharityPage() {
  const tr = useTr()
  const [state, setState, ready] = useStoredState<CharityState>('charity', { entries: [] })
  const supabase = useMemo(() => (HAS_SUPABASE ? createClient() : null), [])

  const [phase, setPhase] = useState<Phase>('loading')
  const [lock, setLock] = useState<LockRow | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [hintDraft, setHintDraft] = useState('')
  const [showHint, setShowHint] = useState(false)
  const [revealPassword, setRevealPassword] = useState(false)
  const [revealConfirm, setRevealConfirm] = useState(false)
  const [revealUnlock, setRevealUnlock] = useState(false)

  const [formOpen, setFormOpen] = useState<boolean | null>(null)
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [date, setDate] = useState(dateKey())
  const today = dateKey()

  const entries = state.entries
  const showForm = formOpen ?? (ready && entries.length === 0)

  const hijri = hijriParts()
  const monthName = hijriMonthName(hijri.month)

  const sorted = useMemo(
    () => [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [entries]
  )

  useEffect(() => {
    let alive = true
    const load = async () => {
      try {
        if (!supabase) {
          const raw = window.localStorage.getItem(LOCAL_LOCK_KEY)
          const parsed = raw ? (JSON.parse(raw) as LockRow) : null
          if (!alive) return
          setLock(parsed)
          setPhase(parsed ? 'locked' : 'setup')
          return
        }
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!alive) return
        if (!user) {
          setPhase('setup')
          return
        }
        const { data, error: readError } = await supabase
          .from('charity_locks')
          .select('password_hash, hint')
          .eq('user_id', user.id)
          .maybeSingle()
        if (!alive) return
        if (readError) throw readError
        const row = (data as LockRow | null) ?? null
        setLock(row)
        setPhase(row ? 'locked' : 'setup')
      } catch {
        if (alive) setPhase('setup')
      }
    }
    load()
    return () => {
      alive = false
    }
  }, [supabase])

  const persistLock = async (hash: string, hint: string) => {
    if (!supabase) {
      const row: LockRow = { password_hash: hash, hint: hint || null }
      window.localStorage.setItem(LOCAL_LOCK_KEY, JSON.stringify(row))
      setLock(row)
      return
    }
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) throw new Error('no-user')
    const { error: writeError } = await supabase.from('charity_locks').upsert(
      {
        user_id: user.id,
        password_hash: hash,
        hint: hint || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    if (writeError) throw writeError
    setLock({ password_hash: hash, hint: hint || null })
  }

  const submitPassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (password.length < 4) {
      setError(tr('كلمة المرور قصيرة — ٤ حروف على الأقل'))
      return
    }
    if (password !== confirm) {
      setError(tr('التأكيد مش زي كلمة المرور'))
      return
    }
    setBusy(true)
    try {
      const hash = await hashPassword(password)
      await persistLock(hash, hintDraft.trim())
      setPassword('')
      setConfirm('')
      setHintDraft('')
      setPhase('open')
    } catch {
      setError(tr('مش قادر أحفظ دلوقتي — جرّب تاني'))
    } finally {
      setBusy(false)
    }
  }

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!lock) return
    setError('')
    setBusy(true)
    try {
      const ok = await checkPassword(password, lock.password_hash)
      if (!ok) {
        setError(tr('كلمة المرور غلط'))
        return
      }
      setPassword('')
      setShowHint(false)
      setPhase('open')
    } catch {
      setError(tr('حصلت مشكلة — جرّب تاني'))
    } finally {
      setBusy(false)
    }
  }

  const addEntry = (event: React.FormEvent) => {
    event.preventDefault()
    const value = Number(amount)
    if (!value || value <= 0) return
    const entry: CharityEntry = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      date: date || today,
      amount: value,
      note: note.trim(),
    }
    setState((current) => ({ entries: [entry, ...current.entries] }))
    setAmount('')
    setNote('')
    setFormOpen(false)
  }

  const removeEntry = (id: string) => {
    setState((current) => ({ entries: current.entries.filter((entry) => entry.id !== id) }))
  }

  const passwordFields = (submitLabel: string, onCancel?: () => void) => (
    <form className="ch4-form ch4-plain" onSubmit={submitPassword}>
      <label className="ch4-flabel" htmlFor="charity-password">
{tr('كلمة المرور')}
</label>
      <PasswordField
        id="charity-password"
        value={password}
        onChange={setPassword}
        placeholder={tr('٤ حروف على الأقل')}
        autoComplete="new-password"
        visible={revealPassword}
        onToggle={() => setRevealPassword((value) => !value)}
        ariaLabel={tr('كلمة المرور')}
      />
      <PasswordField
        value={confirm}
        onChange={setConfirm}
        placeholder={tr('تأكيد كلمة المرور')}
        autoComplete="new-password"
        visible={revealConfirm}
        onToggle={() => setRevealConfirm((value) => !value)}
        ariaLabel={tr('تأكيد كلمة المرور')}
        spaced
      />
      <input
        className="ch4-field ch4-gap"
        type="text"
        value={hintDraft}
        onChange={(event) => setHintDraft(event.target.value)}
        placeholder={tr('تلميح يساعدك تفتكرها (اختياري)')}
        aria-label={tr('التلميح')}
      />
      {error ? <p className="ch4-err">{error}</p> : null}
      <button type="submit" className="ch4-btn ch4-full" disabled={busy || !password || !confirm}>
        {submitLabel}
      </button>
      {onCancel ? (
        <button type="button" className="ch4-cancel" onClick={onCancel}>
{tr('إلغاء')}
</button>
      ) : null}
    </form>
  )

  return (
    <div className="ch4 animate-in fade-in duration-300 pb-16 max-w-3xl mx-auto">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />

      <header className="ch4-head">
        <span className="ch4-eyebrow">
          {hijri.day} {monthName} {hijri.year} {tr('هـ')}
        </span>
        <h1 className="ch4-title">
          <Heart className="w-5 h-5 text-cyan-400" />
          <span>{tr('الصدقة')}</span>
        </h1>
      </header>

      {phase === 'loading' ? <p className="ch4-empty">{tr('لحظة…')}</p> : null}

      {phase === 'setup' ? (
        <section className="ch4-lockbox">
          <span className="ch4-lockicon">
            <Lock className="w-5 h-5" />
          </span>
          <p className="ch4-locktitle">{tr('حدد كلمة مرور للصدقات')}</p>
          {passwordFields(tr('احفظ وافتح'))}
        </section>
      ) : null}

      {phase === 'locked' ? (
        <section className="ch4-lockbox">
          <span className="ch4-lockicon">
            <Lock className="w-5 h-5" />
          </span>
          <p className="ch4-locktitle">{tr('الصدقة مقفولة')}</p>
          <form className="ch4-form ch4-plain" onSubmit={unlock}>
            <PasswordField
              value={password}
              onChange={setPassword}
              placeholder={tr('كلمة المرور')}
              autoComplete="current-password"
              visible={revealUnlock}
              onToggle={() => setRevealUnlock((value) => !value)}
              ariaLabel={tr('كلمة المرور')}
            />
            {error ? <p className="ch4-err">{error}</p> : null}
            <button type="submit" className="ch4-btn ch4-full" disabled={busy || !password}>
{tr('افتح')}
</button>
          </form>
          <button type="button" className="ch4-forgot" onClick={() => setShowHint((value) => !value)}>
{tr('نسيت كلمة المرور؟')}
</button>
          {showHint ? (
            <p className="ch4-hint">{lock?.hint ? `${tr('التلميح:')} ${lock.hint}` : tr('مفيش تلميح محفوظ')}</p>
          ) : null}
        </section>
      ) : null}

      {phase === 'change' ? (
        <section className="ch4-lockbox">
          <span className="ch4-lockicon">
            <Lock className="w-5 h-5" />
          </span>
          <p className="ch4-locktitle">{tr('غيّر كلمة المرور والتلميح')}</p>
          {passwordFields(tr('احفظ'), () => {
            setPassword('')
            setConfirm('')
            setHintDraft('')
            setError('')
            setPhase('open')
          })}
        </section>
      ) : null}

      {phase === 'open' ? (
        <>
          {showForm ? (
            <form className="ch4-form" onSubmit={addEntry}>
              <label className="ch4-flabel" htmlFor="charity-amount">
{tr('المبلغ (ج.م)')}
</label>
              <input
                id="charity-amount"
                className="ch4-field ch4-amount"
                type="number"
                min={1}
                step="0.5"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder={tr('٠')}
                autoComplete="off"
              />
              <div className="ch4-two">
                <input
                  className="ch4-field ch4-small"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  aria-label={tr('التاريخ')}
                />
                <input
                  className="ch4-field ch4-small"
                  type="text"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={tr('ملاحظة (اختياري)')}
                  aria-label={tr('ملاحظة')}
                />
              </div>
              <button type="submit" className="ch4-btn ch4-full" disabled={!Number(amount)}>
                <Plus className="w-4 h-4" />
{tr('سجّل الصدقة')}
</button>
              {entries.length > 0 ? (
                <button type="button" className="ch4-cancel" onClick={() => setFormOpen(false)}>
{tr('إلغاء')}
</button>
              ) : null}
            </form>
          ) : (
            <button type="button" className="ch4-btn ch4-full ch4-hero" onClick={() => setFormOpen(true)}>
              <Plus className="w-4 h-4" />
{tr('سجل صدقة')}
</button>
          )}

          <div className="ch4-stitle">
            <h2>{tr('آخر الصدقات')}</h2>
            {entries.length > 0 ? <span>{n(entries.length)} {tr('صدقة')}</span> : null}
          </div>

          {sorted.length === 0 ? (
            <p className="ch4-empty">{tr('لسه مفيش صدقات مسجلة — أول صدقة تبدأ من فوق')}</p>
          ) : (
            <div className="ch4-rows">
              {sorted.map((entry) => (
                <div key={entry.id} className="ch4-row">
                  <span className="ch4-txt">
                    <strong>{n(entry.amount)} {tr('ج.م')}</strong>
                    <em>
                      {formatDateLong(new Date(`${entry.date}T00:00:00`))}
                      {entry.note ? ` • ${entry.note}` : ''}
                    </em>
                  </span>
                  <button
                    type="button"
                    className="ch4-del"
                    onClick={() => removeEntry(entry.id)}
                    aria-label={tr('حذف الصدقة')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button type="button" className="ch4-change" onClick={() => setPhase('change')}>
{tr('غيّر كلمة المرور والتلميح')}
</button>
        </>
      ) : null}
    </div>
  )
}

const CSS = `
.ch4{--line:#22344e;--soft:#a9bcd6;--cyan:#67e8f9;--ink:#f8fafc;
 color:var(--ink);font-family:'Cairo',system-ui,-apple-system,sans-serif}
.ch4 *{box-sizing:border-box}
.ch4 button{font-family:inherit;color:inherit;cursor:pointer}
.ch4-head{margin-bottom:16px}
.ch4-eyebrow{display:block;color:#b0e9fc;font-weight:700;font-size:11.5px;margin-bottom:2px}
.ch4-title{display:flex;align-items:center;gap:8px;margin:0;font-size:28px;font-weight:800;line-height:1.34}
.ch4-btn{display:flex;align-items:center;justify-content:center;gap:7px;height:48px;border-radius:11px;border:1px solid #3f7f9c;background:#0f2c40;color:#a5f3fc;font-size:13px;font-weight:800}
.ch4-btn.ch4-full{width:100%}
.ch4-hero{height:52px;font-size:13.5px;margin-bottom:4px}
.ch4-btn:disabled{opacity:.45}
.ch4-form{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:13px 0 15px;margin-bottom:6px}
.ch4-form.ch4-plain{border:0;padding:0;margin:0}
.ch4-flabel{display:block;font-size:11px;font-weight:700;color:var(--soft);margin-bottom:6px}
.ch4-field{width:100%;height:48px;border-radius:10px;border:1px solid #2a4565;background:#0d1a2d;padding:0 12px;color:var(--ink);font-family:inherit;font-size:13px;font-weight:700}
.ch4-field.ch4-gap{margin-top:7px}
.ch4-field:focus{outline:none;border-color:#3f7f9c}
.ch4-field::placeholder{color:#7e93b0;font-weight:700}
.ch4-amount{font-size:15px;font-weight:800}
.ch4-two{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:7px}
.ch4-small{height:44px;font-size:11.5px;font-weight:700;color:#c3d6ec}
.ch4-form .ch4-btn{margin-top:9px}
.ch4-cancel{display:block;margin:8px auto 0;background:none;border:0;font-size:11px;color:#7e93b0;font-weight:700;padding:4px 10px}
.ch4-stitle{display:flex;align-items:center;justify-content:space-between;margin:20px 0 6px}
.ch4-stitle h2{margin:0;font-size:15px;font-weight:800}
.ch4-stitle span{font-size:11.5px;color:var(--cyan);font-weight:800}
.ch4-empty{padding:18px 0 20px;text-align:center;font-size:11.5px;color:#7e93b0;font-weight:700}
.ch4-row{display:flex;align-items:center;gap:10px;min-height:58px;border-bottom:1px solid #1d2b41;padding:6px 0}
.ch4-txt{flex:1;min-width:0}
.ch4-txt strong{display:block;font-size:14px;font-weight:800}
.ch4-txt em{display:block;font-style:normal;font-size:10.5px;color:#93a7c2;margin-top:2px;font-weight:600}
.ch4-del{width:32px;height:32px;flex:none;display:grid;place-items:center;border-radius:9px;border:1px solid #2a4565;background:#0d1a2d;color:#93a7c2}
.ch4-del:hover{color:#fda4af;border-color:#7f1d3a}
.ch4-lockbox{border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:22px 0 24px;margin-top:4px}
.ch4-lockicon{display:grid;place-items:center;width:46px;height:46px;margin:0 auto 10px;border-radius:14px;border:1px solid #2b4767;background:#0e2a3c;color:#a5f3fc}
.ch4-locktitle{margin:0 0 16px;text-align:center;font-size:14px;font-weight:800}
.ch4-err{margin:9px 0 0;font-size:11px;font-weight:700;color:#fda4af;text-align:center}
.ch4-forgot{display:block;margin:14px auto 0;background:none;border:0;font-size:11px;color:#8fa3bf;font-weight:700;padding:4px 10px}
.ch4-hint{margin:6px 0 0;text-align:center;font-size:11.5px;color:#c3d6ec;font-weight:700}
.ch4-change{display:block;margin:22px auto 0;background:none;border:0;font-size:11px;color:#7e93b0;font-weight:700;padding:6px 12px}
.ch4-pw{position:relative}
.ch4-pw-gap{margin-top:7px}
.ch4-field-pw{padding-left:46px}
.ch4-eye{position:absolute;top:50%;left:5px;transform:translateY(-50%);width:38px;height:38px;display:grid;place-items:center;border:0;background:none;color:#8fa3bf;border-radius:8px}
.ch4-eye:hover{color:#a5f3fc}
`
