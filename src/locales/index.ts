import ar from './ar'
import en from './en'
import { withAdhanMessages } from './adhan'
import type { Direction, Locale } from './types'

export type { Direction, Locale }

/**
 * Locale registry.
 *
 * Adding a language = drop a new file in this folder (e.g. `fr.ts`) that exports a
 * `Locale` object, then list it in the map below. Everything else is automatic:
 * the language picker, the page direction, the saved preference and the fallback.
 */
export const locales: Record<string, Locale> = {
  ar: withAdhanMessages(ar),
  en: withAdhanMessages(en),
}

export const DEFAULT_LOCALE = 'ar'
export const LOCALE_COOKIE = 'nezami-locale'

export const localeCodes = Object.keys(locales)

export function isLocale(code: string | undefined | null): code is string {
  return !!code && Object.prototype.hasOwnProperty.call(locales, code)
}

export function getLocale(code: string | undefined | null): Locale {
  return (isLocale(code) && locales[code]) || locales[DEFAULT_LOCALE]
}

export function getDirection(code: string | undefined | null): Direction {
  return getLocale(code).dir
}

/** Translate a key, with optional `{name}` interpolation. Falls back to the default locale, then the key. */
export function translate(
  code: string | undefined | null,
  key: string,
  vars?: Record<string, string | number>
): string {
  const locale = getLocale(code)
  let text = locale.messages[key]
  if (text === undefined) text = locales[DEFAULT_LOCALE].messages[key]
  if (text === undefined) text = key
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  )
}

export function localeOptions() {
  return localeCodes.map(code => {
    const locale = locales[code]
    return { code, name: locale.name, nativeName: locale.nativeName, dir: locale.dir }
  })
}
