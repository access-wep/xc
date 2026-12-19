'use client'

import { useEffect, useState } from 'react'
import { Headphones } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useSiteBrand } from '@/contexts/SiteBrandContext'
import { brandText } from '@/lib/siteBrand'
import { useLanguage } from '@/contexts/LanguageContext'

const supportMessage = 'مرحباً، أود الاستفسار وطلب الدعم الفني بخصوص منصة فكرتو'

export function WhatsAppSupportLink({ className, onClick, tabIndex }: { className?: string; onClick?: () => void; tabIndex?: number }) {
  const brand = useSiteBrand()
  const tr = useLanguage().tr
  const [href, setHref] = useState<string | null>(null)
  useEffect(() => {
    let current = true
    async function loadSupport() {
      const { data } = await createClient().from('site_settings').select('value').eq('key', 'site_info').single()
      if (!current || !data?.value || data.value.whatsapp_enabled === false) return
      const value = data.value
      const number = String(value.whatsapp_number || value.contact_phone || '').replace(/[^0-9]/g, '')
      if (!number || number === '966500000000') return
      const url = new URL(`https://wa.me/${number}`)
      url.searchParams.set('text', brandText(String(value.whatsapp_message || supportMessage), brand))
      setHref(url.toString().replace(/\+/g, '%20'))
    }
    void loadSupport().catch(() => {})
    return () => { current = false }
  }, [brand])
  if (!href) return null
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} tabIndex={tabIndex}>
    <Headphones aria-hidden="true" className="w-4 h-4 shrink-0" /><span>{tr('الدعم الفني')}</span>
  </a>
}
