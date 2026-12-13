const ORDINALS = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth']

export const MAX_RANKS = 10

/** 1 → 'Winner', 2 → 'First runner-up', 3 → 'Second runner-up' */
export const rankName = (rank: number) => (rank === 1 ? 'Winner' : `${ORDINALS[rank - 2]} runner-up`)

export const sum = (points: number[]) => points.reduce((total, value) => total + value, 0)

/** 1 → '1st' */
export const place = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`
