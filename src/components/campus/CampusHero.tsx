'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarDays, CircleUser, CloudRain, Info, Moon, Sun, Trophy } from 'lucide-react'
import { isLite } from '@/lib/lite'
import { RegisterNowButton } from './RegisterNowButton'
import { AutoRickshaw, CampusCat, CampusDog } from './SceneArt'
import { Weather } from './Weather'

export type TimeOfDay = 'day' | 'rain' | 'night'

const moods = [
  { id: 'day', label: 'Morning', Icon: Sun },
  { id: 'rain', label: 'Monsoon', Icon: CloudRain },
  { id: 'night', label: 'Night', Icon: Moon },
] as const

const words = ['NOVA', "ONLINE'26"]

function bengaluruMood(): TimeOfDay {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hour12: false }).format(new Date())
  )
  return hour >= 6 && hour < 18 ? 'day' : 'night'
}

const GLIDE_EVERY = 100 // ms between new targets; campus.css eases the layers in between
const WALK_IN = 650 // ms, matches the zoom in campus.css

/** Leans a few whole layers towards the pointer. JS only sets targets, the compositor does the gliding. */
function useDepth(scene: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const el = scene.current
    if (!el || isLite() || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    const layers = Array.from(el.querySelectorAll<HTMLElement>('[data-depth]')).map((node) => ({ node, depth: Number(node.dataset.depth) }))
    let timer = 0
    let x = 0

    const aim = () => {
      timer = 0
      if (isLite()) return
      for (const { node, depth } of layers) node.style.transform = `translate3d(${(x * depth).toFixed(1)}px,0,0)`
    }
    const onMove = (e: PointerEvent) => {
      x = e.clientX / window.innerWidth - 0.5
      if (!timer) timer = window.setTimeout(aim, GLIDE_EVERY)
    }
    el.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      el.removeEventListener('pointermove', onMove)
      clearTimeout(timer)
    }
  }, [scene])
}

/** Fest banners hung in the open bays. `x` is the centre of the bay, as a share of the building's width. */
const banners = (signedIn: boolean) => [
  { x: 22.5, label: 'About', href: '/about', Icon: Info },
  { x: 37.5, label: 'Timeline', href: '/timeline', Icon: CalendarDays },
  { x: 62.5, label: 'Events', href: signedIn ? '/dashboard/events' : '/events', Icon: Trophy },
  { x: 77.5, ...(signedIn ? { label: 'My page', href: '/dashboard' } : { label: 'Login', href: '/login' }), Icon: CircleUser },
]

export function CampusHero({ signedIn }: { signedIn: boolean }) {
  const [mood, setMood] = useState<TimeOfDay>('day')
  const [awake, setAwake] = useState<'dog' | 'cat' | null>(null)
  const [entering, setEntering] = useState(false)
  const scene = useRef<HTMLElement>(null)
  const router = useRouter()

  useDepth(scene)
  useEffect(() => setMood(bengaluruMood()), [])

  useEffect(() => {
    if (!awake) return
    const id = setTimeout(() => setAwake(null), 4000)
    return () => clearTimeout(id)
  }, [awake])

  const inside = signedIn ? '/dashboard' : '/login'

  /** Walks the camera through the main door, then changes page. */
  const walkIn = useCallback(
    (e: MouseEvent) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
      if (isLite() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      e.preventDefault()
      setEntering(true)
      setTimeout(() => router.push(inside), WALK_IN)
    },
    [router, inside]
  )
  useEffect(() => router.prefetch(inside), [router, inside])

  let letter = 0

  /* eslint-disable @next/next/no-img-element -- pre-sized static art, nothing for the optimiser to do */
  return (
    <section ref={scene} className="campus-hero" data-mood={mood} data-entering={entering} aria-label="Nova Online 2026">
      <div className="campus-stage">
        <div className="campus-sky" data-sky="day" />
        <div className="campus-sky" data-sky="rain" />
        <div className="campus-sky" data-sky="night" />
        <div className="campus-orb" />
        <div className="campus-cloud campus-cloud-a" />
        <div className="campus-cloud campus-cloud-b" />
        <div className="campus-trees" data-depth="-18"><img src="/campus/trees.webp" alt="" decoding="async" /></div>

        <div className="campus-building">
          <img src="/campus/building.webp" width={4000} height={520} alt="The long granite colonnade of IIM Bangalore, dressed in marigolds for the fest, with the red IIMB sunburst over the main entrance" fetchPriority="high" />
          <img src="/campus/building-lights.webp" className="campus-lights" width={2000} height={260} alt="" decoding="async" />
          <nav aria-label="Campus">
            {banners(signedIn).map(({ x, label, href, Icon }) => (
              <Link key={label} href={href} className="campus-banner" style={{ left: `${x}%` }}>
                <span>
                  <Icon aria-hidden="true" />
                  {label}
                </span>
              </Link>
            ))}
            <Link href={inside} onClick={walkIn} className="campus-portal">
              <i aria-hidden="true" />
              <span>{signedIn ? 'Go inside' : 'Log in inside'}</span>
            </Link>
          </nav>
        </div>
        <div className="campus-ground" aria-hidden="true"><i className="campus-walk" /></div>
        <Weather mode={mood} />
      </div>

      <div className="campus-title">
        <h1>
          <span className="sr-only">Nova Online 2026, the IIM Bangalore BBA DBE fest</span>
          {words.map((word) => (
            <span key={word} className="campus-word" aria-hidden="true">
              {word.split('').map((ch, i) => (
                <span key={i} className="campus-drop" style={{ '--i': letter++ } as CSSProperties}>
                  <span className="title-letter">{ch}</span>
                </span>
              ))}
            </span>
          ))}
        </h1>
        <p>The BBA DBE fest of IIM Bangalore, online from 26 to 29 December. No CLA, no term exam, and nobody asks for your p-value.</p>
        <RegisterNowButton signedIn={signedIn} onClick={walkIn} />
      </div>

      <button type="button" className="campus-dog" data-awake={awake === 'dog'} onClick={() => setAwake('dog')} aria-label="Pet the campus dog">
        <CampusDog />
      </button>
      <button type="button" className="campus-cat" data-awake={awake === 'cat'} onClick={() => setAwake('cat')} aria-label="Pet the campus cat">
        <CampusCat />
      </button>
      <p className="campus-meow" data-on={awake === 'cat'} role="status">{awake === 'cat' ? 'Wrong CAT. This one only takes naps.' : ''}</p>
      <div className="campus-auto" aria-hidden="true">
        <i className="campus-beam" />
        <div className="campus-auto-body"><AutoRickshaw /></div>
        <i className="campus-wheel" />
        <i className="campus-wheel" />
      </div>

      <div className="campus-branch campus-branch-l" data-depth="26"><img src="/campus/branch.webp" alt="" /></div>
      <div className="campus-branch campus-branch-r" data-depth="26"><img src="/campus/branch.webp" alt="" /></div>

      <div className="campus-moods" role="group" aria-label="Campus weather">
        {moods.map(({ id, label, Icon }, i) => (
          <button key={id} type="button" aria-pressed={mood === id} aria-label={label} title={label} onClick={() => setMood(mood === id ? moods[(i + 1) % moods.length].id : id)}>
            <Icon size={18} aria-hidden="true" />
          </button>
        ))}
      </div>
      <div className="campus-fade" aria-hidden="true" />
    </section>
  )
}
