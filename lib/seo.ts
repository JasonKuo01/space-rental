import type { Metadata } from 'next'
import { SITE_URL } from '@/lib/env'
import type { Faq, Review, SpaceDetail } from '@/lib/types'
import { coverPhoto } from '@/lib/utils'

export const BRAND = {
  name: '退休城邦空間',
  nameEn: 'UNITED RETIRE SPACE',
  org: '退休城邦 UNITED RETIRE',
  slogan: '讓每一個好點子，都有一個發生的地方。',
  description:
    '退休城邦空間提供台北市、新北市會議室、工作坊、教室、讀書會、講座、攝影棚與私人聚會場地租借，線上即時查詢空檔、透明價格、立即預約付款。',
  email: 'hello@unitedretire.space',
}

export function pageMeta(opts: {
  title: string
  description?: string
  path: string
  image?: string | null
  noindex?: boolean
}): Metadata {
  const url = `${SITE_URL}${opts.path}`
  const description = opts.description ?? BRAND.description
  return {
    title: opts.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title: opts.title,
      description,
      url,
      siteName: BRAND.name,
      locale: 'zh_TW',
      type: 'website',
      images: opts.image ? [{ url: opts.image, width: 1600, height: 1067 }] : undefined,
    },
    twitter: { card: 'summary_large_image', title: opts.title, description },
    robots: opts.noindex ? { index: false, follow: false } : undefined,
  }
}

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: BRAND.org,
    alternateName: [BRAND.name, BRAND.nameEn],
    url: SITE_URL,
    logo: `${SITE_URL}/icon.svg`,
    slogan: BRAND.slogan,
    areaServed: ['台北市', '新北市'],
    email: BRAND.email,
  }
}

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: BRAND.name,
    url: SITE_URL,
    inLanguage: 'zh-TW',
    potentialAction: {
      '@type': 'SearchAction',
      target: `${SITE_URL}/spaces?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  }
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
  }
}

export function faqLd(faqs: Pick<Faq, 'question' | 'answer'>[]) {
  if (!faqs.length) return null
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })),
  }
}

export function spaceLd(space: SpaceDetail, reviews: Review[]) {
  const loc = space.location
  const prices = space.plans.filter((p) => p.plan_type === 'hourly').map((p) => p.price_weekday)
  const low = prices.length ? Math.min(...prices) : space.base_hourly_price
  return {
    '@context': 'https://schema.org',
    '@type': ['Place', 'Product'],
    name: space.name,
    description: space.seo_description || space.summary,
    url: `${SITE_URL}/spaces/${space.slug}`,
    image: space.photos.map((p) => p.url).slice(0, 6),
    brand: { '@type': 'Brand', name: BRAND.name },
    maximumAttendeeCapacity: space.capacity_max,
    address: loc
      ? { '@type': 'PostalAddress', streetAddress: loc.address, addressLocality: loc.district, addressRegion: loc.city, addressCountry: 'TW' }
      : undefined,
    geo: loc?.lat && loc?.lng ? { '@type': 'GeoCoordinates', latitude: loc.lat, longitude: loc.lng } : undefined,
    amenityFeature: space.amenities
      .filter((a) => a.amenity)
      .map((a) => ({ '@type': 'LocationFeatureSpecification', name: a.amenity!.name, value: true })),
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'TWD',
      lowPrice: low,
      offerCount: space.plans.length || 1,
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/spaces/${space.slug}`,
    },
    aggregateRating:
      space.rating_count > 0
        ? { '@type': 'AggregateRating', ratingValue: Number(space.rating_avg).toFixed(1), reviewCount: space.rating_count, bestRating: 5 }
        : undefined,
    review: reviews.slice(0, 5).map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.author_name },
      datePublished: r.created_at.slice(0, 10),
      reviewBody: r.content,
      reviewRating: { '@type': 'Rating', ratingValue: r.rating, bestRating: 5 },
    })),
  }
}

export function itemListLd(spaces: { slug: string; name: string; photos?: { url: string; is_cover: boolean; sort_order: number }[] }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: spaces.map((s, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/spaces/${s.slug}`,
      name: s.name,
      image: coverPhoto(s.photos) ?? undefined,
    })),
  }
}
