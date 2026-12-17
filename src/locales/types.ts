export type Direction = 'rtl' | 'ltr'

export interface Locale {
  /** BCP-47 code, also the file name in this folder (ar.ts -> 'ar'). */
  code: string
  /** English name shown in the language picker. */
  name: string
  /** Name in the language itself. */
  nativeName: string
  /** Page direction for this language. */
  dir: Direction
  /** Translation table: key -> text. Missing keys fall back to the default locale. */
  messages: Record<string, string>
}
