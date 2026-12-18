/**
 * Finds a photo for every IPL Auction player that has none, saves it in public/auction/players/ and points the player at it.
 * The photos then ship with the website: no database storage and no outside link that can break during the auction.
 *
 * Photos come from Wikipedia (Wikimedia Commons, mostly free licences). A page only counts if Wikipedia calls the person a
 * cricketer, so a namesake is skipped. Check the result on the Players page: a wrong or missing photo can be fixed there.
 *
 *   node --env-file=.env.local scripts/auction-images.mjs           players without a photo, in the database of that file
 *   node scripts/auction-images.mjs --try "Virat Kohli" "Jos Buttler"   only looks, saves nothing
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { neon } from '@neondatabase/serverless'

const DIR = new URL('../public/auction/players/', import.meta.url)
const HEADERS = { 'User-Agent': 'NovaAuctionImages/1.0 (college fest auction desk)' }
const slug = (name) => name.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

/** Fetches, and waits and tries again when Wikipedia says "too many requests". */
async function get(url) {
  for (let attempt = 0; ; attempt++) {
    const answer = await fetch(url, { headers: HEADERS })
    if (answer.ok) return answer
    if (answer.status !== 429 || attempt === 5) throw new Error(`Wikipedia answered ${answer.status}`)
    await wait(1000 * Number(answer.headers.get('retry-after') || 2 ** (attempt + 1)))
  }
}

const wiki = async (params) => (await get(`https://en.wikipedia.org/w/api.php?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`)).json()

/** The photo of the cricketer with this name, or null. */
async function findPhoto(name) {
  const look = async (titles) => (await wiki({ action: 'query', titles, prop: 'pageimages|description', piprop: 'name', redirects: '1' })).query?.pages?.[0]
  let page = await look(name)
  if (!page?.pageimage || !/cricket/i.test(page.description ?? '')) {
    const hit = (await wiki({ action: 'query', list: 'search', srsearch: `${name} cricketer`, srlimit: '1' })).query?.search?.[0]
    // A search hit counts only if its title has every word of the name, so "Test Batter A" never becomes a stranger
    const words = name.toLowerCase().split(/\s+/).filter((w) => w.length > 1)
    page = hit && words.length && words.every((w) => hit.title.toLowerCase().includes(w)) ? await look(hit.title) : null
  }
  if (!page?.pageimage || !/cricket/i.test(page.description ?? '')) return null
  // Always a 480 pixel copy, so 150 photos stay small enough to ship with the website
  const file = (await wiki({ action: 'query', titles: `File:${page.pageimage}`, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '480' })).query?.pages?.[0]?.imageinfo?.[0]
  if (!file?.thumburl) return null
  return { title: page.title, description: page.description, src: file.thumburl }
}

const args = process.argv.slice(2)
if (args[0] === '--try') {
  for (const name of args.slice(1)) console.log(name, '→', (await findPhoto(name)) ?? 'not found')
  process.exit(0)
}

if (!process.env.DATABASE_URL) throw new Error('Run with --env-file=.env.local (or the file of the database you mean)')
const db = neon(process.env.DATABASE_URL)
const players = await db`select id, name from public.auction_players where image_url = '' order by position`
await mkdir(DIR, { recursive: true })
let found = 0
for (const { id, name } of players) {
  try {
    const photo = await findPhoto(name)
    if (!photo) { console.log(`- ${name}: no photo found`); continue }
    const image = await get(photo.src)
    const ext = (photo.src.match(/\.(jpe?g|png|webp)(?:$|\?)/i)?.[1] ?? 'jpg').toLowerCase().replace('jpeg', 'jpg')
    const file = `${slug(name)}.${ext}`
    await writeFile(new URL(file, DIR), Buffer.from(await image.arrayBuffer()))
    await db`update public.auction_players set image_url = ${`/auction/players/${file}`} where id = ${id} and image_url = ''`
    found++
    console.log(`+ ${name}: ${photo.title} (${photo.description})`)
  } catch (error) {
    console.log(`! ${name}: ${error.message}`)
  }
  await wait(1000) // be polite to Wikipedia
}
console.log(`\n${found} of ${players.length} players got a photo. Commit public/auction/players/ and push, so the photos reach the live site.`)
