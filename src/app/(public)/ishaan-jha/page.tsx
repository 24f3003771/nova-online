import Link from 'next/link'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { pageMeta, SITE_URL } from '@/lib/site'
import { ISHAAN, ishaanFacts, MADHWENDRA } from '@/lib/team'

export const metadata = {
  ...pageMeta(ISHAAN.page, 'Ishaan Jha | Developer of Nova Online, IIM Bangalore',
    'Ishaan Jha is a BBA DBE student at IIM Bangalore who designed and developed the Nova Online 2026 website, from the drawn campus to the zone leaderboard.'),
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

const work = [
  { title: 'A campus you can walk into', text: 'The IIM Bangalore building, the road, the auto and the cat on the home page are drawn for this site. The weather changes, and the entrance opens into the registration desk.', href: '/', link: 'See the campus' },
  { title: 'The zone leaderboard', text: 'Every event carries points for its winners. Each point can be traced from the zone to the event, and to the team or student who won it.', href: '/leaderboard', link: 'See the leaderboard' },
  { title: 'Pages for students', text: 'One place to find events, form a team with a code, follow notices and see how your zone is doing.', href: '/timeline', link: 'See the timeline' },
  { title: 'Tools for the organisers', text: 'The fest team adds events, checks registrations, posts notices and picks winners from their own pages, without touching any code.' },
  { title: 'Light on every phone', text: 'The site is planned for small screens first. On slower phones the animations step back, so the pages stay quick.' },
]

const tools = ['Next.js', 'React', 'TypeScript', 'Tailwind CSS', 'Postgres', 'Vercel']

export default function IshaanPage() {
  return (
    <PageWrapper title="Ishaan Jha" subtitle="Designer and developer of Nova Online">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(facts) }} />

      <section className="grid items-center gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized */}
        <img src={ISHAAN.photo} width={800} height={800} alt="Ishaan Jha, developer of the Nova Online website" className="slab aspect-square w-full object-cover" />
        <div>
          <h2 className="font-display text-4xl leading-tight text-nova-primary sm:text-5xl">The student behind this website</h2>
          <p className="mt-5 max-w-[58ch] text-lg leading-relaxed">
            Ishaan Jha studies in the BBA DBE programme (Digital Business and Entrepreneurship) at IIM Bangalore, and designed and developed the website of Nova Online 2026, the programme&apos;s student fest.
          </p>
          <p className="mt-4 max-w-[58ch] text-lg leading-relaxed">
            Ishaan looked after how the site looks, moves and works for the people using it. The accounts and the server side were first built by <a href={MADHWENDRA.linkedin} target="_blank" rel="noopener noreferrer" className="font-semibold text-nova-primary underline underline-offset-4">{MADHWENDRA.name}</a>.
          </p>
          <a href={ISHAAN.linkedin} target="_blank" rel="me noopener noreferrer" className="nova-btn-primary mt-7">Ishaan on LinkedIn</a>
        </div>
      </section>

      <section className="mt-16 sm:mt-24" aria-labelledby="work">
        <h2 id="work" className="mb-6 font-display text-4xl sm:text-5xl">What Ishaan made for Nova</h2>
        <dl className="slab divide-y divide-nova-ink/10 px-6 sm:px-9">
          {work.map((item) => (
            <div key={item.title} className="grid gap-2 py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-10">
              <dt className="font-display text-2xl leading-tight sm:text-3xl">{item.title}</dt>
              <dd className="max-w-[60ch] text-lg leading-relaxed">
                {item.text}
                {item.href && <Link href={item.href} className="mt-2 block w-fit font-bold text-nova-primary hover:underline">{item.link}</Link>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16 sm:mt-24" aria-labelledby="tools">
        <h2 id="tools" className="font-display text-4xl sm:text-5xl">Built with</h2>
        <p className="mt-4 text-lg leading-relaxed">{tools.slice(0, -1).join(', ')} and {tools[tools.length - 1]}.</p>
        <Link href="/about" className="nova-btn-quiet mt-6">More about Nova Online</Link>
      </section>
    </PageWrapper>
  )
}
