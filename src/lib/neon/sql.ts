import { neon } from '@neondatabase/serverless'
import type { Filter, QueryResult, QuerySpec } from './query'

/** Every column that points at another table. Joins can only follow these. */
const LINKS: Record<string, Record<string, string>> = {
  user_types: {},
  user_roles: {},
  users: { type_id: 'user_types', role_id: 'user_roles' },
  allowed_emails: { added_by: 'users' },
  site_settings: {},
  categories: {},
  events: { category_id: 'categories', created_by: 'users' },
  teams: { event_id: 'events', leader_id: 'users' },
  team_members: { team_id: 'teams', user_id: 'users' },
  team_join_requests: { team_id: 'teams', user_id: 'users' },
  registrations: { user_id: 'users', event_id: 'events', team_id: 'teams' },
  event_winners: { event_id: 'events', team_id: 'teams', user_id: 'users', awarded_by: 'users' },
  announcements: { posted_by: 'users' },
  crew: {},
  event_heads: { event_id: 'events', crew_id: 'crew' },
  tasks: { event_id: 'events', owner_id: 'crew' },
  documents: { event_id: 'events', owner_id: 'crew' },
  control_history: {},
  event_sections: { event_id: 'events' },
  judges: { event_id: 'events' },
}
const OPS = { eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=' } as const

class BadQuery extends Error {}

const name = (word: string) => {
  if (typeof word !== 'string' || !/^[a-z][a-z0-9_]{0,62}$/.test(word)) throw new BadQuery(`"${String(word).slice(0, 40)}" is not a column`)
  return `"${word}"`
}
const table = (word: string) => {
  if (!Object.prototype.hasOwnProperty.call(LINKS, word)) throw new BadQuery(`There is no table called "${String(word).slice(0, 40)}"`)
  return word
}

/** Splits "a, b(c, d), e" on the commas that are not inside brackets. */
function split(columns: string) {
  const parts: string[] = []
  let depth = 0, part = ''
  for (const ch of columns) {
    if (ch === '(') depth++
    if (ch === ')') depth--
    if (ch === ',' && depth === 0) { parts.push(part.trim()); part = '' } else part += ch
  }
  return [...parts, part.trim()].filter(Boolean)
}

type Inner = { link: string; target: string }

/** Turns a chain into SQL. Names are checked against the list above and every value travels as a parameter. */
export function compile(spec: QuerySpec) {
  const params: unknown[] = []
  const param = (value: unknown) => `$${params.push(value === undefined ? null : value)}`
  let aliases = 0

  /** The column list of one table, joined tables included, as a comma separated select list. */
  const list = (from: string, alias: string, columns: string, inner?: Map<string, Inner>): string =>
    split(columns).map((part) => {
      if (part === '*') return `${alias}.*`
      const join = part.match(/^(?:(\w+):)?(\w+)(?:!(\w+))?\s*\(([\s\S]*)\)$/)
      if (!join) return `${alias}.${name(part)}`
      const [, rename, target, hint, wanted] = join
      const as = name(rename ?? target)
      const sub = `t${++aliases}`
      const column = hint?.replace(new RegExp(`^${from}_`), '').replace(/_fkey$/, '')
      const links = Object.entries(LINKS[from]).filter(([key, to]) => to === table(target) && (!column || column === 'inner' || key === column))
      if (links.length) {
        const link = links[0][0]
        if (hint === 'inner') inner?.set(rename ?? target, { link, target })
        // Only a name is asked for: use the names-only view, so it works for people whose profile is private.
        const namesOnly = target === 'users' && split(wanted).every((c) => c === 'id' || c === 'full_name')
        return `(select row_to_json(x) from (select ${list(target, sub, wanted)} from public.${namesOnly ? 'user_names' : target} ${sub} where ${sub}.id = ${alias}.${name(link)}) x) as ${as}`
      }
      const back = Object.entries(LINKS[target]).filter(([key, to]) => to === from && (!column || key === column))
      if (!back.length) throw new BadQuery(`${from} and ${target} are not linked`)
      const where = `${sub}.${name(back[0][0])} = ${alias}.id`
      if (wanted.trim() === 'count') return `(select json_build_array(json_build_object('count', count(*))) from public.${target} ${sub} where ${where}) as ${as}`
      return `(select coalesce(json_agg(x), '[]') from (select ${list(target, sub, wanted)} from public.${target} ${sub} where ${where}) x) as ${as}`
    }).join(', ')

  const test = (alias: string, { column, op, value }: Filter) => {
    const left = `${alias}.${name(column)}`
    if (op === 'in') {
      if (!Array.isArray(value)) throw new BadQuery('in() needs a list')
      return value.length ? `${left} in (${value.map(param).join(', ')})` : 'false'
    }
    if (op === 'is') return value === null ? `${left} is null` : `${left} is ${value === true}`
    if (!Object.prototype.hasOwnProperty.call(OPS, op)) throw new BadQuery('Unknown comparison')
    return `${left} ${OPS[op]} ${param(value)}`
  }

  const from = table(spec.table)
  const inner = new Map<string, Inner>()
  const columns = spec.action === 'select' || spec.columns ? list(from, 't0', spec.columns ?? '*', inner) : null

  const where = () => {
    const parts: string[] = []
    for (const filter of spec.filters) {
      const [path, column] = filter.column.split('.')
      if (column === undefined) { parts.push(test('t0', filter)); continue }
      const join = inner.get(path)
      if (!join) throw new BadQuery(`Filtering on ${path} needs ${path}!inner`)
      parts.push(`exists (select 1 from public.${join.target} j where j.id = t0.${name(join.link)} and ${test('j', { ...filter, column })})`)
    }
    for (const group of spec.or ?? []) parts.push(group.length ? `(${group.map((f) => test('t0', f)).join(' or ')})` : 'false')
    return parts.length ? ` where ${parts.join(' and ')}` : ''
  }

  if (spec.action === 'select') {
    const filtered = where()
    const shared = params.length
    const countSql = spec.count ? `select count(*)::int as n from public.${from} t0${filtered}` : null
    const order = spec.order.length ? ` order by ${spec.order.map((o) => `t0.${name(o.column)} ${o.ascending ? 'asc' : 'desc'}`).join(', ')}` : ''
    const limit = spec.limit !== undefined ? ` limit ${param(spec.limit)}` : ''
    const offset = spec.offset ? ` offset ${param(spec.offset)}` : ''
    return {
      main: spec.head ? null : { text: `select row_to_json(r) as r from (select ${columns} from public.${from} t0${filtered}${order}${limit}${offset}) r`, params },
      count: countSql ? { text: countSql, params: params.slice(0, shared) } : null,
    }
  }

  const rows = spec.rows ?? []
  let write: string
  if (spec.action === 'delete') {
    if (!spec.filters.length) throw new BadQuery('delete() needs a filter')
    write = `delete from public.${from} t0${where()}`
  } else if (spec.action === 'update') {
    const values = Object.entries(rows[0] ?? {}).filter(([, value]) => value !== undefined)
    if (!spec.filters.length || !values.length) throw new BadQuery('update() needs values and a filter')
    write = `update public.${from} t0 set ${values.map(([key, value]) => `${name(key)} = ${param(value)}`).join(', ')}${where()}`
  } else if (spec.action === 'insert' || spec.action === 'upsert') {
    const keys = Array.from(new Set(rows.flatMap((row) => Object.keys(row)))).filter((key) => rows.some((row) => row[key] !== undefined))
    if (!keys.length) throw new BadQuery('insert() needs values')
    write = `insert into public.${from} as t0 (${keys.map(name).join(', ')}) values ${rows.map((row) => `(${keys.map((key) => (row[key] === undefined ? 'default' : param(row[key]))).join(', ')})`).join(', ')}`
    if (spec.action === 'upsert') {
      const on = spec.onConflict ?? 'id'
      write += ` on conflict (${name(on)}) do update set ${keys.map((key) => `${name(key)} = excluded.${name(key)}`).join(', ')}`
    }
  } else throw new BadQuery('Unknown action')

  // The joined columns of a row that was just written are read back from the returned row itself.
  return {
    main: { text: columns ? `with t0 as (${write} returning *) select row_to_json(r) as r from (select ${columns} from t0) r` : write, params },
    count: null,
  }
}

export const sql = () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.')
  // Next would otherwise remember the answer of every fetch, and the driver talks over fetch.
  return neon(process.env.DATABASE_URL, { fetchOptions: { cache: 'no-store' } })
}

/**
 * Runs a chain as a visitor (`as` is their id, or null when signed out), or as trusted server code ('server').
 * One round trip either way. Errors come back in the result, never thrown.
 */
export async function run(spec: QuerySpec, as: string | null | 'server'): Promise<QueryResult> {
  try {
    const { main, count } = compile(spec)
    const db = sql()
    const statements = [
      ...(as === 'server' ? [] : [db.query(`select set_config('app.user_id', $1, true), set_config('role', 'app_user', true)`, [as ?? ''])]),
      ...(main ? [db.query(main.text, main.params)] : []),
      ...(count ? [db.query(count.text, count.params)] : []),
    ]
    const results = (await db.transaction(statements)) as Record<string, any>[][]
    if (as !== 'server') results.shift()
    const rows = main ? results.shift()!.map((row) => row.r) : null
    const total = count ? (results.shift()![0].n as number) : null
    if (!spec.one) return { data: spec.action !== 'select' && !spec.columns ? null : rows, error: null, count: total }
    if (rows && rows.length > 1) return { data: null, error: { message: 'More than one row found', code: 'MANY' }, count: total }
    if (!rows?.length && spec.one === 'single') return { data: null, error: { message: 'Not found', code: 'NONE' }, count: total }
    return { data: rows?.[0] ?? null, error: null, count: total }
  } catch (error: any) {
    const code: string | undefined = error?.code
    if (!(error instanceof BadQuery) && code !== '23505' && code !== '42501' && code !== 'P0001') console.error(`[db] ${spec?.action} ${spec?.table}:`, error?.message)
    const message = code === '42501' ? 'You are not allowed to do that' : error?.message ?? 'The database did not answer'
    return { data: null, error: { message, code }, count: null }
  }
}
