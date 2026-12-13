'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import './moments.css'

/** Photos live in /public/moments in two widths each. */
const photos = {
  lawn: { w: 1600, h: 800, small: 800, says: 'One lawn, one photo, and nobody wanted to go to sleep.', alt: 'A big group of students in kurtas and lehengas, smiling and waving on the campus lawn at night' },
  cat: { w: 900, h: 1124, small: 480, says: 'The real campus cat. Came to everything, registered for nothing.', alt: 'A tabby cat resting in the sun among big green leaves' },
  session: { w: 1600, h: 900, small: 800, says: 'The session ended. Nobody left.', alt: 'Students and faculty packed together in front of the auditorium stage after a faculty session' },
  core: { w: 1600, h: 1066, small: 800, says: 'The core team, showing their best side.', alt: 'Seven members of the core team on stage, facing away to show the IIM Bangalore Nova Core jackets' },
  cafe: { w: 960, h: 1200, small: 480, says: 'Mitti Café, where every plan was made.', alt: 'Students outside Mitti Café in the evening, under fairy lights and flower garlands' },
  courtyard: { w: 1600, h: 1066, small: 800, says: 'Tea break. Finally putting faces to names.', alt: 'A courtyard with stone walls and tall trees, full of students talking over tea and snacks' },
  auditorium: { w: 1600, h: 800, small: 800, says: 'Front row, full. Yes, really.', alt: 'Students and faculty seated across the rows of the auditorium, looking at the camera' },
}
export type Moment = keyof typeof photos
const everything = Object.keys(photos) as Moment[]

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Photos from earlier Nova days, pegged on a string of lights. Swipe, scroll or use the arrows; tap one to see it big. */
export function Moments({ title = 'Glimpses from Nova', lead, show = everything, className = '' }: { title?: string; lead?: string; show?: Moment[]; className?: string }) {
  const rail = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const [ends, setEnds] = useState({ start: true, end: false })
  const [big, setBig] = useState<number | null>(null)

  useEffect(() => {
    const el = rail.current
    if (!el) return
    const look = () => setEnds((was) => {
      const now = { start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 }
      return now.start === was.start && now.end === was.end ? was : now
    })
    look()
    el.addEventListener('scroll', look, { passive: true })
    const size = new ResizeObserver(look)
    size.observe(el)
    return () => { el.removeEventListener('scroll', look); size.disconnect() }
  }, [])

  const step = (way: 1 | -1) => {
    const el = rail.current
    if (!el) return
    const prints = Array.from(el.querySelectorAll('li'))
    const stops = prints.map((li) => li.offsetLeft - prints[0].offsetLeft)
    const to = way > 0 ? stops.find((x) => x > el.scrollLeft + 8) : stops.reverse().find((x) => x < el.scrollLeft - 8)
    el.scrollTo({ left: to ?? (way > 0 ? el.scrollWidth : 0), behavior: calm() ? 'auto' : 'smooth' })
  }

  const open = (i: number) => { setBig(i); dialog.current?.showModal() }
  const turn = (way: 1 | -1) => setBig((i) => (i === null ? i : (i + way + show.length) % show.length))
  const photo = big === null ? null : photos[show[big]]

  return (
    <section className={`moments ${className}`} aria-label={title}>
      <div className="moments-head">
        <div>
          <h2>{title}</h2>
          {lead && <p>{lead}</p>}
        </div>
        <div className="moments-arrows">
          <button type="button" onClick={() => step(-1)} disabled={ends.start} aria-label="Earlier photos"><ChevronLeft size={24} aria-hidden="true" /></button>
          <button type="button" onClick={() => step(1)} disabled={ends.end} aria-label="More photos"><ChevronRight size={24} aria-hidden="true" /></button>
        </div>
      </div>

      <div className="moments-rail" ref={rail}>
        <ul>
          {show.map((id, i) => {
            const { w, h, small, says, alt } = photos[id]
            return (
              <li key={id} style={{ '--shape': w / h } as React.CSSProperties}>
                <button type="button" onClick={() => open(i)} aria-label={`See it bigger: ${alt}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
                  <img src={`/moments/${id}-${small}.webp`} srcSet={`/moments/${id}-${small}.webp ${small}w, /moments/${id}-${w}.webp ${w}w`} sizes={w > h ? '(max-width: 640px) 84vw, 820px' : '(max-width: 640px) 70vw, 340px'} width={w} height={h} alt="" loading="lazy" decoding="async" />
                  <span>{says}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <dialog
        ref={dialog} className="moments-big" aria-label="Photo"
        onClose={() => setBig(null)}
        onClick={(e) => { if (e.target === e.currentTarget) dialog.current?.close() }}
        onKeyDown={(e) => { if (e.key === 'ArrowRight') turn(1); if (e.key === 'ArrowLeft') turn(-1) }}
      >
        {photo && big !== null && (
          <div>
            <div className="moments-view" key={show[big]} tabIndex={0}>
              {/* eslint-disable-next-line @next/next/no-img-element -- already sized */}
              <img src={`/moments/${show[big]}-${photo.w}.webp`} width={photo.w} height={photo.h} alt={photo.alt} />
            </div>
            <div className="moments-bar">
              <p aria-live="polite">{photo.says}</p>
              <button type="button" onClick={() => turn(-1)} aria-label="Previous photo"><ChevronLeft size={24} aria-hidden="true" /></button>
              <button type="button" onClick={() => turn(1)} aria-label="Next photo"><ChevronRight size={24} aria-hidden="true" /></button>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Close"><X size={22} aria-hidden="true" /></button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
