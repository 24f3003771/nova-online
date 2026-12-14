/** The site's database, from the server. */
import { cache } from 'react'
import { cookies } from 'next/headers'
import { Query } from './query'
import { run } from './sql'
import { createSampleClient } from './sampleData'
import { findSession, SESSION_COOKIE } from './session'
import { saveFile } from './storage'

/** The signed-in person, looked up once per request however many times it is asked for. */
export const getMe = cache(async () => findSession(cookies().get(SESSION_COOKIE)?.value))

/** "Demo logins" on localhost walk around on sample data and never reach the database. */
const sample = () => {
  const role = process.env.NODE_ENV === 'development' && cookies().get('nova_mock_role')?.value
  return role && role !== 'logged_out' ? createSampleClient(cookies()) : null
}

export const isDemo = () => sample() !== null

/** Acts as the visitor: the database decides what they can read and change. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createClient(): Promise<any> {
  const demo = sample()
  if (demo) return demo
  const me = await getMe().catch((error) => { console.error('[session]', error.message); return null })
  return {
    auth: { getUser: async () => ({ data: { user: me } }) },
    from: (table: string) => new Query(table, (spec) => run(spec, me?.id ?? null)),
    storage: {
      from: (bucket: string) => ({
        async upload(path: string, file: File) {
          if ((me?.roleLevel ?? 0) < 4) return { error: { message: 'You are not allowed to do that' } }
          const message = await saveFile(bucket, path, file)
          return { error: message ? { message } : null }
        },
        url: (path: string) => `/api/files/${bucket}/${path}`,
      }),
    },
  }
}

/** Skips the database's access rules. Check who is asking before you use it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function createAdminClient(): Promise<any> {
  return sample() ?? { from: (table: string) => new Query(table, (spec) => run(spec, 'server')) }
}
