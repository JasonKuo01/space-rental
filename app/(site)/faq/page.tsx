import { getFaqs } from '@/lib/data/public'
import { faqLd, pageMeta } from '@/lib/seo'
import { FaqAccordion } from '@/components/ui/accordion'
import { Breadcrumbs } from '@/components/section'
import { JsonLd } from '@/components/json-ld'

export const metadata = pageMeta({
  title: '常見問題｜場地預約、付款、取消退款｜退休城邦空間',
  description: '如何預約場地、付款方式、取消退款、發票統編、自備餐點等場地租借常見問題。',
  path: '/faq',
})

const TOPICS: Record<string, string> = { booking: '預約', payment: '付款與發票', cancel: '取消與退款', space: '場地使用', business: '企業合作', general: '其他' }

export default async function FaqPage() {
  const faqs = await getFaqs()
  const groups = Object.entries(TOPICS)
    .map(([k, label]) => ({ k, label, items: faqs.filter((f) => f.topic === k) }))
    .filter((g) => g.items.length)
  return (
    <div className="container max-w-3xl py-10 lg:py-14">
      <JsonLd data={faqLd(faqs)} />
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '常見問題' }]} />
      <h1 className="mt-4 font-serif text-4xl font-semibold">常見問題</h1>
      {groups.map((g) => (
        <section key={g.k} className="mt-10">
          <h2 className="text-lg font-semibold text-terracotta">{g.label}</h2>
          <FaqAccordion items={g.items} className="mt-2" />
        </section>
      ))}
      <p className="mt-12 text-ink/80">找不到答案嗎？<a href="/contact" className="text-terracotta underline">聯絡我們</a></p>
    </div>
  )
}
