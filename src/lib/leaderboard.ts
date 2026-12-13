import { createAdminClient } from './neon/server'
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
export type ZoneScore = { zone: string; points: number; place: number; wins: Win[] }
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
    db.from('events').select('id, title, event_date, participation_type, is_active, rank_points, categories(title)').order('event_date', { ascending: true }),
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

  const all = events.flatMap((event) => event.wins)
  const zones = ZONES.map((zone) => {
    const wins = all.filter((win) => win.zone === zone).sort((a, b) => b.points - a.points)
    return { zone, wins, place: 0, points: wins.reduce((sum, win) => sum + win.points, 0) }
  }).sort((a, b) => b.points - a.points)
  // Zones level on points share a place.
  zones.forEach((zone) => { zone.place = zones.findIndex((other) => other.points === zone.points) + 1 })

  return { zones, events }
}
