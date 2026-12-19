import React from 'react'
import { cn } from '@/lib/utils'

interface UserAvatarProps {
  /** Photo URL from profiles.avatar_url. Falls back to the initials when empty. */
  src?: string | null
  name?: string | null
  /** Classes for size, shape, colors and typography — the photo inherits the same box. */
  className?: string
  /** Two letters used when there is no photo. */
  fallback?: string
}

export function initialsOf(name?: string | null, fallback = 'ف'): string {
  const trimmed = (name || '').trim()
  if (!trimmed) return fallback
  return trimmed.slice(0, 2)
}

export function UserAvatar({ src, name, className, fallback = 'ف' }: UserAvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name || ''}
        loading="lazy"
        className={cn('object-cover', className)}
      />
    )
  }

  return (
    <span className={cn('flex items-center justify-center', className)} aria-hidden={!name}>
      {initialsOf(name, fallback)}
    </span>
  )
}
