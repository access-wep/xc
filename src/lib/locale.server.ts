import 'server-only'
import { cookies } from 'next/headers'
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from '@/locales'

/** The language to render the first paint in: the visitor's cookie, else the admin default. */
export function resolveRequestLocale(defaultLocale: string): string {
  const cookieLocale = cookies().get(LOCALE_COOKIE)?.value
  if (isLocale(cookieLocale)) return cookieLocale
  return isLocale(defaultLocale) ? defaultLocale : DEFAULT_LOCALE
}
