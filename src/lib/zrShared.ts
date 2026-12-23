import { isIimbEmail } from '@/lib/utils/iimb'

/** The lists the ZRs fill in at /zr. Used by the page, the save and Populate Data, so all three check the same way. */
export type Person = { name: string; email: string; phone: string; batch: string; leader: boolean; details: Record<string, string> }
export type ZrTeam = { id: string; name: string; people: Person[] }
export type ZrEvent = {
  id: string; title: string; participation_type: string; team_size_min: number | null; team_size_max: number | null
  teams_per_zone: number | null; list_columns: string[]; deadline: string | null
}
export type ZrList = { event_id: string; zone: string; teams: ZrTeam[]; version: number; saved_at: string; populated_version: number | null; populated_at: string | null }

/** Judgment & Zone Points Rubric: the most events one student may take part in */
export const MAX_EVENTS = 2
/** The most teams (or people) of one event in a list when the event itself sets no number */
export const MOST_TEAMS = 20

const text = (value: unknown, most: number) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, most)
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/** Only the parts we know, trimmed. Rows and teams that are still empty are left out. */
export function cleanTeams(raw: unknown, event: ZrEvent): ZrTeam[] {
  const team = event.participation_type === 'team'
  return (Array.isArray(raw) ? raw : []).slice(0, MOST_TEAMS).filter((t) => UUID.test(String(t?.id))).map((t) => {
    const people = (Array.isArray(t.people) ? t.people : []).slice(0, 10).map((p: any) => ({
      name: text(p?.name, 80), email: text(p?.email, 120).toLowerCase(), phone: text(p?.phone, 20), batch: text(p?.batch, 20), leader: team ? p?.leader === true : true,
      details: Object.fromEntries(event.list_columns.map((c) => [c, text(p?.details?.[c], 200)]).filter(([, v]) => v)),
    })).filter((p: Person) => p.name || p.email || p.phone || Object.keys(p.details).length)
    return { id: String(t.id), name: team ? text(t.name, 80) : people[0]?.name ?? '', people: team ? people : people.slice(0, 1) }
  }).filter((t) => t.people.length || (team && t.name))
}

/** Everything that keeps a list out of the registrations, in words a ZR can act on. */
export function checkTeams(teams: ZrTeam[], event: ZrEvent): string[] {
  const team = event.participation_type === 'team'
  const problems: string[] = []
  const names = new Set<string>(), emails = new Set<string>()
  teams.forEach((t, i) => {
    const called = team ? t.name || `Team ${i + 1}` : t.people[0]?.name || `Person ${i + 1}`
    if (team && !t.name) problems.push(`Team ${i + 1}: give the team a name`)
    if (t.name) {
      if (names.has(t.name.toLowerCase())) problems.push(`${called}: this name is on the list twice`)
      names.add(t.name.toLowerCase())
    }
    if (team) {
      if (event.team_size_min && t.people.length < event.team_size_min) problems.push(`${called}: has ${t.people.length}, needs at least ${event.team_size_min} members`)
      if (event.team_size_max && t.people.length > event.team_size_max) problems.push(`${called}: has ${t.people.length}, at most ${event.team_size_max} members are allowed`)
      const leaders = t.people.filter((p) => p.leader).length
      if (t.people.length && leaders !== 1) problems.push(`${called}: choose one team leader`)
    }
    t.people.forEach((p, n) => {
      const who = team ? `${called}, ${p.name || `member ${n + 1}`}` : called
      if (!p.name) problems.push(`${who}: the name is missing`)
      if (!isIimbEmail(p.email)) problems.push(`${who}: ${p.email ? `"${p.email}" is not an IIMB email` : 'the IIMB email is missing'}`)
      else if (emails.has(p.email)) problems.push(`${who}: ${p.email} is on this list twice`)
      emails.add(p.email)
      for (const c of event.list_columns) if (!p.details[c]) problems.push(`${who}: ${c} is missing`)
    })
  })
  if (event.teams_per_zone && teams.length > event.teams_per_zone) problems.push(`Only ${event.teams_per_zone} ${team ? (event.teams_per_zone === 1 ? 'team' : 'teams') : 'people'} from each zone, but there are ${teams.length}`)
  return problems
}

/** Students of this list who are in too many events, going by the other lists of the same zone. */
export function checkEvents(teams: ZrTeam[], others: { title: string; teams: ZrTeam[] }[]): string[] {
  return teams.flatMap((t) => t.people).flatMap((p) => {
    const also = p.email ? others.filter((o) => o.teams.some((x) => x.people.some((q) => q.email === p.email))).map((o) => o.title) : []
    return also.length >= MAX_EVENTS ? [`${p.name || p.email} is also in ${also.join(' and ')}. A student may take part in at most ${MAX_EVENTS} events`] : []
  })
}

export const isLate = (event: Pick<ZrEvent, 'deadline'>, now = Date.now()) => !!event.deadline && now > new Date(event.deadline).getTime()
