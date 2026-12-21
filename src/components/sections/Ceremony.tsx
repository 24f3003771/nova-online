import type { CSSProperties } from 'react'
import { CampusCat } from '@/components/campus/SceneArt'

/** The brass lamp that is lit to open a function */
function Lamp() {
  return (
    <svg className="cere-lamp" viewBox="0 0 160 250" aria-hidden="true">
      <circle cx="80" cy="62" r="78" fill="#FFE27A" opacity=".4" />
      <g fill="#A8640F">
        <path d="M74 70h12v140H74z" /><path d="M80 14l10 20-5 26H75l-5-26z" />
        <ellipse cx="80" cy="112" rx="15" ry="8" /><ellipse cx="80" cy="150" rx="18" ry="9" /><ellipse cx="80" cy="188" rx="15" ry="8" />
        <path d="M44 236c0-20 20-28 36-28s36 8 36 28z" />
      </g>
      <path d="M22 68h116c-6 22-30 30-58 30S28 90 22 68z" fill="#C98316" /><path d="M22 68h116l-3 8H25z" fill="#FFCB45" />
      <path d="M76 98h4v112h-4z" fill="#FFCB45" /><path d="M36 234h88v12H36z" fill="#7A4508" />
      {[30, 55, 80, 105, 130].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i === 2 ? 14 : 68})`}>
          <g className="cere-flame" style={{ '--i': i } as CSSProperties}>
            <path d="M0-34C9-20 11-12 9-6A9 9 0 0 1-9-6C-11-12-9-20 0-34z" fill="#FF7A1A" /><path d="M0-22C5-13 6-9 5-5A5 5 0 0 1-5-5C-6-9-5-13 0-22z" fill="#FFF0A8" />
          </g>
        </g>
      ))}
      {Array.from({ length: 13 }, (_, i) => <circle key={i} cx={32 + i * 8} cy={90 + 22 * Math.sin((i / 12) * Math.PI)} r="6" fill={i % 2 ? '#FF9F1C' : '#F2600C'} />)}
    </svg>
  )
}

// The words sit top left, so the show is on the right and low down
const BURSTS = [
  { x: 580, y: 58, r: 42, colour: '#FFC414', wait: 0 },
  { x: 440, y: 78, r: 40, colour: '#FF7DB6', wait: 0.9, wide: true },
  { x: 505, y: 176, r: 32, colour: '#7DE3D6', wait: 1.7 },
  { x: 604, y: 158, r: 30, colour: '#FF9F1C', wait: 2.4 },
  { x: 396, y: 178, r: 26, colour: '#FFF1DC', wait: 3 },
]

function Fireworks() {
  return (
    <svg className="cere-sky" viewBox="0 0 640 230" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">
      {Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 137) % 640} cy={(i * 59) % 170} r={i % 5 ? 1 : 1.8} fill="#FFF1DC" opacity={0.35 + (i % 4) * 0.18} />)}
      {BURSTS.map(({ x, y, r, colour, wait, wide }) => (
        <g key={x} className={wide ? 'cere-wide' : undefined} transform={`translate(${x} ${y})`}>
          <g className="cere-burst" style={{ animationDelay: `${wait}s` }} stroke={colour} fill={colour} strokeLinecap="round">
            {Array.from({ length: 14 }, (_, i) => (
              <g key={i} transform={`rotate(${(i * 360) / 14})`}><path d={`M${r * 0.3} 0H${r * 0.8}`} strokeWidth="3" /><circle cx={r} r="2.6" stroke="none" /></g>
            ))}
          </g>
        </g>
      ))}
    </svg>
  )
}

const SCENES = {
  opening: 'We light the lamp together, and Nova begins.',
  closing: 'One last cheer together, with the whole campus lit up.',
}

/** The fest opens at sunrise with a lamp and closes at night with fireworks. */
export function Ceremony({ which, title }: { which: string; title: string }) {
  const closing = which === 'closing'
  return (
    <div className={`cere ${closing ? 'cere-night' : 'cere-dawn'}`}>
      {closing ? <Fireworks /> : <span className="cere-sun" />}
      {/* eslint-disable @next/next/no-img-element -- pre-sized static art */}
      {!closing && <img src="/campus/trees.webp" alt="" className="cere-trees" loading="lazy" />}
      <img src="/campus/building.webp" alt="" className="cere-wall" loading="lazy" />
      {closing && <img src="/campus/building-lights.webp" alt="" className="cere-wall cere-lights" loading="lazy" />}
      {/* eslint-enable @next/next/no-img-element */}
      {closing ? <span className="cere-cat"><CampusCat /></span> : <Lamp />}
      <div className="cere-words">
        <h3>{title}</h3>
        <p>{SCENES[closing ? 'closing' : 'opening']}</p>
      </div>
    </div>
  )
}
