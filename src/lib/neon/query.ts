/**
 * A chainable query, shared by the browser and the server:
 *   db.from('events').select('*, categories(title)').eq('is_active', true).order('title')
 * The chain only describes the query. `run` carries it out: directly on the server (./sql.ts),
 * or through /api/db from the browser, where the database's own rules decide what comes back.
 */
export type Filter = { column: string; op: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'is'; value: unknown }

export type QuerySpec = {
  table: string
  action: 'select' | 'insert' | 'update' | 'delete' | 'upsert'
  columns?: string
  rows?: Record<string, unknown>[]
  onConflict?: string
  filters: Filter[]
  or?: Filter[][]
  order: { column: string; ascending: boolean }[]
  limit?: number
  offset?: number
  count?: boolean
  head?: boolean
  one?: 'single' | 'maybe'
}

export type QueryError = { message: string; code?: string }
// Rows are loosely typed on purpose: pages cast joined rows to the shape they asked for.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QueryResult = { data: any; error: QueryError | null; count: number | null }
export type Runner = (spec: QuerySpec) => Promise<QueryResult>

export class Query implements PromiseLike<QueryResult> {
  private spec: QuerySpec
  constructor(table: string, private run: Runner) {
    this.spec = { table, action: 'select', filters: [], order: [] }
  }

  select(columns = '*', options: { count?: 'exact'; head?: boolean } = {}) {
    this.spec.columns = columns
    if (options.count) this.spec.count = true
    if (options.head) this.spec.head = true
    return this
  }
  insert(rows: Record<string, unknown> | Record<string, unknown>[]) { return this.write('insert', rows) }
  upsert(rows: Record<string, unknown> | Record<string, unknown>[], options: { onConflict?: string } = {}) {
    this.spec.onConflict = options.onConflict ?? 'id'
    return this.write('upsert', rows)
  }
  update(values: Record<string, unknown>) { return this.write('update', values) }
  delete() { this.spec.action = 'delete'; return this }

  eq(column: string, value: unknown) { return this.where(column, 'eq', value) }
  neq(column: string, value: unknown) { return this.where(column, 'neq', value) }
  gt(column: string, value: unknown) { return this.where(column, 'gt', value) }
  gte(column: string, value: unknown) { return this.where(column, 'gte', value) }
  lt(column: string, value: unknown) { return this.where(column, 'lt', value) }
  lte(column: string, value: unknown) { return this.where(column, 'lte', value) }
  in(column: string, value: unknown[]) { return this.where(column, 'in', value) }
  is(column: string, value: null | boolean) { return this.where(column, 'is', value) }
  /** Any of these must match. */
  any(filters: Record<string, unknown>[]) {
    const group = filters.flatMap((f) => Object.entries(f).map(([column, value]): Filter => ({ column, op: 'eq', value })))
    this.spec.or = [...(this.spec.or ?? []), group]
    return this
  }

  order(column: string, { ascending = true }: { ascending?: boolean } = {}) {
    this.spec.order.push({ column, ascending })
    return this
  }
  limit(n: number) { this.spec.limit = n; return this }
  range(from: number, to: number) { this.spec.offset = from; this.spec.limit = to - from + 1; return this }
  single() { this.spec.one = 'single'; return this }
  maybeSingle() { this.spec.one = 'maybe'; return this }

  then<A = QueryResult, B = never>(ok?: ((r: QueryResult) => A | PromiseLike<A>) | null, bad?: ((e: unknown) => B | PromiseLike<B>) | null) {
    return this.run(this.spec).then(ok, bad)
  }

  private write(action: 'insert' | 'update' | 'upsert', rows: Record<string, unknown> | Record<string, unknown>[]) {
    this.spec.action = action
    this.spec.rows = Array.isArray(rows) ? rows : [rows]
    return this
  }
  private where(column: string, op: Filter['op'], value: unknown) {
    this.spec.filters.push({ column, op, value })
    return this
  }
}
