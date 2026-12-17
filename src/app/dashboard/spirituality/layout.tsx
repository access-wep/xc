'use client'

import type { ReactNode } from 'react'
import { useLegacySpiritualityImport } from '@/lib/spiritualitySync'

export default function SpiritualityLayout({ children }: { children: ReactNode }) {
  useLegacySpiritualityImport()
  return children
}
