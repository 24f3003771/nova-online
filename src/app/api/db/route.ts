import { NextResponse } from 'next/server'
import { getMe } from '@/lib/neon/server'
import { run } from '@/lib/neon/sql'
import type { QuerySpec } from '@/lib/neon/query'

export const dynamic = 'force-dynamic'

/** Runs a browser's query as the person who sent it. The access rules live in neon/schema.sql. */
export async function POST(request: Request) {
  const me = await getMe().catch(() => null)
  if (!me) return NextResponse.json({ data: null, error: { message: 'Please log in again' }, count: null }, { status: 401 })
  const body = await request.json().catch(() => null)
  if (!body || typeof body.table !== 'string') return NextResponse.json({ data: null, error: { message: 'Bad request' }, count: null }, { status: 400 })
  const spec: QuerySpec = { ...body, filters: Array.isArray(body.filters) ? body.filters : [], order: Array.isArray(body.order) ? body.order : [] }
  return NextResponse.json(await run(spec, me.id))
}
