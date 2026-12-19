'use client'

import React, { useRef, useState } from 'react'
import { Camera, Loader2, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { createClient } from '@/lib/supabase/client'
import { UserAvatar } from '@/components/ui/UserAvatar'

const MAX_BYTES = 2 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
const OUTPUT_SIZE = 256

/** Square-crop the picked photo and shrink it to 256×256 WebP before uploading. */
async function toSquareWebp(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const sx = Math.floor((bitmap.width - side) / 2)
  const sy = Math.floor((bitmap.height - side) / 2)
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas_unavailable')
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE)
  bitmap.close?.()
  const blob = await new Promise<Blob | null>(resolve =>
    canvas.toBlob(result => resolve(result), 'image/webp', 0.9)
  )
  if (!blob) throw new Error('image_encode_failed')
  return blob
}

export function AvatarUploader() {
  const { user, profile, refreshProfile } = useAuth()
  const { t } = useLanguage()
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement | null>(null)

  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const onPick = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !user) return
    setMessage(null)

    if (file.size > MAX_BYTES) {
      setMessage({ type: 'error', text: t('profile.avatarTooLarge') })
      return
    }
    if (!ACCEPTED.includes(file.type)) {
      setMessage({ type: 'error', text: t('profile.avatarWrongType') })
      return
    }

    setBusy(true)
    try {
      const blob = await toSquareWebp(file)
      const path = `${user.id}/avatar.webp`
      const upload = await supabase.storage
        .from('avatars')
        .upload(path, blob, { upsert: true, contentType: 'image/webp', cacheControl: '3600' })
      if (upload.error) throw upload.error

      const publicUrl = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
      const versioned = `${publicUrl}?v=${Date.now()}`
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ avatar_url: versioned, updated_at: new Date().toISOString() })
        .eq('id', user.id)
      if (updateError) throw updateError

      await refreshProfile()
      setMessage({ type: 'success', text: t('profile.avatarSaved') })
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      setMessage({ type: 'error', text: `${t('profile.avatarError')} (${detail})` })
    } finally {
      setBusy(false)
    }
  }

  const removePhoto = async () => {
    if (!user) return
    setBusy(true)
    setMessage(null)
    try {
      await supabase.storage.from('avatars').remove([`${user.id}/avatar.webp`])
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_url: null, updated_at: new Date().toISOString() })
        .eq('id', user.id)
      if (error) throw error
      await refreshProfile()
      setMessage({ type: 'success', text: t('profile.avatarRemoved') })
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err)
      setMessage({ type: 'error', text: `${t('profile.avatarError')} (${detail})` })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <UserAvatar
        src={profile?.avatar_url}
        name={profile?.full_name}
        className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-bold text-2xl shadow-lg shadow-indigo-500/25"
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={onPick}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
          <span>{profile?.avatar_url ? t('profile.avatarChange') : t('profile.avatarUpload')}</span>
        </button>

        {profile?.avatar_url && (
          <button
            type="button"
            onClick={removePhoto}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('profile.avatarRemove')}</span>
          </button>
        )}
      </div>

      <p className="text-[10px] text-gray-500 dark:text-gray-400 text-center max-w-[12rem]">
        {t('profile.avatarHint')}
      </p>

      {message && (
        <p
          className={`text-[11px] flex items-center gap-1.5 text-center ${
            message.type === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{message.text}</span>
        </p>
      )}
    </div>
  )
}
