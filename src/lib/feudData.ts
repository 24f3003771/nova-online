import 'server-only'
import { sql } from '@/lib/neon/sql'
import type { Question } from '@/lib/feud'

/** The questions in their order, or null when the table is not there yet. */
export async function loadQuestions(): Promise<Question[] | null> {
  try {
    return (await sql()`select solution, problems from public.feud_questions order by position`) as Question[]
  } catch (error: any) {
    if (error?.code === '42P01') return null
    throw error
  }
}
