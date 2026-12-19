'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { EyeOff, Gavel, Maximize, Play, SkipForward, X } from 'lucide-react'
import { markUnsold, nextPlayer, sellPlayer, startAuction } from '@/actions/auction'
import { LIVE_CHANNEL, money, type LiveMessage, type LiveState } from '@/lib/control/auction'

/**
 * The screen shared on MS Teams. It shows the player on stage, who bought them and for how much. It never asks the
 * database: the desk in the same browser sends every change over a BroadcastChannel.
 */
export function AuctionLive({ first }: { first: LiveState }) {
  const [state, setState] = useState(first)
  const [opening, setOpening] = useState(false)
  const [full, setFull] = useState(false)
  const [controls, setControls] = useState(true)
  const [selling, setSelling] = useState(false)
  const [error, setError] = useState('')
  const [busy, start] = useTransition()
  const router = useRouter()
  const liveChannel = useRef<BroadcastChannel | null>(null)

  // A new reading from the server, after this screen saved something
  useEffect(() => setState(first), [first])

  /** Saves on the server, then this screen and the desk both read the new state. */
  const run = (step: () => Promise<{ error?: string }>, done?: () => void) => {
    setError('')
    start(async () => {
      const { error: message } = await step().catch(() => ({ error: 'The internet connection broke. Try again' }))
      if (message) { setError(message); return }
      done?.()
      router.refresh()
      liveChannel.current?.postMessage({ kind: 'changed' } satisfies LiveMessage)
    })
  }
  const begin = () => {
    setOpening(true)
    setTimeout(() => run(startAuction), 1500)
    setTimeout(() => setOpening(false), 2600)
  }

  useEffect(() => {
    const channel = new BroadcastChannel(LIVE_CHANNEL)
    channel.onmessage = ({ data }: MessageEvent<LiveMessage>) => {
      if (data.kind === 'state') setState(data.state)
      if (data.kind === 'opening') { setOpening(true); setTimeout(() => setOpening(false), 2600) }
    }
    // The desk answers with what is on stage now
    channel.postMessage({ kind: 'hello' } satisfies LiveMessage)
    liveChannel.current = channel
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => { channel.close(); document.removeEventListener('fullscreenchange', onFull) }
  }, [])

  const { player } = state
  const open = player?.status === 'waiting'

  // Keys for the person running it: S sold, U unsold, N or → next, H hides the buttons
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (selling || busy || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement || e.metaKey || e.ctrlKey) return
      const key = e.key.toLowerCase()
      if (key === 'h') setControls((c) => !c)
      else if (key === 's' && open) setSelling(true)
      else if (key === 'u' && open) run(() => markUnsold(player!.id))
      else if ((key === 'n' || key === 'arrowright') && state.started) run(nextPlayer)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="auction-live fixed inset-0 z-[100] overflow-hidden text-white">
      <div className="auction-live-sun" aria-hidden="true" />
      {/* eslint-disable @next/next/no-img-element -- pre-sized static art */}
      <img className="auction-live-trees" src="/campus/trees.webp" alt="" />
      <img className="auction-live-wall" src="/campus/building-wide.webp" alt="" />
      <div className="auction-live-ground hedge" aria-hidden="true" />

      <header className="relative z-10 flex items-center justify-between gap-4 px-[3vw] pt-[2.5vh]">
        <img src="/logo.webp" alt="Nova Online 26" className="h-[7vh] w-auto drop-shadow" />
        <p className="auction-live-title">IPL Auction</p>
        <p className="min-w-[10vw] text-right text-[2.2vh] font-bold uppercase tracking-widest">{player ? `Lot ${state.lot} / ${state.total}` : ''}</p>
      </header>

      <main className="relative z-10 grid h-[72vh] place-items-center px-[4vw]">
        {opening ? (
          <p className="auction-open auction-live-title text-[14vh]">IPL Auction</p>
        ) : !player ? (
          <div className="text-center">
            <p className="auction-live-title text-[12vh]">{state.closed ? 'The bidding is closed' : state.started ? 'Next player coming up' : 'Starting soon'}</p>
            <p className="mt-4 text-[2.6vh] font-bold">NOVA ’26 · BBA DBE, IIM Bangalore</p>
          </div>
        ) : (
          <div key={`${player.name}-${state.lot}`} className="grid w-full max-w-[150vh] grid-cols-[minmax(0,38vh)_1fr] items-center gap-[5vh]">
            <div className="auction-flip">
              <div className="auction-flip-inner">
                <div className="auction-flip-back"><img src="/logo.webp" alt="" className="w-3/4" /></div>
                <div className="auction-flip-front">
                  {player.image_url
                    ? <img src={player.image_url} alt={player.name} className="h-full w-full object-cover object-top" />
                    : <span className="font-display text-[16vh] text-nova-primary/40">{player.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('')}</span>}
                  {player.overseas && <span className="absolute left-3 top-3 rounded-full bg-amber-300 px-3 py-1 text-[1.8vh] font-bold text-amber-950">✈ Overseas</span>}
                </div>
              </div>
            </div>

            <div className="auction-in min-w-0" style={{ animationDelay: '.45s' }}>
              <p className="flex flex-wrap gap-[1vh] text-[2.2vh] font-bold">
                {player.role && <span className="rounded-full bg-white/20 px-[1.6vh] py-[.6vh] backdrop-blur">{player.role}</span>}
                {player.country && <span className="rounded-full bg-white/20 px-[1.6vh] py-[.6vh] backdrop-blur">{player.country}</span>}
              </p>
              <h1 className="auction-live-name mt-[1.5vh]">{player.name}</h1>
              {player.status === 'sold' ? (
                <div className="auction-stamp auction-live-sold mt-[3vh]">
                  <p className="text-[3vh] font-bold uppercase tracking-[.3em]">Sold</p>
                  <p className="font-display text-[8vh] leading-none">{money(player.price ?? 0)}</p>
                  <p className="mt-[.8vh] text-[3.2vh] font-bold">to {player.team}</p>
                </div>
              ) : player.status === 'unsold' ? (
                <div className="auction-stamp auction-live-unsold mt-[3vh]"><p className="font-display text-[8vh] leading-none">Unsold</p></div>
              ) : (
                <div className="mt-[3vh]">
                  <p className="text-[2.4vh] font-bold uppercase tracking-widest text-white/85">Base price</p>
                  <p className="auction-live-price">{money(player.base_price)}</p>
                  <p className="auction-live-bidding mt-[1vh] text-[2.4vh] font-bold">Bidding is open</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {state.round > 1 && <p className="absolute left-1/2 top-[9vh] z-10 -translate-x-1/2 rounded-full bg-amber-300 px-4 py-1 text-[2vh] font-bold uppercase tracking-widest text-amber-950">Round {state.round}: players not sold yet</p>}

      {state.recent.length > 0 && (
        <footer className="absolute inset-x-0 bottom-[3vh] z-10 flex justify-center px-[3vw]">
          <ol className="flex max-w-full gap-[1.2vh] overflow-hidden rounded-full bg-[#3B0A2A]/80 px-[2vh] py-[1vh] text-[1.9vh] backdrop-blur" aria-label="Last sales">
            <li className="font-bold uppercase tracking-wider text-amber-300">Last sold</li>
            {state.recent.map((r) => <li key={r.name} className="whitespace-nowrap">{r.name} · {r.team} · <strong>{money(r.price)}</strong></li>)}
          </ol>
        </footer>
      )}

      {player?.image_url.includes('wikimedia.org') && <p className="absolute bottom-1 left-3 z-10 text-xs text-white/80">Photo: Wikimedia Commons</p>}

      {state.closed ? null : controls ? (
        <div className="absolute bottom-[10vh] right-[2vw] z-30 flex max-w-[60vw] flex-col items-end gap-2">
          {error && <p role="alert" className="max-w-[40vw] rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-900">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2 rounded-full bg-[#3B0A2A]/85 p-2 backdrop-blur">
            {!state.started ? (
              <LiveButton onClick={begin} busy={busy} icon={<Play size={16} />} tone="go">Start</LiveButton>
            ) : open ? (
              <>
                <LiveButton onClick={() => setSelling(true)} busy={busy} icon={<Gavel size={16} />} tone="go" hint="S">Sold</LiveButton>
                <LiveButton onClick={() => run(() => markUnsold(player!.id))} busy={busy} tone="stop" hint="U">Unsold</LiveButton>
                <LiveButton onClick={() => run(nextPlayer)} busy={busy} icon={<SkipForward size={16} />} hint="N">Skip</LiveButton>
              </>
            ) : (
              <LiveButton onClick={() => run(nextPlayer)} busy={busy} icon={<SkipForward size={16} />} tone="go" hint="N">Next player</LiveButton>
            )}
            <LiveButton onClick={() => setControls(false)} busy={false} icon={<EyeOff size={16} />} hint="H">Hide</LiveButton>
          </div>
        </div>
      ) : (
        <button onClick={() => setControls(true)} aria-label="Show the buttons" className="absolute bottom-2 right-2 z-30 h-6 w-6 rounded-full bg-black/10" />
      )}

      {selling && player && <SoldBox state={state} busy={busy} error={error} onClose={() => { setSelling(false); setError('') }}
        onSave={(teamId, lakh) => run(() => sellPlayer(player.id, teamId, lakh), () => setSelling(false))} />}

      {!full && (
        <button onClick={() => document.documentElement.requestFullscreen?.()} className="absolute right-3 top-[11vh] z-20 flex items-center gap-2 rounded-full bg-black/40 px-3 py-2 text-sm font-bold">
          <Maximize size={15} /> Full screen
        </button>
      )}
    </div>
  )
}

function LiveButton({ onClick, busy, icon, tone, hint, children }: { onClick: () => void; busy: boolean; icon?: React.ReactNode; tone?: 'go' | 'stop'; hint?: string; children: React.ReactNode }) {
  return (
    <button onClick={onClick} disabled={busy} title={hint ? `Key: ${hint}` : undefined}
      className={`flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[1rem] font-bold transition disabled:opacity-50 ${tone === 'go' ? 'bg-green-600 hover:bg-green-700' : tone === 'stop' ? 'bg-red-700 hover:bg-red-800' : 'bg-white/15 hover:bg-white/25'}`}>
      {icon}{children}
    </button>
  )
}

/** Who bought the player and for how much. Shows team names only: the money a team has left stays on the desk. */
function SoldBox({ state, busy, error, onClose, onSave }: { state: LiveState; busy: boolean; error: string; onClose: () => void; onSave: (teamId: string, lakh: number) => void }) {
  const player = state.player!
  const [teamId, setTeamId] = useState('')
  const [price, setPrice] = useState(String(+(player.base_price / 100).toFixed(2)))
  const lakh = Math.round(Number(price) * 100)
  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-[#3B0A2A]/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Sell ${player.name}`}>
      <form className="w-full max-w-md rounded-2xl bg-white p-6 text-nova-text shadow-2xl" onSubmit={(e) => { e.preventDefault(); onSave(teamId, lakh) }}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-3xl">Sold: {player.name}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-nova-bg"><X size={18} /></button>
        </div>
        <label className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
          Team
          <select className="nova-input" value={teamId} onChange={(e) => setTeamId(e.target.value)} required autoFocus>
            <option value="">Choose the team</option>
            {state.teams.map((t) => <option key={t.id} value={t.id} disabled={!!t.why}>{t.name}{t.why ? ` (${t.why})` : ''}</option>)}
          </select>
        </label>
        <label className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
          Price in crore
          <input className="nova-input" type="number" inputMode="decimal" step={0.05} min={+(player.base_price / 100).toFixed(2)} value={price} onChange={(e) => setPrice(e.target.value)} required />
          <span className="font-normal text-nova-text-dim">{lakh > 0 ? money(lakh) : ''} · base {money(player.base_price)}</span>
        </label>
        {error && <p role="alert" className="mt-4 rounded-md bg-red-100 p-3 text-sm font-semibold text-red-800">{error}</p>}
        <div className="mt-6 flex gap-3">
          <button type="submit" disabled={busy || !teamId || !lakh} className="nova-btn-primary flex-1 disabled:opacity-50">{busy ? 'Saving…' : 'Save'}</button>
          <button type="button" onClick={onClose} className="nova-btn-quiet">Cancel</button>
        </div>
      </form>
    </div>
  )
}
