import { AwsClient } from 'aws4fetch'

/** Public buckets are open to read. Everything else is checked in the files route. */
export const BUCKETS: Record<string, { public: boolean }> = {
  'payment-screenshots': { public: false },
  'event-banners': { public: true },
  announcements: { public: true },
}
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }
/** Vercel refuses request bodies over 4.5 MB, so stop a little before that. */
export const MAX_BYTES = 4 * 1024 * 1024

const client = () => new AwsClient({
  accessKeyId: process.env.NEON_STORAGE_KEY_ID!,
  secretAccessKey: process.env.NEON_STORAGE_SECRET!,
  region: process.env.NEON_STORAGE_REGION || 'ap-southeast-1',
  service: 's3',
})
const address = (bucket: string, path: string) => `${process.env.NEON_STORAGE_URL}/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`

export const validPath = (path: string) => /^[\w-]+(\/[\w-]+)*\.\w{2,5}$/.test(path) && path.length < 200

/** Returns what went wrong, or null. */
export async function saveFile(bucket: string, path: string, file: File): Promise<string | null> {
  if (!BUCKETS[bucket] || !validPath(path)) return 'That file name does not work'
  if (!TYPES[file.type]) return 'Use a JPG, PNG, WebP or GIF image'
  if (file.size > MAX_BYTES) return 'The image is over 4 MB. Please pick a smaller one'
  const answer = await client().fetch(address(bucket, path), {
    method: 'PUT',
    body: await file.arrayBuffer(),
    headers: { 'Content-Type': file.type, 'x-amz-content-sha256': 'UNSIGNED-PAYLOAD' },
    cache: 'no-store',
  })
  if (answer.ok) return null
  console.error('[storage]', answer.status, (await answer.text()).slice(0, 300))
  return 'The image could not be saved. Please try again'
}

/** Where to read a file: the plain address for public buckets, a five minute link for private ones. */
export async function fileAddress(bucket: string, path: string) {
  if (BUCKETS[bucket].public) return address(bucket, path)
  const signed = await client().sign(`${address(bucket, path)}?X-Amz-Expires=300`, { method: 'GET', aws: { signQuery: true } })
  return signed.url
}
