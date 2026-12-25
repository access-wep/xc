/**
 * The adhan recordings the site is allowed to ship.
 *
 * Every track below is a real recording whose licence allows reuse in a
 * commercial product; the licence, the author and the page it came from are
 * recorded with each one, and again in `public/audio/adhan/LICENSES.md`.
 * Recordings of the well-known muezzins (الحصري، رفعت، عبد الباسط، العفاسي…)
 * are still under their owners' rights, so they are listed as locked until a
 * written permission arrives.
 */

export type AdhanLicenseKind = 'cc0' | 'public-domain' | 'cc-by-3.0' | 'cc-by-sa-4.0'

export interface AdhanLicense {
  kind: AdhanLicenseKind
  /** Short label shown in the list. */
  labelAr: string
  labelEn: string
  url: string
  author: string
  /** Where the file was published. */
  source: string
}

export interface AdhanTrack {
  id: string
  nameAr: string
  nameEn: string
  placeAr: string
  placeEn: string
  /** Length in seconds, for the list. */
  seconds: number
  /** The file, relative to the site root. */
  src: string
  license: AdhanLicense
}

export const ADHAN_TRACKS: AdhanTrack[] = [
  {
    id: 'makkah',
    nameAr: 'أذان الحرم المكي',
    nameEn: 'Masjid al-Haram, Makkah',
    placeAr: 'مكة المكرمة',
    placeEn: 'Makkah',
    seconds: 197,
    src: '/audio/adhan/makkah.mp3',
    license: {
      kind: 'cc-by-3.0',
      labelAr: 'CC BY 3.0',
      labelEn: 'CC BY 3.0',
      url: 'https://creativecommons.org/licenses/by/3.0',
      author: 'Seyfula Islam',
      source: 'https://commons.wikimedia.org/wiki/File:Adhan,_Great_Mosque_of_Mecca_-_Jan_21,_2013.webm',
    },
  },
  {
    id: 'fakhri',
    nameAr: 'الشيخ صباح فخري',
    nameEn: 'Sheikh Sabah Fakhri',
    placeAr: 'حلب',
    placeEn: 'Aleppo',
    seconds: 158,
    src: '/audio/adhan/fakhri.mp3',
    license: {
      kind: 'public-domain',
      labelAr: 'ملك عام',
      labelEn: 'Public domain',
      url: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer_by_Sabah_Fakhry.mp3',
      author: 'Sabah Fakhri',
      source: 'https://commons.wikimedia.org/wiki/File:Call_to_prayer_by_Sabah_Fakhry.mp3',
    },
  },
  {
    id: 'casablanca',
    nameAr: 'أذان المسجد الحسن الثاني',
    nameEn: 'Hassan II Mosque, Casablanca',
    placeAr: 'الدار البيضاء',
    placeEn: 'Casablanca',
    seconds: 176,
    src: '/audio/adhan/casablanca.mp3',
    license: {
      kind: 'cc-by-sa-4.0',
      labelAr: 'CC BY-SA 4.0',
      labelEn: 'CC BY-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-sa/4.0',
      author: 'Fraguando',
      source: 'https://commons.wikimedia.org/wiki/File:Llamada_a_oraci%C3%B3n_Mezquita_Hassan_II.wav',
    },
  },
  {
    id: 'azan',
    nameAr: 'أذان مسجّل',
    nameEn: 'Recorded adhan',
    placeAr: 'تسجيل مرخّص',
    placeEn: 'Licensed recording',
    seconds: 183,
    src: '/audio/adhan/azan.mp3',
    license: {
      kind: 'cc-by-sa-4.0',
      labelAr: 'CC BY-SA 4.0',
      labelEn: 'CC BY-SA 4.0',
      url: 'https://creativecommons.org/licenses/by-sa/4.0',
      author: 'Andrewler',
      source: 'https://commons.wikimedia.org/wiki/File:Azan.ogg',
    },
  },
  {
    id: 'malmo',
    nameAr: 'أذان الفجر — مسجد مالمو',
    nameEn: 'Fajr adhan, Malmö Mosque',
    placeAr: 'مالمو',
    placeEn: 'Malmö',
    seconds: 248,
    src: '/audio/adhan/malmo.mp3',
    license: {
      kind: 'cc-by-3.0',
      labelAr: 'CC BY 3.0',
      labelEn: 'CC BY 3.0',
      url: 'https://creativecommons.org/licenses/by/3.0',
      author: 'Islamic Center Malmö',
      source: 'https://commons.wikimedia.org/wiki/File:Eid_al-Fitr_Fajr_azan_at_Malm%C3%B6_Mosque_-_19_August_2012.webm',
    },
  },
  {
    id: 'classic',
    nameAr: 'أذان كلاسيكي',
    nameEn: 'Classic adhan',
    placeAr: 'تسجيل مرخّص',
    placeEn: 'Licensed recording',
    seconds: 154,
    src: '/audio/adhan/classic.mp3',
    license: {
      kind: 'cc0',
      labelAr: 'CC0',
      labelEn: 'CC0',
      url: 'https://creativecommons.org/publicdomain/zero/1.0/',
      author: 'Adam-synagda',
      source: 'https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg',
    },
  },
]

export const DEFAULT_ADHAN_TRACK = 'makkah'

/** The muezzins everyone asks for, still waiting on their owners' permission. */
export const LOCKED_MUEZZINS: { nameAr: string; nameEn: string; placeAr: string }[] = [
  { nameAr: 'محمود خليل الحصري', nameEn: 'Mahmoud Khalil Al-Husary', placeAr: 'مصر' },
  { nameAr: 'محمد رفعت', nameEn: 'Mohamed Refaat', placeAr: 'مصر' },
  { nameAr: 'عبد الباسط عبد الصمد', nameEn: 'Abdul Basit Abdusamad', placeAr: 'مصر' },
  { nameAr: 'مشاري راشد العفاسي', nameEn: 'Mishary Alafasy', placeAr: 'الكويت' },
]

export function adhanTrack(id: string | null | undefined): AdhanTrack | null {
  if (!id) return null
  return ADHAN_TRACKS.find(track => track.id === id) ?? null
}

/** 197 -> "٣:١٧" (or "3:17" in English). */
export function adhanLength(seconds: number, arabic = true): string {
  const total = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(total / 60)
  const rest = String(total % 60).padStart(2, '0')
  const text = `${minutes}:${rest}`
  if (!arabic) return text
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
  return text.replace(/[0-9]/g, digit => digits[Number(digit)])
}
