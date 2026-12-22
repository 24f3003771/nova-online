'use server'

import { randomUUID } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { canEnterRoster, canRunEntries } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { getMe, isDemo } from '@/lib/neon/server'
import { sql } from '@/lib/neon/sql'
import { checkAnswer, DEMO_EMAIL, slotState, type Field, type FieldType } from '@/lib/rosterShared'
import { readTemplate } from '@/lib/rosterExcel'
import { isIimbEmail } from '@/lib/utils/iimb'
import { isZone, ZONES } from '@/lib/zones'

export type Outcome = { error?: string; done?: string }
class Refused extends Error {}

const ROUTES = ['/admin/registrations', '/dashboard', '/dashboard/events']
/** Judgment & Zone Points Rubric: the most events one student may take part in */
const MAX_EVENTS = 2

/** Checks who is asking, runs the step and turns a refusal into words they can read. */
async function as(allowed: (control: any) => boolean, step: (db: ReturnType<typeof sql>, name: string) => Promise<string | void>, paths: string[] = []): Promise<Outcome> {
  let done: string | void
  try {
    const loaded = await loadControl()
    if ('reason' in loaded) return { error: loaded.reason === 'signed-out' ? 'Please log in again' : 'You are not allowed to do that' }
    if (!allowed(loaded.control)) return { error: 'You are not allowed to do that' }
    done = await step(sql(), loaded.control.access.name)
  } catch (error: any) {
    if (error instanceof Refused) return { error: error.message }
    if (error?.code === '23505') return { error: 'Someone on this list is already in this event' }
    if (error?.code === '23514') return { error: 'Something on the list is too long or not allowed' }
    console.error('[roster]', error?.message)
    return { error: 'That could not be saved. Nothing was changed, please try again' }
  }
  for (const path of [...ROUTES, ...paths]) revalidatePath(path)
  return done ? { done } : {}
}

const eventOf = async (db: ReturnType<typeof sql>, eventId: string) => {
  const [event] = await db`select id, title, participation_type, team_size_min, team_size_max, teams_per_zone, open_entry, list_columns from public.events where id = ${eventId}`
  if (!event) throw new Refused('This event is gone. Reload the page')
  return event
}

// ── The lists from the Zonal Representatives ─────────────────────────────

/** 'North Zone 1', 'NZ 01', 'north zone 01' → 'NORTH ZONE 01' */
function readZone(raw: string) {
  const s = raw.toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim()
  const short = s.match(/^([NSWEC])\s*Z\s*(\d)?$/)
  const words: Record<string, string> = { N: 'NORTH', S: 'SOUTH', W: 'WEST', E: 'EAST', C: 'CENTRAL' }
  const full = short ? `${words[short[1]]} ZONE${short[2] ? ` 0${short[2]}` : ''}` : s.replace(/ZONE\s*0?(\d)$/, 'ZONE 0$1')
  return isZone(full) ? full : null
}

const HEADERS: Record<string, string[]> = {
  zone: ['zone'],
  team: ['team', 'team name', 'squad', 'squad name'],
  name: ['name', 'full name', 'student name', 'member name', 'participant', 'participant name'],
  email: ['email', 'iimb email', 'email id', 'mail', 'email address'],
  phone: ['phone', 'phone number', 'mobile', 'mobile number', 'contact', 'whatsapp'],
  batch: ['batch'],
  leader: ['leader', 'team leader', 'captain', 'lead', 'role'],
}
const isYes = (value: string) => /^(y|yes|true|1|leader|team leader|captain|lead)$/i.test(value.trim())

/** Turns a table pasted from Excel or Google Sheets (or CSV) into rows keyed by their heading. */
function readTable(text: string) {
  const lines = text.replace(/\r/g, '').split('\n').filter((line) => line.trim())
  if (lines.length < 2) throw new Refused('Paste the heading row and at least one person')
  const split = (line: string) => (line.includes('\t') ? line.split('\t') : line.split(',')).map((cell) => cell.trim().replace(/^"|"$/g, ''))
  const heads = split(lines[0])
  const known = heads.map((h) => Object.entries(HEADERS).find(([, names]) => names.includes(h.toLowerCase().replace(/\s+/g, ' ').trim()))?.[0] ?? null)
  for (const need of ['zone', 'name', 'email']) if (!known.includes(need)) throw new Refused(`The heading row needs a "${need[0].toUpperCase() + need.slice(1)}" column`)
  return lines.slice(1).map((line, i) => {
    const cells = split(line)
    const row: Record<string, string> = {}
    const details: Record<string, string> = {}
    heads.forEach((head, c) => {
      const value = (cells[c] ?? '').slice(0, 200)
      if (known[c]) row[known[c]!] = value
      else if (head && value) details[head.slice(0, 40)] = value
    })
    return { line: i + 2, row, details }
  })
}

/** Puts a list in for one event, all of it or nothing. The emails are let in to sign up too. */
export const importRoster = async (eventId: string, text: string) => as((c) => canEnterRoster(c.access, c.demo), (db) => importText(db, eventId, text))

/** The same, from the filled Excel format of the event. */
export const importRosterFile = async (eventId: string, form: FormData) => as((c) => canEnterRoster(c.access, c.demo), async (db) => {
  const file = form.get('file')
  if (!(file instanceof File) || !file.size) throw new Refused('Choose the filled Excel file first')
  if (!/\.xlsx$/i.test(file.name)) throw new Refused('That is not an Excel file. Use the .xlsx format downloaded from here, or paste the rows instead')
  if (file.size > 2_000_000) throw new Refused('That file is too big for a list. Paste the rows instead')
  let text: string
  try { text = await readTemplate(await file.arrayBuffer()) } catch { throw new Refused('That Excel file could not be read. Save it again as .xlsx, or paste the rows instead') }
  return importText(db, eventId, text)
})

/** The extra columns the list of an event needs, such as "BGMI ID", one per line or comma. */
export const setListColumns = async (eventId: string, text: string) => as((c) => canEnterRoster(c.access, c.demo), async (db) => {
  const names = Array.from(new Set(String(text ?? '').split(/[,\n]/).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)))
  if (names.length > 8) throw new Refused('Up to 8 extra columns')
  const clash = names.find((n) => n.length > 40 || Object.values(HEADERS).some((words) => words.includes(n.toLowerCase())))
  if (clash) throw new Refused(clash.length > 40 ? `"${clash.slice(0, 40)}…" is too long. Keep each column under 40 letters` : `"${clash}" is already a column of every list`)
  const [event] = await db`update public.events set list_columns = ${names} where id = ${eventId} returning title`
  if (!event) throw new Refused('This event is gone. Reload the page')
  return names.length ? `${event.title} lists now also need: ${names.join(', ')}` : `${event.title} lists need no extra columns`
})

async function importText(db: ReturnType<typeof sql>, eventId: string, text: string) {
  const event = await eventOf(db, eventId)
  if (event.open_entry) throw new Refused(`${event.title} is open to everyone, so it has no list`)
  const team = event.participation_type === 'team'
  const rows = readTable(String(text ?? '').slice(0, 200000))
  const problems: string[] = []
  const extra: string[] = event.list_columns ?? []
  const headings = String(text ?? '').replace(/\r/g, '').split('\n').find((l) => l.trim())!.split(/\t|,/).map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase())
  const lacking = extra.filter((c) => !headings.includes(c.toLowerCase()))
  if (lacking.length) throw new Refused(`The list of ${event.title} needs ${lacking.length === 1 ? 'a column' : 'columns'} ${lacking.map((c) => `"${c}"`).join(', ')}. Download the Excel format of this event and use it`)
  const seen = new Set<string>()
  const groups = new Map<string, { zone: string; name: string; people: { email: string; full_name: string; phone: string; batch: string; leader: boolean; details: Record<string, string> }[] }>()

  for (const { line, row, details } of rows) {
    const zone = readZone(row.zone ?? '')
    const email = (row.email ?? '').toLowerCase()
    const name = (row.name ?? '').replace(/\s+/g, ' ').trim()
    if (!zone) problems.push(`Line ${line}: "${row.zone || 'empty'}" is not a zone`)
    if (!name) problems.push(`Line ${line}: the name is empty`)
    if (!isIimbEmail(email)) problems.push(`Line ${line}: "${row.email || 'empty'}" is not an IIMB email`)
    else if (seen.has(email)) problems.push(`Line ${line}: ${email} is on the list twice`)
    seen.add(email)
    const teamName = team ? (row.team ?? '').replace(/\s+/g, ' ').trim() : name
    if (team && !teamName) problems.push(`Line ${line}: the team name is empty`)
    for (const c of extra) {
      const key = Object.keys(details).find((k) => k.toLowerCase() === c.toLowerCase())
      if (!key) problems.push(`Line ${line}: ${c} is empty`)
      else if (key !== c) { details[c] = details[key]; delete details[key] }
    }
    if (!zone || !teamName) continue
    const key = `${zone}|${teamName.toLowerCase()}`
    const group = groups.get(key) ?? { zone, name: teamName.slice(0, 80), people: [] }
    group.people.push({ email, full_name: name.slice(0, 80), phone: (row.phone ?? '').slice(0, 20), batch: (row.batch ?? '').slice(0, 20), leader: isYes(row.leader ?? ''), details })
    groups.set(key, group)
  }

  const already = await db`select m.email, e.name from public.entry_members m join public.entries e on e.id = m.entry_id where m.event_id = ${eventId}`
  for (const { email, name } of already) if (seen.has(email)) problems.push(`${email} is already in ${name} for this event`)
  // Judgment & Zone Points Rubric: a student takes part in at most two events of Nova '26
  const elsewhere = seen.size ? await db`select m.email, count(distinct m.event_id)::int as n, string_agg(distinct x.title, ', ') as titles
    from public.entry_members m join public.events x on x.id = m.event_id
    where m.event_id <> ${eventId} and not x.open_entry and m.email = any(${Array.from(seen)}) group by m.email` : []
  for (const { email, n, titles } of elsewhere) if (n >= MAX_EVENTS) problems.push(`${email} is already in ${n} events (${titles}). A student may take part in at most ${MAX_EVENTS}`)
  const taken = await db`select zone, lower(name) as name from public.entries where event_id = ${eventId}`
  const perZone: Record<string, number> = {}
  for (const { zone } of taken) perZone[zone] = (perZone[zone] ?? 0) + 1

  for (const group of Array.from(groups.values())) {
    if (taken.some((t) => t.zone === group.zone && t.name === group.name.toLowerCase())) problems.push(`${group.name} of ${group.zone} is already on the list`)
    perZone[group.zone] = (perZone[group.zone] ?? 0) + 1
    if (team) {
      const size = group.people.length
      if (event.team_size_min && size < event.team_size_min) problems.push(`${group.name} (${group.zone}) has ${size}, but a team needs at least ${event.team_size_min}`)
      if (event.team_size_max && size > event.team_size_max) problems.push(`${group.name} (${group.zone}) has ${size}, but a team may have at most ${event.team_size_max}`)
      const leaders = group.people.filter((p) => p.leader).length
      if (leaders > 1) problems.push(`${group.name} (${group.zone}) has ${leaders} leaders. Mark only one`)
      if (!leaders) group.people[0].leader = true
    } else group.people[0].leader = true
  }
  if (event.teams_per_zone) for (const zone of ZONES) if ((perZone[zone] ?? 0) > event.teams_per_zone) {
    problems.push(`${zone} would have ${perZone[zone]} ${team ? 'teams' : 'people'}, but ${event.title} takes ${event.teams_per_zone} from each zone`)
  }
  if (problems.length) throw new Refused(`Nothing was added. Fix these first:\n${problems.slice(0, 30).join('\n')}${problems.length > 30 ? `\n…and ${problems.length - 30} more` : ''}`)

  const queries: any[] = []
  let people = 0
  for (const group of Array.from(groups.values())) {
    const id = randomUUID()
    queries.push(db`insert into public.entries (id, event_id, name, zone) values (${id}, ${eventId}, ${group.name}, ${group.zone})`)
    for (const p of group.people) {
      people++
      queries.push(db`insert into public.entry_members (entry_id, event_id, email, full_name, phone, batch, leader, details)
        values (${id}, ${eventId}, ${p.email}, ${p.full_name}, ${p.phone}, ${p.batch}, ${p.leader}, ${JSON.stringify(p.details)}::jsonb)`)
      // Sign up may be limited to the Allowed emails list: the people on a list can always make their account
      queries.push(db`insert into public.allowed_emails (email) values (${p.email}) on conflict (email) do nothing`)
    }
  }
  await db.transaction(queries)
  return `Added ${groups.size} ${team ? (groups.size === 1 ? 'team' : 'teams') : (groups.size === 1 ? 'person' : 'people')}${team ? ` with ${people} people` : ''} to ${event.title}`
}

export const removeEntry = async (entryId: string) => as((c) => canEnterRoster(c.access, c.demo), async (db) => {
  const gone = await db`delete from public.entries where id = ${entryId} returning id`
  if (!gone.length) throw new Refused('That team is already gone. Reload the page')
})

// ── Shortlist and submission slots, for the heads of an event ─────────────

const entriesPath = (eventId: string) => `/admin/control/events/${eventId}`

/** Moves these entries to a round: 2 for the shortlist, 1 to take them back. */
export const setRound = async (eventId: string, entryIds: string[], round: number) =>
  as((c) => c.demo || canRunEntries(c.access, eventId), async (db) => {
    if (!Number.isInteger(round) || round < 1 || round > 10) throw new Refused('Choose a round from 1 to 10')
    if (!Array.isArray(entryIds) || !entryIds.length) throw new Refused('Tick at least one team first')
    await db`update public.entries set round = ${round} where event_id = ${eventId} and id = any(${entryIds}::uuid[])`
  }, [entriesPath(eventId)])

export type SlotForm = { id?: string; title: string; instructions: string; opens_at: string; closes_at: string; round: number; fields: Field[] }
const TYPES: FieldType[] = ['link', 'github', 'text', 'long', 'number']

export const saveSlot = async (eventId: string, form: SlotForm) => as((c) => c.demo || canRunEntries(c.access, eventId), async (db, name) => {
  const title = String(form.title ?? '').trim().slice(0, 80)
  if (!title) throw new Refused('Give the submission a name')
  const opens = new Date(form.opens_at), closes = new Date(form.closes_at)
  if (isNaN(+opens) || isNaN(+closes)) throw new Refused('Choose when it opens and when it closes')
  if (closes <= opens) throw new Refused('It must close after it opens')
  const round = Number(form.round)
  if (!Number.isInteger(round) || round < 1 || round > 10) throw new Refused('Choose a round from 1 to 10')
  // A field keeps its key when it moves, so the answers already given stay with it. New fields get the next free key.
  const given = (Array.isArray(form.fields) ? form.fields : []).slice(0, 12)
  const used = new Set<string>()
  const keyOf = (key: unknown) => { const k = typeof key === 'string' && /^f\d{1,3}$/.test(key) && !used.has(key) ? key : null; if (k) used.add(k); return k }
  const keys = given.map((f) => keyOf(f.key))
  let next = 1
  const free = () => { while (used.has(`f${next}`)) next++; used.add(`f${next}`); return `f${next}` }
  const fields = given.map((f, i) => ({
    key: keys[i] ?? free(), label: String(f.label ?? '').trim().slice(0, 80), type: TYPES.includes(f.type) ? f.type : 'text',
    required: !!f.required, private: !!f.private, help: String(f.help ?? '').trim().slice(0, 200),
  }))
  if (!fields.length) throw new Refused('Add at least one thing to hand in')
  if (fields.some((f) => !f.label)) throw new Refused('Every field needs a name')
  const instructions = String(form.instructions ?? '').trim().slice(0, 2000)
  if (form.id) {
    // Keys stay in order, so answers already given stay under the same field
    const done = await db`update public.submission_slots set title = ${title}, instructions = ${instructions}, opens_at = ${opens.toISOString()}, closes_at = ${closes.toISOString()},
      round = ${round}, fields = ${JSON.stringify(fields)}::jsonb, updated_by = ${name} where id = ${form.id} and event_id = ${eventId} returning id`
    if (!done.length) throw new Refused('That submission is gone. Reload the page')
  } else {
    await db`insert into public.submission_slots (event_id, title, instructions, opens_at, closes_at, round, fields, updated_by)
      values (${eventId}, ${title}, ${instructions}, ${opens.toISOString()}, ${closes.toISOString()}, ${round}, ${JSON.stringify(fields)}::jsonb, ${name})`
  }
}, [entriesPath(eventId)])

export const removeSlot = async (eventId: string, slotId: string) => as((c) => c.demo || canRunEntries(c.access, eventId), async (db) => {
  const [{ n }] = await db`select count(*)::int as n from public.submissions where slot_id = ${slotId}`
  if (n) throw new Refused(`${n} ${n === 1 ? 'team has' : 'teams have'} handed this in already. Close it by moving its end time instead`)
  await db`delete from public.submission_slots where id = ${slotId} and event_id = ${eventId}`
}, [entriesPath(eventId)])

// ── Handing in, for students ──────────────────────────────────────────────

/** Saves what a team hands in. Anyone in the team may do it, once: after that it is locked. */
export async function submitWork(slotId: string, answers: Record<string, string>): Promise<Outcome> {
  try {
    const me = await getMe().catch(() => null)
    const email = me?.email?.toLowerCase() ?? (isDemo() ? DEMO_EMAIL : null)
    if (!email) return { error: 'Please log in again' }
    const db = sql()
    const [slot] = await db`select id, event_id, title, opens_at, closes_at, round, fields from public.submission_slots where id = ${slotId}`
    if (!slot) return { error: 'This submission is gone. Reload the page' }
    const state = slotState(slot as { opens_at: string; closes_at: string })
    if (state === 'soon') return { error: `${slot.title} opens later` }
    if (state === 'closed') return { error: `The time for ${slot.title} is over` }
    const [entry] = await db`select e.id, e.round, m.full_name from public.entries e join public.entry_members m on m.entry_id = e.id
      where e.event_id = ${slot.event_id} and m.email = ${email}`
    if (!entry) return { error: 'You are not on the list for this event. Ask your Zonal Representative' }
    if (entry.round < slot.round) return { error: 'This round is only for the shortlisted teams' }
    const clean: Record<string, string> = {}
    for (const field of slot.fields as Field[]) {
      const checked = checkAnswer(field, answers?.[field.key])
      if ('error' in checked) return { error: checked.error }
      clean[field.key] = checked.value
    }
    const [already] = await db`select submitted_by from public.submissions where slot_id = ${slot.id} and entry_id = ${entry.id}`
    if (already) return { error: `${already.submitted_by} already handed this in for your team. It cannot be changed` }
    // The time is checked again inside the database, so a late click cannot slip in. A second click at the same moment finds it taken.
    const saved = await db`insert into public.submissions (slot_id, entry_id, answers, submitted_by)
      select ${slot.id}, ${entry.id}, ${JSON.stringify(clean)}::jsonb, ${entry.full_name} from public.submission_slots
      where id = ${slot.id} and now() between opens_at and closes_at
      on conflict (slot_id, entry_id) do nothing
      returning submitted_at`
    if (!saved.length) {
      const [taken] = await db`select submitted_by from public.submissions where slot_id = ${slot.id} and entry_id = ${entry.id}`
      return { error: taken ? `${taken.submitted_by} already handed this in for your team. It cannot be changed` : `The time for ${slot.title} is over` }
    }
  } catch (error: any) {
    console.error('[submit]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/dashboard/events')
  return { done: 'Handed in' }
}
