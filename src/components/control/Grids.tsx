import Link from 'next/link'
import type { Load } from '@/lib/control/data'
import { SECTION_STATUS, SECTIONS, type SectionStatus } from '@/lib/control/document'
import { DEPARTMENTS, type FestEvent, type Section } from '@/lib/control/types'

const CELL: Record<SectionStatus, string> = { empty: 'bg-white text-nova-text-dim', draft: 'bg-amber-100 text-amber-900', ready: 'bg-green-100 text-green-900' }

/** Every event against the ten sections of its document. Each box opens that section. */
export function DocumentGrid({ events, sections }: { events: FestEvent[]; sections: Section[] }) {
  const status = new Map(sections.map((s) => [`${s.event_id} ${s.section}`, s.status]))
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px] border-collapse text-sm">
        <thead>
          <tr>
            <th className="sticky left-0 z-10 bg-white p-2 text-left">Event</th>
            {SECTIONS.map((s) => <th key={s.key} className="p-2 text-center align-bottom font-semibold">{s.title.split(' ').filter((w) => w !== 'Event')[0]}</th>)}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id}>
              <th scope="row" className="sticky left-0 z-10 max-w-[160px] bg-white p-2 text-left font-semibold"><Link href={`/admin/control/events/${event.id}#document`} className="text-nova-primary hover:underline">{event.title}</Link></th>
              {SECTIONS.map((s) => {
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

const COLUMNS = [['late', 'Late'], ['stuck', 'Stuck'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['later', 'Later'], ['done', 'Done']] as const

export function PeopleGrid({ loads }: { loads: Load[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-sm">
        <thead><tr className="border-b-2 border-nova-ink/10"><th className="p-2 text-left">Person</th>{COLUMNS.map(([key, label]) => <th key={key} className="p-2 text-center">{label}</th>)}</tr></thead>
        <tbody className="divide-y divide-nova-ink/10">
          {loads.map((load) => (
            <tr key={load.id}>
              <th scope="row" className="p-2 text-left font-normal"><Link href={`/admin/control/people/${load.id}`} className="inline-block py-1 font-semibold text-nova-primary hover:underline">{load.name}</Link><span className="block text-nova-text-dim">{DEPARTMENTS[load.department]}</span></th>
              {COLUMNS.map(([key]) => <td key={key} className={`p-2 text-center text-base ${load[key] === 0 ? 'text-nova-ink/30' : key === 'late' || key === 'stuck' ? 'font-bold text-red-700' : 'font-semibold'}`}>{load[key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
