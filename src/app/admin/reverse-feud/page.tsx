import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { FeudDesk } from '@/components/control/FeudDesk'
import { canRunFeud } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { loadQuestions } from '@/lib/feudData'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Reverse Feud | Admin' }

/** The questions with their answers, for the presenter. The game itself runs on the live board. */
export default async function FeudPage() {
  const loaded = await loadControl()
  if ('reason' in loaded || !canRunFeud(loaded.control.access, loaded.control.events)) redirect('/')
  const questions = await loadQuestions()
  return (
    <div className="mx-auto max-w-5xl p-6 lg:p-8">
      <header className="mb-6">
        <h1 className="font-display text-4xl">Reverse Feud</h1>
        <p className="max-w-3xl text-sm text-nova-text-dim">Go Live opens the board in a window of its own, with all the buttons on it. Share that window on MS Teams, with computer sound. This page has the answers, so do not share it.</p>
      </header>
      {questions
        ? <FeudDesk questions={questions} />
        : <div className="slab p-8 text-center"><h2 className="font-display text-3xl">The game is not set up yet</h2><p className="mt-2">Run neon/changes/2026-12-24-reverse-feud.sql on the database first.</p></div>}
    </div>
  )
}
