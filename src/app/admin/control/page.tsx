import Link from 'next/link'
import { PeopleGrid } from '@/components/control/Grids'
import { ProgressBar } from '@/components/control/ProgressBar'
import { lineUpProblems, loadControl, progress, tasksFor, workload } from '@/lib/control/data'
import { STATUSES, type Status } from '@/lib/control/types'

export default async function OverviewPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded

  const all = progress(control.tasks)
  const unowned = tasksFor(control).filter((t) => t.status !== 'done' && !t.owner_id).length
  const problems = lineUpProblems(control)

  return (
    <div className="flex flex-col gap-6">
      <dl className="slab grid grid-cols-3 divide-x divide-nova-ink/10 py-5 text-center sm:py-6">
        {(Object.keys(STATUSES) as Status[]).map((key) => (
          <div key={key} className="flex flex-col-reverse px-2">
            <dt className="text-sm font-semibold sm:text-base">{STATUSES[key]}</dt>
            <dd className="font-display text-4xl sm:text-5xl">{all[key]}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-6 xl:grid-cols-2 [&>*]:min-w-0">
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">Events</h2>
          <ul className="divide-y divide-nova-ink/10">
            {control.events.map((event) => (
              <li key={event.id} className="grid items-center gap-x-5 gap-y-1 py-3 sm:grid-cols-2">
                <Link href={`/admin/control/events/${event.id}`} className="font-semibold text-nova-primary hover:underline">{event.title}</Link>
                <ProgressBar progress={progress(control.tasks.filter((t) => t.event_id === event.id))} label={event.title} />
              </li>
            ))}
          </ul>
        </section>

        <section id="people" className="slab scroll-mt-20 p-5 sm:p-6">
          <h2 className="font-display text-2xl">Everyone&apos;s work</h2>
          <PeopleGrid loads={workload(control)} />
        </section>
      </div>

      {problems.length + unowned > 0 && (
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">Still to decide</h2>
          <ul className="divide-y divide-nova-ink/10">
            {problems.map(({ eventId, text }) => <li key={text} className="py-2.5"><Link href={`/admin/control/events/${eventId}`} className="hover:text-nova-primary hover:underline">{text}</Link></li>)}
            {unowned > 0 && <li className="py-2.5">{unowned} {unowned === 1 ? 'task has' : 'tasks have'} no owner</li>}
          </ul>
        </section>
      )}
    </div>
  )
}
