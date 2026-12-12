import Link from 'next/link'
import { getCategories } from '@/lib/data/public'
import { pageMeta } from '@/lib/seo'
import { Breadcrumbs, SectionHeading } from '@/components/section'
import { DynIcon } from '@/components/icons'

export const metadata = pageMeta({
  title: '場地分類｜會議室、教室、講座、工作坊、攝影棚租借｜退休城邦空間',
  description: '會議空間、工作坊、課程教室、讀書會、品牌活動、講座、拍攝創作與私人聚會，八大場地類型一次找齊。',
  path: '/categories',
})

export default async function CategoriesPage() {
  const categories = await getCategories()
  return (
    <div className="container py-10 lg:py-14">
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: '場地分類' }]} />
      <SectionHeading className="mt-4" title="場地分類" description="依你的活動類型，快速找到合適的空間。" />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {categories.map((c) => (
          <Link key={c.slug} href={`/categories/${c.slug}`} className="group rounded-lg bg-white p-7 ring-1 ring-border hover:shadow-soft">
            <DynIcon name={c.icon} className="size-7 text-terracotta" />
            <h2 className="mt-4 font-serif text-xl font-semibold group-hover:text-terracotta">{c.name}</h2>
            <p className="mt-1 text-sm text-terracotta/90">{c.tagline}</p>
            <p className="mt-3 text-[0.95rem] text-ink/80">{c.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
