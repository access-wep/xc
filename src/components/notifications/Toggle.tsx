'use client'

import React from 'react'
import { cn } from '@/lib/utils'

interface ToggleProps {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  disabled?: boolean
}

/** The green switch used across the notifications screens. */
export function Toggle({ checked, onChange, label, disabled }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={event => {
        event.stopPropagation()
        onChange(!checked)
      }}
      className={cn(
        'relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors duration-200',
        checked ? 'bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.35)]' : 'bg-slate-700',
        disabled && 'opacity-50'
      )}
    >
      <span
        className={cn(
          'inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform duration-200',
          checked ? 'translate-x-0.5 ltr:translate-x-6 rtl:-translate-x-6' : 'translate-x-0.5 ltr:translate-x-1 rtl:-translate-x-1'
        )}
        style={{ height: 18, width: 18 }}
      />
    </button>
  )
}
