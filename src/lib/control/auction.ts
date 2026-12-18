import { sql } from '@/lib/neon/sql'

/** Money is kept in lakh. ₹1 crore = 100. */
export type Rules = { purse: number; min_squad: number; max_squad: number; max_overseas: number; reserve: number; current_player: string | null; round: number; started_at: string | null }
export type Player = {
  id: string; position: number; name: string; role: string; country: string; overseas: boolean; base_price: number
  rating: number | null; image_url: string; status: 'waiting' | 'sold' | 'unsold'; team_id: string | null; price: number | null; sold_at: string | null
}
export type Franchise = {
  id: string; zone: string; name: string; bonus: number
  /** Worked out from the sales. */
  spent: number; left: number; squad: number; overseas: number; rating: number
  /** The most it may bid for one more player, keeping money for the rest of its squad. Below the smallest base price, it is out. */
  most: number; full: boolean
}
export type Desk = { rules: Rules; teams: Franchise[]; players: Player[] }

/** Everything the desk shows, read in one go. */
export async function loadDesk(): Promise<Desk | null> {
  const db = sql()
  try {
    const [[rules], teams, players] = await Promise.all([
      db`select purse, min_squad, max_squad, max_overseas, reserve, current_player, round, started_at from public.auction_rules where id = 1`,
      db`select id, zone, name, bonus from public.auction_teams order by zone`,
      db`select id, position, name, role, country, overseas, base_price, rating, image_url, status, team_id, price, sold_at from public.auction_players order by position, name`,
    ])
    return { rules: rules as Rules, teams: franchises(rules as Rules, teams as any[], players as Player[]), players: players as Player[] }
  } catch (error: any) {
    // The tables are not there yet
    if (error?.code === '42P01') return null
    throw error
  }
}

export function franchises(rules: Rules, teams: { id: string; zone: string; name: string; bonus: number }[], players: Player[]): Franchise[] {
  return teams.map((team) => {
    const mine = players.filter((p) => p.status === 'sold' && p.team_id === team.id)
    const spent = mine.reduce((sum, p) => sum + (p.price ?? 0), 0)
    const left = rules.purse + team.bonus - spent
    const most = left - rules.reserve * Math.max(rules.min_squad - mine.length - 1, 0)
    return {
      ...team, spent, left, squad: mine.length, overseas: mine.filter((p) => p.overseas).length,
      rating: mine.reduce((sum, p) => sum + (p.rating ?? 0), 0), most, full: mine.length >= rules.max_squad,
    }
  })
}

/** 450 → "₹4.5 Cr", 75 → "₹75 L" */
export const money = (lakh: number) => (Math.abs(lakh) >= 100 ? `₹${+(lakh / 100).toFixed(2)} Cr` : `₹${lakh} L`)

export type Standing = Franchise & { place: number | null; problem: string | null }
/** The highest total rating wins. A squad outside the size rule is out. Level totals go to the team with more money left. */
export function standings({ rules, teams }: Pick<Desk, 'rules' | 'teams'>): Standing[] {
  const problem = (t: Franchise) => (t.squad < rules.min_squad ? `Only ${t.squad} players, needs ${rules.min_squad}` : t.squad > rules.max_squad ? `${t.squad} players, more than ${rules.max_squad}` : null)
  const ranked = teams.map((t) => ({ ...t, problem: problem(t), place: null as number | null }))
    .sort((a, b) => Number(!!a.problem) - Number(!!b.problem) || b.rating - a.rating || b.left - a.left)
  ranked.forEach((t, i) => {
    if (t.problem) return
    const before = ranked[i - 1]
    t.place = before && !before.problem && before.rating === t.rating && before.left === t.left ? before.place : i + 1
  })
  return ranked
}

/**
 * What the live screen shows: the player on stage and the last sales. Never the ratings, nor the money a team has left.
 * The desk sends it to the live window of the same browser, so the screen needs no database at all.
 */
export type LivePlayer = { id: string; name: string; role: string; country: string; overseas: boolean; base_price: number; image_url: string; status: Player['status']; price: number | null; team: string | null }
/** A team in the Sold box of the live screen: its name, and why it cannot buy this player. Never its money. */
export type LiveTeam = { id: string; name: string; why: string | null }
export type LiveState = { started: boolean; round: number; lot: number; total: number; player: LivePlayer | null; teams: LiveTeam[]; recent: { name: string; team: string; price: number }[] }

/** Why a team cannot buy this player, or null if it can. */
export function cannotBuy(team: Franchise, player: Pick<Player, 'base_price' | 'overseas'>, rules: Pick<Rules, 'max_overseas'>) {
  if (team.full) return 'squad full'
  if (team.most < player.base_price) return 'budget exhausted'
  if (player.overseas && team.overseas >= rules.max_overseas) return 'overseas full'
  return null
}

export function liveState({ rules, teams, players }: Desk): LiveState {
  const teamName = (id: string | null) => teams.find((t) => t.id === id)?.name ?? null
  const at = players.findIndex((p) => p.id === rules.current_player)
  const p = at >= 0 ? players[at] : null
  return {
    started: !!rules.started_at,
    round: rules.round,
    lot: at + 1,
    total: players.length,
    player: p && { id: p.id, name: p.name, role: p.role, country: p.country, overseas: p.overseas, base_price: p.base_price, image_url: p.image_url, status: p.status, price: p.price, team: teamName(p.team_id) },
    teams: teams.map((t) => ({ id: t.id, name: t.name, why: p ? cannotBuy(t, p, rules) : null })),
    recent: players.filter((x) => x.status === 'sold' && x.sold_at).sort((a, b) => (new Date(b.sold_at!).getTime() - new Date(a.sold_at!).getTime())).slice(0, 5)
      .map((x) => ({ name: x.name, team: teamName(x.team_id) ?? '', price: x.price ?? 0 })),
  }
}

/** The channel between the desk and the live window. */
export const LIVE_CHANNEL = 'nova-ipl-auction'
/** `changed`: the live screen saved something, so the desk reads the database again. */
export type LiveMessage = { kind: 'state'; state: LiveState } | { kind: 'opening' } | { kind: 'hello' } | { kind: 'changed' }
