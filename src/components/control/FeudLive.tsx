'use client'

import { useEffect, useRef, useState } from 'react'
import { Maximize, Volume2, VolumeX } from 'lucide-react'
import { drawSounds, type DrawSounds } from '@/lib/drawSounds'
import { followShow, readShow, START, type Question, type Show } from '@/lib/feud'

/** The board shared on MS Teams. It has no answers on it until the host turns them over on the desk. */
export function FeudLive({ questions }: { questions: Question[] }) {
  const [show, setShow] = useState<Show>(START)
  const [left, setLeft] = useState<number | null>(null)
  const [cross, setCross] = useState(0)
  const [sound, setSound] = useState(false)
  const [full, setFull] = useState(false)
  const sounds = useRef<DrawSounds | null>(null)
  const before = useRef<Show>(START)
  const at = Math.min(show.at, questions.length)
  const question = questions[at]

  useEffect(() => {
    before.current = readShow()
    setShow(before.current)
    const stop = followShow((now) => {
      const was = before.current
      before.current = now
      setShow(now)
      if (now.at !== was.at) { setCross(0); sounds.current?.go(); return }
      if (now.open.length > was.open.length) sounds.current?.land(now.open.length - 1)
      if (now.wrong > was.wrong) { setCross(now.wrong); sounds.current?.wrong() }
    })
    const onFull = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', onFull)
    return () => { stop(); document.removeEventListener('fullscreenchange', onFull); sounds.current?.close(); sounds.current = null }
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

  const toggleSound = () => {
    sounds.current ??= drawSounds()
    sounds.current.wake()
    sounds.current.mute(sound)
    if (!sound) sounds.current.land(0)
    setSound(!sound)
  }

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
        <main key={at} className="relative z-10 mx-auto flex h-[78vh] max-w-[165vh] flex-col gap-[2.4vh] px-[3vw] pt-[2.5vh]">
          <section className="feud-solution auction-in">
            <h1 className="feud-label">The solution</h1>
            <p className={question.solution.length > 150 ? 'text-[3.3vh]' : 'text-[4vh]'}>{question.solution}</p>
          </section>
          <div className="flex items-center justify-between gap-4">
            <h2 className="draw-heading">What was the problem?</h2>
            {left !== null && <p role="timer" className={`feud-timer ${left <= 10 ? 'feud-timer-low' : ''}`}>{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Time up'}</p>}
          </div>
          <ol className="feud-board">
            {question.problems.map((problem, i) => (
              <li key={i} className={`feud-tile ${show.open.includes(i) ? 'feud-tile-open' : ''}`}>
                {show.open.includes(i) ? <><span className="feud-small">{i + 1}</span><span>{problem}</span></> : <span className="feud-number">{i + 1}</span>}
              </li>
            ))}
          </ol>
        </main>
      ) : (
        <main key={at} className="auction-in relative z-10 flex h-[62vh] flex-col items-center justify-center gap-[3vh] px-[4vw] text-center">
          <p className="auction-live-title !text-[15vh]">{at < 0 ? 'Reverse Feud' : 'Thank you!'}</p>
          <p className="text-[4vh] font-bold [text-shadow:0_2px_10px_#8E1650]">{at < 0 ? 'Here is the odd solution. What was the problem?' : 'Enjoy Nova Online ’26'}</p>
          {at < 0 && <p className="rounded-full bg-[#3B0A2A] px-[4vh] py-[1.4vh] text-[2.8vh] font-bold">Type your guesses in the chat</p>}
        </main>
      )}

      {cross > 0 && <div key={cross} role="status" aria-label="Not on the board" className="feud-cross">✕</div>}

      <div className="absolute bottom-[1.5vh] left-3 z-30 flex gap-2">
        {!full && <button onClick={() => document.documentElement.requestFullscreen?.()} className="flex min-h-[40px] items-center gap-2 rounded-full bg-[#3B0A2A] px-4 text-sm font-bold"><Maximize size={15} /> Full screen</button>}
        {(!full || !sound) && <button onClick={toggleSound} aria-pressed={sound} className="flex min-h-[40px] items-center gap-2 rounded-full bg-[#3B0A2A] px-4 text-sm font-bold">{sound ? <Volume2 size={15} /> : <VolumeX size={15} />} {sound ? 'Sound is on' : 'Turn sound on'}</button>}
      </div>
    </div>
  )
}
