import Link from 'next/link'
import { PeopleGrid } from '@/components/control/Grids'
import { ProgressBar } from '@/components/control/ProgressBar'
import { TaskList } from '@/components/control/TaskList'
import { choicesFor, lineUpProblems, loadControl, progress, tasksFor, todayIST, workload } from '@/lib/control/data'
import { DEPARTMENTS, type Department } from '@/lib/control/types'

export default async function OverviewPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded

  const today = todayIST()
  const tasks = tasksFor(control)
  const urgent = tasks.filter((t) => t.status === 'stuck' || (t.status !== 'done' && !!t.due && t.due < today))
  const unowned = tasks.filter((t) => t.status !== 'done' && !t.owner_id).length
  const problems = lineUpProblems(control)
  const departments = (Object.keys(DEPARTMENTS) as Department[]).map((id) => ({ id, progress: progress(control.tasks.filter((t) => t.department === id), today) })).filter((d) => d.progress.total > 0)

  return (
    <div className="grid gap-6 xl:grid-cols-2 [&>*]:min-w-0">
      <section className="slab p-5 sm:p-6 xl:col-span-2">
        <h2 className="font-display text-2xl">Late or stuck</h2>
        <TaskList tasks={urgent} today={today} choices={{ ...choicesFor(control, 'task'), departments: [] }} empty="Nothing is late and nobody is stuck." />
      </section>

      <section id="people" className="slab scroll-mt-20 p-5 sm:p-6 xl:col-span-2">
        <h2 className="font-display text-2xl">Everyone&apos;s work</h2>
        <p className="mb-3 text-sm text-nova-text-dim">How many tasks each person has. Press a name to see them.</p>
        <PeopleGrid loads={workload(control, today)} />
      </section>

      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Events</h2>
        <ul className="divide-y divide-nova-ink/10">
          {control.events.map((event) => (
            <li key={event.id} className="grid items-center gap-x-5 gap-y-1 py-3 sm:grid-cols-2">
              <Link href={`/admin/control/events/${event.id}`} className="font-semibold text-nova-primary hover:underline">{event.title}</Link>
              <ProgressBar progress={progress(control.tasks.filter((t) => t.event_id === event.id), today)} label={event.title} />
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-6">
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">Line-up needs a decision</h2>
          {problems.length + unowned === 0 ? <p className="py-3 text-nova-text-dim">Every event has its heads, and every task has an owner.</p> : (
            <ul className="divide-y divide-nova-ink/10">
              {problems.map(({ eventId, text }) => <li key={text} className="py-2.5"><Link href={`/admin/control/events/${eventId}`} className="hover:text-nova-primary hover:underline">{text}</Link></li>)}
              {unowned > 0 && <li className="py-2.5">{unowned} open {unowned === 1 ? 'task has' : 'tasks have'} no owner</li>}
            </ul>
          )}
        </section>
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">Teams</h2>
          <ul className="divide-y divide-nova-ink/10">
            {departments.map(({ id, progress: p }) => (
              <li key={id} className="grid items-center gap-x-5 gap-y-1 py-3 sm:grid-cols-2"><span className="font-semibold">{DEPARTMENTS[id]}</span><ProgressBar progress={p} label={DEPARTMENTS[id]} /></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
