'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { ArrowDown, ArrowUp, Gavel, Pencil, Play, Plus, Radio, RotateCcw, SkipForward, Trash2, Undo2 } from 'lucide-react'
import {
  changePenalty, closeBidding, fillPlayers, setLateEleven, importPlayers, markUnsold, movePlayer, nextPlayer, openBidding, removePlayer, resetAuction, savePlayer, saveRules, saveTeam, sellPlayer, setLineup, showPlayer, startAuction,
  undoSale, type PlayerForm,
} from '@/actions/auction'
import { LineupForm } from '@/components/LineupForm'
import { Button, cn } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { canFillEleven, CAPTAIN, cannotBuy, ELEVEN, ELEVEN_OVERSEAS, finalRating, LIVE_CHANNEL, liveState, money, PENALTY, SHORT_SQUAD, standings, VICE, type Desk, type Franchise, type LiveMessage, type Player } from '@/lib/control/auction'
import { zoneName } from '@/lib/zones'

export type View = 'stage' | 'players' | 'teams' | 'results'
const VIEWS: [View, string][] = [['stage', 'Stage'], ['players', 'Players'], ['teams', 'Teams and rules'], ['results', 'Results']]

/** Runs a step on the server and keeps its error for the screen. */
function useRun() {
  const [error, setError] = useState('')
  const [busy, start] = useTransition()
  const run = (step: () => Promise<{ error?: string }>, done?: () => void) => {
    setError('')
    start(async () => {
      const { error: message } = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) setError(message)
      else done?.()
    })
  }
  return { error, busy, run }
}

const Alert = ({ error }: { error: string }) => (error ? <p role="alert" className="rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{error}</p> : null)

/** Lakh to crore for the price box, and back. */
const crore = (lakh: number) => String(+(lakh / 100).toFixed(2))
const toLakh = (crores: string) => Math.round(Number(crores) * 100)

/** Keeps the live window of this browser showing what is on stage. Nothing goes through the database. */
function useLiveScreen(desk: Desk) {
  const router = useRouter()
  const state = JSON.stringify(liveState(desk))
  useEffect(() => {
    const channel = new BroadcastChannel(LIVE_CHANNEL)
    const send = () => channel.postMessage({ kind: 'state', state: JSON.parse(state) } satisfies LiveMessage)
    channel.onmessage = ({ data }: MessageEvent<LiveMessage>) => {
      if (data.kind === 'hello') send()
      // Sold or skipped on the live screen: read the new state
      if (data.kind === 'changed') router.refresh()
    }
    send()
    return () => channel.close()
  }, [state, router])
}
const sendOpening = () => { const channel = new BroadcastChannel(LIVE_CHANNEL); channel.postMessage({ kind: 'opening' } satisfies LiveMessage); channel.close() }
const goLive = () => window.open('/admin/auction/live', 'nova-auction-live', 'popup,width=1280,height=720')

export function Auction({ desk, view }: { desk: Desk; view: View }) {
  useLiveScreen(desk)
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Auction" className="flex flex-wrap items-center gap-2">
        {VIEWS.map(([key, label]) => (
          <Link key={key} href={key === 'stage' ? '/admin/auction' : `/admin/auction?view=${key}`} aria-current={view === key ? 'page' : undefined}
            className={cn('flex min-h-[44px] items-center rounded-full px-4 text-sm font-bold', view === key ? 'bg-nova-primary text-white' : 'bg-white text-nova-text-dim hover:text-nova-text')}>
            {label}
          </Link>
        ))}
        <Button className="ml-auto" variant="danger" icon={<Radio size={16} />} onClick={goLive}>Go Live</Button>
      </nav>
      <p className="-mt-3 text-sm text-nova-text-dim">Go Live opens the screen to share on MS Teams. Keep this page open in the same browser: every change here shows there at once.</p>
      {view === 'stage' && <Stage desk={desk} />}
      {view === 'players' && <Players desk={desk} />}
      {view === 'teams' && <Teams desk={desk} />}
      {view === 'results' && <Results desk={desk} />}
    </div>
  )
}

/* ---------- Stage: one player at a time ---------- */

function Stage({ desk }: { desk: Desk }) {
  const { rules, teams, players } = desk
  const { error, busy, run } = useRun()
  const [opening, setOpening] = useState(false)
  const current = players.find((p) => p.id === rules.current_player) ?? null
  const waiting = players.filter((p) => p.status === 'waiting').length
  const sold = players.filter((p) => p.status === 'sold').length

  const play = () => {
    setOpening(true)
    sendOpening()
    // Let the opening card play, then bring up the first player
    setTimeout(() => run(startAuction, () => setOpening(false)), 1500)
    setTimeout(() => setOpening(false), 4000)
  }

  if (!players.length) {
    return <section className="slab p-8 text-center"><p className="font-bold">No players yet.</p><p className="mt-1 text-sm text-nova-text-dim">Add the player pool under <Link href="/admin/auction?view=players" className="text-nova-primary underline">Players</Link> first.</p></section>
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-nova-text-dim">Round {rules.round}. {sold} sold, {waiting} waiting, {players.filter((p) => p.status === 'unsold').length} unsold, out of {players.length} players.</p>
      <Alert error={error} />

      {opening ? (
        <section className="slab grid min-h-[420px] place-items-center overflow-hidden bg-nova-primary p-8 text-center text-white">
          <p className="auction-open font-display text-5xl sm:text-7xl">IPL AUCTION</p>
        </section>
      ) : rules.closed_at ? (
        <section className="slab grid min-h-[320px] place-items-center p-8 text-center">
          <div>
            <p className="font-display text-4xl">The bidding is closed</p>
            <p className="mt-2 text-nova-text-dim">Now each team names its playing 11, with a captain and a vice captain. See them under <Link href="/admin/auction?view=results" className="text-nova-primary underline">Results</Link>.</p>
          </div>
        </section>
      ) : !current ? (
        <section className="slab grid min-h-[420px] place-items-center p-8 text-center">
          <div>
            <p className="font-display text-4xl">{rules.started_at ? 'Ready for the next player' : 'Ready to start'}</p>
            <p className="mt-2 text-nova-text-dim">{waiting ? `${waiting} players are waiting, in the order of the list.` : 'No player is waiting.'}</p>
            <Button size="xl" className="mt-6" icon={<Play size={22} />} loading={busy} disabled={!waiting} onClick={rules.started_at ? () => run(nextPlayer) : play}>
              {rules.started_at ? 'Next player' : 'Play'}
            </Button>
          </div>
        </section>
      ) : (
        <>
          <PlayerCard key={current.id} player={current} team={teams.find((t) => t.id === current.team_id) ?? null} total={players.length} />
          <SellPanel key={`${current.id}-${current.status}`} player={current} teams={teams} maxOverseas={rules.max_overseas} busy={busy} run={run} />
        </>
      )}

      <details className="slab p-5 sm:p-6">
        <summary className="cursor-pointer font-display text-2xl">Team money <span className="text-base font-normal text-nova-text-dim">(only for the desk)</span></summary>
        <MoneyTable desk={desk} />
      </details>
    </div>
  )
}

function PlayerCard({ player, team, total }: { player: Player; team: Franchise | null; total: number }) {
  return (
    <section className="slab auction-in relative overflow-hidden p-6 sm:p-8" style={{ perspective: 800 }} aria-live="polite">
      <div className="grid items-center gap-6 sm:grid-cols-[minmax(0,240px)_1fr]">
        <div className="mx-auto aspect-[4/5] w-full max-w-[240px] overflow-hidden rounded-lg bg-nova-bg">
          {player.image_url
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={player.image_url} alt={player.name} className="h-full w-full object-cover" />
            : <div className="grid h-full place-items-center font-display text-7xl text-nova-primary/40">{player.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}</div>}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-wider text-nova-text-dim">Lot {player.position} of {total}</p>
          <h2 className="mt-1 break-words font-display text-5xl leading-none sm:text-6xl">{player.name}</h2>
          <p className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
            {player.role && <span className="rounded-full bg-nova-bg px-3 py-1">{player.role}</span>}
            {player.country && <span className="rounded-full bg-nova-bg px-3 py-1">{player.country}</span>}
            {player.overseas && <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">Overseas</span>}
          </p>
          <p className="mt-5 text-nova-text-dim">Base price</p>
          <p className="font-display text-4xl text-nova-primary">{money(player.base_price)}</p>
        </div>
      </div>
      {player.status !== 'waiting' && (
        <div className={cn('auction-stamp absolute right-4 top-4 rounded-lg border-4 px-4 py-2 text-center font-display text-3xl sm:right-8 sm:top-8',
          player.status === 'sold' ? 'border-green-700 text-green-700' : 'border-red-700 text-red-700')}>
          {player.status === 'sold' ? <>SOLD<span className="block text-base">{team?.name} · {money(player.price ?? 0)}</span></> : 'UNSOLD'}
        </div>
      )}
    </section>
  )
}

function SellPanel({ player, teams, maxOverseas, busy, run }: { player: Player; teams: Franchise[]; maxOverseas: number; busy: boolean; run: ReturnType<typeof useRun>['run'] }) {
  const [teamId, setTeamId] = useState('')
  const [price, setPrice] = useState(crore(player.base_price))
  const team = teams.find((t) => t.id === teamId)
  const lakh = toLakh(price)
  const tooMuch = team && lakh > team.most

  if (player.status !== 'waiting') {
    return (
      <section className="slab flex flex-wrap items-center gap-3 p-5">
        <Button size="lg" icon={<SkipForward size={18} />} loading={busy} onClick={() => run(nextPlayer)}>Next player</Button>
        {player.status === 'sold' && <Button variant="ghost" icon={<Undo2 size={16} />} disabled={busy} onClick={() => confirm(`Take back the sale of ${player.name}? The money goes back to the team.`) && run(() => undoSale(player.id))}>Undo this sale</Button>}
      </section>
    )
  }

  return (
    <section className="slab p-5 sm:p-6">
      <h3 className="font-display text-2xl">Who bought {player.name}?</h3>
      <form className="mt-4 grid gap-4 sm:grid-cols-[1fr_200px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); run(() => sellPlayer(player.id, teamId, lakh)) }}>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Team
          <select className="nova-input" value={teamId} onChange={(e) => setTeamId(e.target.value)} required>
            <option value="">Choose the team</option>
            {teams.map((t) => {
              const why = cannotBuy(t, player, { max_overseas: maxOverseas })
              return <option key={t.id} value={t.id} disabled={!!why}>{t.name} · {money(t.left)} left · {t.squad} players{why ? ` · ${why}` : ''}</option>
            })}
          </select>
        </label>
        <Input label="Price in crore" type="number" inputMode="decimal" min={+(player.base_price / 100).toFixed(2)} step={0.05} value={price} onChange={(e) => setPrice(e.target.value)} required
          hint={team ? `Can bid up to ${money(Math.max(team.most, 0))}` : `Base ${money(player.base_price)}`} error={tooMuch ? 'More than this team may bid' : undefined} />
        <Button type="submit" size="lg" icon={<Gavel size={18} />} loading={busy} disabled={!teamId || !lakh || !!tooMuch}>Sold</Button>
      </form>
      <div className="mt-4 flex flex-wrap gap-3 border-t border-nova-ink/10 pt-4">
        <Button variant="outline" disabled={busy} onClick={() => run(() => markUnsold(player.id))}>Unsold</Button>
        <Button variant="ghost" icon={<SkipForward size={16} />} disabled={busy} onClick={() => run(nextPlayer)}>Skip for now</Button>
      </div>
    </section>
  )
}

function MoneyTable({ desk }: { desk: Desk }) {
  const { rules, teams } = desk
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead><tr className="text-left text-nova-text-dim"><th className="py-2">Team</th><th>Players</th><th>Overseas</th><th>Spent</th><th>Left</th><th>Can bid up to</th><th>State</th></tr></thead>
        <tbody className="divide-y divide-nova-ink/10">
          {teams.map((t) => (
            <tr key={t.id}>
              <td className="py-2 font-semibold">{t.name}<span className="block text-xs font-normal text-nova-text-dim">{zoneName(t.zone)}</span></td>
              <td>{t.squad} / {rules.max_squad}</td>
              <td>{t.overseas} / {rules.max_overseas}</td>
              <td>{money(t.spent)}</td>
              <td className="font-bold">{money(t.left)}</td>
              <td>{money(Math.max(t.most, 0))}</td>
              <td>{t.full ? <span className="badge-approved">Squad full</span> : t.most < 20 ? <span className="badge-rejected">Budget exhausted</span> : t.squad < rules.min_squad ? <span className="badge-pending">Needs {rules.min_squad - t.squad} more</span> : <span className="badge-approved">Squad complete</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ---------- Players: the pool, its order and its ratings ---------- */

const EMPTY: PlayerForm = { name: '', role: '', country: '', overseas: false, base_price: 20, rating: null, image_url: '' }

function Players({ desk }: { desk: Desk }) {
  const { players, teams, rules } = desk
  const { error, busy, run } = useRun()
  const [form, setForm] = useState<PlayerForm | null>(null)
  const [paste, setPaste] = useState('')
  const [fill, setFill] = useState('')
  const team = (id: string | null) => teams.find((t) => t.id === id)?.name ?? ''

  return (
    <div className="flex flex-col gap-6">
      <Alert error={error} />
      <section className="slab p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Player pool <span className="text-base font-normal text-nova-text-dim">({players.length})</span></h2>
          <Button size="sm" className="min-h-[44px]" icon={<Plus size={14} />} onClick={() => setForm(EMPTY)}>Add a player</Button>
        </div>
        <p className="mt-1 text-sm text-nova-text-dim">Players come up in this order. Ratings are only for the desk: never share this page.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead><tr className="text-left text-nova-text-dim"><th className="py-2">#</th><th>Player</th><th>Role</th><th>Base</th><th>Rating</th><th>Status</th><th className="text-right">Order and changes</th></tr></thead>
            <tbody className="divide-y divide-nova-ink/10">
              {players.map((p, i) => (
                <tr key={p.id} className={p.id === rules.current_player ? 'bg-amber-50' : undefined}>
                  <td className="py-2">{i + 1}</td>
                  <td className="font-semibold">
                    <span className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.image_url ? <img src={p.image_url} alt="" loading="lazy" className="h-9 w-9 rounded-full object-cover" /> : <span className="h-9 w-9 rounded-full bg-nova-bg" />}
                      <span>{p.name}{p.overseas && <span className="ml-1 text-xs text-amber-800">(overseas)</span>}<span className="block text-xs font-normal text-nova-text-dim">{p.country}</span></span>
                    </span>
                  </td>
                  <td>{p.role}</td>
                  <td>{money(p.base_price)}</td>
                  <td>{p.rating ?? <span className="text-red-700">missing</span>}</td>
                  <td>{p.status === 'sold' ? <span className="badge-approved">{team(p.team_id)} · {money(p.price ?? 0)}</span> : p.status === 'unsold' ? <span className="badge-rejected">Unsold</span> : <span className="text-nova-text-dim">Waiting</span>}</td>
                  <td>
                    <span className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" aria-label={`Move ${p.name} up`} disabled={busy || i === 0} onClick={() => run(() => movePlayer(p.id, -1))}><ArrowUp size={15} /></Button>
                      <Button size="sm" variant="ghost" aria-label={`Move ${p.name} down`} disabled={busy || i === players.length - 1} onClick={() => run(() => movePlayer(p.id, 1))}><ArrowDown size={15} /></Button>
                      {p.status !== 'sold' && <Button size="sm" variant="ghost" aria-label={`Bring ${p.name} up now`} disabled={busy} onClick={() => run(() => showPlayer(p.id))}><Play size={15} /></Button>}
                      <Button size="sm" variant="ghost" aria-label={`Change ${p.name}`} disabled={busy} onClick={() => setForm({ id: p.id, name: p.name, role: p.role, country: p.country, overseas: p.overseas, base_price: p.base_price, rating: p.rating, image_url: p.image_url })}><Pencil size={15} /></Button>
                      {p.status !== 'sold' && <Button size="sm" variant="ghost" aria-label={`Remove ${p.name}`} disabled={busy} onClick={() => confirm(`Remove ${p.name} from the pool?`) && run(() => removePlayer(p.id))}><Trash2 size={15} /></Button>}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Fill in ratings and photos</h2>
        <p className="mt-1 text-sm text-nova-text-dim">For players already in the pool. Paste from Excel, one player per line: name, rating (0 to 100), image link. The image link can be left out. {players.filter((p) => p.rating === null).length} ratings and {players.filter((p) => !p.image_url).length} photos are missing.</p>
        <textarea className="nova-input mt-3 min-h-[120px] font-mono text-sm" value={fill} onChange={(e) => setFill(e.target.value)} aria-label="Ratings and photos" placeholder={'Virat Kohli, 95\nRashid Khan, 92, https://…'} />
        <Button className="mt-3" loading={busy} disabled={!fill.trim()} onClick={() => run(() => fillPlayers(fill), () => setFill(''))}>Save these</Button>
      </section>

      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Add many at once</h2>
        <p className="mt-1 text-sm text-nova-text-dim">Paste from Excel or Google Sheets, one player per line, in this order: name, role, country, overseas (yes or no), base price in lakh, rating (0 to 100), image link. A header line is skipped. Nothing is saved if a line is wrong.</p>
        <textarea className="nova-input mt-3 min-h-[160px] font-mono text-sm" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={'Virat Kohli, Batter, India, no, 200, 95, https://…\nJos Buttler, Wicketkeeper, England, yes, 200, 90, https://…'} />
        <Button className="mt-3" loading={busy} disabled={!paste.trim()} onClick={() => run(() => importPlayers(paste), () => setPaste(''))}>Add these players</Button>
      </section>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Change player' : 'Add a player'}>
        {form && (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); run(() => savePlayer(form), () => setForm(null)) }}>
            <Alert error={error} />
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required maxLength={80} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Batter, Bowler, All-rounder…" maxLength={40} />
              <Input label="Country" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} maxLength={40} />
              <Input label="Base price in lakh" type="number" min={1} value={form.base_price} onChange={(e) => setForm({ ...form, base_price: Number(e.target.value) })} hint="₹1 crore = 100" required />
              <Input label="Rating (only for the desk)" type="number" min={0} max={100} value={form.rating ?? ''} onChange={(e) => setForm({ ...form, rating: e.target.value === '' ? null : Number(e.target.value) })} />
            </div>
            <Input label="Image link" type="url" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} placeholder="https://" />
            <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-nova-primary" checked={form.overseas} onChange={(e) => setForm({ ...form, overseas: e.target.checked })} /> Overseas player</label>
            <Button type="submit" loading={busy}>Save</Button>
          </form>
        )}
      </Modal>
    </div>
  )
}

/* ---------- Teams and rules ---------- */

function Teams({ desk }: { desk: Desk }) {
  const { rules, teams } = desk
  const { error, busy, run } = useRun()
  const [r, setR] = useState({ purse: rules.purse, min_squad: rules.min_squad, max_squad: rules.max_squad, max_overseas: rules.max_overseas, reserve: rules.reserve })
  const num = (key: keyof typeof r) => (e: React.ChangeEvent<HTMLInputElement>) => setR({ ...r, [key]: Number(e.target.value) })

  return (
    <div className="flex flex-col gap-6">
      <Alert error={error} />
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Rules</h2>
        <form className="mt-4 grid gap-4 sm:grid-cols-3" onSubmit={(e) => { e.preventDefault(); run(() => saveRules(r)) }}>
          <Input label="Purse of each team, in lakh" type="number" min={1} value={r.purse} onChange={num('purse')} hint={`${money(r.purse)}`} />
          <Input label="Fewest players in a squad" type="number" min={11} max={40} value={r.min_squad} onChange={num('min_squad')} />
          <Input label="Most players in a squad" type="number" min={11} max={40} value={r.max_squad} onChange={num('max_squad')} />
          <Input label="Most overseas players" type="number" min={0} max={40} value={r.max_overseas} onChange={num('max_overseas')} />
          <Input label="Kept back for each missing place, in lakh" type="number" min={0} value={r.reserve} onChange={num('reserve')} hint="A team must always keep this much for every player it still needs to fill its squad" />
          <div className="flex items-end"><Button type="submit" loading={busy}>Save the rules</Button></div>
        </form>
        <p className="mt-3 text-sm text-nova-text-dim">A team with fewer or more players than this at the end is out of the results.</p>
      </section>

      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Teams</h2>
        <p className="mt-1 text-sm text-nova-text-dim">One franchise for each zone. The bonus is the Round 1 quiz money, added to the purse.</p>
        <div className="mt-4 divide-y divide-nova-ink/10">{teams.map((t) => <TeamRow key={t.id} team={t} busy={busy} run={run} />)}</div>
      </section>

      <section className="slab border-2 border-red-200 p-5 sm:p-6">
        <h2 className="font-display text-2xl">Start again</h2>
        <p className="mt-1 text-sm text-nova-text-dim">Takes back every sale and puts all players back in the queue. Use it after a practice run, never during the auction.</p>
        <Button variant="danger" className="mt-3" icon={<RotateCcw size={16} />} disabled={busy} onClick={() => confirm('Take back every sale and start the auction again? This cannot be undone.') && run(resetAuction)}>Take back every sale</Button>
      </section>
    </div>
  )
}

function TeamRow({ team, busy, run }: { team: Franchise; busy: boolean; run: ReturnType<typeof useRun>['run'] }) {
  const [name, setName] = useState(team.name)
  const [bonus, setBonus] = useState(team.bonus)
  return (
    <form className="grid gap-3 py-4 sm:grid-cols-[150px_1fr_180px_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); run(() => saveTeam(team.id, name, bonus)) }}>
      <p className="font-bold sm:pb-3">{zoneName(team.zone)}</p>
      <Input label="Team name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} required />
      <Input label="Bonus in lakh" type="number" min={0} value={bonus} onChange={(e) => setBonus(Number(e.target.value))} />
      <Button type="submit" variant="outline" disabled={busy || (name === team.name && bonus === team.bonus)}>Save</Button>
    </form>
  )
}

/* ---------- Results ---------- */

function Results({ desk }: { desk: Desk }) {
  const table = standings(desk)
  const { error, busy, run } = useRun()
  const closed = !!desk.rules.closed_at
  const unrated = desk.players.filter((p) => p.status === 'sold' && p.rating === null).length
  return (
    <div className="flex flex-col gap-6">
      <Alert error={error} />
      <section className="slab flex flex-wrap items-center gap-4 p-5 sm:p-6">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-2xl">{closed ? 'The bidding is closed' : 'The bidding is open'}</h2>
          <p className="mt-1 text-sm text-nova-text-dim">{closed
            ? `${desk.teams.filter((t) => t.named).length} of ${desk.teams.length} teams have named their playing 11. Each team does it on its Events page, or you do it for them below.`
            : 'Close it after the last sale. Then each team names its playing 11, with a captain (2x) and a vice captain (1.5x), and the final ratings are worked out.'}</p>
        </div>
        {closed
          ? <Button variant="ghost" disabled={busy} onClick={() => confirm('Open the bidding again?') && run(openBidding)}>Open it again</Button>
          : <Button icon={<Gavel size={16} />} loading={busy} onClick={() => confirm('Close the bidding? Nothing more can be sold, and the teams can name their playing 11.') && run(closeBidding)}>Close the bidding</Button>}
      </section>
      {unrated > 0 && <p role="status" className="rounded-md bg-amber-100 p-3 text-sm font-semibold text-amber-900">{unrated} sold {unrated === 1 ? 'player has' : 'players have'} no rating yet and {unrated === 1 ? 'counts' : 'count'} as 0. Fill them in under Players.</p>}
      <section className="slab p-5 sm:p-6">
        <h2 className="font-display text-2xl">Standings</h2>
        <p className="mt-1 text-sm text-nova-text-dim">Only the playing 11 counts (at most {ELEVEN_OVERSEAS} overseas), with the captain {CAPTAIN} times and the vice captain {VICE} times. Until a team names its 11, this shows its whole squad; after the bidding a team with no 11 gets its {ELEVEN} lowest-rated players. A team loses {PENALTY} points for every rule it breaks, {SHORT_SQUAD} for a squad under {desk.rules.min_squad}, and {PENALTY} plus the captain and vice captain bonus for a late 11. Level totals go to the team with more money left, then the better quiz.</p>
        <ol className="mt-4 divide-y divide-nova-ink/10">
          {table.map((t) => (
            <li key={t.id} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className={cn('mr-3 inline-block w-8 font-display text-2xl', t.place && t.place <= 3 ? 'text-nova-primary' : 'text-nova-text-dim')}>{t.place ?? '–'}</span>
                <strong>{t.name}</strong> <span className="text-sm text-nova-text-dim">{zoneName(t.zone)}</span>
                {t.problem && <span className="ml-2 badge-rejected">Out: {t.problem}</span>}
              </span>
              <span className="text-sm"><strong className="font-display text-2xl">{t.rating}</strong> {t.named ? 'final rating' : t.auto ? 'rating of the 11 lowest' : 'squad rating'} · {t.squad} players · {money(t.left)} left</span>
              <span className="flex w-full flex-wrap items-center justify-end gap-2 text-sm">
                {t.short && <span className="badge-rejected">−{SHORT_SQUAD}: only {t.squad} players</span>}
                {t.auto && <span className="badge-pending">No 11 sent: the {ELEVEN} lowest-rated count</span>}
                {t.late_eleven && <span className="badge-rejected">−{PENALTY}: 11 sent late, no C or VC bonus</span>}
                {closed && t.named && <Button size="sm" variant="ghost" disabled={busy} onClick={() => confirm(t.late_eleven ? `Was the 11 of ${t.name} on time after all?` : `${t.name} sent its 11 late? This takes ${PENALTY} points off and removes the captain and vice captain bonus.`) && run(() => setLateEleven(t.id, !t.late_eleven))}>{t.late_eleven ? 'It was on time' : '11 sent late'}</Button>}
                {t.penalties > 0 && <span className="badge-rejected">−{PENALTY * t.penalties} for {t.penalties} {t.penalties === 1 ? 'rule' : 'rules'} broken ({t.points} before)</span>}
                <Button size="sm" variant="outline" disabled={busy} onClick={() => confirm(`${t.name} broke a rule? This takes ${PENALTY} points off its rating.`) && run(() => changePenalty(t.id, 1))}>−{PENALTY} · Rule broken</Button>
                {t.penalties > 0 && <Button size="sm" variant="ghost" disabled={busy} onClick={() => confirm(`Take back one penalty of ${t.name}? It gets ${PENALTY} points back.`) && run(() => changePenalty(t.id, -1))}>Take one back</Button>}
              </span>
            </li>
          ))}
        </ol>
      </section>
      <section className="grid gap-4 sm:grid-cols-2">
        {desk.teams.map((t) => {
          const squad = desk.players.filter((p) => p.status === 'sold' && p.team_id === t.id)
          return (
            <div key={t.id} className="slab p-5">
              <h3 className="font-bold">{t.name} <span className="font-normal text-nova-text-dim">· {squad.length} players</span></h3>
              <ul className="mt-2 text-sm">{squad.map((p) => {
                const badge = p.id === t.captain ? 'C' : p.id === t.vice_captain ? 'VC' : null
                return (
                  <li key={p.id} className={cn('flex justify-between gap-3 py-0.5', t.named && !p.playing && 'opacity-50')}>
                    <span>{p.name}{p.overseas ? ' ✈' : ''}{badge && <strong className="ml-2 rounded-full bg-amber-200 px-2 text-xs text-amber-950">{badge}</strong>}</span>
                    <span className="text-nova-text-dim">{money(p.price ?? 0)} · {p.rating ?? '?'}{badge && p.rating !== null && ` → ${finalRating(p, t)}`}</span>
                  </li>
                )
              })}</ul>
              {squad.length >= ELEVEN && !canFillEleven(squad) && <p role="status" className="mt-3 rounded-md bg-amber-100 p-2 text-sm font-semibold text-amber-900">Too many overseas players to fill a playing 11: needs at least {ELEVEN - ELEVEN_OVERSEAS} Indian players.</p>}
              {closed && canFillEleven(squad) && (
                <details className="mt-4 border-t border-nova-ink/10 pt-3">
                  <summary className="cursor-pointer text-sm font-semibold">{t.named ? `Playing 11 chosen by ${t.chosen_by}. Change it` : 'Name the playing 11 for this team'}</summary>
                  <LineupForm key={`${t.captain}-${t.vice_captain}-${squad.map((p) => +p.playing).join('')}`} squad={squad} captain={t.captain} vice={t.vice_captain} busy={busy} button="Save" onSave={(lineup) => run(() => setLineup(t.id, lineup))} />
                </details>
              )}
            </div>
          )
        })}
      </section>
    </div>
  )
}
