import Link from 'next/link'
import { DocumentGrid } from '@/components/control/Grids'
import { ProgressBar } from '@/components/control/ProgressBar'
import { loadControl, progress, todayIST } from '@/lib/control/data'
import { eventSpan } from '@/lib/utils/dateUtils'

export default async function ControlEventsPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { access, crew, heads, tasks, events, sections } = loaded.control
  const today = todayIST()
  const name = new Map(crew.map((c) => [c.id, c.full_name]))
  // Your own events first.
  const sorted = [...events].sort((a, b) => Number(access.heads.includes(b.id)) - Number(access.heads.includes(a.id)))

  if (!events.length) return <p className="slab p-8">There are no events yet. An admin adds them under Events in the menu.</p>
  return (
    <div className="flex flex-col gap-6">
      <ul className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {sorted.map((event) => {
          const people = heads.filter((h) => h.event_id === event.id).map((h) => name.get(h.crew_id ?? '')).filter(Boolean)
          return (
            <li key={event.id} className="slab flex flex-col p-5">
              <h2 className="text-lg font-bold leading-snug"><Link href={`/admin/control/events/${event.id}`} className="text-nova-primary hover:underline">{event.title}</Link></h2>
              <p className="mt-0.5 text-sm text-nova-text-dim">{eventSpan(event) || 'No date yet'}</p>
              <p className="mb-4 mt-2 text-sm">{people.length ? people.join(' and ') : 'No event heads yet'}{people.length === 1 && <span className="text-nova-warning">, one place open</span>}</p>
              <div className="mt-auto"><ProgressBar progress={progress(tasks.filter((t) => t.event_id === event.id), today)} label={event.title} /></div>
            </li>
          )
        })}
      </ul>
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Event documents</h2>
        <p className="mb-3 text-sm text-nova-text-dim">Press a box to open that section.</p>
        <DocumentGrid events={sorted} sections={sections} />
      </section>
    </div>
  )
}
