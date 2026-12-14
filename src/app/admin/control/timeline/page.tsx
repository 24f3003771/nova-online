import Link from 'next/link'
import { loadControl } from '@/lib/control/data'
import { clock, eventWhen, formatIST } from '@/lib/utils/dateUtils'

/** The fest day by day, for everyone on the team. An event that runs on shows up on its last day too. */
export default async function ControlTimelinePage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { crew, heads, events } = loaded.control
  const name = new Map(crew.map((c) => [c.id, c.full_name]))
  const headsOf = (id: string) => heads.filter((h) => h.event_id === id).map((h) => name.get(h.crew_id ?? '')).filter(Boolean).join(' and ') || 'No event heads yet'

  const rows = events.filter((e) => e.event_date).flatMap((event) => {
    const start = clock(event.start_time), end = clock(event.end_time)
    if (!event.end_date) return [{ event, day: event.event_date!, sort: event.start_time ?? '', time: start && end ? `${start} to ${end}` : start || 'Time to be decided' }]
    return [
      { event, day: event.event_date!, sort: event.start_time ?? '', time: `Starts ${start}` },
      { event, day: event.end_date, sort: '', time: `Goes on until ${end}` },
    ]
  }).sort((a, b) => a.day.localeCompare(b.day) || a.sort.localeCompare(b.sort))
  const days = Array.from(new Set(rows.map((r) => r.day)))
  const undated = events.filter((e) => !e.event_date)
  const deadlines = Array.from(new Set(events.flatMap((e) => (e.deadline ? [new Date(e.deadline).toISOString()] : []))))

  return (
    <div className="flex flex-col gap-6">
      <p className="max-w-[70ch]">
        This is the proposed timeline. {deadlines.length === 1 && <>Registration closes on <strong>{formatIST(deadlines[0], 'EEE d MMM, h:mm a')}</strong>. </>}
        An admin changes a date or time under Events in the menu, and it changes here too.
      </p>
      {days.map((day) => (
        <section key={day} className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">{eventWhen(day)}</h2>
          <ul className="divide-y divide-nova-ink/10">
            {rows.filter((r) => r.day === day).map(({ event, time }) => (
              <li key={event.id} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[210px_1fr]">
                <span className="font-semibold">{time}</span>
                <span>
                  <Link href={`/admin/control/events/${event.id}`} className="font-semibold text-nova-primary hover:underline">{event.title}</Link>
                  <span className="block text-sm text-nova-text-dim">{headsOf(event.id)}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {undated.length > 0 && <p>No date yet: {undated.map((e) => e.title).join(', ')}.</p>}
    </div>
  )
}
