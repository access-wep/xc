import { getSiteBrand } from '@/lib/siteBrand.server'
import { LegalPageViewer } from '@/components/legal/LegalPageViewer'

export async function generateMetadata() {
  const brand = await getSiteBrand()
  return { title: `من نحن | ${brand.ar}` }
}

export default function AboutPage() {
  return (
    <LegalPageViewer
      slug="about"
      defaultTitle="من نحن"
      defaultContent={`مرحبًا بك في فكرتو (Fekrto)، المنصة العربية الرائدة في تنظيم الوقت وإدارة المهام الشخصية والمهنية.

رؤيتنا
نهدف إلى تمكين كل فرد وطالب ومحترف من استثمار وقته بأفضل صورة ممكنة، وتحويل الأهداف اليومية والمستقبلية إلى إنجازات ملموسة وواقعية.

ما يميزنا
- مرونة مطلقة: إمكانية تصميم جداول مخصصة تناسب نمط حياتك اليومي أو الأسبوعي أو الشهري.
- دقة في الإنجاز: نظام حسابي ذكي يقيس معدلات إنجازك الحقيقية دون مجاملة.
- سهولة وسرعة: تجربة مستخدم سلسة وعصرية تدعم اللغة العربية بالكامل وتعمل بكفاءة على كافة الأجهزة.`}
    />
  )
}
