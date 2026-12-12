import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/about', '/timeline', '/register'].map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === '/timeline' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }))
}
