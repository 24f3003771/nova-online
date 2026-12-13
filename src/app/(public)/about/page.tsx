import Link from 'next/link'
import { PageWrapper } from '@/components/layout/PageWrapper'
import { Moments } from '@/components/moments/Moments'
import { pageMeta } from '@/lib/site'
import { ISHAAN, MADHWENDRA } from '@/lib/team'

export const metadata = pageMeta('/about', 'About Nova Online | IIM Bangalore BBA DBE Fest',
  'What Nova Online is: the student fest of the BBA DBE programme at IIM Bangalore, who it is for, how to take part, and Ishaan Jha and Madhwendra Shukla, the students who built this site.')

const team = [
  {
    ...ISHAAN,
    id: 'ishaan-jha',
    title: 'Design and development',
    about: 'Ishaan Jha is a BBA DBE student at IIM Bangalore, and designed and developed the Nova Online website: the drawn campus on the home page, the student and organiser pages, and the zone leaderboard.',
    did: ['Designed how the site looks and moves', 'Built the student and admin pages', 'Built the leaderboard, where every point can be traced', 'Made it work on phones first'],
  },
  {
    ...MADHWENDRA,
    page: undefined,
    id: 'madhwendra-shukla',
    title: 'Backend',
    about: 'Madhwendra Shukla built the part you do not see, so that logging in, joining a team and registering simply work.',
    did: ['Built accounts, database and access rules', 'Built events, teams and registrations', 'Keeps the whole thing running'],
  },
]

const values = [
  { title: 'Energy', text: 'Come as you are, sing louder than you planned to.' },
  { title: 'Excellence', text: 'Give it your heart, then enjoy the applause.' },
  { title: 'Community', text: 'Batches, campuses and backgrounds, all on one lawn.' },
]

const questions = [
  { q: 'Who can join Nova Online 2026?', a: 'Students and faculty of IIM Bangalore. You register with your IIMB email address.' },
  { q: 'Do I have to be in Bengaluru?', a: 'No. This edition is online, so you can take part from wherever you are.' },
  { q: 'Can I come with my friends?', a: 'Please do. Some events are for teams: one of you makes the team and shares the code with the rest.' },
  { q: 'Is this the same as Nova Unplugged?', a: 'Yes, it is the same BBA DBE fest and the same team. Nova Online is the online edition.' },
  { q: 'Who built the Nova Online website?', a: 'Ishaan Jha designed and developed it, with Madhwendra Shukla on the backend. You can read more about them below.' },
]

const LinkedinIcon = ({ size = 15 }: { size?: number }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect width="4" height="12" x="2" y="9" />
    <circle cx="4" cy="4" r="2" />
  </svg>
)

export default function AboutPage() {
  return (
    <PageWrapper title="About Nova" subtitle="A fest built by students of IIM Bangalore, for students.">
      <section className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <div>
          <h2 className="font-display text-4xl leading-tight text-nova-primary sm:text-5xl">More than a classroom</h2>
          <p className="mt-5 max-w-[56ch] text-lg leading-relaxed">
            Nova Online is the student fest of the BBA DBE programme (Digital Business and Entrepreneurship) at IIM Bangalore. It began with a simple belief: the best people to run a business are also the ones who can sing, argue, play, build and laugh at themselves.
          </p>
          <p className="mt-4 max-w-[56ch] text-lg leading-relaxed">We study from different cities and time tables. For these few days, we all celebrate in one place.</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- pre-sized static art */}
        <img src="/campus/courtyard.webp" width={1600} height={900} alt="Drawing of a stone arcade at IIM Bangalore opening onto a green garden" className="slab w-full" />
      </section>

      <Moments className="mt-16 sm:mt-24" title="The people of Nova" lead="From Nova Unplugged, when we all made it to campus. See if you can find yourself." show={['session', 'cafe', 'lawn', 'core', 'cat', 'auditorium', 'courtyard']} />

      <section className="mt-16 sm:mt-24" aria-labelledby="values">
        <h2 id="values" className="sr-only">What we care about</h2>
        <dl className="grid gap-8 rounded-md bg-nova-leaf p-7 text-white sm:grid-cols-3 sm:p-10">
          {values.map((value) => (
            <div key={value.title}>
              <dt className="font-display text-3xl text-festiveGold">{value.title}</dt>
              <dd className="mt-2 text-lg leading-relaxed">{value.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16 sm:mt-24" aria-labelledby="questions">
        <h2 id="questions" className="mb-8 font-display text-4xl sm:text-5xl">Good to know</h2>
        <dl className="grid gap-8 sm:grid-cols-2 sm:gap-x-12">
          {questions.map((item) => (
            <div key={item.q}>
              <dt className="text-xl font-bold">{item.q}</dt>
              <dd className="mt-2 max-w-[56ch] text-lg leading-relaxed">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16 sm:mt-24" aria-labelledby="team">
        <h2 id="team" className="mb-8 font-display text-4xl sm:text-5xl">Who built this</h2>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {team.map((member) => (
            <article key={member.name} id={member.id} className="slab scroll-mt-24 p-6 sm:p-8">
              <div className="flex items-center gap-5 sm:gap-7">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={member.photo} alt={`${member.name}, who built the Nova Online website`} width={160} height={160} loading="lazy" className={`shrink-0 rounded object-cover ${member.page ? 'h-28 w-28 sm:h-40 sm:w-40' : 'h-24 w-24'}`} />
                <div className="min-w-0">
                  <h3 className={`font-display leading-tight ${member.page ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>{member.name}</h3>
                  <p className="mt-1 font-semibold text-nova-text-dim">{member.title}</p>
                </div>
              </div>
              <p className="mt-6 max-w-[60ch] text-lg leading-relaxed">{member.about}</p>
              <ul className="mt-5 grid list-disc gap-2 pl-5 leading-relaxed marker:text-nova-primary">
                {member.did.map((line) => <li key={line}>{line}</li>)}
              </ul>
              <div className="mt-6 flex flex-wrap gap-3">
                {member.page && <Link href={member.page} className="nova-btn-primary">More about Ishaan</Link>}
                <a href={member.linkedin} target="_blank" rel="noopener noreferrer" className="nova-btn-quiet">
                  <LinkedinIcon size={16} /> LinkedIn
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16 sm:mt-24">
        <h2 className="font-display text-4xl sm:text-5xl">Write to us</h2>
        <p className="mb-6 mt-3 text-lg">Questions, sponsorships, partnerships. Or just to say hello. We love hearing from you.</p>
        <a href="mailto:nova.unplugged26@gmail.com" className="nova-btn-primary max-w-full break-all text-base sm:text-lg">nova.unplugged26@gmail.com</a>
      </section>
    </PageWrapper>
  )
}
