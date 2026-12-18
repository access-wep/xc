import 'server-only'
import { cache } from 'react'
import { DEFAULT_LOCALE, isLocale } from '@/locales'
import { DEFAULT_SITE_BRAND, parseSiteBrand, type SiteBrand } from './siteBrand'

export type SiteConfig = { brand: SiteBrand; defaultLocale: string }

// Share one public settings lookup between the layout, metadata and legal pages in each request.
export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  const project = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!project || !key || project.includes('placeholder')) {
    return { brand: DEFAULT_SITE_BRAND, defaultLocale: DEFAULT_LOCALE }
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const url = new URL('/rest/v1/site_settings', project)
    url.searchParams.set('select', 'value')
    url.searchParams.set('key', 'eq.site_info')
    url.searchParams.set('limit', '1')
    const response = await Promise.race([
      fetch(url, { cache: 'no-store', headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) } }),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 2400) }),
    ])
    if (!response?.ok) return { brand: DEFAULT_SITE_BRAND, defaultLocale: DEFAULT_LOCALE }
    const rows: { value?: unknown }[] = await response.json()
    const value = rows[0]?.value
    return { brand: parseSiteBrand(value), defaultLocale: parseDefaultLocale(value) }
  } catch {
    return { brand: DEFAULT_SITE_BRAND, defaultLocale: DEFAULT_LOCALE }
  } finally {
    clearTimeout(timer)
  }
})

export const getSiteBrand = cache(async (): Promise<SiteBrand> => (await getSiteConfig()).brand)

/** The admin-chosen default language for new visitors. */
export function parseDefaultLocale(input: unknown): string {
  if (!input || typeof input !== 'object') return DEFAULT_LOCALE
  const value = (input as Record<string, unknown>).default_language
  return typeof value === 'string' && isLocale(value) ? value : DEFAULT_LOCALE
}
