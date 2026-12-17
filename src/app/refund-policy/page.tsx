import { getSiteBrand } from '@/lib/siteBrand.server'
import { LegalPageViewer } from '@/components/legal/LegalPageViewer'

export async function generateMetadata() {
  const brand = await getSiteBrand()
  return { title: `سياسة الاشتراكات والاسترداد | ${brand.ar}` }
}

export default function RefundPolicyPage() {
  return (
    <LegalPageViewer
      slug="refund-policy"
      defaultTitle="سياسة الاشتراكات والاسترداد"
      defaultContent={`نوضح في هذه الوثيقة سياسة منصة فكرتو فيما يتعلق بدفع الاشتراكات واسترداد الأموال:

1. تفعيل الاشتراك
يتم تفعيل الاشتراك المدفوع فور مراجعة واعتماد إيصال الدفع من قبل فريق الإدارة.

2. فترة الاسترداد
يحق للمستخدم طلب استرداد قيمة الاشتراك خلال أول 3 أيام من تاريخ تفعيل الاشتراك في حال وجود مشكلة تقنية مثبتة تمنعه من الاستفادة من الخدمة ولم يتمكن فريق الدعم من حلها.

3. الحالات التي لا يشملها الاسترداد
- بعد انقضاء أكثر من 3 أيام على تفعيل الاشتراك.
- عند مخالفة شروط الاستخدام أو إساءة استخدام المنصة.`}
    />
  )
}
