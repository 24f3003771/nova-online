import 'server-only'
import { sql } from './neon/sql'

/** playing: has a place. waiting: complete, but the places of its zone are taken. short: needs more members. */
export type ZonePlace = { zone: string; state: 'playing' | 'waiting' | 'short' }

/** Team id → its place, for the events that take a fixed number of teams from each zone. The teams that were complete first play. */
export async function zonePlaces(eventId?: string): Promise<Record<string, ZonePlace>> {
  const rows = await sql()`
    select t.id, u.zone, case when t.complete_at is null then 'short'
      when row_number() over (partition by t.event_id, u.zone order by t.complete_at nulls last, t.id) <= e.teams_per_zone then 'playing' else 'waiting' end as state
    from public.teams t join public.events e on e.id = t.event_id join public.users u on u.id = t.leader_id
    where e.teams_per_zone is not null and t.status = 'active' and (${eventId ?? null}::text is null or e.id::text = ${eventId ?? null})`
  return Object.fromEntries(rows.map(({ id, zone, state }) => [id, { zone, state } as ZonePlace]))
}
