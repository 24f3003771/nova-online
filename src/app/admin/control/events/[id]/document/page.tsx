import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EventPaper } from '@/components/control/EventPaper'
import { PrintButtons } from '@/components/control/PrintButtons'
import { loadControl, sectionsFor } from '@/lib/control/data'
import { documentText, INTERNAL_SECTIONS, sectionTitle } from '@/lib/control/document'

/** The final document of an event, for a PDF and for people outside the team. Drafts and our own planning stay out of it. */
export default async function WholeDocumentPage({ params }: { params: { id: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  const event = control.events.find((e) => e.id === params.id)
  if (!event) notFound()
  const sections = await sectionsFor(control, event.id)
  const name = new Map(control.crew.map((c) => [c.id, c.full_name]))
  const heads = control.heads.filter((h) => h.event_id === event.id && h.crew_id).sort((a, b) => a.slot - b.slot).map((h) => name.get(h.crew_id!)).filter(Boolean)
  const shared = sections.filter((s) => !INTERNAL_SECTIONS.includes(s.key))
  const final = shared.filter((s) => s.status === 'ready')
  const missing = shared.filter((s) => s.status !== 'ready').map((s) => sectionTitle(s.key))

  return (
    <article className="document slab p-5 sm:p-8 print:rounded-none print:border-0 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/admin/control/events/${event.id}`} className="text-sm font-semibold text-nova-primary hover:underline">Back to {event.title}</Link>
        {final.length > 0 && <PrintButtons text={documentText(Object.fromEntries(final.map((s) => [s.key, s.body])))} file={`NOVA 26 ${event.title}`} />}
      </div>
      <p className="mb-6 rounded-md bg-nova-bg px-4 py-3 text-sm print:hidden">
        Only sections marked Ready are in this document. {missing.length ? <>Not ready yet: <strong>{missing.join(', ')}</strong>.</> : 'All of them are ready.'} {INTERNAL_SECTIONS.map(sectionTitle).join(' and ')} are for the team only and never go into it.
      </p>
      <EventPaper title={event.title} heads={(heads as string[]).map((name) => ({ name }))} sections={final} empty="No section is ready yet. Open a section of the event, check it and mark it Ready." />
    </article>
  )
}
