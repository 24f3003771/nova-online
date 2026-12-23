/* Which drawing an event or category gets. The art itself comes from scripts/draw-posters.mjs. */

type Poster = { art: string; /** Shown until the drawing has loaded */ paper: string; ink: string; /** Dark edge behind light letters */ edge?: string; face: 'block' | 'round' }

const EVENTS: [RegExp, Poster][] = [
  [/\bipl\b|cricket|auction/i, { art: 'ipl-auction', paper: '#17246E', ink: '#FFC414', edge: '#0C1440', face: 'block' }],
  [/e-?sports?\b|gaming|chess|bgmi|\bcod\b/i, { art: 'esports', paper: '#4A1B78', ink: '#FFFFFF', edge: '#2B0D4D', face: 'block' }],
  [/feud|quiz|trivia/i, { art: 'reverse-feud', paper: '#0F7F7C', ink: '#FFC414', edge: '#0A4A49', face: 'round' }],
  [/debate|parliament/i, { art: 'debate', paper: '#FFC933', ink: '#3B0A2A', face: 'round' }],
  [/\bads?\b|advert/i, { art: 'ad-war', paper: '#F4511E', ink: '#FFFFFF', edge: '#8A2206', face: 'block' }],
  // Only the first competition. "Casomania I and II", the two together, gets the general case poster
  [/casomania i:|unacademy/i, { art: 'casomania-1', paper: '#C2185B', ink: '#FFE08A', edge: '#6E0A33', face: 'round' }],
  [/casomania|\bcase\b|\bcaselet\b|consulting/i, { art: 'case-competition', paper: '#7FC4EF', ink: '#3B0A2A', face: 'round' }],
  [/venture|start-?up|pitch/i, { art: 'venture-vault', paper: '#4A0D36', ink: '#FFC414', edge: '#22051A', face: 'round' }],
  [/\bbulls?\b|stock|trading/i, { art: 'big-bull', paper: '#0E5A38', ink: '#FFE8B8', edge: '#06331F', face: 'block' }],
  [/director|\bfilm|\bvideo\b/i, { art: 'directors-cut', paper: '#57208A', ink: '#FFC414', edge: '#2B0D4D', face: 'round' }],
  [/hack|\bcod(e|ing)\b/i, { art: 'hackathon', paper: '#191C52', ink: '#FFC414', edge: '#0A0C2B', face: 'block' }],
]

const CATEGORIES: [RegExp, Poster][] = [
  [/creativ|cultur|speak|\barts?\b|music/i, { art: 'cat-creative', paper: '#FFF1DC', ink: '#B50C4E', face: 'round' }],
  [/tech/i, { art: 'cat-technology', paper: '#FFF1DC', ink: '#1E6B3C', face: 'round' }],
  [/game|fun|sport/i, { art: 'cat-games', paper: '#FFF1DC', ink: '#6B2C91', face: 'round' }],
  [/business|market|finance/i, { art: 'cat-business', paper: '#FFF1DC', ink: '#A83A06', face: 'round' }],
  [/./, { art: 'cat-other', paper: '#FFF1DC', ink: '#0F5F5C', face: 'round' }],
]

const find = (list: [RegExp, Poster][], text: string) => list.find(([match]) => match.test(text))?.[1]

/** An event nobody drew yet borrows the poster of its category. */
export const posterFor = (title: string, category?: string | null): Poster =>
  (title === category ? undefined : find(EVENTS, title)) ?? find(CATEGORIES, category || 'Other')!

/** Breaks a title into the lines that let it be lettered biggest. Sizes are in hundredths of the poster's width. */
export function letter(title: string, face: Poster['face']): { lines: string[]; size: number } {
  const words = title.trim().split(/\s+/)
  const [wide, tall, most] = face === 'block' ? [0.5, 0.86, 26] : [0.6, 1.06, 20]
  let best = { lines: [title], size: 0, score: -Infinity }
  for (let cuts = 0; cuts < 1 << Math.min(words.length - 1, 8); cuts++) {
    const lines = [words[0]]
    words.slice(1).forEach((word, i) => { if (cuts & (1 << i)) lines.push(word); else lines[lines.length - 1] += ` ${word}` })
    const lengths = lines.map((l) => l.length), longest = Math.max(...lengths)
    const size = Math.min(84 / (longest * wide), 32 / (lines.length * tall), most)
    // When two ways are equally big, the more even one looks better, and a line is best broken after a colon
    const score = size - (longest - Math.min(...lengths)) / 1000 + (lines.slice(0, -1).some((l) => l.endsWith(':')) ? 0.0005 : 0)
    if (score > best.score) best = { lines, size, score }
  }
  return best
}
