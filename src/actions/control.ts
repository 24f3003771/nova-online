'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { badPermissions, canEditRubrics, canEditSection, canKeepJudges, canManageCrew, canManageDoc, canManageTask, canSetHeads, canWorkTask } from '@/lib/control/access'
import { checklistFor } from '@/lib/control/checklist'
import { DEMO_LEAD_COOKIE, loadControl, type Control } from '@/lib/control/data'
import { FINISHES, isSection, MAX_BODY, pointsFrom, sectionTitle, withPoints, type SectionKey } from '@/lib/control/document'
import { DEPARTMENTS, JUDGE_STATUS, LEVELS, POSTS, STATUSES, type Department, type Status } from '@/lib/control/types'
import { createAdminClient, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { isIimbEmail } from '@/lib/utils/iimb'

export type Outcome = { error?: string }
/** Forms that change something carry the `id` and the `version` that was on the screen. New things have neither. */
type Existing = { id?: string; version?: number }
export type TaskForm = Existing & { title: string; details: string; department: string; event_id: string; owner_id: string }
export type DocForm = Existing & { title: string; url: string; department: string; event_id: string; owner_id: string; status: string; judging_only: boolean }
export type CrewForm = Existing & { full_name: string; email: string; batch: string; department: string; post: string; access: string; judging: boolean; note?: string }
export type JudgeForm = Existing & { event_id: string; full_name: string; about: string; email: string; phone: string; status: string }

/** Something the person can fix, in words they can read. */
class Refused extends Error {}
const NOT_ALLOWED = 'You are not allowed to do that'
const GONE = 'That is gone. Reload the page'
const CHANGED = 'Someone else changed this while you had it open. Nothing of theirs was lost. Copy what you wrote, reload the page and try again'

/** Looks up who is asking, runs the step, and turns a refusal into a message. Every change goes through here. */
async function act(step: (control: Control, db: any) => Promise<void>): Promise<Outcome> {
  try {
    const loaded = await loadControl()
    if ('reason' in loaded) return { error: loaded.reason === 'signed-out' ? 'Please log in again' : NOT_ALLOWED }
    await step(loaded.control, await createAdminClient())
  } catch (error: any) {
    if (error instanceof Refused) return { error: error.message }
    console.error('[control]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/control', 'layout')
  return {}
}

type Answer = { data?: any; error: { message: string; code?: string } | null }
async function save(query: PromiseLike<Answer>, taken = 'That is already there') {
  const { data, error } = await query
  if (error?.code === '23505') throw new Refused(taken)
  if (error) throw new Error(error.message)
  return data
}

type Table = 'crew' | 'event_heads' | 'tasks' | 'documents' | 'event_sections' | 'judges'
/**
 * Changes a row only if it is still the version the person was looking at. The database checks and writes in one
 * step, so of two people saving at the same moment exactly one gets through and the other is told.
 * `old` must be the row the permission check was made on.
 */
async function change({ access }: Control, db: any, table: Table, old: { id: string; version: number }, version: unknown, row: Record<string, unknown>, taken?: string) {
  if (old.version !== version) throw new Refused(CHANGED)
  const next = { ...row, version: old.version + 1, updated_by: access.name }
  const done = await save(db.from(table).update(next).eq('id', old.id).eq('version', old.version).select('id'), taken)
  if (!done?.length) throw new Refused(CHANGED)
}
const add = ({ access }: Control, db: any, table: Table, rows: Record<string, unknown>[], taken?: string) =>
  save(db.from(table).insert(rows.map((row) => ({ id: randomUUID(), version: 1, updated_by: access.name, ...(table === 'event_heads' || table === 'event_sections' ? {} : { deleted_at: null }), ...row }))), taken)

const text = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
const oneOf = <T extends string>(list: Record<T, string>, value: unknown): T => {
  if (typeof value !== 'string' || !Object.prototype.hasOwnProperty.call(list, value)) throw new Refused('Choose one from the list')
  return value as T
}
const isLink = (value: string) => {
  try { return new URL(value).protocol === 'https:' && value.startsWith('https://') && !/\s/.test(value) } catch { return false }
}
const find = <T extends { id: string }>(rows: T[], id: unknown): T => {
  const row = rows.find((r) => r.id === id)
  if (!row) throw new Refused(GONE)
  return row
}
const knownEvent = ({ events }: Control, value: unknown) => {
  const id = text(value, 60)
  return id ? find(events, id).id : null
}
const knownOwner = ({ crew }: Control, value: unknown, department: Department) => {
  const id = text(value, 60)
  if (!id) return null
  const who = crew.find((c) => c.id === id)
  if (!who) throw new Refused('That person is not on the team any more. Reload the page')
  if (who.department === 'prize' && department === 'judgement') throw new Refused('The Prize Wing cannot be given judging work')
  return id
}
const check = (allowed: boolean) => { if (!allowed) throw new Refused(NOT_ALLOWED) }

// ───────── Tasks ─────────

export async function setTaskStatus(id: string, version: number, status: Status): Promise<Outcome> {
  return act(async (control, db) => {
    const task = find(control.tasks, id)
    check(canWorkTask(control.access, task))
    await change(control, db, 'tasks', task, version, { status: oneOf(STATUSES, status) })
  })
}

export async function saveTask(form: TaskForm): Promise<Outcome> {
  return act(async (control, db) => {
    const title = text(form.title, 200)
    if (!title) throw new Refused('Give the task a name')
    const department = oneOf(DEPARTMENTS, form.department)
    const event_id = knownEvent(control, form.event_id)
    check(canManageTask(control.access, { department, event_id }))
    const row = { title, details: text(form.details, 2000) || null, department, event_id, owner_id: knownOwner(control, form.owner_id, department) }
    if (!form.id) return void await add(control, db, 'tasks', [{ status: 'todo', template_key: null, ...row }])
    const old = find(control.tasks, form.id)
    check(canManageTask(control.access, old))
    await change(control, db, 'tasks', old, form.version, row, 'That event already has this checklist task')
  })
}

export async function deleteTask(id: string, version: number): Promise<Outcome> {
  return act(async (control, db) => {
    const task = find(control.tasks, id)
    check(canManageTask(control.access, task))
    await change(control, db, 'tasks', task, version, { deleted_at: new Date().toISOString() })
  })
}

// ───────── Events ─────────

/** Makes the standard checklist of an event. Event work goes to its first head, the rest to the head of each team. */
export async function createChecklist(eventId: string, judged: boolean): Promise<Outcome> {
  return act(async (control, db) => {
    const { access, crew, heads, tasks, events, trash, sections } = control
    find(events, eventId)
    check(canSetHeads(access))
    if (tasks.some((t) => t.event_id === eventId && t.template_key)) throw new Refused('This event already has its checklist')
    if (trash.tasks.some((t) => t.event_id === eventId && t.template_key)) throw new Refused('This event had a checklist that was deleted. Bring it back from the trash')
    const firstHead = heads.find((h) => h.event_id === eventId && h.slot === 1)?.crew_id ?? null
    const leader = (department: Department) =>
      (crew.find((c) => c.department === department && c.post === 'head') ?? crew.find((c) => c.department === department && c.post === 'vp'))?.id ?? null
    const written = new Set(sections.filter((s) => s.event_id === eventId && s.status === 'ready').map((s) => FINISHES[s.section]))
    await add(control, db, 'tasks', checklistFor(judged === true).map((line) => ({
      ...line, event_id: eventId, owner_id: line.department === 'events' ? firstHead : leader(line.department), details: null, status: line.department === 'events' && written.has(line.template_key) ? 'done' : 'todo',
    })), 'This event already has its checklist')
  })
}

/**
 * Puts someone in one of the two head places of an event, or empties it. `version` is 0 while the place was never used.
 * Open event work moves with the first place: the database does that itself (move_head_tasks).
 */
export async function setEventHead(eventId: string, slot: 1 | 2, version: number, crewId: string): Promise<Outcome> {
  return act(async (control, db) => {
    const { access, crew, heads, tasks, events } = control
    check(canSetHeads(access))
    find(events, eventId)
    if (slot !== 1 && slot !== 2) throw new Refused(GONE)
    const next = text(crewId, 60) || null
    if (next) find(crew, next)
    const old = heads.find((h) => h.event_id === eventId && h.slot === slot)
    if ((old?.version ?? 0) !== version) throw new Refused(CHANGED)
    if ((old?.crew_id ?? null) === next) return
    const twice = 'That person already heads this event, or someone changed it just now. Reload the page'
    if (next && heads.some((h) => h.event_id === eventId && h.crew_id === next)) throw new Refused('That person already heads this event')
    if (old) await change(control, db, 'event_heads', old, version, { crew_id: next }, twice)
    else await add(control, db, 'event_heads', [{ event_id: eventId, slot, crew_id: next }], twice)

    if (!control.demo || slot !== 1) return
    const moving = tasks.filter((t) => t.event_id === eventId && t.department === 'events' && t.status !== 'done' && (!t.owner_id || t.owner_id === old?.crew_id))
    if (moving.length) await save(db.from('tasks').update({ owner_id: next }).in('id', moving.map((t) => t.id)))
  })
}

// ───────── Event documentation ─────────

async function writeSection(control: Control, db: any, eventId: string, key: SectionKey, version: number, given: unknown, ready: boolean) {
  if (typeof given !== 'string') throw new Refused(GONE)
  const body = given.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').trim()
  if (body.length > MAX_BODY) throw new Refused(`${sectionTitle(key)} is too long. Keep it under ${MAX_BODY.toLocaleString('en-IN')} letters, or put the long part in a Drive file`)
  if (ready && !body) throw new Refused('Write something first, then mark it ready')
  const status = !body ? 'empty' : ready ? 'ready' : 'draft'
  const old = control.sections.find((s) => s.event_id === eventId && s.section === key)
  if ((old?.version ?? 0) !== version) throw new Refused(CHANGED)

  if (key === 'judging' && (await marking(control, eventId))) throw new Refused('Judges are already marking with this rubric, so it cannot change')
  // The leaderboard counts with the points of the event, so they follow the table in this section.
  const points = key === 'points' ? pointsFrom(body) : null
  if (points && points.join() !== find(control.events, eventId).rank_points.slice(0, 3).join()) {
    const { error } = await db.from('events').update({ rank_points: points }).eq('id', eventId)
    if (error?.message?.includes('already has a winner')) throw new Refused('A winner is already saved for this event. Remove the winner first')
    if (error) throw new Error(error.message)
  }
  if (old) await change(control, db, 'event_sections', old, version, { body, status, ...(control.demo && { updated_at: new Date().toISOString() }) })
  else if (body) await add(control, db, 'event_sections', [{ event_id: eventId, section: key, body, status, ...(control.demo && { updated_at: new Date().toISOString() }) }], CHANGED)

  // The database moves the checklist task along by itself (section_finishes_task). The demo has to do it here.
  if (!control.demo || !FINISHES[key] || (old?.status === 'ready') === ready) return
  const task = control.tasks.find((t) => t.event_id === eventId && t.template_key === FINISHES[key] && t.department === 'events')
  if (task && (task.status === 'done') !== ready) await save(db.from('tasks').update({ status: ready ? 'done' : 'doing', version: task.version + 1 }).eq('id', task.id))
}

/** `version` is 0 while nobody has touched the section. */
export async function saveSection(eventId: string, key: string, version: number, body: string, ready: boolean): Promise<Outcome> {
  return act(async (control, db) => {
    find(control.events, eventId)
    if (!isSection(key)) throw new Refused(GONE)
    check(canEditSection(control.access, eventId, key))
    await writeSection(control, db, eventId, key, version, body, ready === true)
  })
}

/** Saves a pasted document, always as draft. Sections stand on their own: one that somebody changed meanwhile is left alone and named. */
export async function importSections(eventId: string, items: { key: string; version: number; body: string }[]): Promise<Outcome & { saved: string[] }> {
  const saved: string[] = []
  const outcome = await act(async (control, db) => {
    find(control.events, eventId)
    if (!Array.isArray(items) || !items.length || items.length > 10 || new Set(items.map((i) => i?.key)).size !== items.length) throw new Refused('There is nothing to save')
    for (const item of items) check(isSection(item.key) && canEditSection(control.access, eventId, item.key))
    const problems: string[] = []
    for (const item of items) {
      try {
        await writeSection(control, db, eventId, item.key as SectionKey, item.version, item.body, false)
        saved.push(item.key)
      } catch (error) {
        if (!(error instanceof Refused)) console.error('[control] import', (error as Error)?.message)
        problems.push(error instanceof Refused && error.message === CHANGED ? `${sectionTitle(item.key as SectionKey)} was changed by someone else just now. Look at it again below.`
          : error instanceof Refused ? error.message : `${sectionTitle(item.key as SectionKey)} could not be saved. Try again.`)
      }
    }
    if (!problems.length) return
    revalidatePath('/admin/control', 'layout')
    throw new Refused(`${saved.length} of ${items.length} saved. ${problems.join(' ')}`)
  })
  return { ...outcome, saved }
}

export type PointRow = { eventId: string; version: number; points: string[] }
/** The point matrix: writes the changed rows into the Points section of each event, which carries them to the leaderboard. */
export async function savePoints(rows: PointRow[]): Promise<Outcome> {
  return act(async (control, db) => {
    check(canEditRubrics(control.access))
    if (!Array.isArray(rows) || !rows.length || rows.length > 100) throw new Refused('There is nothing to save')
    const wanted = rows.map((row) => {
      const event = find(control.events, row?.eventId)
      const points = (Array.isArray(row.points) ? row.points : []).map(Number)
      if (points.length !== 3 || points.some((p) => !Number.isInteger(p) || p < 1 || p > 10000)) throw new Refused(`${event.title}: points are whole numbers from 1 to 10,000`)
      if (points[0] < points[1] || points[1] < points[2]) throw new Refused(`${event.title}: a higher place cannot get fewer points`)
      return { event, points, version: row.version }
    })
    const texts: { event_id: string; body: string; status: string }[] = await save(db.from('event_sections').select('event_id, body, status').eq('section', 'points').in('event_id', wanted.map((w) => w.event.id)))
    const problems: string[] = []
    for (const { event, points, version } of wanted) {
      const old = texts.find((t) => t.event_id === event.id)
      try {
        await writeSection(control, db, event.id, 'points', version, withPoints(old?.body ?? '', points), old?.status === 'ready')
      } catch (error) {
        if (!(error instanceof Refused)) throw error
        problems.push(`${event.title}: ${error.message}`)
      }
    }
    if (!problems.length) return
    revalidatePath('/admin/control', 'layout')
    throw new Refused(problems.join('. '))
  })
}

/** Every text this section ever had, newest first, for people who may edit it. */
export async function sectionVersions(eventId: string, key: string): Promise<Outcome & { versions: { at: string; who: string | null; body: string }[] }> {
  let versions: { at: string; who: string | null; body: string }[] = []
  const outcome = await act(async (control, db) => {
    if (!isSection(key)) throw new Refused(GONE)
    check(canEditSection(control.access, eventId, key))
    if (control.demo) throw new Refused('The demo keeps no older versions')
    const row = control.sections.find((s) => s.event_id === eventId && s.section === key)
    if (!row) return
    const rows = await save(db.from('control_history').select('at, who, changes').eq('kind', 'event_sections').eq('row_id', row.id).order('id', { ascending: false }).limit(50))
    versions = rows.filter((r: any) => r.changes?.body?.[1]).map((r: any) => ({ at: new Date(r.at).toISOString(), who: r.who, body: r.changes.body[1] }))
  })
  return { ...outcome, versions }
}

// ───────── Documents ─────────

export async function saveDocument(form: DocForm): Promise<Outcome> {
  return act(async (control, db) => {
    const title = text(form.title, 200)
    if (!title) throw new Refused('Give the document a name')
    const url = text(form.url, 2000)
    if (!isLink(url)) throw new Refused('Paste the full link. It starts with https://')
    const department = oneOf(DEPARTMENTS, form.department)
    const event_id = knownEvent(control, form.event_id)
    const judging_only = form.judging_only === true && department === 'judgement'
    const old = form.id ? find(control.docs, form.id) : null
    if (old) check(canManageDoc(control.access, old))
    const owner_id = knownOwner(control, form.owner_id, department)
    // Someone who only looks after this document may change it, but not move it to another team or event.
    const stays = old && old.department === department && old.event_id === event_id && old.judging_only === judging_only
    if (!stays) check(canManageDoc(control.access, { department, event_id, judging_only, owner_id: null }))
    const row = { title, url, department, event_id, judging_only, owner_id, status: oneOf({ draft: '', ready: '' }, form.status) }
    if (old) await change(control, db, 'documents', old, form.version, row)
    else await add(control, db, 'documents', [row])
  })
}

export async function deleteDocument(id: string, version: number): Promise<Outcome> {
  return act(async (control, db) => {
    const doc = find(control.docs, id)
    check(canManageDoc(control.access, doc))
    await change(control, db, 'documents', doc, version, { deleted_at: new Date().toISOString() })
  })
}

// ───────── Team ─────────

export async function saveCrew(form: CrewForm): Promise<Outcome> {
  return act(async (control, db) => {
    const full_name = text(form.full_name, 120)
    if (!full_name) throw new Refused('Write their name')
    const email = text(form.email, 200).toLowerCase() || null
    if (email && !isIimbEmail(email)) throw new Refused('Use their IIMB email, the one that ends with @iimb.ac.in')
    const row = {
      full_name, email, batch: text(form.batch, 20) || null, department: oneOf(DEPARTMENTS, form.department), post: oneOf(POSTS, form.post),
      access: oneOf(LEVELS, form.access), judging: form.judging === true, note: text(form.note ?? '', 120) || null,
    }
    const bad = badPermissions(row)
    if (bad) throw new Refused(bad)
    const { access, crew } = control
    const first = !crew.some((c) => c.judging)
    const old = form.id ? find(crew, form.id) : null
    if (old) check(canManageCrew(access, old))
    if (row.judging && !old?.judging && !canManageCrew(access, row, first)) throw new Refused('Only someone who can see judging can give that to others')
    check(canManageCrew(access, row, first))
    if (old?.judging && !row.judging && crew.filter((c) => c.judging).length === 1) throw new Refused('Nobody else can see judging. Give it to someone else first')
    if (old && old.id === access.crewId && old.access === 'manage' && row.access !== 'manage') throw new Refused('You cannot take "Manage" away from yourself. Ask someone else who has it')
    if (row.department === 'prize' && old && control.tasks.some((t) => t.owner_id === old.id && t.department === 'judgement')) throw new Refused('Hand over their judging work first. The Prize Wing cannot have any')
    const taken = 'Someone on the team already has this email'
    if (old) await change(control, db, 'crew', old, form.version, row, taken)
    else await add(control, db, 'crew', [row], taken)
  })
}

/** Their places, tasks and documents are left without an owner: the database does that itself (release_crew). */
export async function removeCrew(id: string, version: number): Promise<Outcome> {
  return act(async (control, db) => {
    const who = find(control.crew, id)
    check(canManageCrew(control.access, who))
    if (who.id === control.access.crewId) throw new Refused('You cannot remove yourself')
    if (who.judging && control.crew.filter((c) => c.judging).length === 1) throw new Refused('Nobody else can see judging. Give it to someone else first')
    await change(control, db, 'crew', who, version, { deleted_at: new Date().toISOString() })
    if (!control.demo) return
    await save(db.from('event_heads').update({ crew_id: null }).eq('crew_id', id))
    await save(db.from('tasks').update({ owner_id: null }).eq('owner_id', id))
    await save(db.from('documents').update({ owner_id: null }).eq('owner_id', id))
  })
}

// ───────── Outside judges ─────────

/** The database knows about marking, the demo does not. */
const marking = async (control: Control, eventId: string): Promise<string | null> =>
  control.demo ? null : (await sql()`select status from public.judging_rounds where event_id = ${eventId}`)[0]?.status ?? null
/** Once a result is locked, the judges behind it stay as they are. */
async function judgesMayChange(control: Control, eventId: string) {
  const status = await marking(control, eventId)
  if (status && status !== 'open') throw new Refused('The result of this event is locked, so its judges cannot change. Open the marking again first')
}

export async function saveJudge(form: JudgeForm): Promise<Outcome> {
  return act(async (control, db) => {
    check(canKeepJudges(control.access))
    const full_name = text(form.full_name, 120)
    if (!full_name) throw new Refused('Write their name')
    const email = text(form.email, 200).toLowerCase() || null
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Refused('That email does not look right')
    const phone = text(form.phone, 30) || null
    if (phone && !/^\+?[\d\s()-]{7,}$/.test(phone)) throw new Refused('That phone number does not look right')
    const row = { full_name, email, phone, about: text(form.about, 200) || null, event_id: find(control.events, form.event_id).id, status: oneOf(JUDGE_STATUS, form.status) }
    const old = form.id ? find(control.judges, form.id) : null
    if (!old || old.status !== row.status || old.event_id !== row.event_id) await judgesMayChange(control, row.event_id)
    if (old && old.event_id !== row.event_id) {
      await judgesMayChange(control, old.event_id)
      if (!control.demo && (await sql()`select 1 from public.judge_links where judge_id = ${old.id}`).length) throw new Refused('This judge already has a link for their event. Add them once more for the other one')
    }
    if (old) await change(control, db, 'judges', old, form.version, row)
    else await add(control, db, 'judges', [row])
  })
}

export async function removeJudge(id: string, version: number): Promise<Outcome> {
  return act(async (control, db) => {
    check(canKeepJudges(control.access))
    const judge = find(control.judges, id)
    await judgesMayChange(control, judge.event_id)
    await change(control, db, 'judges', judge, version, { deleted_at: new Date().toISOString() })
  })
}

export async function setJudgesNeeded(eventId: string, needed: number): Promise<Outcome> {
  return act(async (control, db) => {
    check(canKeepJudges(control.access))
    const { id } = find(control.events, eventId)
    if (!Number.isInteger(needed) || needed < 0 || needed > 20) throw new Refused('Choose a number from 0 to 20')
    await save(db.from('events').update({ judges_needed: needed }).eq('id', id))
  })
}

// ───────── Trash ─────────

export async function restore(kind: 'task' | 'doc' | 'person' | 'judge', id: string, version: number): Promise<Outcome> {
  return act(async (control, db) => {
    const { access, trash } = control
    const back = { deleted_at: null }
    if (kind === 'task') {
      const task = find(trash.tasks, id)
      check(canManageTask(access, task))
      await change(control, db, 'tasks', task, version, back)
    } else if (kind === 'doc') {
      const doc = find(trash.docs, id)
      check(canManageDoc(access, doc))
      await change(control, db, 'documents', doc, version, back)
    } else if (kind === 'judge') {
      check(canKeepJudges(access))
      const judge = find(trash.judges, id)
      await judgesMayChange(control, judge.event_id)
      await change(control, db, 'judges', judge, version, back)
    } else {
      const who = find(trash.crew, id)
      check(canManageCrew(access, who))
      await change(control, db, 'crew', who, version, back, 'Someone on the team already has their email')
    }
  })
}

/** Demo logins only: look at the control room as someone else. */
export async function viewAs(crewId: string): Promise<Outcome> {
  if (!isDemo()) return { error: NOT_ALLOWED }
  cookies().set(DEMO_LEAD_COOKIE, text(crewId, 60), { path: '/', sameSite: 'lax', httpOnly: true })
  revalidatePath('/admin/control', 'layout')
  return {}
}
