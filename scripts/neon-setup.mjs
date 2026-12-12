// Creates every table on the Neon branch that DATABASE_URL points at. Run once, on an empty database:
//   node --env-file=.env.local scripts/neon-setup.mjs
import { readFileSync } from 'node:fs'
import { Client } from '@neondatabase/serverless'

const client = new Client(process.env.DATABASE_URL)
await client.connect()
try {
  await client.query('begin')
  await client.query(readFileSync(new URL('../neon/schema.sql', import.meta.url), 'utf8'))
  // The first super admins, as iimb=gmail pairs separated by commas.
  for (const pair of (process.env.FIRST_ADMINS ?? '').split(',').filter((text) => text.trim())) {
    const [email, gmail] = pair.split('=').map((text) => text.trim().toLowerCase())
    await client.query("insert into public.allowed_emails (email, gmail, starting_role) values ($1, $2, 'super_admin')", [email, gmail])
  }
  await client.query('commit')
  console.log('Tables created.')
} catch (error) {
  await client.query('rollback')
  console.error(`Nothing was changed: ${error.message}${error.position ? ` (near character ${error.position})` : ''}`)
  process.exitCode = 1
} finally {
  await client.end()
}
