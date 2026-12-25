/** One line of a sign-up: from the interest form, or from a list a Zonal Representative made outside the website. */
export type Signup = { name: string; emails: string[]; phone: string; roll: string; zone: string; batch: string; source: string; event?: string }
export type Student = { name: string; zone: string; batch: string; lines: Signup[] }

const words = (name: string) => name.toLowerCase().normalize('NFKD').replace(/[^a-z\s]/g, ' ').split(/\s+/).filter((w) => w.length > 1)
const emailKey = (email: string) => email.trim().toLowerCase().replace('@iimbx.iimb.ac.in', '@iimb.ac.in')
const phoneKey = (phone: string) => phone.replace(/\D/g, '').slice(-10)
const YEARS: Record<string, string> = { '24': 'Batch 1', '25': 'Batch 2', '26': 'Batch 3' }
/** ravi.kumar226@iimb.ac.in is the second Ravi Kumar of 2026 */
const parts = (email: string) => { const m = emailKey(email).match(/^([a-z._]+)(\d?)(2[4-6])@iimb\.ac\.in$/); return m && { letters: m[1], nth: m[2], year: m[3] } }

/** Two people with one name have a number of their own in the IIMB email. */
const namesakes = (a: Signup, b: Signup) => a.emails.some((x) => b.emails.some((y) => {
  const p = parts(x), q = parts(y)
  return !!p && !!q && p.letters === q.letters && p.year === q.year && p.nth !== q.nth
}))

const most = (values: string[]) => {
  const count = new Map<string, number>()
  for (const v of values) if (v) count.set(v, (count.get(v) ?? 0) + 1)
  return Array.from(count).sort((a, b) => b[1] - a[1])[0]?.[0] ?? ''
}

/**
 * Who is who: the same student often signs up for several events, with another email or a slip in it, and on the list of the ZR too.
 * Same email or roll number is the same student. The same phone needs a name in common, the same name needs the same zone and batch.
 */
export function uniqueStudents(lines: Signup[]): Student[] {
  const root = lines.map((_, i) => i)
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])))
  const join = (a: number, b: number) => { root[find(b)] = find(a) }
  /** Nobody on one side is a namesake of somebody on the other */
  const mayBeOne = (a: number, b: number) => {
    const near = lines.filter((_, i) => find(i) === find(a)), far = lines.filter((_, i) => find(i) === find(b))
    return !near.some((x) => far.some((y) => namesakes(x, y)))
  }
  const names = lines.map((l) => words(l.name))
  const group = (keysOf: (l: Signup, i: number) => string[], same: (a: number, b: number) => boolean) => {
    const seen = new Map<string, number[]>()
    lines.forEach((line, i) => {
      for (const key of keysOf(line, i)) {
        const before = seen.get(key) ?? []
        for (const j of before) if (same(j, i)) join(j, i)
        seen.set(key, [...before, i])
      }
    })
  }
  group((l) => l.emails.filter(Boolean).map(emailKey), () => true)
  group((l) => (l.roll.length === 8 ? [l.roll] : []), () => true)
  group((l) => (phoneKey(l.phone).length === 10 ? [phoneKey(l.phone)] : []), (a, b) => names[a].some((w) => w.length > 2 && names[b].includes(w)))
  group((l, i) => (names[i].length > 1 ? [`${[...names[i]].sort().join(' ')}|${l.zone}|${l.batch}`] : []), mayBeOne)
  // Only a first name, no email and no phone: somebody of that name in the same zone and batch, when there is one
  lines.forEach((l, i) => {
    if (names[i].length !== 1 || l.emails.length || l.phone) return
    const j = lines.findIndex((o, k) => k !== i && o.zone === l.zone && o.batch === l.batch && names[k][0] === names[i][0])
    if (j >= 0) join(j, i)
  })

  const students = new Map<number, Signup[]>()
  lines.forEach((line, i) => { const r = find(i); students.set(r, [...(students.get(r) ?? []), line]) })
  return Array.from(students.values()).map((own) => ({
    name: [...own].sort((a, b) => b.name.length - a.name.length)[0].name,
    zone: most(own.map((l) => l.zone)),
    // The year in the IIMB email tells the batch better than what was picked in a form
    batch: most(own.flatMap((l) => l.emails.map((e) => YEARS[parts(e)?.year ?? ''] ?? ''))) || most(own.map((l) => l.batch)),
    lines: own,
  }))
}
