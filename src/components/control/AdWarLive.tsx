'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { EyeOff, Maximize, Shuffle, Volume2, VolumeX } from 'lucide-react'
import { drawIdeas } from '@/actions/adWar'
import type { Idea } from '@/lib/control/adWar'
import { drawSounds, type DrawSounds } from '@/lib/drawSounds'
import { ZONES, zoneName } from '@/lib/zones'

/** How long the first slot spins, and how much longer each next one spins, in ms. */
const FIRST_STOP = 1800
const EACH_NEXT = 900
const TICK = 85
/** How long "Let the draw begin" stays, and then each number of 3, 2, 1, in ms. */
const TITLE = 1600
const COUNT = 1000

/**
 * The screen shared on MS Teams. The zones stand on the left, the ideas on the right. "Start random allotment" asks the
 * server for the draw (shuffled and saved there), counts 3, 2, 1, then each zone's slot spins through the ideas and lands, one zone after another.
 */
export function AdWarLive({ first }: { first: Idea[] }) {
  const router = useRouter()
  const [busy, start] = useTransition()
  const [error, setError] = useState('')
  const [controls, setControls] = useState(true)
  const [full, setFull] = useState(false)
  const [opening, setOpening] = useState(false)
  const [count, setCount] = useState(0)
  const [muted, setMuted] = useState(false)
  const sounds = useRef<DrawSounds | null>(null)
  /** The idea id that landed in each zone. */
  const [landed, setLanded] = useState<Record<string, string>>(() => Object.fromEntries(first.filter((i) => i.zone).map((i) => [i.zone!, i.id])))
  /** What a spinning slot shows right now. */
  const [spinning, setSpinning] = useState<Record<string, string>>({})
  const timers = useRef<number[]>([])

  const ideas = first
  const byId = (id: string) => ideas.find((i) => i.id === id)
  const done = Object.keys(landed).length === ZONES.length
  const drawing = Object.keys(spinning).length > 0 || opening
  const taken = new Map(Object.entries(landed).map(([zone, id]) => [id, zone]))

  useEffect(() => {
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    const running = timers.current
    return () => { document.removeEventListener('fullscreenchange', onFull); running.forEach((t) => { clearTimeout(t); clearInterval(t) }); sounds.current?.close(); sounds.current = null }
  }, [])

  const animate = (pairs: { id: string; zone: string }[]) => {
    const order = ZONES.filter((zone) => pairs.some((p) => p.zone === zone))
    const tick = window.setInterval(() => {
      sounds.current?.tick()
      setSpinning((now) => {
        const next: Record<string, string> = {}
        for (const zone of Object.keys(now)) next[zone] = ideas[Math.floor(Math.random() * ideas.length)].idea
        return next
      })
    }, TICK)
    timers.current.push(tick)
    setSpinning(Object.fromEntries(order.map((zone) => [zone, ideas[0].idea])))
    order.forEach((zone, i) => {
      timers.current.push(window.setTimeout(() => {
        const pair = pairs.find((p) => p.zone === zone)!
        setSpinning((now) => { const next = { ...now }; delete next[zone]; return next })
        setLanded((now) => ({ ...now, [zone]: pair.id }))
        sounds.current?.land(i)
        if (i === order.length - 1) { clearInterval(tick); sounds.current?.finish(); router.refresh() }
      }, FIRST_STOP + i * EACH_NEXT))
    })
  }

  const begin = () => {
    setError('')
    setOpening(true)
    sounds.current ??= drawSounds()
    sounds.current.mute(muted)
    sounds.current.wake()
    start(async () => {
      const outcome = await drawIdeas().catch(() => ({ error: 'The internet connection broke. Try again', result: undefined }))
      if (outcome.error || !outcome.result) { setOpening(false); setError(outcome.error ?? 'The draw could not run'); return }
      const pairs = outcome.result
      for (const n of [3, 2, 1]) {
        timers.current.push(window.setTimeout(() => { setCount(n); sounds.current?.count() }, TITLE + (3 - n) * COUNT))
      }
      timers.current.push(window.setTimeout(() => { setCount(0); setOpening(false); sounds.current?.go(); animate(pairs) }, TITLE + 3 * COUNT))
    })
  }

  return (
    <div className="auction-live fixed inset-0 z-[100] overflow-clip text-white">
      <div className="auction-live-sun" aria-hidden="true" />
      {/* eslint-disable @next/next/no-img-element -- pre-sized static art */}
      <img className="auction-live-trees" src="/campus/trees.webp" alt="" />
      <img className="auction-live-wall" src="/campus/building-wide.webp" alt="" />
      <div className="auction-live-ground hedge" aria-hidden="true" />

      <header className="relative z-10 flex items-center justify-between gap-4 px-[3vw] pt-[2.5vh]">
        <img src="/logo.webp" alt="Nova Online 26" className="h-[7vh] w-auto drop-shadow" />
        <p className="auction-live-title">Ad War · The Draw</p>
        <p className="min-w-[10vw] text-right text-[2.2vh] font-bold uppercase tracking-widest">{Object.keys(landed).length} / {ZONES.length}</p>
      </header>

      {opening ? (
        <main className="relative z-10 grid h-[75vh] place-items-center">
          {count
            ? <p key={count} role="timer" className="draw-count">{count}</p>
            : <p className="auction-open auction-live-title text-center text-[12vh]">Let the draw begin</p>}
        </main>
      ) : (
        <main className="relative z-10 mx-auto grid h-[75vh] max-w-[170vh] grid-cols-[1.4fr_1fr] gap-[4vh] px-[3vw] pt-[2vh]">
          <section aria-label="Zones" className="flex min-h-0 flex-col">
            <h2 className="draw-heading">The zones</h2>
            <ol className="mt-[1.2vh] flex min-h-0 flex-1 flex-col justify-between gap-[.8vh]">
              {ZONES.map((zone) => {
                const spin = spinning[zone]
                const idea = landed[zone] ? byId(landed[zone])?.idea : null
                return (
                  <li key={zone} className={`draw-row ${spin ? 'draw-row-live' : ''}`}>
                    <span className="draw-zone">{zoneName(zone)}</span>
                    <span aria-hidden="true" className="text-[2.4vh] font-bold text-amber-200">→</span>
                    {spin
                      ? <span className="draw-slot draw-slot-spin">{spin}</span>
                      : idea
                        ? <span key={idea} className="draw-slot draw-slot-landed">{idea}</span>
                        : <span className="draw-slot text-white/55">?</span>}
                  </li>
                )
              })}
            </ol>
          </section>

          <section aria-label="Absurd ideas" className="flex min-h-0 flex-col">
            <h2 className="draw-heading">The absurd ideas</h2>
            <ul className="mt-[1.2vh] grid min-h-0 flex-1 grid-cols-1 content-between gap-[.8vh]">
              {ideas.map((idea) => {
                const zone = taken.get(idea.id)
                return (
                  <li key={idea.id} className={`draw-card ${zone ? 'draw-card-taken' : ''}`}>
                    <span className="min-w-0 flex-1">{idea.idea}</span>
                    {zone && <span className="draw-tag">{zoneName(zone)}</span>}
                  </li>
                )
              })}
            </ul>
          </section>
        </main>
      )}

      {done && !drawing && (
        <p className="draw-done absolute bottom-[2vh] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-[3vh] py-[1.2vh] text-[2.6vh] font-bold text-[#8E1650] shadow-2xl">
          Every zone has its product. Ad War is on!
        </p>
      )}

      {done && !drawing ? null : controls ? (
        <div className="absolute bottom-[1.5vh] right-[2vw] z-30 flex max-w-[60vw] flex-col items-end gap-2">
          {error && <p role="alert" className="max-w-[40vw] rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-900">{error}</p>}
          <div className="flex flex-wrap justify-end gap-2 rounded-full bg-[#3B0A2A]/85 p-2 backdrop-blur">
            {!done && !drawing && (
              <button onClick={begin} disabled={busy} className="flex min-h-[44px] items-center gap-2 rounded-full bg-green-600 px-5 font-bold transition hover:bg-green-700 disabled:opacity-50">
                <Shuffle size={16} /> Start random allotment
              </button>
            )}
            <button onClick={() => { setMuted(!muted); sounds.current?.mute(!muted) }} aria-pressed={muted} className="flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-5 font-bold transition hover:bg-white/25">
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />} {muted ? 'Sound off' : 'Sound on'}
            </button>
            <button onClick={() => setControls(false)} className="flex min-h-[44px] items-center gap-2 rounded-full bg-white/15 px-5 font-bold transition hover:bg-white/25">
              <EyeOff size={16} /> Hide
            </button>
          </div>
        </div>
      ) : (
        <button onClick={() => setControls(true)} aria-label="Show the buttons" className="absolute bottom-2 right-2 z-30 h-6 w-6 rounded-full bg-black/10" />
      )}

      {!full && (
        <button onClick={() => document.documentElement.requestFullscreen?.()} className="absolute bottom-[1.5vh] left-3 z-20 flex items-center gap-2 rounded-full bg-black/40 px-3 py-2 text-sm font-bold">
          <Maximize size={15} /> Full screen
        </button>
      )}
    </div>
  )
}
