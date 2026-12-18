import { sql } from '@/lib/neon/sql'

/** One absurd product. `zone` is set once the draw gave it to a zone. */
export type Idea = { id: string; position: number; idea: string; zone: string | null; drawn_at: string | null }

/** The ideas in their order, or null when the table is not there yet. */
export async function loadIdeas(): Promise<Idea[] | null> {
  try {
    const rows = await sql()`select id, position, idea, zone, drawn_at::text from public.ad_war_ideas order by position, idea`
    return rows as Idea[]
  } catch (error: any) {
    if (error?.code === '42P01') return null
    throw error
  }
}

export const IDEAS_NEEDED = 8
