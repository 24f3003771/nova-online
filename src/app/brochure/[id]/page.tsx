import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { EventPaper } from '@/components/control/EventPaper'
import { PrintNow } from '@/components/control/PrintNow'
import { INTERNAL_SECTIONS, SECTIONS, type SectionKey } from '@/lib/control/document'
import { sql } from '@/lib/neon/sql'
import { eventSpan } from '@/lib/utils/dateUtils'

export const dynamic = 'force-dynamic'

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

async function load(id: string) {
  if (!isId(id)) return null
  const db = sql()
  const [event] = await db`select id, title, venue, participation_type, team_size_min, team_size_max, open_entry, event_date::text as event_date, end_date::text as end_date, start_time::text as start_time, end_time::text as end_time from public.events where id = ${id} and is_active`
  if (!event) return null
  const [heads, rows] = await Promise.all([
    db`select c.full_name, c.email from public.event_heads h join public.crew c on c.id = h.crew_id where h.event_id = ${id} and c.deleted_at is null order by h.slot`,
    db`select section, body from public.event_sections where event_id = ${id} and status = 'ready'`,
  ])
  const body = new Map(rows.map((r) => [r.section as string, r.body as string]))
  // Only Ready sections, in reading order. Our own planning (resources, additional) never goes out.
  const sections = SECTIONS.filter(({ key }) => !INTERNAL_SECTIONS.includes(key) && body.get(key)).map(({ key }) => ({ key: key as SectionKey, body: body.get(key)! }))
  const size = event.team_size_min && event.team_size_max ? (event.team_size_min === event.team_size_max ? `${event.team_size_min}` : `${event.team_size_min} to ${event.team_size_max}`) : ''
  const entry = event.open_entry ? 'Open to all' : event.participation_type === 'team' ? `Teams${size ? ` of ${size}` : ''}` : 'Individual'
  const facts = [
    { label: 'When', value: eventSpan(event) },
    { label: 'Where', value: event.venue ?? '' },
    { label: 'Entry', value: entry },
  ].filter((f) => f.value)
  const tagline = body.get('overview')?.match(/\*\*Tagline:\*\*\s*(.+)/)?.[1]?.trim() ?? null
  return { tagline, title: event.title as string, heads: heads.map((h) => ({ name: h.full_name as string, email: h.email as string | null })), sections, facts }
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const found = await load(params.id).catch(() => null)
  return { title: found ? `NOVA 26 ${found.title} brochure` : 'Event brochure', robots: { index: false } }
}

/** An event's brochure for students: the Ready sections of its document, to read or save as a PDF. */
export default async function BrochurePage({ params }: { params: { id: string } }) {
  const found = await load(params.id)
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
