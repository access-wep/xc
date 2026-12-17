import { getSiteBrand } from '@/lib/siteBrand.server'
import { LegalPageViewer } from '@/components/legal/LegalPageViewer'

export async function generateMetadata() {
  const brand = await getSiteBrand()
  return { title: `إخلاء المسؤولية | ${brand.ar}` }
}

export default function DisclaimerPage() {
  return (
    <LegalPageViewer
      slug="disclaimer"
      defaultTitle="إخلاء المسؤولية"
      defaultContent={`منصة فكرتو تقدم أدوات تنظيمية للمساعدة في إدارة الوقت والمهام. المنصة لا تقدم استشارات إدارية أو مالية أو قانونية متخصصة. تقع على عاتق المستخدم وحده مسؤولية تنفيذ ومتابعة مهامه الشخصية.`}
    />
  )
}
