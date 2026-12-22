import { AUCTION_EVENT } from '@/lib/control/access'
import { sql } from '@/lib/neon/sql'

/** Money is kept in lakh. ₹1 crore = 100. */
export type Rules = { purse: number; min_squad: number; max_squad: number; max_overseas: number; reserve: number; current_player: string | null; round: number; started_at: string | null; closed_at: string | null }
export type Player = {
  id: string; position: number; name: string; role: string; country: string; overseas: boolean; base_price: number
  rating: number | null; image_url: string; status: 'waiting' | 'sold' | 'unsold'; team_id: string | null; price: number | null; sold_at: string | null
  /** In the playing 11 its team named. */
  playing: boolean
}
/** The captain's rating counts twice, the vice captain's one and a half times. */
export const CAPTAIN = 2
export const VICE = 1.5
export const ELEVEN = 11
/** Points taken off the final rating each time a team breaks a rule. */
export const PENALTY = 25
/** Points taken off a team that ends the bidding with fewer players than the smallest squad. */
export const SHORT_SQUAD = 50
/** The most overseas players in the playing 11. The squad itself may have more. */
export const ELEVEN_OVERSEAS = 4
/** A team can only fill its 11 if it bought enough players who are not from overseas. */
export const canFillEleven = (squad: { overseas: boolean }[]) =>
  squad.filter((p) => !p.overseas).length + Math.min(ELEVEN_OVERSEAS, squad.filter((p) => p.overseas).length) >= ELEVEN
type TeamRow = { id: string; zone: string; name: string; bonus: number; penalties: number; captain: string | null; vice_captain: string | null; chosen_by: string | null
  /** Sent its playing 11 late: PENALTY points off, and no captain or vice captain bonus. */
  late_eleven: boolean }
export type Franchise = TeamRow & {
  /** Has named its playing 11. Until then `rating` adds up the whole squad, after that only the 11 with the captain and the vice captain. */
  named: boolean
  /** Worked out from the sales. */
  spent: number; left: number; squad: number; overseas: number
  /** After the penalties. `points` is the rating of the players alone. */
  rating: number; points: number
  /** The bidding is closed and the team sent no 11: its 11 lowest-rated players count, with no captain or vice captain. */
  auto: boolean
  /** The bidding is closed and the squad is smaller than the smallest squad: SHORT_SQUAD points off. */
  short: boolean
  /** The most it may bid for one more player, keeping money for the rest of its squad. Below the smallest base price, it is out. */
  most: number; full: boolean
}
export type Desk = { rules: Rules; teams: Franchise[]; players: Player[] }

/** Everything the desk shows, read in one go. */
export async function loadDesk(): Promise<Desk | null> {
  const db = sql()
  try {
    const [[rules], teams, players] = await Promise.all([
      db`select purse, min_squad, max_squad, max_overseas, reserve, current_player, round, started_at, closed_at from public.auction_rules where id = 1`,
      db`select id, zone, name, bonus, coalesce(penalties, 0)::int as penalties, captain, vice_captain, chosen_by, coalesce(late_eleven, false) as late_eleven from public.auction_teams order by zone`,
      db`select id, position, name, role, country, overseas, base_price, rating, image_url, status, team_id, price, sold_at, playing from public.auction_players order by position, name`,
    ])
    return { rules: rules as Rules, teams: franchises(rules as Rules, teams as any[], players as Player[]), players: players as Player[] }
  } catch (error: any) {
    // The tables are not there yet
    if (error?.code === '42P01') return null
    throw error
  }
}

/** What a player of the playing 11 adds to the total of their team. */
export const finalRating = (p: Pick<Player, 'id' | 'rating'>, team: Pick<TeamRow, 'captain' | 'vice_captain'> & { late_eleven?: boolean }) =>
  (p.rating ?? 0) * (team.late_eleven ? 1 : p.id === team.captain ? CAPTAIN : p.id === team.vice_captain ? VICE : 1)

export function franchises(rules: Rules, teams: TeamRow[], players: Player[]): Franchise[] {
  return teams.map((team) => {
    const mine = players.filter((p) => p.status === 'sold' && p.team_id === team.id)
    const spent = mine.reduce((sum, p) => sum + (p.price ?? 0), 0)
    const left = rules.purse + team.bonus - spent
    const most = left - rules.reserve * Math.max(rules.min_squad - mine.length - 1, 0)
    const closed = !!rules.closed_at
    // No 11 sent after the bidding: the 11 lowest-rated players are picked for the team
    const auto = closed && !team.chosen_by
    const counted = team.chosen_by ? mine.filter((p) => p.playing) : auto ? [...mine].sort((a, b) => (a.rating ?? 0) - (b.rating ?? 0)).slice(0, ELEVEN) : mine
    const points = counted.reduce((sum, p) => sum + (auto ? p.rating ?? 0 : finalRating(p, team)), 0)
    const short = closed && mine.length < rules.min_squad
    const off = PENALTY * (team.penalties ?? 0) + (short ? SHORT_SQUAD : 0) + (team.late_eleven ? PENALTY : 0)
    return {
      ...team, spent, left, squad: mine.length, overseas: mine.filter((p) => p.overseas).length,
      named: !!team.chosen_by, auto, short,
      points, rating: points - off, most, full: mine.length >= rules.max_squad,
    }
  })
}

/** 450 → "₹4.5 Cr", 75 → "₹75 L" */
export const money = (lakh: number) => (Math.abs(lakh) >= 100 ? `₹${+(lakh / 100).toFixed(2)} Cr` : `₹${lakh} L`)

export type Standing = Franchise & { place: number | null; problem: string | null }
/**
 * The highest rating of the playing 11 wins, after the penalties. Only a squad above the largest size is out.
 * Level totals go to the team with more money left, then to the better quiz (the bigger quiz bonus), then share the place.
 */
export function standings({ rules, teams }: Pick<Desk, 'rules' | 'teams'>): Standing[] {
  const problem = (t: Franchise) => (t.squad > rules.max_squad ? `${t.squad} players, more than ${rules.max_squad}` : null)
  const ranked = teams.map((t) => ({ ...t, problem: problem(t), place: null as number | null }))
    .sort((a, b) => Number(!!a.problem) - Number(!!b.problem) || b.rating - a.rating || b.left - a.left || b.bonus - a.bonus)
  ranked.forEach((t, i) => {
    if (t.problem) return
    const before = ranked[i - 1]
    t.place = before && !before.problem && before.rating === t.rating && before.left === t.left && before.bonus === t.bonus ? before.place : i + 1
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
export type LiveState = { started: boolean; closed: boolean; round: number; lot: number; total: number; player: LivePlayer | null; teams: LiveTeam[]; recent: { name: string; team: string; price: number }[] }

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
  const p = at >= 0 && !rules.closed_at ? players[at] : null
  return {
    started: !!rules.started_at,
    closed: !!rules.closed_at,
    round: rules.round,
    lot: at + 1,
    total: players.length,
    player: p && { id: p.id, name: p.name, role: p.role, country: p.country, overseas: p.overseas, base_price: p.base_price, image_url: p.image_url, status: p.status, price: p.price, team: teamName(p.team_id) },
    teams: teams.map((t) => ({ id: t.id, name: t.name, why: p ? cannotBuy(t, p, rules) : null })),
    recent: players.filter((x) => x.status === 'sold' && x.sold_at).sort((a, b) => (new Date(b.sold_at!).getTime() - new Date(a.sold_at!).getTime())).slice(0, 5)
      .map((x) => ({ name: x.name, team: teamName(x.team_id) ?? '', price: x.price ?? 0 })),
  }
}

/** Saves the playing 11 with its captain and vice captain. The database checks everything and refuses in plain words. `again` lets the desk change it. */
export type Lineup = { eleven: string[]; captain: string; vice: string }
export const saveLineup = (teamId: string, { eleven, captain, vice }: Lineup, by: string, again: boolean) =>
  sql()`select public.auction_lineup(${teamId}, ${eleven}::uuid[], ${captain || null}, ${vice || null}, ${by}, ${again})`

export type LineupPick = {
  teamId: string; team: string; me: string; leader: string | null; mayChoose: boolean
  squad: { id: string; name: string; role: string; overseas: boolean; playing: boolean }[]; captain: string | null; vice: string | null; chosenBy: string | null
}
/** For a student on the IPL Auction list, once the bidding is closed: the squad of their zone, without ratings or money. */
export async function loadLineupPick(email: string): Promise<LineupPick | null> {
  const db = sql()
  const [mine] = await db`select t.id, t.name, t.captain, t.vice_captain, t.chosen_by, m.full_name, m.leader,
      (select l.full_name from public.entry_members l where l.entry_id = e.id and l.leader order by l.full_name limit 1) as leader_name
    from public.entry_members m join public.entries e on e.id = m.entry_id join public.events v on v.id = e.event_id
      join public.auction_teams t on t.zone = e.zone join public.auction_rules r on r.id = 1
    where m.email = ${email.toLowerCase()} and v.title = ${AUCTION_EVENT} and r.closed_at is not null`
  if (!mine) return null
  const squad = await db`select id, name, role, overseas, playing from public.auction_players where team_id = ${mine.id} and status = 'sold' order by name`
  return {
    teamId: mine.id, team: mine.name, me: mine.full_name, leader: mine.leader_name, mayChoose: mine.leader || !mine.leader_name,
    squad: squad as LineupPick['squad'], captain: mine.captain, vice: mine.vice_captain, chosenBy: mine.chosen_by,
  }
}

/** The channel between the desk and the live window. */
export const LIVE_CHANNEL = 'nova-ipl-auction'
/** `changed`: the live screen saved something, so the desk reads the database again. */
export type LiveMessage = { kind: 'state'; state: LiveState } | { kind: 'opening' } | { kind: 'hello' } | { kind: 'changed' }
