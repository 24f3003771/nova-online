import Link from 'next/link'
import { notFound } from 'next/navigation'
import { HeadPicker, MakeChecklist } from '@/components/control/Bits'
import { EventDocument } from '@/components/control/EventDocument'
import { DocList } from '@/components/control/DocList'
import { ProgressBar } from '@/components/control/ProgressBar'
import { TaskList } from '@/components/control/TaskList'
import { Entries } from '@/components/control/Entries'
import { canRunEntries, canSetHeads, seesJudging } from '@/lib/control/access'
import { choicesFor, docsFor, lineUpProblems, loadControl, progress, sectionsFor, tasksFor } from '@/lib/control/data'
import { isSection } from '@/lib/control/document'
import { DEPARTMENTS } from '@/lib/control/types'
import { eventSpan } from '@/lib/utils/dateUtils'
import { loadEntries, loadSlots, loadSubmissions } from '@/lib/roster'
import { sql } from '@/lib/neon/sql'

export default async function ControlEventPage({ params, searchParams }: { params: { id: string }; searchParams: { section?: string; tab?: string } }) {
  const loaded = await loadControl()
  if ('reason' in loaded) return null
  const { control } = loaded
  const { access, crew, heads, events } = control
  const event = events.find((e) => e.id === params.id)
  if (!event) notFound()

  const runsEntries = canRunEntries(access, event.id)
  const tab = searchParams.tab === 'tasks' || searchParams.tab === 'files' || (searchParams.tab === 'entries' && runsEntries) ? searchParams.tab : 'document'
  // The demo control room has made-up event ids, so there the event is found by its title
  const [real] = tab === 'entries' ? await sql()`select id, participation_type from public.events
    where id::text = ${event.id} or (${control.demo}::boolean and title = ${event.title}) limit 1` : []
  const [entries, slots, submissions] = real
    ? await Promise.all([loadEntries(real.id), loadSlots(real.id), loadSubmissions(real.id)])
    : [[], [], []]
  const sections = tab === 'document' ? await sectionsFor(control, event.id) : []
  const all = control.tasks.filter((t) => t.event_id === event.id)
  const tasks = tasksFor(control).filter((t) => t.event_id === event.id)
  const hidden = all.length - tasks.length
  const place = (slot: number) => heads.find((h) => h.event_id === event.id && h.slot === slot)
  const headOf = (slot: number) => place(slot)?.crew_id ?? ''
  const name = new Map(crew.map((c) => [c.id, c.full_name]))
  const mayPick = canSetHeads(access)
  const problems = mayPick ? lineUpProblems(control).filter((p) => p.eventId === event.id) : []

  const docs = docsFor(control).filter((d) => d.event_id === event.id)
  const tabs = [['document', 'Document'], ['tasks', `Tasks (${tasks.filter((t) => t.status !== 'done').length})`], ['files', `Files (${docs.length})`], ...(runsEntries ? [['entries', 'Teams and submissions']] : [])]

  return (
    <div className="flex flex-col gap-6">
      <section className="slab p-5 sm:p-6">
        <Link href="/admin/control/events" className="text-sm font-semibold text-nova-primary hover:underline">All events</Link>
        <h2 className="mt-1 font-display text-3xl">{event.title}</h2>
        <p className="text-sm text-nova-text-dim">
          {eventSpan(event) || 'No date yet'}. {event.is_active ? 'Students can see it on the website.' : 'Hidden from students for now.'}
        </p>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {([1, 2] as const).map((slot) => mayPick
            ? <HeadPicker key={`${slot}-${headOf(slot)}`} eventId={event.id} slot={slot} version={place(slot)?.version ?? 0} value={headOf(slot)} people={crew.map((c) => ({ value: c.id, label: `${c.full_name}, ${DEPARTMENTS[c.department]}` }))} />
            : <div key={slot}><p className="text-sm font-semibold">Event head {slot}</p><p>{name.get(headOf(slot)) ?? 'Nobody yet'}</p></div>)}
          <div className="self-end"><ProgressBar progress={progress(all)} label={event.title} /></div>
        </div>
        {problems.map((p) => <p key={p.text} className="mt-3 text-sm font-medium text-nova-warning">{p.text}</p>)}
      </section>

      <div id="document" className="scroll-mt-20">
        <nav aria-label={event.title} className="flex flex-wrap gap-x-1">
          {tabs.map(([key, label]) => (
            <Link key={key} href={`/admin/control/events/${event.id}?tab=${key}`} scroll={false} aria-current={tab === key ? 'page' : undefined}
              className={`flex min-h-[48px] items-center rounded-t-md px-5 font-bold ${tab === key ? 'bg-white text-nova-primary' : 'text-nova-text-dim hover:text-nova-text'}`}>{label}</Link>
          ))}
        </nav>
        <section className="rounded-b-md rounded-tr-md bg-white p-5 sm:p-6">
          {tab === 'document' && (
            <EventDocument eventId={event.id} title={event.title} heads={[1, 2].map((slot) => name.get(headOf(slot))).filter(Boolean) as string[]}
              sections={sections} wanted={isSection(searchParams.section) ? searchParams.section : null} />
          )}
          {tab === 'tasks' && (
            <>
              {mayPick && !all.some((t) => t.template_key) && <MakeChecklist eventId={event.id} />}
              <TaskList tasks={tasks} choices={choicesFor(control, 'task', event.id)} eventId={event.id} hideEvent empty={hidden ? 'None of these tasks are yours.' : 'No tasks yet.'} />
              {hidden > 0 && <p className="mt-3 text-sm text-nova-text-dim">{hidden} more {hidden === 1 ? 'task belongs' : 'tasks belong'} to other teams.</p>}
            </>
          )}
          {tab === 'entries' && real && <Entries eventId={real.id} eventTitle={event.title} team={real.participation_type === 'team'} entries={entries} slots={slots} submissions={submissions} />}
          {tab === 'files' && <DocList docs={docs} choices={choicesFor(control, 'doc', event.id)} eventId={event.id} seesJudging={seesJudging(access)} empty="No files yet. Links to Google Drive go here." />}
        </section>
      </div>
    </div>
  )
}
