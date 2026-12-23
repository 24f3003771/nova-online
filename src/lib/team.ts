import { SITE_URL } from './site'

/** The students who built the site. Used by every "Built by" line, the About page and the facts for search engines. */
export const ISHAAN = {
  name: 'Ishaan Jha',
  photo: '/team/ishaan-jha.webp',
  linkedin: 'https://www.linkedin.com/in/ishaan-jha-2b6977340/',
}

export const MADHWENDRA = {
  name: 'Madhwendra Shukla',
  photo: '/team/madhwendra.webp',
  linkedin: 'https://www.linkedin.com/in/madhwendra-shukla-77a13920b/',
}

/** What opens when someone taps Ishaan's name */
export const ISHAAN_LINKS = [
  { label: 'LinkedIn', href: ISHAAN.linkedin },
  { label: 'WhatsApp', href: 'https://wa.me/918299147213' },
  { label: 'Instagram', href: 'https://www.instagram.com/i_am_ishaan_jha/' },
]

/** The same for Madhwendra */
export const MADHWENDRA_LINKS = [
  { label: 'LinkedIn', href: MADHWENDRA.linkedin },
]

const iimb = { '@type': 'CollegeOrUniversity', name: 'Indian Institute of Management Bangalore', alternateName: ['IIM Bangalore', 'IIMB'], url: 'https://www.iimb.ac.in/' }

/** schema.org facts. The @id ties mentions on different pages to the same person. */
export const ishaanFacts = {
  '@type': 'Person',
  '@id': `${SITE_URL}/about#ishaan-jha`,
  name: ISHAAN.name,
  image: `${SITE_URL}${ISHAAN.photo}`,
  jobTitle: 'Designer and developer of Nova Online',
  description: 'Ishaan Jha is a BBA DBE student at IIM Bangalore who designed and developed the Nova Online 2026 website.',
  affiliation: iimb,
  knowsAbout: ['Web design', 'Frontend development', 'Next.js', 'React', 'TypeScript'],
  sameAs: [ISHAAN.linkedin],
}

export const madhwendraFacts = {
  '@type': 'Person',
  '@id': `${SITE_URL}/about#madhwendra-shukla`,
  name: MADHWENDRA.name,
  image: `${SITE_URL}${MADHWENDRA.photo}`,
  jobTitle: 'Backend developer of Nova Online',
  affiliation: iimb,
  sameAs: [MADHWENDRA.linkedin],
}
