import 'server-only'
import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { isSupabaseConfigured } from '@/lib/env'
import { taipeiISO } from '@/lib/utils'
import type { Amenity, Category, Faq, Location, Review, SpaceCardData, SpaceDetail } from '@/lib/types'

export const CARD_SELECT =
  '*, location:locations(name,city,district,slug), photos:space_photos(url,alt,sort_order,is_cover), categories:space_categories(category:categories(slug,name))'

async function db() {
  if (!isSupabaseConfigured()) return null
  return createClient()
}

function logErr(where: string, error: unknown) {
  if (error) console.error(`[data:${where}]`, error)
}

export const getCategories = cache(async (): Promise<Category[]> => {
  const s = await db()
  if (!s) return []
  const { data, error } = await s.from('categories').select('*').eq('is_active', true).order('sort_order')
  logErr('categories', error)
  return (data as Category[]) ?? []
})

export const getCategory = cache(async (slug: string): Promise<Category | null> => {
  const s = await db()
  if (!s) return null
  const { data } = await s.from('categories').select('*').eq('slug', slug).eq('is_active', true).maybeSingle()
  return (data as Category) ?? null
})

export const getLocations = cache(async (): Promise<Location[]> => {
  const s = await db()
  if (!s) return []
  const { data, error } = await s.from('locations').select('*').eq('is_active', true).order('sort_order')
  logErr('locations', error)
  return (data as Location[]) ?? []
})

export const getAmenities = cache(async (): Promise<Amenity[]> => {
  const s = await db()
  if (!s) return []
  const { data, error } = await s.from('amenities').select('*').order('sort_order')
  logErr('amenities', error)
  return (data as Amenity[]) ?? []
})

export type SpaceSort = 'recommended' | 'price_asc' | 'price_desc' | 'popular' | 'newest'

export interface SpaceFilters {
  q?: string
  date?: string
  start?: string
  end?: string
  attendees?: number
  category?: string
  amenities?: string[]
  budget?: number
  city?: string
  district?: string
  location?: string
  sort?: SpaceSort
  page?: number
  pageSize?: number
}

export async function searchSpaces(f: SpaceFilters): Promise<{ items: SpaceCardData[]; total: number }> {
  const s = await db()
  if (!s) return { items: [], total: 0 }
  const pageSize = f.pageSize ?? 12
  const page = Math.max(1, f.page ?? 1)

  // 以子查詢縮小範圍（交集）
  let ids: string[] | null = null
  const intersect = (next: string[]) => {
    ids = ids === null ? next : ids.filter((x) => next.includes(x))
  }

  if (f.category) {
    const { data } = await s
      .from('space_categories')
      .select('space_id, categories!inner(slug)')
      .eq('categories.slug', f.category)
    intersect((data ?? []).map((r: { space_id: string }) => r.space_id))
  }
  if (f.amenities?.length) {
    const { data } = await s
      .from('space_amenities')
      .select('space_id, amenities!inner(slug)')
      .in('amenities.slug', f.amenities)
    const counts = new Map<string, number>()
    for (const r of (data ?? []) as { space_id: string }[]) counts.set(r.space_id, (counts.get(r.space_id) ?? 0) + 1)
    intersect([...counts].filter(([, n]) => n >= f.amenities!.length).map(([id]) => id))
  }
  if (f.date && f.start && f.end && f.end > f.start) {
    const { data, error } = await s.rpc('available_space_ids', {
      p_starts_at: taipeiISO(f.date, f.start),
      p_ends_at: taipeiISO(f.date, f.end),
    })
    logErr('available', error)
    intersect(((data as string[] | null) ?? []).map(String))
  }

  let query = s.from('spaces').select(CARD_SELECT, { count: 'exact' }).eq('status', 'published')
  if (ids !== null) query = query.in('id', (ids as string[]).length ? (ids as string[]) : ['00000000-0000-0000-0000-000000000000'])
  if (f.attendees) query = query.gte('capacity_max', f.attendees)
  if (f.budget) query = query.lte('base_hourly_price', f.budget)
  if (f.q) {
    const term = f.q.replace(/[%,()]/g, ' ').trim()
    if (term) query = query.or(`name.ilike.%${term}%,summary.ilike.%${term}%,subtitle.ilike.%${term}%`)
  }
  if (f.city || f.district || f.location) {
    let lq = s.from('locations').select('id').eq('is_active', true)
    if (f.city) lq = lq.eq('city', f.city)
    if (f.district) lq = lq.eq('district', f.district)
    if (f.location) lq = lq.eq('slug', f.location)
    const { data } = await lq
    const locIds = (data ?? []).map((r: { id: string }) => r.id)
    query = query.in('location_id', locIds.length ? locIds : ['00000000-0000-0000-0000-000000000000'])
  }

  switch (f.sort) {
    case 'price_asc':
      query = query.order('base_hourly_price', { ascending: true })
      break
    case 'price_desc':
      query = query.order('base_hourly_price', { ascending: false })
      break
    case 'popular':
      query = query.order('popularity_score', { ascending: false })
      break
    case 'newest':
      query = query.order('published_at', { ascending: false, nullsFirst: false })
      break
    default:
      query = query
        .order('is_featured', { ascending: false })
        .order('rating_avg', { ascending: false })
        .order('popularity_score', { ascending: false })
  }
  query = query.order('id').range((page - 1) * pageSize, page * pageSize - 1)

  const { data, count, error } = await query
  logErr('search', error)
  return { items: (data as unknown as SpaceCardData[]) ?? [], total: count ?? 0 }
}

export const getFeaturedSpaces = cache(async (limit = 6) => {
  const s = await db()
  if (!s) return []
  const { data, error } = await s
    .from('spaces')
    .select(CARD_SELECT)
    .eq('status', 'published')
    .eq('is_featured', true)
    .order('popularity_score', { ascending: false })
    .limit(limit)
  logErr('featured', error)
  return (data as unknown as SpaceCardData[]) ?? []
})

export const getPopularSpaces = cache(async (limit = 4) => {
  const s = await db()
  if (!s) return []
  const { data, error } = await s
    .from('spaces')
    .select(CARD_SELECT)
    .eq('status', 'published')
    .order('popularity_score', { ascending: false })
    .limit(limit)
  logErr('popular', error)
  return (data as unknown as SpaceCardData[]) ?? []
})

export const getSpaceBySlug = cache(async (slug: string): Promise<SpaceDetail | null> => {
  const s = await db()
  if (!s) return null
  const { data, error } = await s
    .from('spaces')
    .select(
      '*, location:locations(*), photos:space_photos(*), categories:space_categories(category:categories(slug,name)), plans:space_plans(*), opening_hours:space_opening_hours(*), amenities:space_amenities(note, amenity:amenities(*))',
    )
    .eq('slug', slug)
    .maybeSingle()
  logErr('space', error)
  if (!data) return null
  const d = data as unknown as SpaceDetail
  d.photos.sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order)
  d.plans = d.plans.filter((p) => p.is_active).sort((a, b) => a.sort_order - b.sort_order)
  d.opening_hours.sort((a, b) => a.weekday - b.weekday)
  d.amenities.sort((a, b) => (a.amenity?.sort_order ?? 0) - (b.amenity?.sort_order ?? 0))
  return d
})

export async function getRelatedSpaces(space: SpaceDetail, limit = 3) {
  const s = await db()
  if (!s) return []
  const catSlugs = space.categories.map((c) => c.category?.slug).filter(Boolean) as string[]
  let ids: string[] = []
  if (catSlugs.length) {
    const { data } = await s
      .from('space_categories')
      .select('space_id, categories!inner(slug)')
      .in('categories.slug', catSlugs)
    ids = [...new Set((data ?? []).map((r: { space_id: string }) => r.space_id))].filter((x) => x !== space.id)
  }
  let q = s.from('spaces').select(CARD_SELECT).eq('status', 'published').neq('id', space.id)
  if (ids.length) q = q.in('id', ids)
  const { data } = await q.order('popularity_score', { ascending: false }).limit(limit)
  return (data as unknown as SpaceCardData[]) ?? []
}

export const getFaqs = cache(async (spaceId?: string): Promise<Faq[]> => {
  const s = await db()
  if (!s) return []
  let q = s.from('faqs').select('*').eq('is_active', true)
  q = spaceId ? q.eq('space_id', spaceId) : q.is('space_id', null)
  const { data } = await q.order('sort_order')
  return (data as Faq[]) ?? []
})

export async function getApprovedReviews(opts: { spaceId?: string; limit?: number } = {}) {
  const s = await db()
  if (!s) return []
  let q = s
    .from('reviews')
    .select('*, space:spaces(name, slug)')
    .eq('status', 'approved')
    .order('created_at', { ascending: false })
    .limit(opts.limit ?? 6)
  if (opts.spaceId) q = q.eq('space_id', opts.spaceId)
  else q = q.gte('rating', 4)
  const { data } = await q
  return (data as (Review & { space: { name: string; slug: string } | null })[]) ?? []
}

export async function getAllPublishedSlugs() {
  const s = await db()
  if (!s) return []
  const { data } = await s.from('spaces').select('slug, updated_at').eq('status', 'published')
  return (data as { slug: string; updated_at: string }[]) ?? []
}
