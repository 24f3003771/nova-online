import 'server-only'
import { cookies } from 'next/headers'
import { sql } from '@/lib/neon/sql'
import type { ZrEvent, ZrList } from './zrShared'

/** Holds the code the ZR typed. It is checked again on every visit and every save, so a new code shuts the old one out. */
export const ZR_COOKIE = 'nova_zr'
export const plainCode = (code: unknown) => String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20)

const iso = (value: any) => (value instanceof Date ? value.toISOString() : value ?? null)

export async function zoneOfCode(code: unknown): Promise<string | null> {
  const plain = plainCode(code)
  if (plain.length < 8) return null
  const [row] = await sql()`select zone from public.zr_codes where replace(code, '-', '') = ${plain}`
  return row?.zone ?? null
}

/** The zone whose ZR is asking, or null */
export const myZone = () => zoneOfCode(cookies().get(ZR_COOKIE)?.value)

/** The events that take a list, in the order of the programme */
export async function listEvents(): Promise<ZrEvent[]> {
  const rows = await sql()`select id, title, participation_type, team_size_min, team_size_max, teams_per_zone, list_columns, deadline from public.events
    where is_active and not open_entry order by event_date nulls last, start_time nulls last, title`
  return rows.map((r) => ({ ...r, deadline: iso(r.deadline) }) as ZrEvent)
}

/** The saved lists: of one zone, or of all of them */
export async function savedLists(zone?: string): Promise<ZrList[]> {
  const db = sql()
  const rows = zone
    ? await db`select event_id, zone, teams, version, saved_at, populated_version, populated_at from public.zr_lists where zone = ${zone}`
    : await db`select event_id, zone, teams, version, saved_at, populated_version, populated_at from public.zr_lists`
  return rows.map((r) => ({ ...r, saved_at: iso(r.saved_at), populated_at: iso(r.populated_at) }) as ZrList)
}
