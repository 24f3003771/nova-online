import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { ControlTabs, ViewAs } from '@/components/control/Bits'
import { canSeeRubrics, isFull, seesJudging } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { DEPARTMENTS, LEVELS, POSTS } from '@/lib/control/types'

export const metadata: Metadata = { title: 'Control room | Admin' }

const PROBLEMS = {
  'not-on-team': ['You are not on the team list yet', 'Ask the President or your team head to add you with your IIMB email.'],
  'not-set-up': ['The control room is not set up yet', 'Its tables are missing from the database. Run neon/changes/2026-12-14-control-room.sql, then 2026-12-15-event-sections.sql, 2026-12-17-judges.sql and 2026-12-18-marking.sql.'],
  failed: ['The control room did not load', 'Please reload the page in a moment.'],
}

export default async function ControlLayout({ children }: { children: React.ReactNode }) {
  const loaded = await loadControl()
  if ('reason' in loaded) {
    // No way in: back to the home page, without saying what is here.
    if (loaded.reason === 'signed-out' || loaded.reason === 'not-on-team') redirect('/')
    const [title, text] = PROBLEMS[loaded.reason]
    return (
      <div className="p-6 lg:p-8">
        <div className="slab p-8 text-center sm:p-12">
          <h1 className="font-display text-3xl text-nova-primary">{title}</h1>
          <p className="mx-auto mt-2 max-w-[44ch] leading-relaxed">{text}</p>
        </div>
      </div>
    )
  }

  const { access, demo, crew } = loaded.control
  const role = access.post && access.department ? `${POSTS[access.post]}, ${DEPARTMENTS[access.department]}` : 'Super admin'
  return (
    <div className="p-6 lg:p-8 print:p-0">
      <div className="print:hidden">
      {demo && <ViewAs current={access.crewId ?? ''} people={crew.map((c) => ({ id: c.id, label: `${c.full_name} (${DEPARTMENTS[c.department]})` }))} />}
      <header className="mb-4">
        <h1 className="font-display text-4xl">Control room</h1>
        <p className="text-sm text-nova-text-dim">{access.name}, {role}. {isFull(access) ? 'You can manage everything' : `You can ${LEVELS[access.level].toLowerCase()}${access.heads.length ? ', and edit the events you head' : ''}`}{seesJudging(access) ? ' and see judging' : ''}.</p>
      </header>
      <ControlTabs history={isFull(access)} rubrics={canSeeRubrics(access)} />
      </div>
      {children}
    </div>
  )
}
