import type { CSSProperties } from 'react'
import type { TimeOfDay } from './CampusHero'

/* Every particle is one small element moved by a CSS transform, so the browser's
   compositor animates the weather without running any JavaScript per frame. */

const PETALS = Array.from({ length: 10 }, (_, i) => ({
  left: `${(i * 37 + 5) % 100}%`,
  '--size': `${8 + ((i * 3) % 6)}px`,
  '--sway': `${30 + ((i * 17) % 50)}px`,
  animationDuration: `${11 + ((i * 5) % 8)}s`,
  animationDelay: `${-((i * 2.3) % 17)}s`,
})) as CSSProperties[]

const FIREFLIES = Array.from({ length: 12 }, (_, i) => ({
  left: `${(i * 29 + 7) % 96}%`,
  top: `${48 + ((i * 13) % 38)}%`,
  animationDuration: `${4 + ((i * 3) % 4)}s`,
  animationDelay: `${-((i * 1.3) % 6)}s`,
})) as CSSProperties[]

export function Weather({ mode }: { mode: TimeOfDay }) {
  return (
    <div className="campus-weather" aria-hidden="true">
      {mode === 'day' && PETALS.map((style, i) => <i key={i} className="campus-petal" style={style} />)}
      {mode === 'night' && FIREFLIES.map((style, i) => <i key={i} className="campus-firefly" style={style} />)}
      {mode === 'rain' && (
        <>
          <i className="campus-rain" />
          <i className="campus-rain campus-rain-far" />
        </>
      )}
    </div>
  )
}
