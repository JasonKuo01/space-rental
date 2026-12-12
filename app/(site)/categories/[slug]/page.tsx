import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getCategories, getCategory } from '@/lib/data/public'
import { breadcrumbLd, pageMeta } from '@/lib/seo'
import { SpacesListing, type SearchParams } from '@/components/spaces-listing'
import { Breadcrumbs } from '@/components/section'
import { JsonLd } from '@/components/json-ld'
import { cn } from '@/lib/utils'

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<SearchParams> }

export async function generateMetadata({ params, searchParams }: Props) {
  const { slug } = await params
  const c = await getCategory(slug)
  if (!c) return {}
  const sp = await searchParams
  return pageMeta({
    title: c.seo_title || `${c.name}租借｜退休城邦空間`,
    description: c.seo_description || c.description || undefined,
    path: `/categories/${c.slug}`,
    image: c.hero_image,
    noindex: Object.keys(sp).length > 0,
  })
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params
  const [c, all, sp] = await Promise.all([getCategory(slug), getCategories(), searchParams])
  if (!c) notFound()
  return (
    <div>
      <JsonLd data={breadcrumbLd([{ name: '首頁', path: '/' }, { name: '場地分類', path: '/categories' }, { name: c.name, path: `/categories/${c.slug}` }])} />
      <section className="bg-cream">
        <div className="container py-12 lg:py-16">
          <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '場地分類', href: '/categories' }, { name: c.name }]} />
          <p className="mt-6 text-sm tracking-[0.25em] text-terracotta">{c.tagline}</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold">{c.name}租借</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink/85">{c.description}</p>
          <nav aria-label="其他分類" className="scrollbar-none -mx-5 mt-8 flex gap-2 overflow-x-auto px-5">
            {all.map((x) => (
              <Link
                key={x.slug}
                href={`/categories/${x.slug}`}
                aria-current={x.slug === c.slug ? 'page' : undefined}
                className={cn('whitespace-nowrap rounded-full border px-4 py-1.5 text-sm', x.slug === c.slug ? 'border-obsidian bg-obsidian text-cream' : 'border-border bg-white hover:border-obsidian')}
              >
                {x.name}
              </Link>
            ))}
          </nav>
        </div>
      </section>
      <div className="container py-10">
        <SpacesListing searchParams={sp} basePath={`/categories/${c.slug}`} fixedCategory={c.slug} />
      </div>
    </div>
  )
}
