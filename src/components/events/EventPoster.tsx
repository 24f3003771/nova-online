import type { CSSProperties, ReactNode } from 'react'
import { letter, posterFor } from '@/lib/posters'
import './poster.css'

/** A fest poster: drawn art with the title lettered on top. A banner uploaded by the team replaces the drawing. */
export function EventPoster({ title, category, banner, decorative, children }: {
  title: string
  category?: string | null
  banner?: string | null
  decorative?: boolean
  /** Sits in the corner, for a status badge */
  children?: ReactNode
}) {
  const { art, paper, ink, edge, face } = posterFor(title, category)
  const { lines, size } = letter(title, face)
  return (
    <span className="poster" style={{ background: paper }} aria-hidden={decorative || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static drawings, and private uploads */}
      <img src={banner ? `/api/files/event-banners/${banner}` : `/posters/${art}.svg`} alt="" width={400} height={500} loading="lazy" decoding="async" />
      {!banner && (
        <span className={`poster-title poster-${face}`} style={{ '--ink': ink, '--edge': edge ?? 'transparent', '--size': size.toFixed(2) } as CSSProperties}>
          {lines.map((line, i) => <span key={i}>{line} </span>)}
        </span>
      )}
      {children && <span className="poster-badge">{children}</span>}
    </span>
  )
}
