import { CalendarDays, Info, Mail, MapPin, Users, type LucideIcon } from 'lucide-react'
import { Markdown } from '@/components/control/Markdown'
import { sectionTitle, type SectionKey } from '@/lib/control/document'
import { SITE_URL } from '@/lib/site'
import { formatIST } from '@/lib/utils/dateUtils'
import './paper.css'

const FACT_ICONS: Record<string, LucideIcon> = { When: CalendarDays, Where: MapPin, Entry: Users }

export type PaperHead = { name: string; email?: string | null }

/**
 * The printed sheet of an event: letterhead, the ready sections and a watermark.
 * In the colours of the website: the students' brochure and the Control room's document look the same.
 */
export function EventPaper({ title, heads, sections, empty, brochure, facts = [], tagline, label = 'Event brochure' }: {
  title: string; heads: PaperHead[]; sections: { key: SectionKey; body: string }[]; empty: string
  /** The students' version, in the colours of the website */
  brochure?: boolean
  /** Short facts for the cover of the brochure, like the date and the platform */
  facts?: { label: string; value: string }[]
  /** A line under the title of the brochure */
  tagline?: string | null
  /** The word in the corner of the letterhead */
  label?: string
}) {
  const withEmail = heads.some((h) => h.email)
  return (
    <div className={brochure ? 'brochure' : undefined}>
      <div className="watermark" aria-hidden="true"><span>NOVA ONLINE &apos;26</span></div>
      {/* A browser repeats the head and the foot of a table on every printed page */}
      <table className="paper" role="presentation">
        <thead><tr><td>
          <div className="letterhead">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="IIM Bangalore, BBA DBE, Nova Online '26" width={1300} height={360} />
            {brochure ? <p>{label}</p> : <p>Event documentation<br />{SITE_URL.replace(/^https?:\/\//, '')}</p>}
          </div>
        </td></tr></thead>
        <tfoot><tr><td /></tr></tfoot>
        <tbody><tr><td>
          {brochure ? (
            <header className="cover">
              <p className="cover-kicker">NOVA Online &apos;26 · IIM Bangalore BBA DBE</p>
              <h2 className="font-display">{title}</h2>
              {tagline && <p className="cover-tagline">{tagline}</p>}
              {facts.length > 0 && (
                <dl className="cover-facts">
                  {facts.map((f) => {
                    const Icon = FACT_ICONS[f.label] ?? Info
                    return (
                      <div key={f.label} className="fact">
                        <span className="fact-icon" aria-hidden="true"><Icon size={16} /></span>
                        <span className="fact-text"><dt>{f.label}</dt><dd>{f.value}</dd></span>
                      </div>
                    )
                  })}
                </dl>
              )}
            </header>
          ) : (
            <>
              <h2 className="font-display text-4xl">{title}</h2>
              {!withEmail && <p className="mt-2">Event heads: {heads.map((h) => h.name).join(' and ') || 'to be decided'}</p>}
              <p className="text-sm text-nova-text-dim">{formatIST(new Date(), 'd MMMM yyyy')}</p>
            </>
          )}
          {sections.length === 0 && <p className="mt-8 border-t border-nova-ink/15 pt-6">{empty}</p>}
          {sections.map((section, i) => (
            <section key={section.key} className="part mt-8 border-t border-nova-ink/15 pt-6">
              <h3 className="mb-3 text-xl font-bold"><span className="part-no">{i + 1}</span> {sectionTitle(section.key)}</h3>
              <Markdown body={section.body} />
            </section>
          ))}
          {(brochure || withEmail) && (
            <section className="heads" aria-label="Event heads">
              <h3>Event heads</h3>
              {heads.length ? (
                <ul>
                  {heads.map((h) => (
                    <li key={h.name}>
                      <strong>{h.name}</strong>
                      {h.email && <a href={`mailto:${h.email}`}><Mail size={14} aria-hidden="true" /> {h.email}</a>}
                    </li>
                  ))}
                </ul>
              ) : <p>To be decided</p>}
            </section>
          )}
          {brochure && <p className="brochure-date">As on {formatIST(new Date(), 'd MMMM yyyy')}. The latest version is always on the website.</p>}
        </td></tr></tbody>
      </table>
      <div className="paper-foot" aria-hidden="true"><span>NOVA Online &apos;26, IIM Bangalore BBA DBE</span><span>{title}</span></div>
    </div>
  )
}
