import Link from 'next/link'
import { TaskList } from '@/components/control/TaskList'
import { isLead } from '@/lib/control/access'
import { choicesFor, loadControl, tasksFor } from '@/lib/control/data'
import { DEPARTMENTS } from '@/lib/control/types'

export default async function WorkPage() {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  const { access, events } = control

  const tasks = tasksFor(control)
  const choices = choicesFor(control, 'task')
  const readOnly = { ...choices, departments: [] }
  const mine = tasks.filter((t) => access.crewId && t.owner_id === access.crewId)
  const open = mine.filter((t) => t.status !== 'done')
  const done = mine.filter((t) => t.status === 'done')
  const team = isLead(access) ? tasks.filter((t) => t.department === access.department && t.owner_id !== access.crewId && t.status !== 'done') : []
  const myEvents = events.filter((e) => access.heads.includes(e.id))

  return (
    <div className="flex flex-col gap-6">
      {myEvents.length > 0 && (
        <p>You head {myEvents.map((e, i) => <span key={e.id}>{i > 0 && ' and '}<Link href={`/admin/control/events/${e.id}`} className="font-bold text-nova-primary underline underline-offset-4">{e.title}</Link></span>)}.</p>
      )}
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">{open.length === 0 ? 'Yours to do' : `Yours to do (${open.length})`}</h2>
        <TaskList tasks={open} choices={choices} hideOwner empty="You have nothing pending." />
      </section>
      {isLead(access) && access.department && (
        <section className="slab p-5 sm:p-6">
          <h2 className="font-display text-2xl">The rest of {DEPARTMENTS[access.department]}{team.length > 0 && ` (${team.length})`}</h2>
          <TaskList tasks={team} choices={readOnly} empty="Nobody else on your team has pending work." />
        </section>
      )}
      {done.length > 0 && (
        <details className="slab p-5 sm:p-6">
          <summary className="cursor-pointer font-display text-2xl">Completed ({done.length})</summary>
          <TaskList tasks={done} choices={readOnly} hideOwner empty="" />
        </details>
      )}
    </div>
  )
}
