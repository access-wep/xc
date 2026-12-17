export type SiteBrand = { ar: string; en: string }

export const DEFAULT_SITE_BRAND: SiteBrand = { ar: 'نظامي', en: 'Nezami' }

export function parseSiteBrand(input: unknown): SiteBrand {
  if (!input || typeof input !== 'object') return DEFAULT_SITE_BRAND
  const v = input as Record<string, unknown>
  return {
    ar: (typeof v.site_name === 'string' && v.site_name.trim()) || DEFAULT_SITE_BRAND.ar,
    en: (typeof v.site_name_en === 'string' && v.site_name_en.trim()) || DEFAULT_SITE_BRAND.en,
  }
}

// Replace the display name in saved prose without changing addresses, identifiers, or any other words.
const BRAND_IN_PROSE = new RegExp(String.raw`(?:https?:\/\/|mailto:)[^\s<>)]+|[\w.+-]+@[\w.-]+\.[a-z]+|(?:[\w-]+\.)+[a-z]{2,}\b|(?<![\p{L}\p{N}_])(?:فكرتو|fekrto)(?![\p{L}\p{N}_])`, 'giu')

export function brandText(value: string, brand: SiteBrand): string {
  if (typeof value !== 'string') return value
  return value.replace(BRAND_IN_PROSE, match => {
    if (match === 'فكرتو') return brand.ar
    if (/^fekrto$/i.test(match)) return brand.en
    return match
  })
}
