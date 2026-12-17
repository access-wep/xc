'use client'

import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { DEFAULT_SITE_BRAND, type SiteBrand } from '@/lib/siteBrand'

import { reminderEngine } from '@/lib/reminderEngine'

const SiteBrandContext = createContext<SiteBrand>(DEFAULT_SITE_BRAND)

export function SiteBrandProvider({ brand, children }: { brand: SiteBrand; children: ReactNode }) {
  useEffect(() => reminderEngine.setBrandName(brand.ar), [brand.ar])
  return <SiteBrandContext.Provider value={brand}>{children}</SiteBrandContext.Provider>
}

export function useSiteBrand() {
  return useContext(SiteBrandContext)
}
