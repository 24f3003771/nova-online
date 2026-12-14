import 'server-only'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { createAdminClient, createClient, isDemo } from '@/lib/neon/server'
import { canEditSection, canKeepJudges, canManageCrew, canManageDoc, canManageTask, canSeeDoc, canSeeSection, canSeeTask, canWorkTask, isFull, neededLevel, seesJudging, within, type Access } from './access'
import { CHECKLIST_ORDER } from './checklist'
import { seedDemo } from './demo'
import { sectionOfTask, SECTIONS } from './document'
import { DEPARTMENTS, type Choices, type Crew, type Department, type Doc, type DocView, type EventHead, type FestEvent, type HistoryRow, type Judge, type Section, type SectionView, type Status, type Task, type TaskView } from './types'

export const DEMO_LEAD_COOKIE = 'nova_demo_lead'

export type Control = {
  access: Access; demo: boolean; crew: Crew[]; heads: EventHead[]; tasks: Task[]; docs: Doc[]; events: FestEvent[]
  /** Without their text: use sectionsFor(). */
  sections: Section[]
  /** Only for people who pass canKeepJudges(). */
  judges: Judge[]
  /** Deleted, and can be brought back. Not filtered either: use trashFor(). */
  trash: { judges: Judge[]; crew: Crew[]; tasks: Task[]; docs: Doc[] }
}
export type Loaded = { ok: true; control: Control } | { ok: false; reason: 'signed-out' | 'not-on-team' | 'not-set-up' | 'failed' }

/**
 * The whole control room, unfiltered, with who is asking. Looked up once per request.
 * Never hand `tasks` or `docs` to a page as they are: use tasksFor() and docsFor().
 */
export const loadControl = cache(async (): Promise<Loaded> => {
  const { data: { user } } = await (await createClient()).auth.getUser()
  const demo = isDemo()
  const level: number = demo ? (user?.role_id === 'role-super' ? 4 : 1) : user?.roleLevel ?? 0
  if (!user || level < 2) return { ok: false, reason: 'signed-out' }
  if (demo) seedDemo()

  const db = await createAdminClient()
  const [crew, heads, tasks, docs, events, sections, judges] = await Promise.all([
    db.from('crew').select('*').order('full_name'),
    db.from('event_heads').select('*').order('slot'),
    db.from('tasks').select('*'),
    db.from('documents').select('*').order('title'),
    db.from('events').select('id, title, event_date, end_date, start_time, end_time, deadline, rank_points, judges_needed, is_active').order('title'),
    db.from('event_sections').select('id, version, event_id, section, status, updated_by, updated_at'),
    db.from('judges').select('*').order('full_name'),
  ])
  const error = [crew, heads, tasks, docs, events, sections, judges].find((answer) => answer.error)?.error
  if (error) return { ok: false, reason: error.code === '42P01' || error.code === '42703' ? 'not-set-up' : 'failed' }

  const kept = <T extends { deleted_at: string | null }>(rows: T[]) => rows.filter((row) => !row.deleted_at)
  const gone = <T extends { deleted_at: string | null }>(rows: T[]) => rows.filter((row) => !!row.deleted_at)
  const people = kept(crew.data as Crew[])
  const me = demo
    ? people.find((p) => p.id === cookies().get(DEMO_LEAD_COOKIE)?.value) ?? people.find((p) => p.post === 'president')
    : people.find((p) => p.email === user.email.toLowerCase())
  const superAdmin = !demo && level >= 5
  if (!me && !superAdmin) return { ok: false, reason: 'not-on-team' }

  const heading = me ? (heads.data as EventHead[]).filter((h) => h.crew_id === me.id).map((h) => h.event_id) : []
  const access = within({
    // The demo looks at each person with the role they should have
    site: demo && me ? neededLevel(me, heading.length > 0) : level,
    crewId: me?.id ?? null,
    name: me?.full_name ?? user.full_name,
    department: me?.department ?? null,
    post: me?.post ?? null,
    level: me?.access ?? 'view',
    judging: me?.judging ?? false,
    superAdmin,
    heads: heading,
  })
  // In the order of the checklist, other tasks first.
  const step = (t: Task) => CHECKLIST_ORDER.indexOf(t.template_key ?? '')
  const sorted = kept(tasks.data as Task[]).sort((a, b) => step(a) - step(b) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  const trash = { judges: gone(judges.data as Judge[]), crew: gone(crew.data as Crew[]), tasks: gone(tasks.data as Task[]), docs: gone(docs.data as Doc[]) }
  return { ok: true, control: { access, demo, crew: people, heads: heads.data, tasks: sorted, docs: kept(docs.data as Doc[]), events: events.data, sections: sections.data, judges: kept(judges.data as Judge[]), trash } }
})

const names = ({ crew, events }: Control) => ({
  owner: new Map(crew.map((c) => [c.id, c.full_name])),
  event: new Map(events.map((e) => [e.id, e.title])),
})

export function tasksFor(control: Control): TaskView[] {
  const { access, tasks } = control
  const name = names(control)
  return tasks.filter((t) => canSeeTask(access, t)).map((t) => ({
    ...t,
    owner: name.owner.get(t.owner_id ?? '') ?? null,
    event: name.event.get(t.event_id ?? '') ?? null,
    canWork: canWorkTask(access, t),
    canManage: canManageTask(access, t),
    canOpenSection: canSeeSection(access, sectionOfTask(t.template_key) ?? 'overview'),
  }))
}

export function docsFor(control: Control): DocView[] {
  const { access, docs } = control
  const name = names(control)
  return docs.filter((d) => canSeeDoc(access, d)).map((d) => ({
    ...d,
    owner: name.owner.get(d.owner_id ?? '') ?? null,
    event: name.event.get(d.event_id ?? '') ?? null,
    canManage: canManageDoc(access, d),
  }))
}

/** The sections of an event this person may read, with their text, untouched ones included. */
export async function sectionsFor({ access }: Control, eventId: string): Promise<SectionView[]> {
  const { data, error } = await (await createAdminClient()).from('event_sections').select('*').eq('event_id', eventId)
  if (error) throw new Error(error.message)
  const rows = new Map((data as (Section & { body: string })[]).map((row) => [row.section, row]))
  return SECTIONS.filter(({ key }) => canSeeSection(access, key)).map(({ key }) => {
    const row = rows.get(key)
    return { key, version: row?.version ?? 0, body: row?.body ?? '', status: row?.status ?? 'empty', by: row?.updated_by ?? null, at: row?.updated_at ?? null, canEdit: canEditSection(access, eventId, key) }
  })
}

export type Load = Progress & { id: string; name: string; department: Department }
/** Who has how much to do, most open work first. Counts only the tasks this person may see. */
export function workload(control: Control): Load[] {
  const tasks = tasksFor(control)
  return control.crew
    .map((c) => ({ id: c.id, name: c.full_name, department: c.department, ...progress(tasks.filter((t) => t.owner_id === c.id)) }))
    .sort((a, b) => b.todo + b.doing - (a.todo + a.doing) || a.name.localeCompare(b.name))
}

/** What the task and document forms may offer. With an event, that event's heads may add event work too. */
export function choicesFor({ access, crew, events }: Control, kind: 'task' | 'doc', event_id: string | null = null): Choices {
  return {
    crew: crew.map((c) => ({ id: c.id, name: c.full_name, department: c.department })),
    events: events.map((e) => ({ id: e.id, title: e.title })),
    departments: (Object.keys(DEPARTMENTS) as Department[]).filter((department) => (kind === 'task'
      ? canManageTask(access, { department, event_id })
      : canManageDoc(access, { department, event_id, judging_only: false, owner_id: null }))),
  }
}

export type TrashRow = { kind: 'task' | 'doc' | 'person' | 'judge'; id: string; version: number; title: string; by: string | null; at: string }
/** Deleted things this person could bring back, newest first. */
export function trashFor({ access, trash }: Control): TrashRow[] {
  const row = (kind: TrashRow['kind'], r: Task | Doc | Crew | Judge): TrashRow =>
    ({ kind, id: r.id, version: r.version, title: 'title' in r ? r.title : r.full_name, by: r.updated_by, at: r.deleted_at! })
  return [
    ...trash.tasks.filter((t) => canManageTask(access, t)).map((t) => row('task', t)),
    ...trash.docs.filter((d) => canManageDoc(access, d)).map((d) => row('doc', d)),
    ...trash.crew.filter((c) => canManageCrew(access, c)).map((c) => row('person', c)),
    ...(canKeepJudges(access) ? trash.judges : []).map((j) => row('judge', j)),
  ].sort((a, b) => b.at.localeCompare(a.at))
}

/** The newest changes, for people with "manage". Anything about judging-only documents needs the judging switch too. */
export async function historyFor({ access, demo }: Control, limit = 200): Promise<HistoryRow[]> {
  if (demo || !isFull(access)) return []
  const db = await createAdminClient()
  let query = db.from('control_history').select('*')
  if (!seesJudging(access)) query = query.eq('judging_only', false)
  const { data, error } = await query.order('id', { ascending: false }).limit(limit)
  if (error) throw new Error(error.message)
  return data
}

export type Progress = Record<Status, number> & { total: number }
/** Counts only. Everyone on the team may see how far an event is, without seeing the tasks behind it. */
export const progress = (tasks: Pick<Task, 'status'>[]): Progress => ({
  total: tasks.length,
  done: tasks.filter((t) => t.status === 'done').length,
  doing: tasks.filter((t) => t.status === 'doing').length,
  todo: tasks.filter((t) => t.status === 'todo').length,
})

/** Minutes on one long clock, so that events over more than one day compare too. */
const at = (date: string, time: string) => { const [h, m] = time.split(':').map(Number); return Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / 60000 + h * 60 + m }
const startOf = (e: FestEvent) => at(e.event_date!, e.start_time!)
/** Without an end time, an event is taken to last an hour. */
const endOf = (e: FestEvent) => Math.max(e.end_time ? at(e.end_date ?? e.event_date!, e.end_time) : 0, startOf(e) + 60)

/** Problems with the line-up itself, that no single task shows. */
export function lineUpProblems({ crew, heads, events }: Control): { eventId: string; text: string }[] {
  const person = new Map(crew.map((c) => [c.id, c]))
  const found: { eventId: string; text: string }[] = []
  for (const event of events) {
    const mine = heads.filter((h) => h.event_id === event.id && h.crew_id)
    if (mine.length < 2) found.push({ eventId: event.id, text: mine.length ? `${event.title} needs a second event head` : `${event.title} has no event heads` })
    for (const { crew_id } of mine) {
      const who = person.get(crew_id!)
      if (who?.department === 'judgement') found.push({ eventId: event.id, text: `${who.full_name} is in Judgement and also heads ${event.title}` })
    }
  }
  // Two events that overlap, with the same person heading both.
  const timed = events.filter((e) => e.event_date && e.start_time)
  timed.forEach((a, i) => timed.slice(i + 1).forEach((b) => {
    if (startOf(a) >= endOf(b) || startOf(b) >= endOf(a)) return
    for (const h of heads.filter((x) => x.event_id === a.id && x.crew_id && heads.some((y) => y.event_id === b.id && y.crew_id === x.crew_id))) {
      found.push({ eventId: a.id, text: `${person.get(h.crew_id!)?.full_name} heads ${a.title} and ${b.title} at the same time` })
    }
  }))
  return found
}
