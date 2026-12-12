import { Briefcase, CalendarRange, Handshake, Receipt } from 'lucide-react'
import { pageMeta } from '@/lib/seo'
import { InquiryForm } from '@/components/inquiry-form'
import { Breadcrumbs } from '@/components/section'

export const metadata = pageMeta({
  title: '企業合作｜教育訓練包套・長期租用・品牌活動｜退休城邦空間',
  description: '企業教育訓練、長期租用、月結請款、品牌活動企劃與場地合作招募，填寫需求專人 1–2 個工作天回覆。',
  path: '/business',
})

const ITEMS = [
  { icon: CalendarRange, title: '長期租用優惠', text: '固定週期課程、每月例會，享長期租用專屬價格。' },
  { icon: Receipt, title: '月結請款', text: '企業客戶可申請月結，統一開立發票，簡化核銷流程。' },
  { icon: Briefcase, title: '教育訓練包套', text: '場地、設備、茶點與現場人員一次搞定。' },
  { icon: Handshake, title: '場地合作', text: '擁有閒置空間？加入退休城邦成為合作場地，共享客源與系統。' },
]

export default async function BusinessPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams
  return (
    <div className="container py-10 lg:py-14">
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '企業合作' }]} />
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="text-sm tracking-[0.25em] text-terracotta">FOR BUSINESS</p>
          <h1 className="mt-2 font-serif text-4xl font-semibold leading-snug">企業與品牌合作</h1>
          <p className="mt-4 text-lg text-ink/85">從一場新品發表到一整年的教育訓練，我們提供彈性的場地方案與專人規劃服務。</p>
          <ul className="mt-10 space-y-7">
            {ITEMS.map((i) => (
              <li key={i.title} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-cream text-terracotta"><i.icon className="size-5" /></span>
                <div>
                  <h2 className="font-semibold">{i.title}</h2>
                  <p className="text-ink/80">{i.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <InquiryForm defaultKind={kind === 'partner' ? 'partner' : 'enterprise'} />
      </div>
    </div>
  )
}
