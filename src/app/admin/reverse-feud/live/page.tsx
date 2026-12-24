import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { FeudLive } from '@/components/control/FeudLive'
import { canRunFeud } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { loadQuestions } from '@/lib/feudData'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Reverse Feud · Live board' }

/** The board to share on MS Teams. It follows what the host presses on the desk. */
export default async function FeudLivePage() {
  const loaded = await loadControl()
  if ('reason' in loaded || !canRunFeud(loaded.control.access, loaded.control.events)) redirect('/')
  const questions = await loadQuestions()
  if (!questions?.length) redirect('/admin/reverse-feud')
  return <FeudLive questions={questions} />
}
