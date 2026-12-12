import { SpacesListing, type SearchParams } from '@/components/spaces-listing'
import { Breadcrumbs } from '@/components/section'
import { JsonLd } from '@/components/json-ld'
import { breadcrumbLd, pageMeta } from '@/lib/seo'

export async function generateMetadata({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams
  const filtered = Object.keys(sp).length > 0
  return pageMeta({
    title: '探索場地｜台北新北場地租借・會議室・教室・活動空間｜退休城邦空間',
    description: '依日期、時段、人數、類型、設備與預算搜尋台北市、新北市可租場地，即時查看空檔與價格，線上預約付款。',
    path: '/spaces',
    noindex: filtered, // 篩選結果頁不索引，避免重複內容
  })
}

export default async function SpacesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams
  return (
    <div className="container py-10 lg:py-14">
      <JsonLd data={breadcrumbLd([{ name: '首頁', path: '/' }, { name: '探索場地', path: '/spaces' }])} />
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '探索場地' }]} />
      <h1 className="mt-4 font-serif text-3xl font-semibold sm:text-4xl">探索場地</h1>
      <p className="mt-2 text-lg text-ink/80">找到適合你下一場活動的理想空間。</p>
      <div className="mt-10">
        <SpacesListing searchParams={sp} basePath="/spaces" />
      </div>
    </div>
  )
}
