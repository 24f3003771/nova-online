import Link from 'next/link'
import { notFound } from 'next/navigation'
import { TaskList } from '@/components/control/TaskList'
import { choicesFor, loadControl, tasksFor, todayIST } from '@/lib/control/data'
import { DEPARTMENTS, POSTS } from '@/lib/control/types'

/** Everything one person is doing, as far as the person looking may see it. */
export default async function PersonPage({ params }: { params: { id: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  const who = control.crew.find((c) => c.id === params.id)
  if (!who) notFound()

  const today = todayIST()
  const tasks = tasksFor(control).filter((t) => t.owner_id === who.id)
  const choices = { ...choicesFor(control, 'task'), departments: [] }
  const hidden = control.tasks.filter((t) => t.owner_id === who.id).length - tasks.length
  const events = control.events.filter((e) => control.heads.some((h) => h.event_id === e.id && h.crew_id === who.id))
  const done = tasks.filter((t) => t.status === 'done')
  return (
    <div className="flex flex-col gap-6">
      <section className="slab p-5 sm:p-6">
        <Link href="/admin/control#people" className="text-sm font-semibold text-nova-primary hover:underline">Everyone&apos;s work</Link>
        <h2 className="mt-1 font-display text-3xl">{who.full_name}</h2>
        <p className="mb-3 text-sm text-nova-text-dim">{POSTS[who.post]}, {DEPARTMENTS[who.department]}{events.length > 0 && <>. Heads {events.map((e, i) => <span key={e.id}>{i > 0 && ' and '}<Link href={`/admin/control/events/${e.id}`} className="font-semibold text-nova-primary hover:underline">{e.title}</Link></span>)}</>}</p>
        <TaskList tasks={tasks.filter((t) => t.status !== 'done')} today={today} choices={choices} hideOwner empty="Nothing open." />
        {hidden > 0 && <p className="mt-3 text-sm text-nova-text-dim">{hidden} more {hidden === 1 ? 'task is' : 'tasks are'} not shown to you.</p>}
      </section>
      {done.length > 0 && (
        <details className="slab p-5 sm:p-6">
          <summary className="cursor-pointer font-display text-2xl">Done ({done.length})</summary>
          <TaskList tasks={done} today={today} choices={choices} hideOwner empty="" />
        </details>
      )}
    </div>
  )
}
