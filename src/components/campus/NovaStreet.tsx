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
    name: 'Speaking',
    line: 'Say it well, then hear the other side.',
    wall: '#D6115E', trim: '#A30B47',
    roof: <path d="M0 72V48H24V34H176V48H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#FFE3A3" /><rect y="136" width="152" height="24" fill="#C98A4B" />
        <path d="M0 0H26C30 40 22 84 12 112L0 118ZM152 0H126C122 40 130 84 140 112L152 118Z" fill="#E6246F" />
        <path d="M30 18H70Q74 18 74 22V38Q74 42 70 42H48L40 50V42H30Q26 42 26 38V22Q26 18 30 18Z" fill="#fff" /><path d="M34 27H66M34 34H56" stroke="#2E9C9A" strokeWidth="3" strokeLinecap="round" />
        <path d="M54 82C54 70 98 70 98 82L102 130H50Z" fill="#23305E" /><path d="M69 73H83L76 92Z" fill="#fff" />
        <path d="M56 84L42 102L58 112" stroke="#8A5A3C" {...arm} />
        <g className="street-move"><path d="M97 84L116 72L114 48" stroke="#8A5A3C" {...arm} /><path d="M114 48V36" stroke="#8A5A3C" strokeWidth="5" strokeLinecap="round" /></g>
        <Head x={76} y={50} skin="#8A5A3C"><path d="M-4 7Q0 13 5 7Z" fill="#7A1230" /></Head>
        <path d="M40 108H112L106 160H46Z" fill="#8F5B2E" /><path d="M36 104H116V112H36Z" fill="#A4673A" /><circle cx="76" cy="134" r="10" fill="#FFC414" />
        <path d="M60 104Q60 92 68 88" stroke={INK} strokeWidth="2.5" fill="none" /><circle cx="69" cy="87" r="4" fill={INK} />
      </>
    ),
  },
  {
    name: 'Creativity',
    line: 'The stranger the idea, the better.',
    wall: '#FF7A45', trim: '#D4531F',
    roof: <path d="M0 72V52H30V36H70V52H130V36H170V52H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#CDE6C5" /><path d="M0 134H152V160H0Z" fill="#9CCB8E" />
        <circle cx="28" cy="48" r="17" fill="none" stroke="#fff" strokeWidth="7" /><path d="M28 70V134M28 134L14 146M28 134L42 146" stroke="#3B0A2A" strokeWidth="4" strokeLinecap="round" /><rect x="22" y="38" width="12" height="20" rx="2" fill="#23305E" />
        <path d="M60 90C60 76 110 76 110 90L114 146H56Z" fill="#6B2C91" />
        <path d="M62 92L52 112L72 116" stroke="#A9744A" {...arm} />
        <g className="street-move">
          <path d="M106 92L126 88L126 72" stroke="#A9744A" {...arm} />
          <ellipse cx="126" cy="52" rx="13" ry="17" fill="#FFC414" /><path d="M116 44L136 60M136 44L116 60" stroke="#E09600" strokeWidth="2" />
          <path d="M126 36L118 22L126 28L130 18L132 28L140 24L130 37Z" fill="#1E7A46" /><path d="M115 48H125V55H115ZM127 48H137V55H127ZM124 50H128" fill={INK} stroke={INK} strokeWidth="1.5" />
        </g>
        <Head x={85} y={56} skin="#A9744A" long><path d="M-4 7Q0 13 5 7Z" fill="#7A1230" /></Head>
      </>
    ),
  },
  {
    name: 'Business',
    line: 'Real problems, and a plan that holds up.',
    wall: '#8CC9F0', trim: '#5796C2',
    roof: <path d="M0 72V40H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#FFF1DC" /><rect y="136" width="152" height="24" fill="#C98A4B" />
        <path d="M10 14H104V84H10Z" fill="#8F5B2E" /><path d="M14 18H100V80H14Z" fill="#fff" />
        <path d="M20 24H36V38H20ZM66 58H82V72H66Z" fill="#FFC414" /><path d="M44 24H60V38H44ZM24 56H40V70H24Z" fill="#FF8DB5" /><path d="M72 26H88V40H72Z" fill="#7DE3C3" />
        <path d="M36 31H44M60 32L72 33M80 40L75 58M66 65L40 63M32 56L29 38" stroke="#23305E" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M92 96C92 84 136 84 136 96L140 150H88Z" fill="#D6115E" />
        <path d="M134 98L144 118L128 126" stroke="#6F452D" {...arm} />
        <g className="street-move"><path d="M94 98L74 100L70 82" stroke="#6F452D" {...arm} /><path d="M70 82L68 72" stroke={INK} strokeWidth="4" strokeLinecap="round" /></g>
        <Head x={114} y={64} skin="#6F452D"><path d="M-12 -2H-1V7H-12ZM1 -2H12V7H1Z" fill="none" stroke="#FFC414" strokeWidth="2" /></Head>
        <path d="M22 122H66V128H22ZM26 116H62V122H26ZM24 128H64V136H24Z" fill="#fff" stroke="#23305E" strokeWidth="1.5" />
      </>
    ),
  },
  {
    name: 'Markets',
    line: 'Watch the numbers and trust your nerve.',
    wall: '#FFC414', trim: '#E09600',
    roof: <path d="M0 72V56L100 22L200 56V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#BFE6F2" />
        <path d="M14 14H138V70H14Z" fill="#0F1838" />
        <path d="M28 40V62M46 32V54M64 36V58M82 24V48M100 28V44M118 18V38" stroke="#fff" strokeWidth="1.6" />
        <path d="M24 46H32V58H24ZM60 42H68V54H60ZM96 32H104V40H96Z" fill="#FF5C9A" /><path d="M42 36H50V50H42ZM78 28H86V44H78ZM114 22H122V34H114Z" fill="#4FD68A" />
        <path d="M54 108C54 92 98 92 98 108L102 160H50Z" fill="#1E7A46" />
        <g className="street-move"><path d="M56 110L36 92L40 70M96 110L116 92L112 70" stroke="#B98B4A" {...arm} /></g>
        <Head x={76} y={80} skin="#B98B4A" />
        <rect y="140" width="152" height="20" fill="#8F5B2E" /><path d="M52 118H100L104 142H48Z" fill="#3B0A2A" />
        <path d="M112 140C110 128 130 128 130 138V142H112Z" fill="#E07A1F" /><path d="M110 130Q106 122 112 124M124 128Q130 120 130 128" stroke="#E07A1F" strokeWidth="3" strokeLinecap="round" fill="none" />
      </>
    ),
  },
  {
    name: 'Gaming',
    line: 'Good internet, quick hands, loud friends.',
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
    name: 'Technology',
    line: 'Build something new and make it work.',
    wall: '#1E7A46', trim: '#125230',
    roof: <path d="M0 72V48H24V34H176V48H200V72Z" />,
    room: (
      <>
        <rect width="152" height="160" fill="#2C2358" /><path d="M96 12H140V48H96Z" fill="#0F1838" /><path d="M128 18A10 10 0 1 0 134 34A12 12 0 0 1 128 18Z" fill="#FFF3C4" /><circle cx="106" cy="20" r="1.5" fill="#fff" /><circle cx="112" cy="38" r="1.5" fill="#fff" />
        <path d="M46 92C46 78 92 78 92 92L96 150H42Z" fill="#FF7A45" /><path d="M54 80Q69 94 84 80L86 88Q69 102 52 88Z" fill="#D4531F" />
        <Head x={69} y={58} skin="#B98B4A"><path d="M-12 -2H-1V7H-12ZM1 -2H12V7H1Z" fill="#7DE3C3" fillOpacity=".5" stroke="#fff" strokeWidth="2" /></Head>
        <path d="M48 96L38 118L52 126M90 96L100 118L88 126" stroke="#B98B4A" {...arm} />
        <rect y="136" width="152" height="24" fill="#8F5B2E" /><path d="M38 106H100V138H38Z" fill="#0B0F22" /><path d="M46 114H62M46 121H76M54 128H84" stroke="#4FD6D2" strokeWidth="3" strokeLinecap="round" /><path d="M68 114H88" stroke="#FF8DB5" strokeWidth="3" strokeLinecap="round" />
        <path d="M14 122H30V138H14Z" fill="#FFC414" /><path d="M14 126H8V134H14" stroke="#FFC414" strokeWidth="3" fill="none" /><path d="M18 116Q15 111 18 106M25 116Q22 111 25 106" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        <g className="street-move"><path d="M127 92V84" stroke="#fff" strokeWidth="2.5" /><circle cx="127" cy="82" r="4" fill="#FF5C9A" /><rect x="113" y="92" width="28" height="22" rx="6" fill="#fff" /><circle cx="122" cy="102" r="3" fill="#23305E" /><circle cx="132" cy="102" r="3" fill="#23305E" /><path d="M117 116H137V137H117Z" fill="#8CC9F0" /><path d="M117 121L110 128M137 121L144 114" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>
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
