import { getSiteBrand } from '@/lib/siteBrand.server'
import { LegalPageViewer } from '@/components/legal/LegalPageViewer'

export async function generateMetadata() {
  const brand = await getSiteBrand()
  return { title: `الأسئلة الشائعة | ${brand.ar}` }
}

export default function FAQPage() {
  return (
    <LegalPageViewer
      slug="faq"
      defaultTitle="الأسئلة الشائعة"
      defaultContent={`ما هي منصة فكرتو؟
فكرتو هي منصة SaaS عربية متكاملة مصممة لمساعدتك على التخطيط، وتنظيم الوقت، وإدارة المهام اليومية والأسبوعية، وقياس الإنتاجية بدقة متناهية.

هل يشترط سن معين للاشتراك؟
نعم، يجب أن يكون عمر المشترك 18 عامًا فما فوق للتسجيل في المنصة وفقًا لشروط الاستخدام.

كيف يتم تفعيل الاشتراك بعد الدفع اليدوي؟
بعد اختيار الباقة وطريقة التحويل، ستقوم برفع صورة إيصال التحويل البنكي. يقوم فريق الإدارة بمراجعة الإيصال واعتماده، ويتم تفعيل اشتراكك تلقائيًا وتصلك رسالة تأكيد.

هل يمكنني إنشاء أكثر من جدول؟
نعم، تتيح لك فكرتو إنشاء عدد غير محدود من الجداول (يومية، أسبوعية، شهرية، سنوية، مخصصة) وإدارة كل جدول بشكل مستقل.`}
    />
  )
}
