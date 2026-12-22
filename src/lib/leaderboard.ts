import { createAdminClient } from './neon/server'
import { sql } from './neon/sql'
import { ZONES } from './zones'

/** One win. Safe to show to anyone: no ids of people, no contact details. */
export type Win = {
  eventId: string
  eventTitle: string
  rank: number
  points: number
  zone: string
  name: string
  batch: string | null
  isTeam: boolean
}
/** Judgment & Zone Points Rubric: a zone in every event that carries points gets this much more */
export const ALL_EVENT_BONUS = 100

/**
 * bonus: the all-event bonus, 0 or ALL_EVENT_BONUS. eventsIn: how many of the events with points the zone has a team or person in.
 * share: the Zone Participation Share, the tie-break: its students in any of those events, as a percentage of all of them.
 */
export type ZoneScore = { zone: string; points: number; place: number; wins: Win[]; bonus: number; eventsIn: number; share: number }
export type EventScore = {
  id: string
  title: string
  category: string | null
  date: string | null
  isTeam: boolean
  isActive: boolean
  rankPoints: number[]
  wins: Win[]
}

/** The whole leaderboard, from the points set on each event and the winners picked for it. */
export async function getLeaderboard(): Promise<{ zones: ZoneScore[]; events: EventScore[] }> {
  const db = await createAdminClient()
  const [{ data: rows, error }, { data: won, error: wonError }] = await Promise.all([
    db.from('events').select('id, title, event_date, start_time, participation_type, is_active, rank_points, categories(title)').order('event_date').order('start_time').order('title'),
    db.from('event_winners').select('event_id, rank, zone, winner_name, batch').order('rank'),
  ])
  if (error || wonError) throw new Error(`Leaderboard: ${(error || wonError).message}`)

  const events: EventScore[] = ((rows as any[]) || []).map((event) => {
    const rankPoints: number[] = event.rank_points || []
    const isTeam = event.participation_type === 'team'
    return {
      id: event.id, title: event.title, category: event.categories?.title ?? null, date: event.event_date ?? null,
      isTeam, isActive: event.is_active, rankPoints,
      wins: ((won as any[]) || []).filter((w) => w.event_id === event.id).map((w) => ({
        eventId: event.id, eventTitle: event.title, rank: w.rank, points: rankPoints[w.rank - 1] ?? 0,
        zone: w.zone, name: w.winner_name, batch: w.batch, isTeam,
      })),
    }
    // A hidden event stays out, unless its points already count.
  }).filter((event) => event.rankPoints.length > 0 && (event.isActive || event.wins.length > 0))

  // Who takes part, from the ZR lists of the events that carry points. Each student counts once.
  const counted = events.filter((event) => event.isActive)
  const ids = counted.map((event) => event.id)
  const players = ids.length
    ? ((await sql()`select distinct e.zone, m.event_id, lower(m.email) as email from public.entries e
        join public.entry_members m on m.entry_id = e.id where e.event_id = any(${ids})`) as { zone: string; event_id: string; email: string }[])
    : []
  const everyone = new Set(players.map((p) => p.email)).size

  const all = events.flatMap((event) => event.wins)
  const zones: ZoneScore[] = ZONES.map((zone) => {
    const wins = all.filter((win) => win.zone === zone).sort((a, b) => b.points - a.points)
    const mine = players.filter((p) => p.zone === zone)
    const eventsIn = new Set(mine.map((p) => p.event_id)).size
    const bonus = ids.length > 0 && eventsIn === ids.length ? ALL_EVENT_BONUS : 0
    const share = everyone ? (new Set(mine.map((p) => p.email)).size / everyone) * 100 : 0
    return { zone, wins, place: 0, bonus, eventsIn, share, points: wins.reduce((sum, win) => sum + win.points, 0) + bonus }
  })
  // Level on points: the higher Zone Participation Share goes first. Level on both: the same place.
  zones.sort((a, b) => b.points - a.points || b.share - a.share)
  zones.forEach((zone) => { zone.place = zones.findIndex((other) => other.points === zone.points && other.share === zone.share) + 1 })

  return { zones, events }
}
