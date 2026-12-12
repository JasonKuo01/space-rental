import { Breadcrumbs } from './section'

export function ProsePage({ title, crumb, updated, children }: { title: string; crumb: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="container max-w-3xl py-10 lg:py-14">
      <Breadcrumbs items={[{ name: '首頁', href: '/' }, { name: crumb }]} />
      <h1 className="mt-4 font-serif text-4xl font-semibold">{title}</h1>
      {updated && <p className="mt-2 text-sm text-muted-foreground">最後更新：{updated}</p>}
      <div className="prose prose-stone mt-8 max-w-none prose-headings:font-serif prose-a:text-terracotta prose-li:my-1">{children}</div>
    </div>
  )
}
