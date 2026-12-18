import 'server-only'
import { sql } from '@/lib/neon/sql'

/**
 * Who plays, from the lists of the Zonal Representatives, and what they hand in.
 * A student is found by their IIMB email, so the list can go in before they make an account.
 */
import type { Entry, Member, Mine, Slot, Submission } from './rosterShared'
export * from './rosterShared'

const missing = (error: any) => error?.code === '42P01'
/** Times as ISO text, the same on the server and in the browser. */
const iso = (value: any) => (value instanceof Date ? value.toISOString() : value)
const asSlot = (s: any): Slot => ({ ...s, opens_at: iso(s.opens_at), closes_at: iso(s.closes_at) })
const asSubmission = (s: any): Submission => ({ ...s, submitted_at: iso(s.submitted_at) })

async function withMembers(entries: any[]): Promise<Entry[]> {
  if (!entries.length) return []
  const members = await sql()`select id, entry_id, email, full_name, phone, batch, leader, details from public.entry_members
    where entry_id = any(${entries.map((e) => e.id)}::uuid[]) order by leader desc, full_name`
  return entries.map((e) => ({ ...e, members: members.filter((m) => m.entry_id === e.id).map((m) => ({ id: m.id, email: m.email, full_name: m.full_name, phone: m.phone, batch: m.batch, leader: m.leader, details: m.details }) as Member) }))
}

/** Every entry of an event, with its people. */
export async function loadEntries(eventId: string): Promise<Entry[]> {
  try {
    return await withMembers(await sql()`select id, event_id, name, zone, round from public.entries where event_id = ${eventId} order by zone, name`)
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

export async function loadSlots(eventId: string): Promise<Slot[]> {
  try {
    return (await sql()`select id, event_id, title, instructions, opens_at, closes_at, round, fields from public.submission_slots
      where event_id = ${eventId} order by round, opens_at, title`).map(asSlot)
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

export async function loadSubmissions(eventId: string): Promise<Submission[]> {
  try {
    return (await sql()`select s.slot_id, s.entry_id, s.answers, s.submitted_by, s.submitted_at from public.submissions s
      join public.submission_slots l on l.id = s.slot_id where l.event_id = ${eventId}`).map(asSubmission)
  } catch (error) {
    if (missing(error)) return []
    throw error
  }
}

/** What a student sees: their entries, the slots they may hand in and what their team handed in. Other teams never. */
export async function loadMine(email: string | null | undefined): Promise<Record<string, Mine>> {
  if (!email) return {}
  try {
    const db = sql()
    const entries = await withMembers(await db`select e.id, e.event_id, e.name, e.zone, e.round from public.entries e
      join public.entry_members m on m.entry_id = e.id where m.email = ${email.toLowerCase()}`)
    if (!entries.length) return {}
    const [slots, done] = await Promise.all([
      db`select id, event_id, title, instructions, opens_at, closes_at, round, fields from public.submission_slots
        where event_id = any(${entries.map((e) => e.event_id)}::uuid[]) order by round, opens_at, title`,
      db`select slot_id, entry_id, answers, submitted_by, submitted_at from public.submissions where entry_id = any(${entries.map((e) => e.id)}::uuid[])`,
    ])
    return Object.fromEntries(entries.map((entry) => [entry.event_id, {
      // Phone numbers and other details of teammates stay with the organisers
      entry: { ...entry, members: entry.members.map((m) => ({ ...m, phone: '', details: {} })) },
      slots: slots.map(asSlot).filter((s) => s.event_id === entry.event_id && s.round <= entry.round)
        .map((s) => ({ ...s, submission: done.map(asSubmission).find((d) => d.slot_id === s.id && d.entry_id === entry.id) ?? null })),
    }]))
  } catch (error) {
    if (missing(error)) return {}
    throw error
  }
}

