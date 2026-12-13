import { PageWrapper } from '@/components/layout/PageWrapper'
import { pageMeta, SITE_URL } from '@/lib/site'
import { ISHAAN, ishaanFacts, MADHWENDRA } from '@/lib/team'

export const metadata = {
  ...pageMeta(ISHAAN.page, 'Ishaan Jha | Developer of Nova Online, IIM Bangalore',
    'Ishaan Jha is a BBA DBE student at IIM Bangalore who designed and developed the Nova Online 2026 website.'),
  authors: [{ name: ISHAAN.name, url: `${SITE_URL}${ISHAAN.page}` }],
}

const facts = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: `${SITE_URL}${ISHAAN.page}`,
  name: 'Ishaan Jha, developer of Nova Online',
  isPartOf: { '@id': `${SITE_URL}/#site` },
  mainEntity: ishaanFacts,
}

export default function IshaanPage() {
  return (
    <PageWrapper title="Ishaan Jha" subtitle="Designer and developer of Nova Online" maxWidth="md">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts) }} />

      <section className="grid items-center gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized */}
        <img src={ISHAAN.photo} width={800} height={800} alt="Ishaan Jha, developer of the Nova Online website" className="slab aspect-square w-full object-cover" />
        <div>
          <p className="max-w-[40ch] text-xl leading-relaxed">
            Ishaan Jha is a BBA DBE student at IIM Bangalore. Ishaan designed and developed the Nova Online website, with <a href={MADHWENDRA.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-nova-primary underline underline-offset-4">{MADHWENDRA.name}</a> on the backend.
          </p>
          <a href={ISHAAN.linkedin} target="_blank" rel="me noopener noreferrer" className="nova-btn-primary mt-7">LinkedIn</a>
        </div>
      </section>
    </PageWrapper>
  )
}
