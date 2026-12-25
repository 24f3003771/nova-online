import { uniqueStudents, type Signup, type Student } from '@/lib/uniqueStudents'
import { BATCHES, ZONES } from '@/lib/zones'
import { MAX_EVENTS, type ZrEvent, type ZrTeam } from '@/lib/zrShared'

type Row = { event_id: string; zone: string; teams: ZrTeam[] }
/** students: each person once. places: the same person counts again for the second event. */
export type ZoneInsight = { zone: string; students: number; batches: number[]; one: number; two: number; teams: number; places: number }
export type EventInsight = { id: string; title: string; team: boolean; teams: number; students: number; zones: number; top: string[] }
export type ZrInsights = {
  students: number; places: number; teams: number; one: number; two: number; more: number; signedUp: number
  batches: number[]; zones: ZoneInsight[]; events: EventInsight[]; toCheck: string[]
}

const distinct = <T,>(values: T[]) => Array.from(new Set(values))
/** Everyone who shares the highest number. Nobody when all are at zero. */
export const highest = <T,>(list: T[], of: (item: T) => number) => { const top = Math.max(0, ...list.map(of)); return top ? list.filter((item) => of(item) === top) : [] }

/** What the lists of the ZRs add up to. `interest` is everybody who signed up earlier, to see how many of them made it onto a list. */
export function zrInsights(rows: Row[], events: ZrEvent[], interest: Signup[]): ZrInsights {
  const inOrder = [...rows].sort((a, b) => a.zone.localeCompare(b.zone) || a.event_id.localeCompare(b.event_id))
  const lines: Signup[] = inOrder.flatMap((r) => r.teams.flatMap((t) => t.people.map((p) => ({
    name: p.name, emails: p.email ? [p.email] : [], phone: p.phone, roll: '', zone: r.zone, batch: p.batch, source: '', event: r.event_id,
  }))))
  const students = uniqueStudents(lines)
  const eventsOf = (s: Student) => distinct(s.lines.map((l) => l.event))
  const inEvents = (list: Student[], n: number) => list.filter((s) => eventsOf(s).length === n).length
  const batchesOf = (list: Student[]) => BATCHES.map((b) => list.filter((s) => s.batch === b).length)
  const titles = (s: Student) => eventsOf(s).map((id) => events.find((e) => e.id === id)?.title ?? '').join(' and ')
  const count = (list: Row[]) => ({ teams: list.reduce((n, r) => n + r.teams.length, 0), places: list.reduce((n, r) => n + r.teams.reduce((m, t) => m + t.people.length, 0), 0) })

  // Together with the interest form: a student of a list who also has a line from before had signed up
  const earlier = new Set(interest)
  const signedUp = uniqueStudents([...lines, ...interest]).filter((s) => s.lines.some((l) => !earlier.has(l)) && s.lines.some((l) => earlier.has(l))).length

  return {
    students: students.length, ...count(rows), one: inEvents(students, 1), two: inEvents(students, 2), more: students.filter((s) => eventsOf(s).length > MAX_EVENTS).length, signedUp,
    batches: batchesOf(students),
    zones: ZONES.map((zone) => {
      const own = students.filter((s) => s.zone === zone)
      return { zone, students: own.length, batches: batchesOf(own), one: inEvents(own, 1), two: inEvents(own, 2), ...count(rows.filter((r) => r.zone === zone)) }
    }),
    events: events.map((e) => {
      const own = students.filter((s) => eventsOf(s).includes(e.id))
      const lists = rows.filter((r) => r.event_id === e.id && r.teams.length)
      return {
        id: e.id, title: e.title, team: e.participation_type === 'team', teams: count(lists).teams, students: own.length, zones: lists.length,
        top: highest(lists, (r) => count([r]).places).map((r) => r.zone),
      }
    }),
    toCheck: students.flatMap((s) => {
      const emails = distinct(s.lines.flatMap((l) => l.emails)), zones = distinct(s.lines.map((l) => l.zone))
      return [
        eventsOf(s).length > MAX_EVENTS && `${s.name} is in ${eventsOf(s).length} events: ${titles(s)}. At most ${MAX_EVENTS} are allowed`,
        zones.length > 1 && `${s.name} is on the lists of two zones, in ${titles(s)}`,
        emails.length > 1 && `${s.name} has ${emails.length} different emails: ${emails.join(' and ')}. Only the right one can log in`,
      ].filter((x): x is string => !!x)
    }),
  }
}
