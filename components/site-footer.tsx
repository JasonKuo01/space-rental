import Link from 'next/link'
import { Logo } from './logo'
import { BRAND } from '@/lib/seo'

const COLS = [
  {
    title: '探索',
    links: [
      { href: '/spaces', label: '所有場地' },
      { href: '/categories', label: '場地分類' },
      { href: '/spaces?city=台北市', label: '台北市場地' },
      { href: '/spaces?city=新北市', label: '新北市場地' },
    ],
  },
  {
    title: '服務',
    links: [
      { href: '/how-it-works', label: '租借流程' },
      { href: '/business', label: '企業合作' },
      { href: '/business?kind=partner', label: '場地合作招募' },
      { href: '/faq', label: '常見問題' },
    ],
  },
  {
    title: '關於',
    links: [
      { href: '/about', label: '品牌故事' },
      { href: '/contact', label: '聯絡我們' },
      { href: '/legal/terms', label: '服務條款' },
      { href: '/legal/privacy', label: '隱私權政策' },
      { href: '/legal/cancellation', label: '取消與退款政策' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="bg-obsidian text-cream/80">
      <div className="container grid gap-12 py-16 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs font-serif text-lg text-cream">{BRAND.slogan}</p>
          <p className="mt-3 text-sm">服務地區：台北市、新北市</p>
          <p className="mt-1 text-sm">
            聯絡信箱：<a href={`mailto:${BRAND.email}`} className="hover:text-gold">{BRAND.email}</a>
          </p>
        </div>
        {COLS.map((c) => (
          <div key={c.title}>
            <h2 className="text-sm font-semibold tracking-[0.2em] text-gold">{c.title}</h2>
            <ul className="mt-4 space-y-2.5 text-[0.95rem]">
              {c.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-cream">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-cream/10">
        <div className="container flex flex-col gap-2 py-6 text-xs text-cream/50 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} {BRAND.org}. All rights reserved.</p>
          <p>{BRAND.nameEn}</p>
        </div>
      </div>
    </footer>
  )
}
