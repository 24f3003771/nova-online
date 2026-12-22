'use server'

import { revalidatePath } from 'next/cache'
import { canRunAuction } from '@/lib/control/access'
import { saveLineup, type Lineup } from '@/lib/control/auction'
import { loadControl } from '@/lib/control/data'
import { sql } from '@/lib/neon/sql'

export type Outcome = { error?: string }
export type PlayerForm = { id?: string; name: string; role: string; country: string; overseas: boolean; base_price: number; rating: number | null; image_url: string }
export type RulesForm = { purse: number; min_squad: number; max_squad: number; max_overseas: number; reserve: number }

class Refused extends Error {}

/** Checks the person may run the auction, runs the step, and turns a refusal from the database into words they can read. */
async function desk(step: (db: ReturnType<typeof sql>, name: string) => Promise<unknown>): Promise<Outcome> {
  try {
    const loaded = await loadControl()
    if ('reason' in loaded) return { error: loaded.reason === 'signed-out' ? 'Please log in again' : 'You are not allowed to do that' }
    if (!canRunAuction(loaded.control.access, loaded.control.events)) return { error: 'You are not allowed to do that' }
    await step(sql(), loaded.control.access.name)
  } catch (error: any) {
    if (error instanceof Refused) return { error: error.message }
    // Raised by auction_sell and auction_lineup: already in plain words
    if (error?.code === 'P0001') return { error: error.message }
    if (error?.code === '23514') return { error: 'One of the numbers is out of range' }
    console.error('[auction]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/auction')
  return {}
}

/** The same, for the steps of the bidding itself: refused once it is closed. */
const bidding = (step: (db: ReturnType<typeof sql>) => Promise<unknown>) => desk(async (db) => {
  const [rules] = await db`select closed_at from public.auction_rules where id = 1`
  if (rules?.closed_at) throw new Refused('The bidding is closed. Open it again under Results first')
  await step(db)
})

const whole = (value: unknown, low: number, high: number, what: string) => {
  const n = Number(value)
  if (!Number.isInteger(n) || n < low || n > high) throw new Refused(`${what} must be a whole number from ${low} to ${high}`)
  return n
}
const text = (value: unknown, most: number) => String(value ?? '').trim().slice(0, most)
const imageUrl = (value: unknown) => {
  const url = text(value, 500)
  if (/^https:\/\/(www\.)?google\.[a-z.]+\/(imgres|search|url)/i.test(url)) throw new Refused('That is a Google search page, not the image. Right-click the picture, choose "Copy image address" and paste that')
  if (url && !/^https:\/\/\S+$/.test(url) && !/^\/auction\/players\/[\w.-]+$/.test(url)) throw new Refused('The image must be an https:// link, or a file in /auction/players/')
  return url
}

/** The next player to come up after `position`: one not yet sold, in the order of the list. */
const nextAfter = async (db: ReturnType<typeof sql>, position: number) =>
  (await db`select id from public.auction_players where status = 'waiting' and position > ${position} order by position limit 1`)[0]?.id ?? null

export const startAuction = async () => bidding(async (db) => {
  const first = (await db`select id from public.auction_players where status = 'waiting' order by position limit 1`)[0]?.id
  if (!first) throw new Refused('There is no player waiting. Add players first')
  await db`update public.auction_rules set started_at = coalesce(started_at, now()), current_player = ${first}, updated_at = now() where id = 1`
})

/**
 * Moves on to the next player waiting: a skipped player stays waiting. After the last one, every player not sold (skipped or
 * unsold) comes round again from the top of the list, as the next round.
 */
export const nextPlayer = async () => bidding(async (db) => {
  const [rules] = await db`select current_player from public.auction_rules where id = 1`
  const now = rules?.current_player ? (await db`select position from public.auction_players where id = ${rules.current_player}`)[0] : null
  const next = await nextAfter(db, now?.position ?? -2147483648)
  if (next) {
    await db`update public.auction_rules set current_player = ${next}, updated_at = now() where id = 1`
    return
  }
  const [{ left }] = await db`select count(*)::int as left from public.auction_players where status <> 'sold'`
  if (!left) throw new Refused('Every player is sold. The auction is over')
  await db`update public.auction_players set status = 'waiting' where status = 'unsold'`
  const first = await nextAfter(db, -2147483648)
  await db`update public.auction_rules set current_player = ${first}, round = round + 1, updated_at = now() where id = 1`
})

export const showPlayer = async (id: string) => bidding(async (db) => {
  const [p] = await db`select status from public.auction_players where id = ${id}`
  if (!p) throw new Refused('That player is gone. Reload the page')
  if (p.status === 'unsold') await db`update public.auction_players set status = 'waiting' where id = ${id}`
  await db`update public.auction_rules set current_player = ${id}, started_at = coalesce(started_at, now()), updated_at = now() where id = 1`
})

export const sellPlayer = async (playerId: string, teamId: string, priceLakh: number) => bidding(async (db) => {
  if (!teamId) throw new Refused('Choose the team that bought the player')
  const price = whole(priceLakh, 1, 100000, 'The price in lakh')
  await db`select public.auction_sell(${playerId}, ${teamId}, ${price})`
})

export const markUnsold = async (playerId: string) => bidding(async (db) => {
  const done = await db`update public.auction_players set status = 'unsold' where id = ${playerId} and status = 'waiting' returning id`
  if (!done.length) throw new Refused('Only a player who is not sold can be marked unsold')
})

/** Takes a sale back: the money goes back to the team and the player waits again. */
export const undoSale = async (playerId: string) => bidding(async (db) => {
  const [before] = await db`select team_id, playing from public.auction_players where id = ${playerId} and status = 'sold'`
  if (!before) throw new Refused('That player is not sold')
  await db.transaction([
    db`update public.auction_players set status = 'waiting', team_id = null, price = null, sold_at = null, playing = false where id = ${playerId}`,
    // One of the 11 is gone: the team chooses again
    ...(before.playing ? [
      db`update public.auction_players set playing = false where team_id = ${before.team_id}`,
      db`update public.auction_teams set captain = null, vice_captain = null, chosen_by = null, chosen_at = null where id = ${before.team_id}`,
    ] : []),
  ])
})

export const savePlayer = async (form: PlayerForm) => desk(async (db) => {
  const name = text(form.name, 80)
  if (!name) throw new Refused('Write the name of the player')
  const row = {
    name, role: text(form.role, 40), country: text(form.country, 40), overseas: !!form.overseas,
    base: whole(form.base_price, 1, 100000, 'The base price in lakh'),
    rating: form.rating === null || (form.rating as unknown) === '' ? null : whole(form.rating, 0, 100, 'The rating'),
    image: imageUrl(form.image_url),
  }
  if (form.id) {
    const done = await db`update public.auction_players set name = ${row.name}, role = ${row.role}, country = ${row.country}, overseas = ${row.overseas},
      base_price = ${row.base}, rating = ${row.rating}, image_url = ${row.image} where id = ${form.id} returning id`
    if (!done.length) throw new Refused('That player is gone. Reload the page')
  } else {
    await db`insert into public.auction_players (position, name, role, country, overseas, base_price, rating, image_url)
      select coalesce(max(position), 0) + 1, ${row.name}, ${row.role}, ${row.country}, ${row.overseas}, ${row.base}, ${row.rating}, ${row.image} from public.auction_players`
  }
})

export const removePlayer = async (id: string) => desk(async (db) => {
  const done = await db`delete from public.auction_players where id = ${id} and status <> 'sold' returning id`
  if (!done.length) throw new Refused('A sold player cannot be removed. Take the sale back first')
  await db`update public.auction_rules set current_player = null where id = 1 and current_player = ${id}`
})

/** Swaps the player with the one above or below. */
export const movePlayer = async (id: string, by: -1 | 1) => desk(async (db) => {
  const list = await db`select id from public.auction_players order by position, name`
  const at = list.findIndex((p: any) => p.id === id), other = list[at + by]
  if (at < 0) throw new Refused('That player is gone. Reload the page')
  if (!other) return
  const ids = list.map((p: any) => p.id)
  ;[ids[at], ids[at + by]] = [ids[at + by], ids[at]]
  // Numbers the whole list again, so the order never has gaps or ties
  await db`update public.auction_players p set position = o.n from unnest(${ids}::uuid[]) with ordinality as o(id, n) where p.id = o.id`
})

/**
 * Adds players from pasted lines: name, role, country, overseas (yes or no), base price in lakh, rating, image link.
 * A first line with the column names is skipped. Nothing is saved if one line is wrong.
 */
export const importPlayers = async (pasted: string) => desk(async (db) => {
  const lines = String(pasted ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) throw new Refused('Paste at least one line')
  if (lines.length > 400) throw new Refused('Paste at most 400 players at a time')
  const cells = (line: string) => line.split(line.includes('\t') ? '\t' : ',').map((c) => c.trim())
  if (/^name$/i.test(cells(lines[0])[0])) lines.shift()
  const rows = lines.map((line, i) => {
    const [name, role, country, overseas, base, rating, image] = cells(line)
    const where = `Line ${i + 1} (${(name || '').slice(0, 30)})`
    try {
      if (!text(name, 80)) throw new Refused('the name is missing')
      return {
        name: text(name, 80), role: text(role, 40), country: text(country, 40), overseas: /^(y|yes|true|1|overseas)$/i.test(overseas ?? ''),
        base: whole(base || 20, 1, 100000, 'the base price in lakh'), rating: rating ? whole(rating, 0, 100, 'the rating') : null, image: imageUrl(image),
      }
    } catch (error) {
      throw new Refused(`${where}: ${(error as Error).message.replace(/^\w/, (c) => c.toLowerCase())}`)
    }
  })
  await db`insert into public.auction_players (position, name, role, country, overseas, base_price, rating, image_url)
    select (select coalesce(max(position), 0) from public.auction_players) + r.n, r.name, r.role, r.country, r.overseas, r.base, r.rating, r.image
    from jsonb_to_recordset(${JSON.stringify(rows.map((r, i) => ({ ...r, n: i + 1 })))}::jsonb)
      as r(n int, name text, role text, country text, overseas boolean, base int, rating int, image text)`
})

/** Fills in the players already in the pool: name, rating and, if there is one, the image link. Nothing is saved if one line is wrong. */
export const fillPlayers = async (pasted: string) => desk(async (db) => {
  const lines = String(pasted ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const cells = (line: string) => line.split(line.includes('\t') ? '\t' : ',').map((c) => c.trim())
  if (lines.length && /^(player )?name$/i.test(cells(lines[0])[0])) lines.shift()
  if (!lines.length) throw new Refused('Paste at least one line')
  if (lines.length > 400) throw new Refused('Paste at most 400 players at a time')
  const key = (name: unknown) => String(name ?? '').toLowerCase().replace(/[^a-z]/g, '')
  const pool = new Map((await db`select id, name from public.auction_players`).map((p: any) => [key(p.name), p.id]))
  const rows = lines.map((line, i) => {
    const [name, rating, image] = cells(line)
    const id = pool.get(key(name))
    if (!id) throw new Refused(`Line ${i + 1}: "${text(name, 40)}" is not in the pool`)
    return { id, rating: rating ? whole(rating, 0, 100, `Line ${i + 1}: the rating of ${text(name, 40)}`) : null, image: imageUrl(image) }
  })
  await db`update public.auction_players p set rating = coalesce(r.rating, p.rating), image_url = coalesce(nullif(r.image, ''), p.image_url)
    from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as r(id uuid, rating int, image text) where p.id = r.id`
})

/** After this nothing can be sold or taken back, and every team may name its playing 11. */
export const closeBidding = async () => desk(async (db) => {
  const [{ sold }] = await db`select count(*)::int as sold from public.auction_players where status = 'sold'`
  if (!sold) throw new Refused('No player is sold yet')
  await db`update public.auction_rules set closed_at = coalesce(closed_at, now()), updated_at = now() where id = 1`
})

export const openBidding = async () => desk(async (db) => { await db`update public.auction_rules set closed_at = null, updated_at = now() where id = 1` })

/** The desk may name the playing 11 for a team, or change what the team chose. */
export const setLineup = async (teamId: string, lineup: Lineup) => desk((_db, name) => saveLineup(teamId, lineup, name, true))

export const saveTeam = async (id: string, name: string, bonusLakh: number) => desk(async (db) => {
  const clean = text(name, 60)
  if (!clean) throw new Refused('Write a team name')
  const done = await db`update public.auction_teams set name = ${clean}, bonus = ${whole(bonusLakh, 0, 100000, 'The purse bonus in lakh')} where id = ${id} returning id`
  if (!done.length) throw new Refused('That team is gone. Reload the page')
})

/** One more rule broken (+1) or one taken back (-1). Each costs the team PENALTY points of its final rating. */
export const changePenalty = async (teamId: string, step: 1 | -1) => desk(async (db) => {
  if (step !== 1 && step !== -1) throw new Refused('That is not a change the desk can make')
  const done = await db`update public.auction_teams set penalties = penalties + ${step} where id = ${teamId} and penalties + ${step} between 0 and 20 returning id`
  if (!done.length) throw new Refused(step === 1 ? 'That team is gone, or has 20 penalties already' : 'That team has no penalty to take back')
})

/** The playing 11 came in late (true), or that was a mistake (false). Late costs PENALTY points and the captain and vice captain bonus. */
export const setLateEleven = async (teamId: string, late: boolean) => desk(async (db) => {
  const done = await db`update public.auction_teams set late_eleven = ${late === true} where id = ${teamId} returning id`
  if (!done.length) throw new Refused('That team is gone. Reload the page')
})

export const saveRules = async (form: RulesForm) => desk(async (db) => {
  const purse = whole(form.purse, 1, 1000000, 'The purse in lakh')
  const least = whole(form.min_squad, 11, 40, 'The fewest players'), most = whole(form.max_squad, 11, 40, 'The most players')
  if (least > most) throw new Refused('The fewest players cannot be more than the most players')
  await db`update public.auction_rules set purse = ${purse}, min_squad = ${least}, max_squad = ${most},
    max_overseas = ${whole(form.max_overseas, 0, 40, 'The overseas limit')}, reserve = ${whole(form.reserve, 0, 100000, 'The money kept for each place')}, updated_at = now() where id = 1`
})

/** Takes back every sale and every playing 11, and starts again. For practice runs before the real auction. */
export const resetAuction = async () => desk(async (db) => {
  await db`update public.auction_teams set captain = null, vice_captain = null, chosen_by = null, chosen_at = null`
  await db`update public.auction_players set status = 'waiting', team_id = null, price = null, sold_at = null, playing = false`
  await db`update public.auction_rules set current_player = null, started_at = null, closed_at = null, round = 1, updated_at = now() where id = 1`
})
