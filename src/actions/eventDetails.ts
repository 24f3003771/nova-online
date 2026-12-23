'use server'

import { loadEventDetails } from '@/lib/eventDetails'
import { getMe, isDemo } from '@/lib/neon/server'

/** The details of an event for someone who is logged in. Null when there is nothing to show. */
export async function readEventDetails(id: string) {
  if (!isDemo() && !(await getMe())) return null
  const found = await loadEventDetails(String(id))
  return found && { heads: found.heads, sections: found.sections }
}
