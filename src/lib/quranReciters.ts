// كتالوج قرّاء المصحف — بيانات ثابتة جوه المشروع، مش بنستدعي أي API من المتصفح.
// المصدر: mp3quran v3 (reciters[].moshaf[]) + «السيد سعيد» من way2quran.
// التحديث: node scripts/fetch-quran-reciters.mjs
import catalog from './quranReciters.json'

export type RecitationStyle = 'murattal' | 'mujawwad' | 'muallim'

export interface QuranRecitation {
  id: string
  style: RecitationStyle
  rewaya: string
  server: string
  /** عدد السور المتاحة في التلاوة دي */
  count: number
  /** لستة السور — مش موجودة لما التلاوة كاملة (١١٤) */
  surahs?: number[]
}

export interface QuranReciter {
  id: string
  name: string
  letter: string
  recitations: QuranRecitation[]
}

const ALL_SURAHS: number[] = Array.from({ length: 114 }, (_, index) => index + 1)

export const QURAN_RECITERS: QuranReciter[] = catalog.reciters as QuranReciter[]
export const QURAN_RECITER_TOTAL = QURAN_RECITERS.length
export const QURAN_RECITATION_TOTAL = QURAN_RECITERS.reduce(
  (total, reciter) => total + reciter.recitations.length,
  0
)

export const RECITATION_STYLE_LABEL: Record<RecitationStyle, string> = {
  murattal: 'مرتل',
  mujawwad: 'مجود',
  muallim: 'معلم',
}

export function recitationSurahs(recitation: QuranRecitation): number[] {
  return recitation.surahs ?? ALL_SURAHS
}

export function recitationHasSurah(recitation: QuranRecitation, surah: number): boolean {
  return recitation.surahs ? recitation.surahs.includes(surah) : true
}

export function isCompleteRecitation(recitation: QuranRecitation): boolean {
  return recitation.count >= 114
}

export function surahAudioUrl(recitation: QuranRecitation, surah: number): string {
  const base = recitation.server.endsWith('/') ? recitation.server : `${recitation.server}/`
  return `${base}${String(surah).padStart(3, '0')}.mp3`
}

export function findReciter(reciterId: string): QuranReciter | null {
  return QURAN_RECITERS.find((reciter) => reciter.id === reciterId) ?? null
}

export function findRecitation(recitationId: string): QuranRecitation | null {
  for (const reciter of QURAN_RECITERS) {
    const hit = reciter.recitations.find((recitation) => recitation.id === recitationId)
    if (hit) return hit
  }
  return null
}

/** التلاوة الافتراضية للقارئ لسورة معيّنة: المرتل أولًا، وبعدين المجود، وبعدين المعلم */
export function defaultRecitation(reciter: QuranReciter, surah: number): QuranRecitation | null {
  const available = reciter.recitations.filter((recitation) => recitationHasSurah(recitation, surah))
  const order: RecitationStyle[] = ['murattal', 'mujawwad', 'muallim']
  for (const style of order) {
    const hit = available.find((recitation) => recitation.style === style)
    if (hit) return hit
  }
  return available[0] ?? null
}

/** السورة اللي بعدها/اللي قبلها اللي التلاوة فيها تسجيل فعلاً (مفيش اختراع لملف مش موجود) */
export function adjacentSurah(
  recitation: QuranRecitation,
  surah: number,
  direction: 1 | -1
): number | null {
  const available = recitationSurahs(recitation)
  if (available.length <= 1) return null
  if (direction === 1) {
    const next = available.find((value) => value > surah)
    return next ?? available[0]
  }
  const previous = [...available].reverse().find((value) => value < surah)
  return previous ?? available[available.length - 1]
}

/** تطبيع عربي للبحث: نشيل التشكيل ونوحّد الألف والياء والتاء المربوطة */
export function normalizeArabic(value: string): string {
  return value
    .replace(/[\u064B-\u0652\u0670\u0640\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim()
}
