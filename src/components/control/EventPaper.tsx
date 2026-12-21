import { Markdown } from '@/components/control/Markdown'
import { sectionTitle, type SectionKey } from '@/lib/control/document'
import { SITE_URL } from '@/lib/site'
import { formatIST } from '@/lib/utils/dateUtils'
import './paper.css'

/** The printed sheet of an event: letterhead, the ready sections and a watermark. Used by the Control room and by the brochure for students. */
export function EventPaper({ title, heads, sections, empty }: { title: string; heads: string[]; sections: { key: SectionKey; body: string }[]; empty: string }) {
  return (
    <>
      <div className="watermark" aria-hidden="true"><span>NOVA ONLINE &apos;26</span></div>
      {/* A browser repeats the head and the foot of a table on every printed page */}
      <table className="paper" role="presentation">
        <thead><tr><td>
          <div className="letterhead">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="IIM Bangalore, BBA DBE, Nova Online '26" width={1300} height={360} />
            <p>Event documentation<br />{SITE_URL.replace(/^https?:\/\//, '')}</p>
          </div>
        </td></tr></thead>
        <tfoot><tr><td /></tr></tfoot>
        <tbody><tr><td>
          <h2 className="font-display text-4xl">{title}</h2>
          <p className="mt-2">Event heads: {heads.join(' and ') || 'to be decided'}</p>
          <p className="text-sm text-nova-text-dim">{formatIST(new Date(), 'd MMMM yyyy')}</p>
          {sections.length === 0 && <p className="mt-8 border-t border-nova-ink/15 pt-6">{empty}</p>}
          {sections.map((section, i) => (
            <section key={section.key} className="mt-8 border-t border-nova-ink/15 pt-6">
              <h3 className="mb-3 text-xl font-bold">{i + 1}. {sectionTitle(section.key)}</h3>
              <Markdown body={section.body} />
            </section>
          ))}
        </td></tr></tbody>
      </table>
      <div className="paper-foot" aria-hidden="true"><span>NOVA Online &apos;26, IIM Bangalore BBA DBE</span><span>{title}</span></div>
    </>
  )
}
