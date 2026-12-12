import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/env'
import { getAllPublishedSlugs, getCategories } from '@/lib/data/public'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [spaces, categories] = await Promise.all([getAllPublishedSlugs().catch(() => []), getCategories().catch(() => [])])
  const now = new Date()
  const staticPages = ['', '/spaces', '/categories', '/how-it-works', '/business', '/faq', '/about', '/contact', '/legal/terms', '/legal/privacy', '/legal/cancellation']
  return [
    ...staticPages.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 })),
    ...categories.map((c) => ({ url: `${SITE_URL}/categories/${c.slug}`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...spaces.map((s) => ({ url: `${SITE_URL}/spaces/${s.slug}`, lastModified: new Date(s.updated_at), changeFrequency: 'daily' as const, priority: 0.9 })),
  ]
}
