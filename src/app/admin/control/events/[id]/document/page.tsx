import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Markdown } from '@/components/control/Markdown'
import { PrintButtons } from '@/components/control/PrintButtons'
import { loadControl, sectionsFor } from '@/lib/control/data'
import { documentText, SECTION_STATUS, sectionTitle } from '@/lib/control/document'
import { formatIST } from '@/lib/utils/dateUtils'

/** The whole document on one page, for reading, for a PDF, and for people outside the team. */
export default async function WholeDocumentPage({ params }: { params: { id: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  const event = control.events.find((e) => e.id === params.id)
  if (!event) notFound()
  const sections = await sectionsFor(control, event.id)
  const name = new Map(control.crew.map((c) => [c.id, c.full_name]))
  const heads = control.heads.filter((h) => h.event_id === event.id && h.crew_id).sort((a, b) => a.slot - b.slot).map((h) => name.get(h.crew_id!)).filter(Boolean)
  const ready = sections.filter((s) => s.status === 'ready').length

  return (
    <article className="slab p-5 sm:p-8 print:border-0 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/admin/control/events/${event.id}`} className="text-sm font-semibold text-nova-primary hover:underline">Back to {event.title}</Link>
        <PrintButtons text={documentText(Object.fromEntries(sections.map((s) => [s.key, s.body])))} />
      </div>
      <p className="font-semibold">NOVA &apos;26, event documentation</p>
      <h2 className="font-display text-4xl">{event.title}</h2>
      <p className="mt-2">Event heads: {heads.join(' and ') || 'to be decided'}</p>
      <p className="text-sm text-nova-text-dim">{ready === sections.length ? 'All sections are ready' : `Draft, ${ready} of ${sections.length} sections ready`}, {formatIST(new Date(), 'd MMM yyyy, h:mm a')}</p>
      {sections.map((section, i) => (
        <section key={section.key} className="mt-8 border-t border-nova-ink/15 pt-6">
          <h3 className="mb-3 break-after-avoid text-xl font-bold">{i + 1}. {sectionTitle(section.key)}{section.status === 'draft' && <span className="ml-2 text-sm font-medium text-nova-text-dim">{SECTION_STATUS.draft}</span>}</h3>
          {section.body ? <Markdown body={section.body} /> : <p className="text-nova-text-dim">Not written yet.</p>}
        </section>
      ))}
    </article>
  )
}
