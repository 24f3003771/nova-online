'use server'

import { randomInt } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { canEnterRoster } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { sql } from '@/lib/neon/sql'
import { listEvents, myZone, plainCode, savedLists, ZR_COOKIE, zoneOfCode } from '@/lib/zr'
import { checkEvents, checkTeams, cleanTeams, isLate, MAX_EVENTS, type ZrEvent, type ZrTeam } from '@/lib/zrShared'
import { isZone, ZONES, zoneName } from '@/lib/zones'

const SORRY = 'That could not be saved. Nothing was changed, please try again'

// ── The page of the ZR ───────────────────────────────────────────────────

export async function enterZone(code: string): Promise<{ error?: string }> {
  try {
    if (!(await zoneOfCode(code))) {
      await new Promise((done) => setTimeout(done, 700))
      return { error: 'That code is not right. Check it again, or ask the Nova team for a new one.' }
    }
  } catch (error: any) {
    console.error('[zr] enter', error?.message)
    return { error: 'Something went wrong on our side. Please try again' }
  }
  cookies().set(ZR_COOKIE, plainCode(code), { path: '/zr', httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 7 * 86400 })
  return {}
}

export async function leaveZone() {
  cookies().set(ZR_COOKIE, '', { path: '/zr', maxAge: 0 })
}

/** Keeps the list of one event as it is, also when it is not finished. `problems` is what is still to be fixed. */
export async function saveList(eventId: string, raw: unknown, version: number): Promise<{ error?: string; problems?: string[]; version?: number }> {
  try {
    const zone = await myZone()
    if (!zone) return { error: 'Your code no longer works. Open the page again and enter the new code' }
    const events = await listEvents()
    const event = events.find((e) => e.id === eventId)
    if (!event) return { error: 'This event is gone. Reload the page' }
    if (isLate(event)) return { error: `The time for ${event.title} is over. Ask the Nova team if something must still change` }
    const teams = cleanTeams(raw, event)
    const db = sql()
    // Somebody else of the same zone may have saved in the meantime: their work is never written over
    const [saved] = version > 0
      ? await db`update public.zr_lists set teams = ${JSON.stringify(teams)}::jsonb, version = version + 1, saved_at = now()
          where event_id = ${eventId} and zone = ${zone} and version = ${version} returning version`
      : await db`insert into public.zr_lists (event_id, zone, teams) values (${eventId}, ${zone}, ${JSON.stringify(teams)}::jsonb)
          on conflict (event_id, zone) do nothing returning version`
    if (!saved) return { error: 'Someone else from your zone saved this event after you opened it. Copy what you typed, reload the page and add it again' }
    const others = (await savedLists(zone)).filter((l) => l.event_id !== eventId)
      .map((l) => ({ title: events.find((e) => e.id === l.event_id)?.title ?? '', teams: l.teams })).filter((l) => l.title)
    return { version: saved.version, problems: [...checkTeams(teams, event), ...checkEvents(teams, others)] }
  } catch (error: any) {
    console.error('[zr] save', error?.message)
    return { error: SORRY }
  }
}

// ── Admin > ZR lists ─────────────────────────────────────────────────────

async function admin() {
  const loaded = await loadControl()
  return !('reason' in loaded) && canEnterRoster(loaded.control.access, loaded.control.demo) ? loaded.control.access.name : null
}

// No 0, O, 1, I or L, which look alike
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const four = () => Array.from({ length: 4 }, () => LETTERS[randomInt(LETTERS.length)]).join('')
/** 'NORTH ZONE 01' → 'NZ1-7K4P-M9QX' */
const newCode = (zone: string) => `${zone[0]}Z${zone.match(/\d$/)?.[0] ?? ''}-${four()}-${four()}`

/** A new code for one zone, or with no zone: a code for every zone that has none yet. */
export async function makeCodes(zone?: string): Promise<{ error?: string }> {
  try {
    const name = await admin()
    if (!name) return { error: 'Only a Super Admin can do that' }
    if (zone !== undefined && !isZone(zone)) return { error: 'That is not a zone' }
    const db = sql()
    if (zone) await db`insert into public.zr_codes (zone, code, made_by) values (${zone}, ${newCode(zone)}, ${name})
      on conflict (zone) do update set code = excluded.code, made_by = excluded.made_by, made_at = now()`
    else await db.transaction(ZONES.map((z) => db`insert into public.zr_codes (zone, code, made_by) values (${z}, ${newCode(z)}, ${name}) on conflict (zone) do nothing`))
  } catch (error: any) {
    console.error('[zr] codes', error?.message)
    return { error: SORRY }
  }
  revalidatePath('/admin/zr-lists')
  return {}
}

export type Populated = { zone: string; done?: string; problems?: string[]; note?: string }

/** Puts the saved lists of one event in the registrations. A zone with a problem is left as it was; the others go in. */
export async function populate(eventId: string): Promise<{ error?: string; zones?: Populated[] }> {
  const zones: Populated[] = []
  try {
    if (!(await admin())) return { error: 'Only a Super Admin can do that' }
    const events = await listEvents()
    const event = events.find((e) => e.id === eventId)
    if (!event) return { error: 'This event is gone. Reload the page' }
    const titles = new Map(events.map((e) => [e.id, e.title]))
    // One zone after the other, so that a student on the lists of two zones is found
    for (const zone of ZONES) {
      try {
        const answer = await populateZone(event, zone, titles)
        if (answer) zones.push(answer)
      } catch (error: any) {
        console.error('[zr] populate', event.title, zone, error?.message)
        zones.push({ zone, problems: ['This list could not be added. Nothing of it was changed, please try again'] })
      }
    }
  } catch (error: any) {
    console.error('[zr] populate', error?.message)
    return { error: SORRY }
  }
  for (const path of ['/admin/zr-lists', '/admin/registrations', '/dashboard', '/dashboard/events', '/leaderboard']) revalidatePath(path)
  return { zones }
}

async function populateZone(event: ZrEvent, zone: string, titles: Map<string, string>): Promise<Populated | null> {
  const db = sql()
  const [list] = await db`select teams, version, populated_ids from public.zr_lists where event_id = ${event.id} and zone = ${zone}`
  if (!list) return null
  const teams = cleanTeams(list.teams, event) as ZrTeam[]
  const before: string[] = list.populated_ids ?? []
  if (!teams.length && !before.length) return null
  const isTeam = event.participation_type === 'team'
  const ids = teams.map((t) => t.id), emails = teams.flatMap((t) => t.people.map((p) => p.email))

  const [here, handedIn, elsewhere, lists] = await Promise.all([
    db`select e.id, e.zone, e.name, coalesce(array_agg(m.email) filter (where m.email is not null), '{}') as emails
      from public.entries e left join public.entry_members m on m.entry_id = e.id where e.event_id = ${event.id} group by e.id`,
    db`select distinct entry_id from public.submissions where entry_id = any(${before}::uuid[])`,
    db`select m.email, count(distinct m.event_id)::int as n, string_agg(distinct x.title, ', ') as titles
      from public.entry_members m join public.events x on x.id = m.event_id
      where m.event_id <> ${event.id} and not x.open_entry and m.email = any(${emails}) group by m.email`,
    savedLists(zone),
  ])
  // Teams the ZR took off the list go, unless they handed something in: that is for a person to decide
  const dropped = before.filter((id) => !ids.includes(id) && here.some((e) => e.id === id))
  const kept = dropped.filter((id) => handedIn.some((s) => s.entry_id === id))
  const gone = dropped.filter((id) => !kept.includes(id))
  const staying = here.filter((e) => !ids.includes(e.id) && !gone.includes(e.id))

  // The other lists of the zone count too, also when they are not populated yet
  const others = lists.filter((l) => l.event_id !== event.id && titles.has(l.event_id)).map((l) => ({ title: titles.get(l.event_id)!, teams: l.teams }))
  const problems = [...checkTeams(teams, event), ...checkEvents(teams, others)]
  for (const e of staying) for (const email of e.emails as string[]) if (emails.includes(email)) problems.push(`${email} is already in ${e.name} (${zoneName(e.zone)}) for this event`)
  for (const e of staying) if (e.zone === zone && teams.some((t) => t.name.toLowerCase() === e.name.toLowerCase())) problems.push(`${e.name} is already in the registrations`)
  for (const { email, n, titles: already } of elsewhere) if (n >= MAX_EVENTS) problems.push(`${email} is already in the registrations of ${n} events (${already}). A student may take part in at most ${MAX_EVENTS}`)
  const total = teams.length + staying.filter((e) => e.zone === zone).length
  if (event.teams_per_zone && teams.length <= event.teams_per_zone && total > event.teams_per_zone) problems.push(`With what is already in the registrations there would be ${total}, but only ${event.teams_per_zone} from each zone are allowed`)
  if (problems.length) return { zone, problems }

  await db.transaction([
    db`delete from public.entries where id = any(${gone}::uuid[]) and event_id = ${event.id} and zone = ${zone}
      and not exists (select 1 from public.submissions s where s.entry_id = entries.id)`,
    ...teams.map((t) => db`insert into public.entries (id, event_id, name, zone) values (${t.id}, ${event.id}, ${t.name}, ${zone})
      on conflict (id) do update set name = excluded.name where entries.event_id = excluded.event_id and entries.zone = excluded.zone`),
    // First everybody who left a team, then everybody who is in one: so a student can move to another team
    ...teams.map((t) => db`delete from public.entry_members m using public.entries e where e.id = m.entry_id and e.event_id = ${event.id} and e.zone = ${zone}
      and m.entry_id = ${t.id} and m.email <> all(${t.people.map((p) => p.email)})`),
    ...teams.flatMap((t) => t.people.flatMap((p) => [
      db`insert into public.entry_members (entry_id, event_id, email, full_name, phone, batch, leader, details)
        select e.id, e.event_id, ${p.email}, ${p.name}, ${p.phone}, ${p.batch}, ${p.leader}, ${JSON.stringify(p.details)}::jsonb
        from public.entries e where e.id = ${t.id} and e.event_id = ${event.id} and e.zone = ${zone}
        on conflict (event_id, email) do update set full_name = excluded.full_name, phone = excluded.phone, batch = excluded.batch, leader = excluded.leader, details = excluded.details
        where entry_members.entry_id = excluded.entry_id`,
      // The people on a list can always log in and make their account
      db`insert into public.allowed_emails (email) values (${p.email}) on conflict (email) do nothing`,
    ])),
    db`update public.zr_lists set populated_version = ${list.version}, populated_ids = ${[...ids, ...kept]}::uuid[], populated_at = now() where event_id = ${event.id} and zone = ${zone}`,
  ])
  const word = isTeam ? (teams.length === 1 ? 'team' : 'teams') : (teams.length === 1 ? 'person' : 'people')
  return {
    zone, done: `${teams.length} ${word}${isTeam ? `, ${emails.length} students` : ''}${gone.length ? `, ${gone.length} taken off` : ''}`,
    note: kept.length ? `${here.filter((e) => kept.includes(e.id)).map((e) => e.name).join(', ')}: the ZR took this off the list, but it has handed in work, so it stays. Remove it under Registrations if it should go` : undefined,
  }
}
