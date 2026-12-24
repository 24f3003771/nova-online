'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, Maximize, Minimize, Timer, Volume2, VolumeX, X } from 'lucide-react'
import { drawSounds, type DrawSounds } from '@/lib/drawSounds'
import { keepShow, readShow, START, type Question, type Show } from '@/lib/feud'

const MINUTES = 2

/**
 * The board shared on MS Teams. The presenter runs the whole game on it: a press on a tile turns it over, and the buttons are at the bottom.
 * Keys work too: a number for its tile, X for a wrong guess, and the arrows for the questions.
 */
export function FeudLive({ questions }: { questions: Question[] }) {
  const [show, setShow] = useState<Show>(START)
  const [left, setLeft] = useState<number | null>(null)
  const [cross, setCross] = useState(0)
  const [muted, setMuted] = useState(false)
  const [full, setFull] = useState(false)
  const sounds = useRef<DrawSounds | null>(null)
  const at = Math.min(show.at, questions.length)
  const question = questions[at]

  useEffect(() => {
    setShow(readShow())
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => { document.removeEventListener('fullscreenchange', onFull); sounds.current?.close(); sounds.current = null }
  }, [])

  useEffect(() => {
    if (!cross) return
    const t = setTimeout(() => setCross(0), 1300)
    return () => clearTimeout(t)
  }, [cross])

  useEffect(() => {
    if (!show.ends) { setLeft(null); return }
    let last = -1
    const step = () => {
      const now = Math.max(0, Math.ceil((show.ends! - Date.now()) / 1000))
      if (now === last) return
      if (last > 0 && now === 0) sounds.current?.finish()
      else if (last > 0 && now <= 5) sounds.current?.count()
      last = now
      setLeft(now)
    }
    step()
    const t = setInterval(step, 200)
    return () => clearInterval(t)
  }, [show.ends])

  /** Browsers allow sound only after a press, and every press comes through here first. */
  const play = () => {
    if (!sounds.current) { sounds.current = drawSounds(); sounds.current.mute(muted) }
    sounds.current.wake()
    return sounds.current
  }
  const change = (next: Partial<Show>) => { const now = { ...show, at, ...next }; setShow(now); keepShow(now) }
  const goTo = (next: number) => { if (next < -1 || next > questions.length) return; play().go(); setCross(0); change({ at: next, open: [], ends: null }) }
  const flip = (i: number) => {
    if (!question?.problems[i]) return
    if (show.open.includes(i)) { change({ open: show.open.filter((n) => n !== i) }); return }
    play().land(show.open.length)
    change({ open: [...show.open, i] })
  }
  const wrong = () => { if (!question) return; play().wrong(); setCross((n) => n + 1) }
  const showAll = () => { if (!question) return; play().land(question.problems.length - 1); change({ open: question.problems.map((_, i) => i), ends: null }) }
  const time = () => { play(); change({ ends: show.ends ? null : Date.now() + MINUTES * 60_000 }) }
  const mute = () => { play().mute(!muted); setMuted(!muted) }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (/^[1-9]$/.test(e.key)) flip(Number(e.key) - 1)
      else if (e.key.toLowerCase() === 'x') wrong()
      else if (e.key === 'ArrowRight') goTo(at + 1)
      else if (e.key === 'ArrowLeft') goTo(at - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className="auction-live fixed inset-0 z-[100] overflow-clip text-white">
      {/* eslint-disable @next/next/no-img-element -- pre-sized static art */}
      <img className="auction-live-trees" src="/campus/trees.webp" alt="" />
      <img className="auction-live-wall" src="/campus/building-wide.webp" alt="" />
      <div className="auction-live-ground hedge" aria-hidden="true" />

      <header className="relative z-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 px-[3vw] pt-[2.5vh]">
        <img src="/logo.webp" alt="Nova Online 26" className="h-[7vh] w-auto drop-shadow" />
        <p className="auction-live-title">{question ? 'Reverse Feud' : ''}</p>
        <p className="text-right text-[2.6vh] font-bold">{question ? `${at + 1} / ${questions.length}` : ''}</p>
      </header>

      {question ? (
        <main key={at} className="relative z-10 mx-auto flex max-w-[165vh] flex-col gap-[2.4vh] px-[3vw] pt-[2.5vh]">
          <section className="feud-solution auction-in">
            <h1 className="feud-label">The solution</h1>
            <p className={question.solution.length > 150 ? 'text-[3.3vh]' : 'text-[4vh]'}>{question.solution}</p>
          </section>
          <div className="flex min-h-[6vh] items-center justify-between gap-4">
            <h2 className="draw-heading">What was the problem?</h2>
            {left !== null && <p role="timer" className={`feud-timer ${left <= 10 ? 'feud-timer-low' : ''}`}>{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time up'}</p>}
          </div>
          <ol className="feud-board">
            {question.problems.map((problem, i) => {
              const open = show.open.includes(i)
              return (
                <li key={i}>
                  <button type="button" aria-pressed={open} aria-label={open ? undefined : `Show answer ${i + 1}`} onClick={() => flip(i)} className={`feud-tile ${open ? 'feud-tile-open' : ''}`}>
                    {open ? <><span className="feud-small">{i + 1}</span><span>{problem}</span></> : <span className="feud-number">{i + 1}</span>}
                  </button>
                </li>
              )
            })}
          </ol>
        </main>
      ) : (
        <main key={at} className="auction-in relative z-10 flex h-[62vh] flex-col items-center justify-center gap-[3vh] px-[4vw] text-center">
          <p className="auction-live-title !text-[15vh]">{at < 0 ? 'Reverse Feud' : 'Thank you!'}</p>
          <p className="text-[4vh] font-bold [text-shadow:0_2px_10px_#8E1650]">{at < 0 ? 'Here is the odd solution. What was the problem?' : 'Enjoy Nova Online ’26'}</p>
          {at < 0 && <button onClick={() => goTo(0)} className="rounded-full bg-[#3B0A2A] px-[6vh] py-[1.8vh] text-[3.4vh] font-bold hover:bg-[#B50C4E]">Start the game</button>}
        </main>
      )}

      {cross > 0 && <div key={cross} role="status" aria-label="Not on the board" className="feud-cross">✕</div>}

      <nav aria-label="Game" className="feud-bar">
        <button onClick={() => goTo(at - 1)} disabled={at < 0}><ChevronLeft aria-hidden="true" /> Back</button>
        {question && <>
          <button onClick={wrong} className="feud-bar-wrong"><X aria-hidden="true" /> Not on the board</button>
          <button onClick={time}><Timer aria-hidden="true" /> {show.ends ? 'Stop timer' : `${MINUTES} minutes`}</button>
          <button onClick={showAll} disabled={show.open.length === question.problems.length}><Eye aria-hidden="true" /> Show all</button>
        </>}
        <button onClick={() => goTo(at + 1)} disabled={at >= questions.length} className="feud-bar-next">Next <ChevronRight aria-hidden="true" /></button>
        <button onClick={mute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}</button>
        <button onClick={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} aria-label={full ? 'Leave full screen' : 'Full screen'}>{full ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}</button>
      </nav>
    </div>
  )
}
