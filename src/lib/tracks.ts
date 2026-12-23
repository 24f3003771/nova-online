/**
 * Events that students see as one, with more than one competition inside. Each competition stays an event of its own
 * in the database, because its ZR list, hand-in, heads and winners are its own.
 * "Casomania I: Unacademy" and "Casomania II: Daijizaiten Horizons" are both part of "Casomania I and II".
 */
const FAMILIES: { match: RegExp; title: string }[] = [{ match: /^casomania i+:\s*/i, title: 'Casomania I and II' }]

const familyOf = (title: string) => FAMILIES.find((f) => f.match.test(title))

/** The name of one competition inside its family: "Unacademy" */
export const trackName = (title: string) => title.replace(familyOf(title)?.match ?? '', '')

/** The events in their order, with the ones of a family together in the place of the first. A family of one is a plain event. */
export function groupTracks<T extends { title: string }>(events: T[]): { title: string; tracks: T[] }[] {
  const groups: { title: string; tracks: T[] }[] = []
  for (const event of events) {
    const family = familyOf(event.title)
    const there = family && groups.find((g) => g.title === family.title)
    if (there) there.tracks.push(event)
    else groups.push({ title: family?.title ?? event.title, tracks: [event] })
  }
  return groups.map((g) => (g.tracks.length > 1
    ? { ...g, tracks: [...g.tracks].sort((a, b) => a.title.localeCompare(b.title)) }
    : { title: g.tracks[0].title, tracks: g.tracks }))
}
