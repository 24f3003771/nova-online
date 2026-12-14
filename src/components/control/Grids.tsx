import Link from 'next/link'
import type { Load } from '@/lib/control/data'
import { SECTION_STATUS, SECTIONS, type SectionKey, type SectionStatus } from '@/lib/control/document'
import { DEPARTMENTS, STATUSES, type FestEvent, type Section, type Status } from '@/lib/control/types'

const CELL: Record<SectionStatus, string> = { empty: 'bg-white text-nova-text-dim', draft: 'bg-amber-100 text-amber-900', ready: 'bg-green-100 text-green-900' }

/** Every event against the sections of its document. Each box opens that section. */
export function DocumentGrid({ events, sections, shown }: { events: FestEvent[]; sections: Section[]; shown: SectionKey[] }) {
  const columns = SECTIONS.filter((s) => shown.includes(s.key))
  const status = new Map(sections.map((s) => [`${s.event_id} ${s.section}`, s.status]))
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white p-2 text-left">Event</th>
            {columns.map((s) => <th key={s.key} className="p-2 text-center align-bottom font-semibold">{s.title.split(' ').filter((w) => w !== 'Event')[0]}</th>)}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <th scope="row" className="sticky left-0 z-10 max-w-[160px] bg-white p-2 text-left font-semibold"><Link href={`/admin/control/events/${event.id}#document`} className="text-nova-primary hover:underline">{event.title}</Link></th>
              {columns.map((s) => {
                const now = status.get(`${event.id} ${s.key}`) ?? 'empty'
                return (
                  <td key={s.key} className="border border-nova-ink/10 p-0">
                    <Link href={`/admin/control/events/${event.id}?section=${s.key}#document`} aria-label={`${event.title}, ${s.title}: ${SECTION_STATUS[now]}`} className={`grid min-h-[44px] place-items-center font-semibold hover:underline ${CELL[now]}`}>{SECTION_STATUS[now]}</Link>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function PeopleGrid({ loads }: { loads: Load[] }) {
  return (
    <table className="w-full border-collapse">
      <thead><tr className="border-b-2 border-nova-ink/10 text-sm"><th className="py-2 pr-2 text-left">Person</th>{Object.values(STATUSES).map((label) => <th key={label} className="px-1 py-2 text-center sm:px-2">{label}</th>)}</tr></thead>
      <tbody className="divide-y divide-nova-ink/10">
        {loads.map((load) => (
          <tr key={load.id}>
            <th scope="row" className="py-2 pr-2 text-left font-normal"><Link href={`/admin/control/people/${load.id}`} className="inline-block py-1 font-semibold text-nova-primary hover:underline">{load.name}</Link><span className="block text-sm text-nova-text-dim">{DEPARTMENTS[load.department]}</span></th>
            {(Object.keys(STATUSES) as Status[]).map((key) => <td key={key} className={`p-2 text-center ${load[key] === 0 ? 'text-nova-text-dim' : 'font-semibold'}`}>{load[key]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
