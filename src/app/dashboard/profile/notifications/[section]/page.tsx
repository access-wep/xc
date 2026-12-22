import { notFound } from 'next/navigation'
import { SectionReminders } from '@/components/notifications/SectionReminders'
import { isSectionKey } from '@/lib/reminderSections'

export default function SectionRemindersPage({ params }: { params: { section: string } }) {
  if (!isSectionKey(params.section)) notFound()
  return <SectionReminders sectionKey={params.section} />
}
