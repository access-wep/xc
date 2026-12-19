// Admin-authored content stored in the database carries an Arabic and an English value.
// Render the one that matches the active language, falling back to whatever exists.
export function biText(locale: string, ar?: string | null, en?: string | null): string {
  const a = (ar ?? '').trim()
  const e = (en ?? '').trim()
  return locale === 'en' ? e || a : a || e
}
