import { NextResponse, type NextRequest } from 'next/server'
import { searchSpaces } from '@/lib/data/public'
import { parseFilters } from '@/components/spaces-listing'
import { coverPhoto } from '@/lib/utils'
import { SITE_URL } from '@/lib/env'

/** GET /api/spaces：公開場地搜尋 API（參數同 /spaces 頁面） */
export async function GET(req: NextRequest) {
  const sp: Record<string, string | string[]> = {}
  req.nextUrl.searchParams.forEach((v, k) => {
    sp[k] = sp[k] ? ([] as string[]).concat(sp[k], v) : v
  })
  const { items, total } = await searchSpaces(parseFilters(sp))
  return NextResponse.json({
    total,
    items: items.map((s) => ({
      slug: s.slug,
      name: s.name,
      url: `${SITE_URL}/spaces/${s.slug}`,
      city: s.location?.city,
      district: s.location?.district,
      capacity_max: s.capacity_max,
      area_ping: s.area_ping,
      hourly_price_from: s.base_hourly_price,
      rating: s.rating_count ? Number(s.rating_avg) : null,
      image: coverPhoto(s.photos),
      categories: s.categories.map((c) => c.category?.slug).filter(Boolean),
    })),
  })
}
