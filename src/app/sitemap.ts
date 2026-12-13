import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', '/about', '/timeline', '/leaderboard', '/ishaan-jha', '/register'].map((path) => ({
    url: new URL(path, SITE_URL).toString(),
    changeFrequency: path === '/timeline' || path === '/leaderboard' ? 'daily' : 'weekly',
    priority: path === '/' ? 1 : 0.7,
  }))
}
