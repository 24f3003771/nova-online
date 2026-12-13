/** The eight zones everyone belongs to. The database keeps the same list (neon/schema.sql). */
export const ZONES = [
  'NORTH ZONE 01', 'NORTH ZONE 02', 'SOUTH ZONE 01', 'SOUTH ZONE 02',
  'WEST ZONE 01', 'WEST ZONE 02', 'EAST ZONE', 'CENTRAL ZONE',
] as const

export const BATCHES = ['Batch 1', 'Batch 2', 'Batch 3'] as const

export const isZone = (value: unknown): value is (typeof ZONES)[number] => (ZONES as readonly unknown[]).includes(value)

/** 'NORTH ZONE 01' → 'North Zone 1' */
export const zoneName = (zone: string) => zone.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()).replace(/\b0(\d)/, '$1')

export const zoneOptions = [{ value: '', label: 'Choose your zone' }, ...ZONES.map((zone) => ({ value: zone as string, label: zoneName(zone) }))]
export const batchOptions = [{ value: '', label: 'Choose your batch' }, ...BATCHES.map((batch) => ({ value: batch as string, label: batch as string }))]
