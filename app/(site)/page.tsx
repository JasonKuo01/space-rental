import Link from 'next/link'
import { ArrowRight, CalendarCheck, CreditCard, MapPin, Search, ShieldCheck, Sparkles, Receipt, Building2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SpaceCard } from '@/components/space-card'
import { SpaceImage } from '@/components/space-image'
import { HeroSearch } from '@/components/search-form'
import { SectionHeading, Stars } from '@/components/section'
import { FaqAccordion } from '@/components/ui/accordion'
import { DynIcon } from '@/components/icons'
import { JsonLd } from '@/components/json-ld'
import { getAmenities, getApprovedReviews, getCategories, getFaqs, getFeaturedSpaces, getLocations, getPopularSpaces } from '@/lib/data/public'
import { BRAND, faqLd, organizationLd, pageMeta, websiteLd } from '@/lib/seo'
import { coverPhoto, formatDate } from '@/lib/utils'

export const metadata = pageMeta({
  title: `${BRAND.name}｜台北新北場地租借・會議室・教室・活動空間`,
  path: '/',
})

const SCENARIOS = [
  { title: '讀書會與社群聚會', text: '溫暖燈光、舒適座椅，讓每一次交流都自在。', category: 'book-club', people: '8–16 人' },
  { title: '講師工作坊', text: '大型工作桌與水槽，動手做的課程不再受限。', category: 'workshop', people: '10–24 人' },
  { title: '企業教育訓練', text: '教室型座位、投影與麥克風一應俱全。', category: 'classroom', people: '20–40 人' },
  { title: '品牌發表與快閃', text: '臨街展演空間，讓品牌自然被看見。', category: 'brand-event', people: '20–40 人' },
  { title: '講座與論壇', text: '劇院型座位與直播設備，一場好演講的舞台。', category: 'seminar', people: '30–60 人' },
  { title: '創作者拍攝', text: '自然光與多種背景，商品攝影與 Podcast 一次完成。', category: 'studio', people: '1–10 人' },
]

const FEATURES = [
  { icon: CalendarCheck, title: '即時查詢空檔', text: '每個場地的可預約時段即時更新，選好時間即可預約，不必來回詢問。' },
  { icon: Receipt, title: '價格清楚透明', text: '平日、假日、晚間與方案價格完整公開，預約前即可看到總金額明細。' },
  { icon: MapPin, title: '捷運步行可達', text: '據點位於台北市、新北市捷運站周邊，讓參與者輕鬆抵達。' },
  { icon: ShieldCheck, title: '安心付款保障', text: '串接綠界、藍新金流，支援信用卡、ATM 與超商代碼，可開立統編發票。' },
]

const STEPS = [
  { icon: Search, title: '搜尋場地', text: '依日期、時段、人數與類型篩選適合的空間。' },
  { icon: CalendarCheck, title: '選擇時段', text: '查看即時空檔，選擇方案並確認價格明細。' },
  { icon: CreditCard, title: '線上付款', text: '填寫聯絡資訊，透過安全金流完成付款。' },
  { icon: Sparkles, title: '開始活動', text: '收到確認信與入場資訊，讓好點子在這裡發生。' },
]

export default async function HomePage() {
  const [categories, featured, popular, amenities, reviews, faqs, locations] = await Promise.all([
    getCategories(),
    getFeaturedSpaces(6),
    getPopularSpaces(4),
    getAmenities(),
    getApprovedReviews({ limit: 6 }),
    getFaqs(),
    getLocations(),
  ])
  const heroImage = coverPhoto(featured[0]?.photos) ?? null
  const cities = [...new Set(locations.map((l) => l.city))]
  const amenityGroups = amenities.reduce<Record<string, typeof amenities>>((acc, a) => {
    ;(acc[a.group_name] ??= []).push(a)
    return acc
  }, {})

  return (
    <>
      <JsonLd data={organizationLd()} />
      <JsonLd data={websiteLd()} />
      <JsonLd data={faqLd(faqs)} />

      {/* 1. Hero */}
      <section className="relative isolate overflow-hidden bg-obsidian">
        <div className="absolute inset-0 -z-10 opacity-70">
          <SpaceImage src={heroImage} alt={featured[0]?.name ?? '退休城邦空間'} priority sizes="100vw" />
        </div>
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-obsidian/90 via-obsidian/60 to-obsidian/20" />
        <div className="container pb-36 pt-24 sm:pt-32 lg:pb-44 lg:pt-40">
          <p className="text-sm tracking-[0.35em] text-gold">UNITED RETIRE SPACE</p>
          <h1 className="mt-5 max-w-3xl font-serif text-4xl font-semibold leading-tight text-cream text-balance sm:text-5xl lg:text-6xl">
            讓每一個好點子，<br className="hidden sm:block" />
            都有一個發生的地方。
          </h1>
          <p className="mt-6 max-w-xl text-lg text-cream/85 sm:text-xl">從讀書會、工作坊到品牌活動，找到適合你的理想空間。</p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="gold">
              <Link href="/spaces">
                探索所有場地 <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="cream">
              <Link href={featured[0] ? `/spaces/${featured[0].slug}#booking` : '/spaces'}>立即預約</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 3. 搜尋 */}
      <section className="container relative z-10 -mt-24 lg:-mt-20" aria-labelledby="search-title">
        <h2 id="search-title" className="sr-only">搜尋場地</h2>
        <HeroSearch categories={categories} cities={cities.length ? cities : ['台北市', '新北市']} />
      </section>

      {/* 2. 品牌介紹 */}
      <section className="container grid gap-10 py-24 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <SectionHeading eyebrow="ABOUT US" title="一個讓人與想法相遇的共享空間平台" />
        <div className="space-y-5 text-lg leading-relaxed text-ink">
          <p>
            退休城邦 UNITED RETIRE 相信，好的空間能讓人放鬆、專注，也讓想法自然發生。我們在台北市與新北市打造結合空間租借、活動舉辦、知識交流與品牌合作的平台。
          </p>
          <p>無論你是講師、讀書會主辦人、企業團隊，或想為重要的人辦一場聚會，都能在這裡找到剛剛好的空間。</p>
          <Link href="/about" className="inline-flex items-center gap-1 font-medium text-terracotta hover:underline">
            了解品牌故事 <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>

      {/* 4. 分類 */}
      <section className="bg-cream py-24">
        <div className="container">
          <SectionHeading eyebrow="CATEGORIES" title="依活動類型找空間" description="八種空間類型，對應你的每一種活動需求。" />
          <ul className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-4">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/categories/${c.slug}`} className="group flex h-full flex-col rounded-lg bg-white p-6 ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-soft">
                  <span className="flex size-11 items-center justify-center rounded-full bg-cream text-terracotta">
                    <DynIcon name={c.icon} className="size-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-semibold">{c.name}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{c.tagline}</p>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. 精選 */}
      <section className="container py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeading eyebrow="FEATURED" title="精選場地" description="由團隊親自挑選，設計與機能兼具的空間。" />
          <Button asChild variant="outline">
            <Link href="/spaces">查看全部場地</Link>
          </Button>
        </div>
        {featured.length ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((s, i) => (
              <SpaceCard key={s.id} space={s} priority={i < 3} />
            ))}
          </div>
        ) : (
          <p className="mt-10 text-muted-foreground">場地即將上架，敬請期待。</p>
        )}
      </section>

      {/* 6. 熱門 */}
      {popular.length > 0 && (
        <section className="bg-sand/60 py-24">
          <div className="container">
            <SectionHeading eyebrow="POPULAR" title="熱門場地" description="最多主辦人選擇的空間。" />
            <ol className="mt-12 grid gap-6 md:grid-cols-2">
              {popular.map((s, i) => (
                <li key={s.id}>
                  <Link href={`/spaces/${s.slug}`} className="group flex gap-5 rounded-lg bg-white p-4 ring-1 ring-border hover:shadow-soft">
                    <div className="relative aspect-square w-28 shrink-0 overflow-hidden rounded-md sm:w-36">
                      <SpaceImage src={coverPhoto(s.photos)} alt={s.name} sizes="144px" />
                    </div>
                    <div className="flex flex-col justify-center">
                      <span className="font-serif text-3xl text-gold">0{i + 1}</span>
                      <h3 className="mt-1 font-serif text-xl font-semibold group-hover:text-terracotta">{s.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {s.location?.district}・{s.capacity_max} 人・NT${s.base_hourly_price.toLocaleString()} / 小時起
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* 7. 使用情境 */}
      <section className="container py-24">
        <SectionHeading eyebrow="SCENARIOS" title="你想舉辦什麼樣的活動？" align="center" />
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SCENARIOS.map((s) => (
            <Link key={s.title} href={`/categories/${s.category}`} className="group rounded-lg border border-border p-7 transition hover:border-gold hover:bg-cream/50">
              <p className="text-sm text-terracotta">{s.people}</p>
              <h3 className="mt-2 font-serif text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-ink/80">{s.text}</p>
              <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium group-hover:text-terracotta">
                推薦場地 <ArrowRight className="size-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 8. 特色 */}
      <section className="bg-obsidian py-24 text-cream">
        <div className="container">
          <SectionHeading eyebrow="WHY US" title="為什麼選擇退休城邦空間" className="[&_h2]:text-cream [&_p]:text-gold" />
          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title}>
                <f.icon className="size-8 text-gold" aria-hidden />
                <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
                <p className="mt-2 text-cream/70">{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. 設備 */}
      {amenities.length > 0 && (
        <section className="container py-24">
          <SectionHeading eyebrow="AMENITIES" title="完善設備，專心辦好活動" description="各場地設備依實際配置標示於場地頁面。" />
          <div className="mt-12 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {Object.entries(amenityGroups).map(([group, items]) => (
              <div key={group} className="rounded-lg bg-cream/60 p-6">
                <h3 className="font-semibold">{group}</h3>
                <ul className="mt-4 grid grid-cols-2 gap-3 text-[0.95rem]">
                  {items.map((a) => (
                    <li key={a.id} className="flex items-center gap-2">
                      <DynIcon name={a.icon} className="size-4 text-terracotta" />
                      {a.name}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 10. 流程 */}
      <section className="bg-cream py-24">
        <div className="container">
          <SectionHeading eyebrow="HOW IT WORKS" title="四個步驟，輕鬆完成預約" align="center" />
          <ol className="mt-14 grid gap-8 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-white ring-1 ring-border">
                  <s.icon className="size-7 text-terracotta" aria-hidden />
                </span>
                <p className="mt-4 text-sm text-gold">STEP {i + 1}</p>
                <h3 className="mt-1 font-serif text-xl font-semibold">{s.title}</h3>
                <p className="mt-2 text-ink/80">{s.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-12 text-center">
            <Button asChild variant="outline">
              <Link href="/how-it-works">完整租借說明</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* 11. 評價 */}
      <section className="container py-24">
        <SectionHeading eyebrow="REVIEWS" title="租客怎麼說" />
        {reviews.length ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.id} className="flex flex-col rounded-lg bg-white p-7 ring-1 ring-border">
                <Stars value={r.rating} />
                <blockquote className="mt-4 flex-1 leading-relaxed text-ink">「{r.content}」</blockquote>
                <figcaption className="mt-5 text-sm text-muted-foreground">
                  {r.author_name}・{r.space ? <Link href={`/spaces/${r.space.slug}`} className="hover:underline">{r.space.name}</Link> : null}・{formatDate(r.created_at, false)}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <p className="mt-8 max-w-xl text-ink/80">評價僅開放給完成預約的租客撰寫。歡迎成為第一位分享使用心得的主辦人。</p>
        )}
      </section>

      {/* 12. FAQ */}
      {faqs.length > 0 && (
        <section className="bg-sand/50 py-24">
          <div className="container grid gap-12 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <SectionHeading eyebrow="FAQ" title="常見問題" />
              <Link href="/faq" className="mt-6 inline-flex items-center gap-1 font-medium text-terracotta hover:underline">
                查看全部問題 <ArrowRight className="size-4" />
              </Link>
            </div>
            <FaqAccordion items={faqs.slice(0, 6)} />
          </div>
        </section>
      )}

      {/* 13. 企業合作 */}
      <section className="container py-24">
        <div className="grid overflow-hidden rounded-2xl bg-terracotta text-cream lg:grid-cols-[1.4fr_1fr]">
          <div className="p-10 sm:p-14">
            <Building2 className="size-9 text-gold" aria-hidden />
            <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-4xl">企業與品牌合作</h2>
            <p className="mt-4 max-w-xl text-lg text-cream/85">
              教育訓練包套、長期租用、月結請款、品牌活動企劃與場地合作，專人為你規劃最適合的方案。
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild variant="gold" size="lg">
                <Link href="/business">洽詢企業方案</Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="border-cream/40 text-cream hover:bg-cream/10">
                <Link href="/business?kind=partner">成為合作場地</Link>
              </Button>
            </div>
          </div>
          <div className="relative hidden min-h-[280px] lg:block">
            <SpaceImage src={coverPhoto(featured[1]?.photos)} alt="企業活動空間" sizes="40vw" />
          </div>
        </div>
      </section>
    </>
  )
}
