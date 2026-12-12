import { Mail, MapPin, Clock } from 'lucide-react'
import { BRAND, pageMeta } from '@/lib/seo'
import { InquiryForm } from '@/components/inquiry-form'
import { Breadcrumbs } from '@/components/section'
import { getLocations } from '@/lib/data/public'

export const metadata = pageMeta({ title: '聯絡我們｜退休城邦空間', description: '對場地租借有任何問題，歡迎與退休城邦空間聯繫。', path: '/contact' })

export default async function ContactPage() {
  const locations = await getLocations()
  return (
    <div className="container py-10 lg:py-14">
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '聯絡我們' }]} />
      <div className="mt-6 grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h1 className="font-serif text-4xl font-semibold">聯絡我們</h1>
          <p className="mt-4 text-lg text-ink/85">有任何問題或建議，歡迎留言，我們將盡快回覆。</p>
          <ul className="mt-8 space-y-4">
            <li className="flex gap-3"><Mail className="mt-1 size-5 text-terracotta" /><a href={`mailto:${BRAND.email}`} className="hover:underline">{BRAND.email}</a></li>
            <li className="flex gap-3"><Clock className="mt-1 size-5 text-terracotta" />客服時間：週一至週五 10:00–18:00</li>
          </ul>
          <h2 className="mt-10 font-semibold">據點</h2>
          <ul className="mt-3 space-y-3">
            {locations.map((l) => (
              <li key={l.id} className="flex gap-3"><MapPin className="mt-1 size-5 shrink-0 text-terracotta" /><span><strong>{l.name}</strong><br />{l.address}</span></li>
            ))}
          </ul>
        </div>
        <InquiryForm defaultKind="contact" />
      </div>
    </div>
  )
}
