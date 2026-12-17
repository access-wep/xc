import { getSiteBrand } from '@/lib/siteBrand.server'
import { LegalPageViewer } from '@/components/legal/LegalPageViewer'

export async function generateMetadata() {
  const brand = await getSiteBrand()
  return { title: `سياسة الخصوصية | ${brand.ar}` }
}

export default function PrivacyPage() {
  return (
    <LegalPageViewer
      slug="privacy"
      defaultTitle="سياسة الخصوصية"
      defaultContent={`نحن في فكرتو نقدر خصوصيتك ونلتزم بحماية بياناتك الشخصية وفقًا لأعلى معايير الأمان الدولية.

1. البيانات التي نجمعها
- الاسم الكامل، البريد الإلكتروني، ورقم الهاتف.
- العمر (للتحقق من شرط الأهلية 18 عامًا فما فوق).
- بيانات المهام والجداول التي تنشئها داخل المنصة.
- إيصالات التحويل البنكي لغرض تأكيد عمليات الدفع والاشتراك فقط.

2. كيف نستخدم بياناتك
- لتقديم خدمات إدارة الوقت والمهام وحساب الإحصائيات.
- لتحسين تجربة المستخدم وأداء المنصة.
- للتواصل معك بخصوص حسابك أو اشتراكك.

3. حماية البيانات
نستخدم تقنيات تشفير متطورة وبروتوكولات أمان صارمة (Row Level Security) لضمان عدم وصول أي طرف غير مصرح له إلى بياناتك الشخصية.`}
    />
  )
}
