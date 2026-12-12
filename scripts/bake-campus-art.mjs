// Draws the campus scenery (the granite colonnade, its corridor, the trees) and saves it to public/campus.
// Everything comes out of this one file so it all shares a style. Headless Chrome does the rasterising.
//   node scripts/bake-campus-art.mjs
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../public/campus')
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORT = 9870
const LOGO = 'data:image/webp;base64,' + readFileSync(join(out, 'iimb-logo.webp')).toString('base64')

const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647
const f = (v) => Math.round(v * 10) / 10
const rect = (x, y, w, h, fill, more = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${more}/>`

const STONE = ['#DACBB4', '#D2C1A8', '#E1D4BF', '#CBB99F', '#DDCFB8', '#D6C5AB']
const SHADE = '#5B3A48' // shadows are plum, never grey
const GREENS = ['#1F7A3F', '#2A8F49', '#3BA354', '#56B75F']
const PINKS = ['#D6115E', '#F0468F', '#F97DB2', '#E62E79']

/* ───── pieces ───── */

/** Big dressed granite blocks, close in tone, so it reads as a monument and not as brick. */
function stone(x, y, w, h, seed = 7, row = 40) {
  const r = rng(seed * 991 + 13)
  let s = rect(x, y, w, h, '#B9A78D')
  for (let j = 0; j * row < h; j++) {
    let i = -r() * 110
    while (i < w) {
      const len = 78 + r() * 88
      const a = Math.max(0, i), b = Math.min(w, i + len - 2)
      if (b - a > 3) s += rect(x + a, y + j * row, b - a, Math.min(row - 2, h - j * row), STONE[Math.floor(r() * STONE.length)])
      i += len
    }
  }
  return s
}

const poly = (pts, fill, more = '') => `<polygon points="${pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ')}" fill="${fill}" ${more}/>`

/** Marigold string from a to b, sagging in the middle, with mango leaves between the flowers. */
function toran(x0, x1, y, sag, r = 6) {
  const n = Math.max(6, Math.round((x1 - x0) / (r * 1.7)))
  let leaves = '', buds = ''
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x0 + t * (x1 - x0), yy = y + sag * 4 * t * (1 - t)
    if (i % 3 === 1) leaves += `<path d="M${f(x - r * 0.8)} ${f(yy)}q${f(r * 0.8)} ${f(r * 5.4)} ${f(r * 0.8)} ${f(r * 5.4)}q0 0 ${f(r * 0.8)} ${f(-r * 5.4)}z" fill="#237F47"/>`
    buds += `<circle cx="${f(x)}" cy="${f(yy)}" r="${r}" fill="${i % 2 ? '#FF9E1B' : '#FFC414'}"/>`
  }
  return leaves + buds
}

/** Bougainvillea spilling down a wall from its top edge. */
function creeper(x, y, w, len, seed) {
  const r = rng(seed * 331 + 9)
  let s = ''
  for (let i = 0; i < w * len / 95; i++) {
    const u = r(), fall = len * (0.35 + 0.65 * Math.abs(Math.sin(u * 8 + seed))), v = Math.min(r(), r())
    s += `<circle cx="${f(x + u * w)}" cy="${f(y + v * fall)}" r="${f(6 + r() * 6)}" fill="${i % 3 === 0 ? GREENS[Math.floor(r() * 3)] : PINKS[Math.floor(r() * 4)]}"/>`
  }
  return s
}

/** A student. `h` is the full height, `y` the ground under the feet. */
function person(x, y, h, [skin, hair, top, legs], { bag, long, wave } = {}) {
  const u = h / 100
  const at = (a, b) => `${f(x + a * u)} ${f(y + b * u)}`
  return `<g stroke-linecap="round" fill="none">
    <path d="M${at(-5, -46)}L${at(-7, -3)}M${at(5, -46)}L${at(8, -3)}" stroke="${legs}" stroke-width="${f(9 * u)}"/>
    <path d="M${at(-7, -1.5)}h${f(-4 * u)}M${at(8, -1.5)}h${f(4 * u)}" stroke="#fff" stroke-width="${f(5 * u)}"/>
    <path d="M${at(12, -70)}L${wave ? at(24, -92) : at(15, -46)}M${at(-12, -70)}L${at(-16, -47)}" stroke="${skin}" stroke-width="${f(6 * u)}"/></g>
    ${bag ? `<rect x="${f(x - 19 * u)}" y="${f(y - 74 * u)}" width="${f(16 * u)}" height="${f(28 * u)}" rx="${f(5 * u)}" fill="${bag}"/>` : ''}
    <path d="M${at(-13, -42)}V${f(y - 68 * u)}Q${at(-12, -78)} ${at(0, -78)}Q${at(12, -78)} ${at(13, -68)}V${f(y - 42 * u)}z" fill="${top}"/>
    ${long ? `<path d="M${at(-10, -90)}Q${at(-15, -74)} ${at(-12, -66)}H${f(x + 12 * u)}Q${at(15, -74)} ${at(10, -90)}z" fill="${hair}"/>` : ''}
    <circle cx="${f(x)}" cy="${f(y - 88 * u)}" r="${f(9.5 * u)}" fill="${skin}"/><path d="M${at(-10, -87)}A${f(10 * u)} ${f(10.5 * u)} 0 0 1 ${at(10, -87)}Q${at(3, -94)} ${at(-10, -87)}z" fill="${hair}"/>`
}
const FOLK = [['#8A5A3C', '#2A1A1C', '#FFC414', '#3B4A7A'], ['#B57A52', '#2A1A1C', '#D6115E', '#2A2438'], ['#A8734E', '#1B1216', '#12806C', '#E9DCC3'], ['#C48A62', '#3A211C', '#fff', '#3B4A7A'], ['#96633F', '#1B1216', '#F0468F', '#3B0A2A']]

/** A crown of leaves: dark underneath, light on top. */
function crown(cx, cy, w, h, seed, tones = GREENS) {
  const r = rng(seed * 733 + 5)
  const puffs = Array.from({ length: 46 }, () => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r())
    return [cx + Math.cos(a) * d * w, cy + Math.sin(a) * d * h, w * (0.15 + r() * 0.13)]
  }).sort((a, b) => b[1] - a[1])
  return puffs.map(([x, y, q], i) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(q)}" fill="${tones[Math.min(3, Math.floor((i / puffs.length) * 4))]}"/>`).join('')
}

const trunk = (x, y, h, w = 16) => `<path d="M${x - w / 2} ${y}h${w}l${w * 0.35} ${h}h${-w * 1.7}z" fill="#7A4A35"/><path d="M${x} ${y + 24}l${w * 2} ${-40}M${x} ${y + 40}l${-w * 2} ${-44}" stroke="#7A4A35" stroke-width="${w * 0.55}"/>`

/** Low clipped shrub in a stone trough, flowers on top. */
function planter(x, y, w, seed) {
  const r = rng(seed * 517 + 3)
  let s = ''
  const n = Math.round(w / 17)
  for (let i = 0; i <= n; i++) s += `<circle cx="${f(x + (i / n) * w)}" cy="${f(y - 8 - r() * 8)}" r="${f(15 + r() * 5)}" fill="${GREENS[Math.floor(r() * 3)]}"/>`
  for (let i = 0; i < n * 1.3; i++) s += `<circle cx="${f(x + r() * w)}" cy="${f(y - 8 - r() * 20)}" r="4.4" fill="${r() > 0.7 ? '#FFC414' : PINKS[Math.floor(r() * 3)]}"/>`
  return s + rect(x - 14, y, w + 28, 26, '#F3EADA') + rect(x - 14, y + 21, w + 28, 5, '#CDBB98')
}

/** What you see looking straight down the main corridor: frame after frame of granite, then the garden. */
function corridor(w, h, { people = true, near = true, folk = 0.3 } = {}) {
  const vx = w / 2, vy = h * 0.62, N = 8
  const X = (x, s) => vx + (x - vx) * s, Y = (y, s) => vy + (y - vy) * s
  const at = (k) => 1 / (1 + k * 0.5)
  const id = `c${w}x${h}`
  const end = at(N)
  let s = `<defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4558F"/><stop offset="1" stop-color="#FFD071"/></linearGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A8B"/><stop offset=".5" stop-color="#FFC98A"/><stop offset=".5" stop-color="#3BA354"/><stop offset="1" stop-color="#1F7A3F"/></linearGradient>
    <radialGradient id="${id}r"><stop offset="0" stop-color="#FFF3C2"/><stop offset="1" stop-color="#FFF3C2" stop-opacity="0"/></radialGradient></defs>`
  s += rect(0, 0, w, h, `url(#${id}s)`)
  // the open sides, the floor and the slab above
  s += poly([[0, 0], [X(0, end), Y(0, end)], [X(0, end), Y(h, end)], [0, h]], `url(#${id}g)`) + poly([[w, 0], [X(w, end), Y(0, end)], [X(w, end), Y(h, end)], [w, h]], `url(#${id}g)`)
  s += poly([[0, h], [X(0, end), Y(h, end)], [X(w, end), Y(h, end)], [w, h]], '#C9A98E') + poly([[0, 0], [X(0, end), Y(0, end)], [X(w, end), Y(0, end)], [w, 0]], '#B07F74')
  // garden at the far end
  const ex = X(0, end), ew = w * end, ey = Y(0, end), eh = h * end
  s += rect(ex, ey, ew, eh, '#FFD98F') + `<circle cx="${f(vx)}" cy="${f(ey + eh * 0.42)}" r="${f(ew * 0.2)}" fill="#FFF8DC"/>`
  for (let i = 0; i < 7; i++) s += `<circle cx="${f(ex + (i + 0.5) * ew / 7)}" cy="${f(ey + eh * (0.66 + (i % 2) * 0.05))}" r="${f(ew * 0.11)}" fill="${i % 3 === 1 ? '#F0468F' : GREENS[i % 3]}"/>`
  s += rect(ex, ey + eh * 0.74, ew, eh * 0.26, '#4FAE4E') + poly([[vx - ew * 0.1, ey + eh * 0.74], [vx + ew * 0.1, ey + eh * 0.74], [vx + ew * 0.3, ey + eh], [vx - ew * 0.3, ey + eh]], '#F3E3C4')
  const mix = (t) => { const a = [172, 138, 120], b = [252, 228, 194]; return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})` }
  const pw = Math.min(w * 0.085, h * 0.14), bh = h * 0.085
  for (let k = N - 1; k >= 0; k--) {
    const a = at(k), b = at(k + 0.34), t = (k / N) * 0.75 + 0.12
    // sun falls between the frames
    const c = at(k + 0.5), d = at(k + 0.94)
    s += poly([[X(0, c), Y(h, c)], [X(0, d), Y(h, d)], [X(w, d), Y(h, d)], [X(w, c), Y(h, c)]], '#FFE3AE', 'opacity=".85"') + poly([[X(0, c), Y(0, c)], [X(0, d), Y(0, d)], [X(w, d), Y(0, d)], [X(w, c), Y(0, c)]], '#FFC9B0', 'opacity=".8"')
    for (const [o, i] of [[0, pw], [w, w - pw]]) {
      s += poly([[X(i, a), Y(0, a)], [X(i, b), Y(0, b)], [X(i, b), Y(h, b)], [X(i, a), Y(h, a)]], mix(Math.min(1, t + 0.32)))
      s += poly([[X(o, a), Y(0, a)], [X(i, a), Y(0, a)], [X(i, a), Y(h, a)], [X(o, a), Y(h, a)]], mix(t))
    }
    s += poly([[X(0, a), Y(bh, a)], [X(w, a), Y(bh, a)], [X(w, b), Y(bh, b)], [X(0, b), Y(bh, b)]], mix(Math.max(0, t - 0.14)))
    s += rect(X(0, a), Y(0, a), w * a, bh * a, mix(Math.min(1, t + 0.14)))
    if (k % 2 === 1 && k < 6) s += toran(X(pw, a), X(w - pw, a), Y(bh, a), h * 0.07 * a, Math.max(1.6, h * 0.0135 * a))
    if (people && k === 3) s += person(X(w * folk, a), Y(h, a) - 2, h * 0.5 * a, FOLK[1], { long: true }) + person(X(w * (folk + 0.13), a), Y(h, a) - 2, h * 0.53 * a, FOLK[3], { bag: '#FFC414' })
    if (people && near && k === 1) s += person(X(w * 0.76, a), Y(h, a) - 3, h * 0.5 * a, FOLK[0], { wave: true, bag: '#D6115E' })
  }
  return s + `<ellipse cx="${f(vx)}" cy="${f(vy)}" rx="${f(w * 0.3)}" ry="${f(h * 0.4)}" fill="url(#${id}r)" opacity=".5"/>`
}

/* ───── the campus front: 4000 × 520. One roofline, the same tall bay repeated, and the main portal in the middle ───── */
const BW = 4000, BH = 520, CX = BW / 2
const GATE = 380, BAY = 300, PIER = 60 // half the portal block, then one opening plus one pier
const PORTAL = { x: CX - 210, y: 236, w: 420, h: 270 }
const bays = Array.from({ length: 6 }, (_, n) => [-1, 1].map((dir) => ({ n, dir, x: dir > 0 ? CX + GATE + n * BAY : CX - GATE - n * BAY - (BAY - PIER) }))).flat()
const OPEN = BAY - PIER

function building() {
  let s = `<defs>
    <linearGradient id="deep" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2438"/><stop offset="1" stop-color="#7A4654"/></linearGradient>
    <linearGradient id="glow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A8B"/><stop offset="1" stop-color="#FFE0A0"/></linearGradient></defs>`
  // pergola against the sky
  for (let x = 6; x < BW; x += 50) s += rect(x, 12, 16, 46, '#B7ABA0') + rect(x, 12, 5, 46, '#D9D0C5')
  s += rect(0, 0, BW, 15, '#F1ECE3') + rect(0, 15, BW, 4, '#A99C92')
  // upper storey: granite cut by rows of deep vertical slots
  s += stone(0, 58, BW, 150, 3) + rect(0, 54, BW, 14, '#F1ECE3') + rect(0, 68, BW, 7, SHADE, 'opacity=".3"')
  for (const { x } of bays) for (let i = 0; i < 6; i++) s += rect(x + 12 + i * 38, 92, 24, 84, 'url(#deep)') + rect(x + 12 + i * 38, 92, 6, 84, '#8E7C78')
  for (const { x, n, dir } of bays) {
    const seed = n * 2 + (dir > 0 ? 1 : 2)
    // looking right through the corridor to the garden behind
    s += rect(x, 206, OPEN, 300, 'url(#glow)')
    s += crown(x + 60, 372, 74, 50, seed + 300, seed % 3 === 0 ? ['#B90E52', '#E0307A', '#F45E9E', '#FB93C0'] : GREENS) + crown(x + 190, 384, 66, 46, seed + 340)
    s += rect(x, 420, OPEN, 56, '#4FAE4E') + rect(x, 470, OPEN, 36, '#D9BFA3') + rect(x, 470, OPEN, 5, '#F7E6CC')
    for (const a of [66, 150]) s += rect(x + a, 240, 24, 234, '#A58A88') + rect(x + a, 240, 7, 234, '#C4AAA2')
    s += rect(x, 206, OPEN, 44, 'url(#deep)') + rect(x, 250, OPEN, 8, '#8E6A70')
    for (let i = 0; i < 4; i++) s += rect(x + 14 + i * 60, 214, 30, 36, '#6B4250')
    // odd bays are left free for the page's own banners
    if (n % 2 === 1) {
      s += toran(x + 4, x + OPEN - 4, 214, 34, 6.5)
      const p = seed * 2
      s += person(x + 62, 500, 132, FOLK[p % 5], { bag: FOLK[(p + 2) % 5][2] }) + person(x + 116, 500, 126, FOLK[(p + 1) % 5], { long: true })
      if (n !== 3) s += person(x + 188, 500, 130, FOLK[(p + 3) % 5], { wave: dir > 0 })
    }
    s += rect(x, 206, 12, 300, SHADE, 'opacity=".28"')
  }
  // piers stand proud of everything, full height of the colonnade
  for (let n = 0; n < 7; n++) for (const x of [CX + GATE + n * BAY - PIER, CX - GATE - n * BAY]) if (n) s += stone(x, 200, PIER, 320, n * 3 + (x > CX ? 1 : 2)) + rect(x, 200, 8, 320, '#E4DCD0', 'opacity=".75"') + rect(x + PIER - 12, 200, 12, 320, SHADE, 'opacity=".24"')
  s += rect(0, 192, BW, 16, '#F1ECE3') + rect(0, 208, BW, 8, SHADE, 'opacity=".32"') + rect(0, 504, BW, 16, '#E4DACB') + rect(0, 504, BW, 4, '#F7F0E4')

  // the main portal
  const gx = CX - GATE, gw = GATE * 2
  s += rect(gx - 16, 58, 16, 448, SHADE, 'opacity=".26"') + rect(gx + gw, 58, 22, 448, SHADE, 'opacity=".34"')
  s += stone(gx, 40, gw, 480, 77, 44) + rect(gx - 12, 26, gw + 24, 20, '#F7F3EB') + rect(gx - 12, 46, gw + 24, 8, SHADE, 'opacity=".3"')
  s += rect(gx, 54, 10, 466, '#E9E2D8', 'opacity=".8"')
  // reveals step inwards, so the opening reads as deep
  const { x, y, w, h } = PORTAL
  s += rect(x - 40, y - 34, w + 80, h + 50, '#A39488') + rect(x - 26, y - 22, w + 52, h + 38, '#8C7A74') + rect(x - 14, y - 12, w + 28, h + 26, '#F1ECE3')
  s += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 840 540">${corridor(840, 540)}</svg>`
  s += `<image href="${LOGO}" x="${CX - 104}" y="66" width="208" height="124"/>`
  s += creeper(gx + 4, 48, 116, 250, 5) + creeper(gx + gw - 130, 48, 126, 190, 8)
  // steps
  for (let i = 0; i < 3; i++) s += rect(x - 30 - i * 18, 500 + i * 7, w + 60 + i * 36, 7, ['#FFF9EE', '#EADFCF', '#D6C8B5'][i])
  for (const [a, b] of [[gx + 14, 92], [gx + gw - 106, 92]]) s += planter(a + 8, 488, b - 22, a)
  // marigolds along the whole parapet
  for (let i = 0; i < 20; i++) { const a = CX + GATE + i * 100, b = CX - GATE - (i + 1) * 100; for (const q of [a, b]) if (q > -100 && q < BW) s += toran(q, q + 100, 66, 18, 5) }
  return svg(BW, BH, s)
}

/** The front with more bays added at both ends, for page headers on very wide screens. */
function strip() {
  const art = building()
  const slice = (from, to) => art.replace(/width="4000" height="520" viewBox="[^"]+"/, `x="${to}" y="0" width="1200" height="520" viewBox="${from} 0 1200 520"`)
  return svg(6400, BH, slice(0, 0) + art.replace('<svg ', '<svg x="1200" y="0" ') + slice(2800, 5200))
}

/** The same front after dark: only the light it gives off. Drawn over the shaded building. */
function lights() {
  let s = `<defs><linearGradient id="lamp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB84D" stop-opacity=".2"/><stop offset="1" stop-color="#FFD98A" stop-opacity=".62"/></linearGradient><radialGradient id="bulb"><stop offset="0" stop-color="#FFF6D6"/><stop offset=".28" stop-color="#FFD257"/><stop offset="1" stop-color="#FFB020" stop-opacity="0"/></radialGradient><radialGradient id="halo"><stop offset="0" stop-color="#FFE2A0" stop-opacity=".75"/><stop offset="1" stop-color="#FFC76B" stop-opacity="0"/></radialGradient></defs>`
  for (const { x } of bays) {
    s += rect(x, 206, OPEN, 300, 'url(#lamp)')
    for (let i = 0; i < 6; i++) s += rect(x + 18 + i * 38, 92, 18, 84, '#FFC25C', 'opacity=".72"')
  }
  s += `<ellipse cx="${CX}" cy="128" rx="230" ry="110" fill="url(#halo)"/><image href="${LOGO}" x="${CX - 104}" y="66" width="208" height="124"/>`
  for (let n = 0; n < 17; n++) for (const q of [CX + GATE + n * 100, CX - GATE - (n + 1) * 100]) for (let i = 0; i < 5; i++) { const t = i / 5; s += `<circle cx="${q + t * 100}" cy="${f(66 + 72 * t * (1 - t))}" r="13" fill="url(#bulb)"/>` }
  return svg(BW, BH, s)
}

/* ───── trees behind it: 3200 × 420 ───── */
const TW = 3200, TH = 420
function trees(w = TW, seed = 1) {
  const r = rng(seed * 77 + 1)
  let back = '', front = ''
  for (let x = 40, i = 0; x < w + 80; x += 150, i++) back += crown(x, 250 + r() * 30, 120, 74, i + 60 * seed, ['#166336', '#1B7040', '#237F47', '#2D8E4F'])
  for (let x = -40, i = 0; x < w + 160; x += 268, i++) {
    const y = 168 + r() * 70
    front += trunk(x, y + 30, 260) + crown(x, y, 128, 78, i + 200 * seed, i % 4 === 1 ? ['#B90E52', '#E0307A', '#F45E9E', '#FB93C0'] : i % 4 === 3 ? ['#C98600', '#F0A500', '#FFC414', '#FFD95E'] : GREENS)
  }
  return svg(w, TH, back + front + rect(0, 330, w, 90, '#166336'))
}

/* ───── a postcard of the campus for empty pages: 900 × 675 ───── */
function postcard() {
  const place = (markup, x, y, w) => markup.replace(/width="(\d+)" height="(\d+)"/, (_, a, b) => `x="${x}" y="${y}" width="${w}" height="${(w * b) / a}"`)
  let s = `<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E6256F"/><stop offset=".55" stop-color="#FF9A8B"/><stop offset="1" stop-color="#FFD071"/></linearGradient></defs>`
  s += rect(0, 0, 900, 675, 'url(#dawn)') + '<circle cx="690" cy="120" r="70" fill="#FFF3C2"/>'
  s += place(trees(), -880, 10, 2700) + place(building(), -1280, 150, 3460)
  s += rect(0, 590, 900, 85, '#4FAE4E') + rect(0, 588, 900, 16, '#F3E3C4') + '<path d="M285 596h330l70 79H215z" fill="#F3E3C4"/>'
  return svg(900, 675, s)
}

function svg(w, h, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
}

/* ───── rasterise: name, markup, output size, crop, quality ───── */
const jobs = [
  ['building.webp', building(), BW, BH, [0, 0, BW, BH], 0.82],
  ['building-wide.webp', strip(), 3200, 260, [0, 0, 6400, BH], 0.82],
  ['building-lights.webp', lights(), BW / 2, BH / 2, [0, 0, BW, BH], 0.8],
  ['corridor.webp', svg(840, 540, corridor(840, 540)), 840, 540, [0, 0, 840, 540], 0.82],
  ['trees.webp', trees(), 2400, 315, [0, 0, TW, TH], 0.78],
  ['courtyard.webp', svg(1600, 900, corridor(1600, 900, { near: false, folk: 0.36 })), 1600, 900, [0, 0, 1600, 900], 0.8],
  ['courtyard-sm.webp', svg(560, 900, corridor(560, 900, { people: false })), 560, 900, [0, 0, 560, 900], 0.8],
  ['postcard.webp', postcard(), 900, 675, [0, 0, 900, 675], 0.82],
]

const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), 'bake-'))}`, 'about:blank'], { stdio: 'ignore' })
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let ws
  for (let i = 0; i < 50 && !ws; i++) {
    await sleep(200)
    try {
      const page = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page')
      const s = new WebSocket(page.webSocketDebuggerUrl)
      await new Promise((ok, no) => { s.onopen = ok; s.onerror = no })
      ws = s
    } catch {}
  }
  let id = 0
  const waiting = new Map()
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id) }
  const run = async (expression) => {
    const r = await new Promise((ok) => { waiting.set(++id, ok); ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } })) })
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'page error')
    return r.result.result.value
  }
  const draw = async (markup, w, h, [sx, sy, sw, sh], q) => {
    const img = new Image()
    img.src = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml' }))
    await img.decode()
    await new Promise((r) => setTimeout(r, 200)) // the embedded logo decodes a beat later
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    const x = c.getContext('2d')
    x.imageSmoothingQuality = 'high'
    x.drawImage(img, sx, sy, sw, sh, 0, 0, w, h)
    return c.toDataURL('image/webp', q)
  }
  for (const [name, markup, w, h, crop, q] of jobs) {
    const bytes = Buffer.from((await run(`(${draw})(${JSON.stringify(markup)},${w},${h},${JSON.stringify(crop)},${q})`)).split(',')[1], 'base64')
    writeFileSync(join(out, name), bytes)
    console.log(name.padEnd(20), Math.round(bytes.length / 1024) + ' KB')
  }
} finally {
  chrome.kill()
}
