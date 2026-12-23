import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EventPaper } from '@/components/control/EventPaper'
import { PrintNow } from '@/components/control/PrintNow'
import { loadEventDetails } from '@/lib/eventDetails'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const found = await loadEventDetails(params.id).catch(() => null)
  return { title: found ? `NOVA 26 ${found.title} brochure` : 'Event brochure', robots: { index: false } }
}

/** An event's brochure for students: the Ready sections of its document, to read or save as a PDF. */
export default async function BrochurePage({ params }: { params: { id: string } }) {
  const found = await loadEventDetails(params.id)
  if (!found) notFound()
  return (
    <main className="document mx-auto max-w-4xl bg-white p-5 sm:p-8 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/dashboard/events" className="text-sm font-semibold text-nova-primary hover:underline">Back to events</Link>
        <PrintNow file={`NOVA 26 ${found.title} brochure`} />
      </div>
      <EventPaper brochure tagline={found.tagline} title={found.title} heads={found.heads} facts={found.facts} sections={found.sections} empty="The brochure of this event is not ready yet." />
    </main>
  )
}
