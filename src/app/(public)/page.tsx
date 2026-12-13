import CampusLanding from '@/components/campus/CampusLanding'
import { pageMeta, SITE_NAME, SITE_URL } from '@/lib/site'
import { ishaanFacts, madhwendraFacts } from '@/lib/team'

const description = 'Nova Online 2026 is the student fest of the BBA DBE programme at IIM Bangalore (IIMB). See the events and timeline, register and take part online from anywhere.'

export const metadata = pageMeta('/', 'Nova Online 2026 | IIM Bangalore BBA DBE Fest', description)

/** Tells search engines that Nova Online, Nova Unplugged and the BBA DBE fest are the same thing. */
const facts = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#site`,
      url: `${SITE_URL}/`,
      name: 'Nova Online',
      alternateName: [SITE_NAME, 'Nova Unplugged', 'Nova BBA DBE Fest', 'IIM Bangalore BBA DBE Fest'],
      description,
      inLanguage: 'en-IN',
      creator: [{ '@id': ishaanFacts['@id'] }, { '@id': madhwendraFacts['@id'] }],
      publisher: { '@id': `${SITE_URL}/#team` },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#team`,
      name: 'Nova Online',
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/logo.png`,
      sameAs: ['https://www.instagram.com/bbadbeiimb'],
    },
    ishaanFacts,
    madhwendraFacts,
  ],
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts) }} />
      <CampusLanding />
    </>
  )
}
