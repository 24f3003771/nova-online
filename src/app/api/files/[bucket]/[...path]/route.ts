import { NextResponse } from 'next/server'
import { getMe } from '@/lib/neon/server'
import { BUCKETS, fileAddress, saveFile, validPath } from '@/lib/neon/storage'

export const dynamic = 'force-dynamic'
type Params = { params: { bucket: string; path: string[] } }

export async function GET(_: Request, { params }: Params) {
  const path = params.path.join('/')
  if (!BUCKETS.includes(params.bucket) || !validPath(path)) return new NextResponse('Not found', { status: 404 })
  const answer = NextResponse.redirect(fileAddress(params.bucket, path), 302)
  answer.headers.set('Cache-Control', 'public, max-age=86400')
  return answer
}

export async function POST(request: Request, { params }: Params) {
  const refuse = (message: string, status: number) => NextResponse.json({ error: { message } }, { status })
  const me = await getMe().catch(() => null)
  if (!me) return refuse('Please log in again', 401)
  if (!BUCKETS.includes(params.bucket)) return refuse('Not found', 404)
  if (me.roleLevel < 4) return refuse('You are not allowed to do that', 403)
  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File)) return refuse('Choose an image first', 400)
  const message = await saveFile(params.bucket, params.path.join('/'), file)
  return message ? refuse(message, 400) : NextResponse.json({ error: null })
}
