import { NextResponse } from 'next/server'
import { getMe } from '@/lib/neon/server'
import { BUCKETS, fileAddress, saveFile, validPath } from '@/lib/neon/storage'

export const dynamic = 'force-dynamic'
type Params = { params: { bucket: string; path: string[] } }

export async function GET(_: Request, { params }: Params) {
  const path = params.path.join('/')
  if (!Object.prototype.hasOwnProperty.call(BUCKETS, params.bucket) || !validPath(path)) return new NextResponse('Not found', { status: 404 })
  const open = BUCKETS[params.bucket].public
  if (!open) {
    const me = await getMe().catch(() => null)
    if (!me || (me.roleLevel < 4 && params.path[0] !== me.id)) return new NextResponse('Not found', { status: 404 })
  }
  const answer = NextResponse.redirect(await fileAddress(params.bucket, path), 302)
  answer.headers.set('Cache-Control', open ? 'public, max-age=86400' : 'private, no-store')
  return answer
}

export async function POST(request: Request, { params }: Params) {
  const refuse = (message: string, status: number) => NextResponse.json({ error: { message } }, { status })
  const me = await getMe().catch(() => null)
  if (!me) return refuse('Please log in again', 401)
  if (!Object.prototype.hasOwnProperty.call(BUCKETS, params.bucket)) return refuse('Not found', 404)
  // Students only ever add payment screenshots, and only to their own folder.
  const own = params.bucket === 'payment-screenshots' && params.path[0] === me.id && params.path.length === 2
  if (!own && !(BUCKETS[params.bucket].public && me.roleLevel >= 3)) return refuse('You are not allowed to do that', 403)
  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return refuse('Choose an image first', 400)
  const message = await saveFile(params.bucket, params.path.join('/'), file)
  return message ? refuse(message, 400) : NextResponse.json({ error: null })
}
