import 'server-only'
import { cache } from 'react'
import { DEFAULT_SITE_BRAND, parseSiteBrand } from './siteBrand'

// Share one public settings lookup between the layout and metadata in each request.
export const getSiteBrand = cache(async () => {
  const project = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!project || !key || project.includes('placeholder')) return DEFAULT_SITE_BRAND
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
    if (!response?.ok) return DEFAULT_SITE_BRAND
    const rows: { value?: unknown }[] = await response.json()
    return parseSiteBrand(rows[0]?.value)
  } catch {
    return DEFAULT_SITE_BRAND
  } finally {
    clearTimeout(timer)
  }
})
