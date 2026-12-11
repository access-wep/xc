// بيانات المصحف: روابط صفحات نسخة مجمع الملك فهد (CDN مؤقت) وبيانات السور
// المصدر: https://cdn.quran.ws/svg/pages/v1.1.1/manifest.json و surah.json
// (أسماء السور وعدد الآيات مطابقة لبيانات CDN نفسها)
// ملاحظة: الصفحات مستضافة مؤقتاً على CDN عام، والخطة نقلها إلى R2 الخاص بنا.

export const QURAN_PAGES_TOTAL = 604
export const QURAN_CDN_BASE = 'https://cdn.quran.ws/svg/pages/v1.1.1'
export const QURAN_EDITION = 'hafs-kfqc'
export const QURAN_LAST_PAGE_KEY = 'fekrto-quran-last-page'

export function clampQuranPage(page: number): number {
  if (!Number.isFinite(page)) return 1
  const value = Math.floor(page)
  if (value < 1) return 1
  if (value > QURAN_PAGES_TOTAL) return QURAN_PAGES_TOTAL
  return value
}

export function quranPageUrl(page: number): string {
  const safePage = clampQuranPage(page)
  return `${QURAN_CDN_BASE}/${QURAN_EDITION}/${String(safePage).padStart(3, '0')}.svg`
}

export interface QuranSurah {
  number: number
  name: string
  page: number
  ayahCount: number
  type: 'مكية' | 'مدنية'
}

export const QURAN_SURAHS: QuranSurah[] = [
  { number: 1, name: 'الفاتحة', page: 1, ayahCount: 7, type: 'مكية' },
  { number: 2, name: 'البقرة', page: 2, ayahCount: 286, type: 'مدنية' },
  { number: 3, name: 'آل عمران', page: 50, ayahCount: 200, type: 'مدنية' },
  { number: 4, name: 'النساء', page: 77, ayahCount: 176, type: 'مدنية' },
  { number: 5, name: 'المائدة', page: 106, ayahCount: 120, type: 'مدنية' },
  { number: 6, name: 'الأنعام', page: 128, ayahCount: 165, type: 'مكية' },
  { number: 7, name: 'الأعراف', page: 151, ayahCount: 206, type: 'مكية' },
  { number: 8, name: 'الأنفال', page: 177, ayahCount: 75, type: 'مدنية' },
  { number: 9, name: 'التوبة', page: 187, ayahCount: 129, type: 'مدنية' },
  { number: 10, name: 'يونس', page: 208, ayahCount: 109, type: 'مكية' },
  { number: 11, name: 'هود', page: 221, ayahCount: 123, type: 'مكية' },
  { number: 12, name: 'يوسف', page: 235, ayahCount: 111, type: 'مكية' },
  { number: 13, name: 'الرعد', page: 249, ayahCount: 43, type: 'مدنية' },
  { number: 14, name: 'ابراهيم', page: 255, ayahCount: 52, type: 'مكية' },
  { number: 15, name: 'الحجر', page: 262, ayahCount: 99, type: 'مكية' },
  { number: 16, name: 'النحل', page: 267, ayahCount: 128, type: 'مكية' },
  { number: 17, name: 'الإسراء', page: 282, ayahCount: 111, type: 'مكية' },
  { number: 18, name: 'الكهف', page: 293, ayahCount: 110, type: 'مكية' },
  { number: 19, name: 'مريم', page: 305, ayahCount: 98, type: 'مكية' },
  { number: 20, name: 'طه', page: 312, ayahCount: 135, type: 'مكية' },
  { number: 21, name: 'الأنبياء', page: 322, ayahCount: 112, type: 'مكية' },
  { number: 22, name: 'الحج', page: 332, ayahCount: 78, type: 'مدنية' },
  { number: 23, name: 'المؤمنون', page: 342, ayahCount: 118, type: 'مكية' },
  { number: 24, name: 'النور', page: 350, ayahCount: 64, type: 'مدنية' },
  { number: 25, name: 'الفرقان', page: 359, ayahCount: 77, type: 'مكية' },
  { number: 26, name: 'الشعراء', page: 367, ayahCount: 227, type: 'مكية' },
  { number: 27, name: 'النمل', page: 377, ayahCount: 93, type: 'مكية' },
  { number: 28, name: 'القصص', page: 385, ayahCount: 88, type: 'مكية' },
  { number: 29, name: 'العنكبوت', page: 396, ayahCount: 69, type: 'مكية' },
  { number: 30, name: 'الروم', page: 404, ayahCount: 60, type: 'مكية' },
  { number: 31, name: 'لقمان', page: 411, ayahCount: 34, type: 'مكية' },
  { number: 32, name: 'السجدة', page: 415, ayahCount: 30, type: 'مكية' },
  { number: 33, name: 'الأحزاب', page: 418, ayahCount: 73, type: 'مدنية' },
  { number: 34, name: 'سبإ', page: 428, ayahCount: 54, type: 'مكية' },
  { number: 35, name: 'فاطر', page: 434, ayahCount: 45, type: 'مكية' },
  { number: 36, name: 'يس', page: 440, ayahCount: 83, type: 'مكية' },
  { number: 37, name: 'الصافات', page: 446, ayahCount: 182, type: 'مكية' },
  { number: 38, name: 'ص', page: 453, ayahCount: 88, type: 'مكية' },
  { number: 39, name: 'الزمر', page: 458, ayahCount: 75, type: 'مكية' },
  { number: 40, name: 'غافر', page: 467, ayahCount: 85, type: 'مكية' },
  { number: 41, name: 'فصلت', page: 477, ayahCount: 54, type: 'مكية' },
  { number: 42, name: 'الشورى', page: 483, ayahCount: 53, type: 'مكية' },
  { number: 43, name: 'الزخرف', page: 489, ayahCount: 89, type: 'مكية' },
  { number: 44, name: 'الدخان', page: 496, ayahCount: 59, type: 'مكية' },
  { number: 45, name: 'الجاثية', page: 499, ayahCount: 37, type: 'مكية' },
  { number: 46, name: 'الأحقاف', page: 502, ayahCount: 35, type: 'مكية' },
  { number: 47, name: 'محمد', page: 507, ayahCount: 38, type: 'مدنية' },
  { number: 48, name: 'الفتح', page: 511, ayahCount: 29, type: 'مدنية' },
  { number: 49, name: 'الحجرات', page: 515, ayahCount: 18, type: 'مدنية' },
  { number: 50, name: 'ق', page: 518, ayahCount: 45, type: 'مكية' },
  { number: 51, name: 'الذاريات', page: 520, ayahCount: 60, type: 'مكية' },
  { number: 52, name: 'الطور', page: 523, ayahCount: 49, type: 'مكية' },
  { number: 53, name: 'النجم', page: 526, ayahCount: 62, type: 'مكية' },
  { number: 54, name: 'القمر', page: 528, ayahCount: 55, type: 'مكية' },
  { number: 55, name: 'الرحمن', page: 531, ayahCount: 78, type: 'مدنية' },
  { number: 56, name: 'الواقعة', page: 534, ayahCount: 96, type: 'مكية' },
  { number: 57, name: 'الحديد', page: 537, ayahCount: 29, type: 'مدنية' },
  { number: 58, name: 'المجادلة', page: 542, ayahCount: 22, type: 'مدنية' },
  { number: 59, name: 'الحشر', page: 545, ayahCount: 24, type: 'مدنية' },
  { number: 60, name: 'الممتحنة', page: 549, ayahCount: 13, type: 'مدنية' },
  { number: 61, name: 'الصف', page: 551, ayahCount: 14, type: 'مدنية' },
  { number: 62, name: 'الجمعة', page: 553, ayahCount: 11, type: 'مدنية' },
  { number: 63, name: 'المنافقون', page: 554, ayahCount: 11, type: 'مدنية' },
  { number: 64, name: 'التغابن', page: 556, ayahCount: 18, type: 'مدنية' },
  { number: 65, name: 'الطلاق', page: 558, ayahCount: 12, type: 'مدنية' },
  { number: 66, name: 'التحريم', page: 560, ayahCount: 12, type: 'مدنية' },
  { number: 67, name: 'الملك', page: 562, ayahCount: 30, type: 'مكية' },
  { number: 68, name: 'القلم', page: 564, ayahCount: 52, type: 'مكية' },
  { number: 69, name: 'الحاقة', page: 566, ayahCount: 52, type: 'مكية' },
  { number: 70, name: 'المعارج', page: 568, ayahCount: 44, type: 'مكية' },
  { number: 71, name: 'نوح', page: 570, ayahCount: 28, type: 'مكية' },
  { number: 72, name: 'الجن', page: 572, ayahCount: 28, type: 'مكية' },
  { number: 73, name: 'المزمل', page: 574, ayahCount: 20, type: 'مكية' },
  { number: 74, name: 'المدثر', page: 575, ayahCount: 56, type: 'مكية' },
  { number: 75, name: 'القيامة', page: 577, ayahCount: 40, type: 'مكية' },
  { number: 76, name: 'الانسان', page: 578, ayahCount: 31, type: 'مدنية' },
  { number: 77, name: 'المرسلات', page: 580, ayahCount: 50, type: 'مكية' },
  { number: 78, name: 'النبإ', page: 582, ayahCount: 40, type: 'مكية' },
  { number: 79, name: 'النازعات', page: 583, ayahCount: 46, type: 'مكية' },
  { number: 80, name: 'عبس', page: 585, ayahCount: 42, type: 'مكية' },
  { number: 81, name: 'التكوير', page: 586, ayahCount: 29, type: 'مكية' },
  { number: 82, name: 'الإنفطار', page: 587, ayahCount: 19, type: 'مكية' },
  { number: 83, name: 'المطففين', page: 587, ayahCount: 36, type: 'مكية' },
  { number: 84, name: 'الإنشقاق', page: 589, ayahCount: 25, type: 'مكية' },
  { number: 85, name: 'البروج', page: 590, ayahCount: 22, type: 'مكية' },
  { number: 86, name: 'الطارق', page: 591, ayahCount: 17, type: 'مكية' },
  { number: 87, name: 'الأعلى', page: 591, ayahCount: 19, type: 'مكية' },
  { number: 88, name: 'الغاشية', page: 592, ayahCount: 26, type: 'مكية' },
  { number: 89, name: 'الفجر', page: 593, ayahCount: 30, type: 'مكية' },
  { number: 90, name: 'البلد', page: 594, ayahCount: 20, type: 'مكية' },
  { number: 91, name: 'الشمس', page: 595, ayahCount: 15, type: 'مكية' },
  { number: 92, name: 'الليل', page: 595, ayahCount: 21, type: 'مكية' },
  { number: 93, name: 'الضحى', page: 596, ayahCount: 11, type: 'مكية' },
  { number: 94, name: 'الشرح', page: 596, ayahCount: 8, type: 'مكية' },
  { number: 95, name: 'التين', page: 597, ayahCount: 8, type: 'مكية' },
  { number: 96, name: 'العلق', page: 597, ayahCount: 19, type: 'مكية' },
  { number: 97, name: 'القدر', page: 598, ayahCount: 5, type: 'مكية' },
  { number: 98, name: 'البينة', page: 598, ayahCount: 8, type: 'مدنية' },
  { number: 99, name: 'الزلزلة', page: 599, ayahCount: 8, type: 'مدنية' },
  { number: 100, name: 'العاديات', page: 599, ayahCount: 11, type: 'مكية' },
  { number: 101, name: 'القارعة', page: 600, ayahCount: 11, type: 'مكية' },
  { number: 102, name: 'التكاثر', page: 600, ayahCount: 8, type: 'مكية' },
  { number: 103, name: 'العصر', page: 601, ayahCount: 3, type: 'مكية' },
  { number: 104, name: 'الهمزة', page: 601, ayahCount: 9, type: 'مكية' },
  { number: 105, name: 'الفيل', page: 601, ayahCount: 5, type: 'مكية' },
  { number: 106, name: 'قريش', page: 602, ayahCount: 4, type: 'مكية' },
  { number: 107, name: 'الماعون', page: 602, ayahCount: 7, type: 'مكية' },
  { number: 108, name: 'الكوثر', page: 602, ayahCount: 3, type: 'مكية' },
  { number: 109, name: 'الكافرون', page: 603, ayahCount: 6, type: 'مكية' },
  { number: 110, name: 'النصر', page: 603, ayahCount: 3, type: 'مدنية' },
  { number: 111, name: 'المسد', page: 603, ayahCount: 5, type: 'مكية' },
  { number: 112, name: 'الإخلاص', page: 604, ayahCount: 4, type: 'مكية' },
  { number: 113, name: 'الفلق', page: 604, ayahCount: 5, type: 'مكية' },
  { number: 114, name: 'الناس', page: 604, ayahCount: 6, type: 'مكية' },
]

export function surahForPage(page: number): QuranSurah {
  let current = QURAN_SURAHS[0]
  for (const surah of QURAN_SURAHS) {
    if (surah.page <= page) current = surah
    else break
  }
  return current
}

export function surahsStartingOnPage(page: number): QuranSurah[] {
  return QURAN_SURAHS.filter((surah) => surah.page === page)
}
