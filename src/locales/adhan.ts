import type { Locale } from './types'

/**
 * The adhan and muezzin strings, kept in their own file so the two big locale
 * tables stay untouched. `locales/index.ts` merges them into each locale when
 * the app loads, so `t('adhan.title')` works exactly like any other key.
 */
const ADHAN_MESSAGES: Record<string, Record<string, string>> = {
  ar: {
    'adhan.title': 'صوت الأذان',
    'adhan.subtitle': 'الصوت اللي بيشتغل وقت الأذان',
    'adhan.enable': 'تشغيل الأذان',
    'adhan.enableHint': 'بيشتغل وانت فاتح نظامي',
    'adhan.available': 'الأصوات المتاحة · {count}',
    'adhan.selected': 'مختار',
    'adhan.listen': 'اسمع',
    'adhan.pause': 'وقف',
    'adhan.blocked': 'المتصفح رفض يشغّل الصوت لوحده. دوس زرار التشغيل تاني.',
    'adhan.lockedTitle': 'مؤذنين كبار',
    'adhan.lockedBadge': 'محتاجين إذن',
    'adhan.footer':
      'الأصوات اللي فوق ترخيصها سليم للاستخدام التجاري. أصوات المؤذنين الكبار لسه محتاجة إذن من أصحابها، وبتتفتح لما الإذن يوصل.',
    'adhan.barMuezzin': 'المؤذن:',
    'adhan.barReminder': 'التذكير:',
    'adhan.barSound': 'الصوت:',
    'adhan.soundOn': 'مفعّل',
    'adhan.soundOff': 'مقفول',
    'adhan.edit': 'تعديل',
    'adhan.none': 'لسه مفيش',
    'adhan.noReminder': 'مفيش تذكير',
    'adhan.leadMinutes': 'قبل الأذان بـ{count} دقيقة',
    'adhan.leadHour': 'قبل الأذان بساعة',
    'adhan.leadTwoHours': 'قبل الأذان بساعتين',
    'adhan.oneHour': 'ساعة',
    'adhan.reminderChip': 'تذكير',
    'adhan.stepPrayer': 'اختار الصلاة',
    'adhan.stepWhen': 'التنبيه',
    'adhan.whenBefore': 'قبل الأذان',
    'adhan.whenAt': 'وقت الأذان',
    'adhan.whenCustom': 'وقت مخصص',
    'adhan.todayPrayer': '{prayer} النهاردة في {place}',
    'adhan.notificationAt': 'الإشعار هيوصلك',
    'adhan.followsAdhan': 'الميعاد بيتحدّث لوحده كل يوم على ميعاد الأذان الحقيقي، مش ساعة ثابتة.',
  },
  en: {
    'adhan.title': 'Adhan sound',
    'adhan.subtitle': 'The sound that plays at prayer time',
    'adhan.enable': 'Play the adhan',
    'adhan.enableHint': 'Plays while Nezami is open',
    'adhan.available': 'Available sounds · {count}',
    'adhan.selected': 'Selected',
    'adhan.listen': 'Listen',
    'adhan.pause': 'Stop',
    'adhan.blocked': 'The browser would not start the sound on its own. Press play again.',
    'adhan.lockedTitle': 'Well-known muezzins',
    'adhan.lockedBadge': 'Need permission',
    'adhan.footer':
      'The sounds above are licensed for commercial use. The well-known muezzins still need their owners permission, and open once it arrives.',
    'adhan.barMuezzin': 'Muezzin:',
    'adhan.barReminder': 'Reminder:',
    'adhan.barSound': 'Sound:',
    'adhan.soundOn': 'On',
    'adhan.soundOff': 'Off',
    'adhan.edit': 'Change',
    'adhan.none': 'Not set',
    'adhan.noReminder': 'No reminder',
    'adhan.leadMinutes': '{count} min before the adhan',
    'adhan.leadHour': 'An hour before the adhan',
    'adhan.leadTwoHours': 'Two hours before the adhan',
    'adhan.oneHour': '1 hour',
    'adhan.reminderChip': 'Reminder',
    'adhan.stepPrayer': 'Pick the prayer',
    'adhan.stepWhen': 'The alert',
    'adhan.whenBefore': 'Before the adhan',
    'adhan.whenAt': 'At the adhan',
    'adhan.whenCustom': 'Custom time',
    'adhan.todayPrayer': '{prayer} today in {place}',
    'adhan.notificationAt': 'You get the reminder at',
    'adhan.followsAdhan': 'The time follows the real adhan every day, not a fixed clock.',
  },
}

/** Merge the adhan strings into a locale's table. */
export function withAdhanMessages(locale: Locale): Locale {
  const extra = ADHAN_MESSAGES[locale.code]
  if (!extra) return locale
  return { ...locale, messages: { ...locale.messages, ...extra } }
}
