'use client'

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import Link from 'next/link'
import { BuiltBy } from '@/components/ui/BuiltBy'
import { Moments } from '@/components/moments/Moments'
import { RegisterNowButton } from './RegisterNowButton'

const INK = '#2A211C'

/** A head seen from the front. Everything in the rooms is drawn on a 152 by 160 stage. */
function Head({ x, y, skin, long = false, children }: { x: number; y: number; skin: string; long?: boolean; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {long && <path d="M-18 -2C-20 -26 20 -26 18 -2C20 12 20 22 15 27H-15C-20 22 -20 12 -18 -2Z" fill={INK} />}
      <rect x="-5" y="10" width="10" height="14" fill={skin} />
      <circle r="15" fill={skin} />
      <path d="M-16 1C-19 -23 19 -23 16 1C11 -6 4 -9 -3 -9C-8 -8 -13 -5 -16 1Z" fill={INK} />
      <circle cx="-5.5" cy="2" r="1.7" fill={INK} /><circle cx="5.5" cy="2" r="1.7" fill={INK} />
      <path d="M-5 7Q0 12 5 7" stroke={INK} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      {children}
    </g>
  )
}

const arm = { strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const

const homes: { name: string; line: string; wall: string; trim: string; roof: ReactNode; room: ReactNode }[] = [
  {
    name: 'Dance',
    line: 'Push the bed aside and you have a stage.',
    wall: '#D6115E', trim: '#A30B47',
    roof: <path d="M0 72V48H24V34H176V48H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#FFE3A3" /><rect y="126" width="152" height="34" fill="#C98A4B" />
        <path d="M112 96H152V140H112Z" fill="#8F5B2E" /><path d="M108 100H152V120H108Z" fill="#F4558F" /><path d="M118 90H152V102H118Z" fill="#fff" />
        <rect x="12" y="20" width="30" height="38" fill="#2E9C9A" /><circle cx="27" cy="36" r="8" fill="#FFC414" />
        <g className="street-move">
          <path d="M70 136V146M84 136V146" stroke="#8A5A3C" strokeWidth="7" strokeLinecap="round" />
          <path d="M64 92H90L112 134C92 144 62 144 42 134Z" fill="#6B2C91" /><path d="M45 128C66 138 88 138 109 128L112 134C92 144 62 144 42 134Z" fill="#FFC414" />
          <path d="M66 74L42 60L46 36M88 74L112 60L108 36" stroke="#8A5A3C" {...arm} />
          <path d="M62 68H92L90 96H64Z" fill="#E6246F" />
          <Head x={77} y={48} skin="#8A5A3C" long />
        </g>
      </>
    ),
  },
  {
    name: 'Music',
    line: 'Sing loudly. The neighbours will forgive you.',
    wall: '#FFC414', trim: '#E09600',
    roof: <path d="M0 72V56L100 22L200 56V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#BFE6F2" /><rect y="132" width="152" height="28" fill="#E0B27C" />
        <rect x="104" y="18" width="34" height="34" fill="#fff" /><circle cx="121" cy="35" r="12" fill={INK} /><circle cx="121" cy="35" r="4" fill="#E6246F" />
        <path d="M14 112H138V144H14Z" fill="#E6246F" /><path d="M14 112H138V120H14Z" fill="#FF8DB5" />
        <path d="M52 118L46 152M100 118L106 152" stroke="#2B4C7E" strokeWidth="13" strokeLinecap="round" />
        <path d="M54 78C54 66 98 66 98 78L102 124H50Z" fill="#1E7A46" />
        <Head x={76} y={50} skin="#B98B4A"><path d="M-3 8Q0 13 4 8Z" fill="#7A1230" /></Head>
        <g className="street-move">
          <path d="M84 102L134 74" stroke="#8F5B2E" strokeWidth="6" /><path d="M128 72L140 66L143 72L132 80Z" fill="#5B3716" />
          <circle cx="84" cy="102" r="14" fill="#E07A1F" /><circle cx="64" cy="112" r="18" fill="#E07A1F" /><circle cx="74" cy="107" r="6" fill="#5B3716" />
        </g>
        <path d="M56 80L42 100L66 108M98 80L118 96L116 86" stroke="#B98B4A" {...arm} />
      </>
    ),
  },
  {
    name: 'Quizzes',
    line: 'Find out which friend knows the strangest things.',
    wall: '#2E9C9A', trim: '#1F7472',
    roof: <path d="M0 72V44H60V30H140V44H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#FFD3E2" />
        <path d="M8 40H62V45H8Z" fill="#8F5B2E" />
        <path d="M12 18H19V40H12ZM28 14H36V40H28Z" fill="#1E7A46" /><path d="M20 22H27V40H20ZM46 20H54V40H46Z" fill="#FFC414" /><path d="M37 18H45V40H37Z" fill="#6B2C91" />
        <g className="street-move"><path d="M98 92L120 74L118 42" stroke="#6F452D" {...arm} /><circle cx="118" cy="38" r="7" fill="#6F452D" /></g>
        <path d="M52 90C52 74 100 74 100 90L104 134H48Z" fill="#FF7A45" />
        <Head x={76} y={58} skin="#6F452D" long><path d="M-12 -2H-1V7H-12ZM1 -2H12V7H1Z" fill="none" stroke="#fff" strokeWidth="2" /></Head>
        <rect y="130" width="152" height="30" fill="#A4673A" /><rect y="130" width="152" height="6" fill="#C98A4B" />
        <path d="M46 96H102L106 130H42Z" fill="#3B0A2A" /><circle cx="74" cy="114" r="5" fill="#FFC414" />
      </>
    ),
  },
  {
    name: 'Gaming',
    line: 'One squad, four cities, one last round.',
    wall: '#6B2C91', trim: '#4D1C6B',
    roof: <path d="M0 72V40H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#23305E" />
        <path d="M100 14H140V50H100Z" fill="#0F1838" /><circle cx="126" cy="26" r="6" fill="#FFF3C4" />
        <path d="M10 30H50" stroke="#FF5C9A" strokeWidth="4" strokeLinecap="round" /><path d="M10 40H38" stroke="#4FD6D2" strokeWidth="4" strokeLinecap="round" />
        <path d="M42 62C42 40 110 40 110 62V160H42Z" fill="#D6115E" /><path d="M50 66C50 50 102 50 102 66V160H50Z" fill="#8E0B40" />
        <path d="M46 112C46 92 106 92 106 112L110 160H42Z" fill="#FFC414" />
        <Head x={76} y={74} skin="#C68B5E">
          <path d="M-18 2C-20 -27 20 -27 18 2" stroke="#fff" strokeWidth="4" fill="none" /><rect x="-22" y="-5" width="8" height="15" rx="4" fill="#4FD6D2" /><rect x="14" y="-5" width="8" height="15" rx="4" fill="#4FD6D2" />
        </Head>
        <path d="M50 116L40 138L60 134M102 116L112 138L92 134" stroke="#C68B5E" {...arm} />
        <g className="street-move"><rect x="54" y="120" width="44" height="25" rx="4" fill="#0B0F22" /><rect x="58" y="123" width="36" height="19" fill="#4FD6D2" /><path d="M58 142L70 130L78 137L86 128L94 142Z" fill="#1E7A46" /></g>
      </>
    ),
  },
  {
    name: 'Photography',
    line: 'Show everyone the view from your window.',
    wall: '#FF7A45', trim: '#D4531F',
    roof: <path d="M0 72V50C40 50 50 22 100 22C150 22 160 50 200 50V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#FF9A8B" /><circle cx="112" cy="60" r="24" fill="#FFF3C4" />
        <path d="M0 96V76H18V88H34V66H52V92H92V82H112V94H130V78H152V126H0Z" fill="#B6476F" />
        <path d="M6 22Q12 14 18 22Q24 14 30 22M30 34Q35 28 40 34Q45 28 50 34" stroke="#3B0A2A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M50 106C50 88 102 88 102 106L106 160H46Z" fill="#fff" /><path d="M47 128H105L106 142H46Z" fill="#2E9C9A" />
        <Head x={76} y={70} skin="#A9744A" long />
        <path d="M54 108L42 92L60 76M98 108L110 92L94 76" stroke="#A9744A" {...arm} />
        <g className="street-move"><path d="M66 56H84L87 62H63Z" fill="#3B0A2A" /><rect x="54" y="60" width="46" height="26" rx="4" fill={INK} /><circle cx="77" cy="73" r="10" fill="#fff" /><circle cx="77" cy="73" r="7" fill="#23305E" /><circle cx="80" cy="70" r="2" fill="#fff" /></g>
        <path d="M0 136H152V142H0Z" fill="#FFF1DC" /><path d="M12 142V160M36 142V160M60 142V160M84 142V160M108 142V160M132 142V160" stroke="#FFF1DC" strokeWidth="4" />
      </>
    ),
  },
  {
    name: 'Startup pitches',
    line: 'Blazer on top, pyjamas below. Nobody will know.',
    wall: '#EBD9B8', trim: '#C4AC80',
    roof: <path d="M0 72V52H30V36H70V52H130V36H170V52H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#CDEBD2" /><rect y="134" width="152" height="26" fill="#B98B4A" />
        <path d="M70 18H144V82H70Z" fill="#8F5B2E" /><path d="M74 22H140V78H74Z" fill="#fff" />
        <path d="M82 70L98 58L110 62L130 34" stroke="#D6115E" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d="M120 34L132 31L134 43" stroke="#D6115E" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M38 102H70L68 146H56L54 114L52 146H40Z" fill="#8CC9F0" /><path d="M42 112H50M58 120H66M42 128H50M58 136H66" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        <path d="M36 148H52V153H36ZM56 148H72V153H56Z" fill="#FF8DB5" />
        <path d="M34 66C34 56 74 56 74 66L72 108H36Z" fill="#3B0A2A" /><path d="M46 59H62L54 82Z" fill="#fff" /><path d="M52 62H56L58 76L54 81L50 76Z" fill="#E6246F" />
        <path d="M37 68L28 88L38 102" stroke="#3B0A2A" {...arm} />
        <g className="street-move"><path d="M71 68L86 80L96 66" stroke="#3B0A2A" {...arm} /><circle cx="97" cy="64" r="5" fill="#8A5A3C" /></g>
        <Head x={54} y={38} skin="#8A5A3C" />
      </>
    ),
  },
]

const bulbs = [[12, 70], [37, 78.5], [62, 84], [87, 86.5], [113, 86.5], [138, 84], [163, 78.5], [188, 70]]
const glow = ['#FFE600', '#FF8DB5', '#fff', '#7DE3C3']

function Home({ home, at }: { home: (typeof homes)[number]; at: number }) {
  return (
    <svg viewBox="0 0 200 300" aria-hidden="true">
      <g fill={home.trim}>{home.roof}</g>
      <rect y="60" width="200" height="240" fill={home.wall} /><rect y="284" width="200" height="16" fill={home.trim} />
      <path d="M8 102H24V262H8ZM176 102H192V262H176Z" fill={home.trim} /><path d="M11 114H21M11 126H21M11 138H21M11 150H21M11 162H21M11 174H21M11 186H21M11 198H21M11 210H21M11 222H21M11 234H21M11 246H21M179 114H189M179 126H189M179 138H189M179 150H189M179 162H189M179 174H189M179 186H189M179 198H189M179 210H189M179 222H189M179 234H189M179 246H189" stroke={home.wall} strokeWidth="3" />
      <svg x="24" y="102" width="152" height="160" viewBox="0 0 152 160">{home.room}<rect className="street-dark" width="152" height="160" fill="#1D0A2B" /></svg>
      <rect x="24" y="102" width="152" height="160" fill="none" stroke="#FFF8EA" strokeWidth="6" /><path d="M14 260H186V270H14Z" fill="#FFF8EA" />
      <path d="M0 64Q100 110 200 64" stroke="#3B0A2A" strokeWidth="2.4" fill="none" />
      <g className="street-bulbs">{bulbs.map(([x, y], i) => <circle key={x} cx={x} cy={y + 5} r="5" fill={glow[(i + at) % 4]} stroke="#3B0A2A" strokeWidth="1.2" />)}</g>
    </svg>
  )
}

/** What Nova Online is: one street of students' homes, every room a stage, all on the same string of lights. */
export function NovaStreet({ signedIn }: { signedIn: boolean }) {
  const street = useRef<HTMLUListElement>(null)
  const [dark, setDark] = useState(false)

  // The rooms light up one after another, once, when the street first comes into view.
  useEffect(() => {
    const el = street.current
    if (!el || !('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    if (el.getBoundingClientRect().top < window.innerHeight) return
    setDark(true)
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      setDark(false)
      watch.disconnect()
    }, { threshold: 0.2 })
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  return (
    <>
    <section className="street" aria-labelledby="what-is-nova">
      <div className="street-top">
        <h2 id="what-is-nova">What is Nova Online?</h2>
        <p>It is the yearly online fest of the BBA DBE students at IIM Bangalore. We study online, from homes in more than 400 cities. So once a year the fest comes home too, and every room becomes a part of it.</p>
      </div>

      <ul ref={street} className="street-row" data-dark={dark}>
        {homes.map((home, i) => (
          <li key={home.name} style={{ '--i': i } as CSSProperties}>
            <Home home={home} at={i * 8} />
            <h3>{home.name}</h3>
            <p>{home.line}</p>
          </li>
        ))}
      </ul>
    </section>

    <Moments className="moments-wide" lead="From our last days together on campus, at Nova Unplugged. This time, the memories are made from your room." />

    <section className="street street-last">
      <div className="street-end">
        <div>
          <h2>It began in 2024</h2>
          <p>The first Nova had 14 events and students from eight zones of the country, all meeting on a screen. People sang, danced, played, pitched ideas and made friends, all without leaving home.</p>
          <p>For Nova Unplugged, we travel to the campus. For Nova Online, the campus travels to you.</p>
          <Link href="/about">More about Nova</Link>
        </div>
        <div className="street-join">
          <h2>{signedIn ? 'You are in' : 'Your window is next'}</h2>
          <p>{signedIn ? 'Pick your events from your page.' : 'Register with your IIMB email and join from wherever you are.'}</p>
          <RegisterNowButton signedIn={signedIn} />
        </div>
      </div>
      <BuiltBy photo className="street-built" />
    </section>
    </>
  )
}
