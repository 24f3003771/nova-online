'use server'

import { revalidatePath } from 'next/cache'
import { canRunFeud } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { readQuestions } from '@/lib/feud'
import { sql } from '@/lib/neon/sql'

/** Replaces all the questions with what is in the box. */
export async function saveQuestions(text: string): Promise<{ error?: string }> {
  try {
    const loaded = await loadControl()
    if ('reason' in loaded || !canRunFeud(loaded.control.access, loaded.control.events)) return { error: 'You are not allowed to do that' }
    const read = readQuestions(text)
    if ('error' in read) return { error: read.error }
    const db = sql()
    await db.transaction([
      db`delete from public.feud_questions`,
      ...read.questions.map((q, i) => db`insert into public.feud_questions (position, solution, problems) values (${i + 1}, ${q.solution}, ${q.problems}::text[])`),
    ])
  } catch (error: any) {
    console.error('[feud]', error?.message)
    return { error: 'That could not be saved. Please try again' }
  }
  revalidatePath('/admin/reverse-feud')
  revalidatePath('/admin/reverse-feud/live')
  return {}
}
