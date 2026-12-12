import { cn } from '@/lib/utils'

export function SectionHeading({ eyebrow, title, description, align = 'left', className }: { eyebrow?: string; title: string; description?: string; align?: 'left' | 'center'; className?: string }) {
  return (
    <div className={cn('max-w-2xl', align === 'center' && 'mx-auto text-center', className)}>
      {eyebrow && <p className="text-sm font-medium tracking-[0.25em] text-terracotta">{eyebrow}</p>}
      <h2 className="mt-2 font-serif text-3xl font-semibold leading-snug text-obsidian sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-lg text-ink/80">{description}</p>}
    </div>
  )
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="麵包屑" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden>/</span>}
            {it.href ? (
              <a href={it.href} className="hover:text-obsidian hover:underline">
                {it.name}
              </a>
            ) : (
              <span aria-current="page" className="text-ink">
                {it.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn('inline-flex text-gold', className)} aria-label={`${value} 顆星`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" className={cn('size-4', i <= Math.round(value) ? 'fill-current' : 'fill-sand')} aria-hidden>
          <path d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  )
}

export function Pagination({ page, total, pageSize, makeHref }: { page: number; total: number; pageSize: number; makeHref: (p: number) => string }) {
  const pages = Math.ceil(total / pageSize)
  if (pages <= 1) return null
  return (
    <nav aria-label="分頁" className="mt-10 flex justify-center gap-2">
      {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
        <a
          key={p}
          href={makeHref(p)}
          aria-current={p === page ? 'page' : undefined}
          className={cn('flex size-10 items-center justify-center rounded-full border text-sm', p === page ? 'border-obsidian bg-obsidian text-cream' : 'border-border bg-white hover:border-obsidian')}
        >
          {p}
        </a>
      ))}
    </nav>
  )
}
