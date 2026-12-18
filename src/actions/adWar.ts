'use server'

import { randomInt } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { canRunAdWar } from '@/lib/control/access'
import { IDEAS_NEEDED } from '@/lib/control/adWar'
import { loadControl } from '@/lib/control/data'
import { sql } from '@/lib/neon/sql'
import { ZONES } from '@/lib/zones'

export type Outcome = { error?: string }
export type Pair = { id: string; zone: string }

class Refused extends Error {}

/** Checks the person runs Ad War, runs the step, and turns a refusal into words they can read. */
async function desk<T>(step: (db: ReturnType<typeof sql>) => Promise<T>): Promise<Outcome & { result?: T }> {
  let result: T
  try {
    const loaded = await loadControl()
    if ('reason' in loaded) return { error: loaded.reason === 'signed-out' ? 'Please log in again' : 'You are not allowed to do that' }
    if (!canRunAdWar(loaded.control.access, loaded.control.events)) return { error: 'You are not allowed to do that' }
    result = await step(sql())
  } catch (error: any) {
    if (error instanceof Refused) return { error: error.message }
    // Two draws at once: the second finds the zones taken
    if (error?.code === '23505') return { error: 'The draw has already been done' }
    console.error('[ad-war]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/ad-war')
  revalidatePath('/admin/ad-war/live')
  return { result }
}

const drawn = async (db: ReturnType<typeof sql>) => (await db`select count(*)::int n from public.ad_war_ideas where zone is not null`)[0].n > 0

/** Replaces the list with one idea per line. Only before the draw. */
export const saveIdeas = async (text: string) => desk(async (db) => {
  const ideas = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
  if (ideas.length !== IDEAS_NEEDED) throw new Refused(`Write exactly ${IDEAS_NEEDED} ideas, one on each line. There are ${ideas.length} now`)
  const long = ideas.find((idea) => idea.length > 120)
  if (long) throw new Refused(`This idea is longer than 120 characters: ${long.slice(0, 40)}…`)
  if (new Set(ideas.map((i) => i.toLowerCase())).size !== ideas.length) throw new Refused('Two ideas are the same')
  if (await drawn(db)) throw new Refused('The draw is done. Reset it first to change the ideas')
  await db.transaction([
    db`delete from public.ad_war_ideas`,
    ...ideas.map((idea, i) => db`insert into public.ad_war_ideas (position, idea) values (${i + 1}, ${idea})`),
  ])
})

/** The draw: every zone gets one idea, shuffled on the server, and saved in one go. Returns who got what. */
export const drawIdeas = async () => desk(async (db): Promise<Pair[]> => {
  const ideas = await db`select id from public.ad_war_ideas order by position`
  if (ideas.length !== IDEAS_NEEDED) throw new Refused(`There must be exactly ${IDEAS_NEEDED} ideas for the ${ZONES.length} zones`)
  if (await drawn(db)) throw new Refused('The draw has already been done')
  // Fisher–Yates with a secure random number
  const zones: string[] = [...ZONES]
  for (let i = zones.length - 1; i > 0; i--) { const j = randomInt(i + 1); [zones[i], zones[j]] = [zones[j], zones[i]] }
  const pairs = ideas.map((row, i) => ({ id: row.id as string, zone: zones[i] }))
  await db.transaction(pairs.map((p) => db`update public.ad_war_ideas set zone = ${p.zone}, drawn_at = now() where id = ${p.id} and zone is null`))
  return pairs
})

/** Undoes the draw, so it can be run again. */
export const resetDraw = async () => desk(async (db) => {
  await db`update public.ad_war_ideas set zone = null, drawn_at = null`
})
