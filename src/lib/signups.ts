import 'server-only'
import { canReadSignups } from '@/lib/control/access'
import { loadControl } from '@/lib/control/data'
import { getMe, isDemo } from '@/lib/neon/server'

/** The Interest page and its downloads: level 4 and up, and the few people named in control/access. */
export async function maySeeInterest(): Promise<boolean> {
  if (isDemo() || ((await getMe())?.roleLevel ?? 0) >= 4) return true
  const loaded = await loadControl()
  return !('reason' in loaded) && canReadSignups(loaded.control.access)
}
