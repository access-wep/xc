'use client'

import React, { forwardRef, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from './Input'
import { useTr } from '@/contexts/LanguageContext'

type PasswordInputProps = React.ComponentProps<typeof Input>

/** Password field with an eye button that shows or hides the text. */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>((props, ref) => {
  const tr = useTr()
  const [visible, setVisible] = useState(false)

  return (
    <Input
      {...props}
      ref={ref}
      type={visible ? 'text' : 'password'}
      trailing={
        <button
          type="button"
          onClick={() => setVisible(v => !v)}
          aria-label={visible ? tr('إخفاء كلمة المرور') : tr('إظهار كلمة المرور')}
          title={visible ? tr('إخفاء كلمة المرور') : tr('إظهار كلمة المرور')}
          className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-400 hover:text-emerald-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      }
    />
  )
})

PasswordInput.displayName = 'PasswordInput'
