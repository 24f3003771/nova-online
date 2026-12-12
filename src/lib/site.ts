import type { Metadata } from 'next'

/** The public address. Set NEXT_PUBLIC_SITE_URL once the site has its own domain. Vercel fills in the rest. */
export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')

export const SITE_NAME = 'Nova Online 2026'

const card = {
  url: '/share.jpg',
  width: 1200,
  height: 630,
  alt: 'Nova Online 26, the BBA DBE fest of IIM Bangalore: a drawing of the campus with fest banners, an auto rickshaw, a dog and a cat',
}

/** Title, description and the one true address of a page, for search results and shared links. */
export function pageMeta(path: string, title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'en_IN', type: 'website', images: [card] },
    twitter: { card: 'summary_large_image', title, description, images: [card] },
  }
}
