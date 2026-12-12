import Link from 'next/link'
import { MapPin, Star, Users, Maximize } from 'lucide-react'
import { SpaceImage } from './space-image'
import { coverPhoto, formatPrice } from '@/lib/utils'
import type { SpaceCardData } from '@/lib/types'

export function SpaceCard({ space, priority }: { space: SpaceCardData; priority?: boolean }) {
  const cover = coverPhoto(space.photos)
  return (
    <article className="group flex flex-col overflow-hidden rounded-lg bg-white ring-1 ring-border transition-shadow hover:shadow-soft">
      <Link href={`/spaces/${space.slug}`} className="relative block aspect-[4/3] overflow-hidden" tabIndex={-1} aria-hidden>
        <SpaceImage src={cover} alt={space.name} priority={priority} className="transition-transform duration-700 group-hover:scale-[1.03]" />
        {space.is_featured && (
          <span className="absolute left-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-obsidian">精選場地</span>
        )}
        {!space.instant_book && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1 text-xs text-ink">需審核</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4" aria-hidden />
          {space.location ? `${space.location.city}${space.location.district}・${space.location.name}` : '—'}
        </div>
        <h3 className="mt-1.5 font-serif text-xl font-semibold text-obsidian">
          <Link href={`/spaces/${space.slug}`} className="after:absolute after:inset-0 hover:text-terracotta focus:outline-none">
            <span className="relative">{space.name}</span>
          </Link>
        </h3>
        {space.subtitle && <p className="mt-1 text-[0.95rem] text-ink/80">{space.subtitle}</p>}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
          <span className="inline-flex items-center gap-1">
            <Users className="size-4" aria-hidden /> {space.capacity_max} 人
          </span>
          {space.area_ping && (
            <span className="inline-flex items-center gap-1">
              <Maximize className="size-4" aria-hidden /> {Number(space.area_ping)} 坪
            </span>
          )}
          {space.rating_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Star className="size-4 fill-gold text-gold" aria-hidden /> {Number(space.rating_avg).toFixed(1)}（{space.rating_count}）
            </span>
          )}
        </div>
        {space.highlights?.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {space.highlights.slice(0, 3).map((h) => (
              <li key={h} className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-ink">
                {h}
              </li>
            ))}
          </ul>
        )}
        <div className="relative mt-auto flex items-end justify-between pt-5">
          <p>
            <span className="text-2xl font-semibold text-obsidian">{formatPrice(space.base_hourly_price)}</span>
            <span className="text-sm text-muted-foreground"> / 小時起</span>
          </p>
          <span className="rounded-full border border-obsidian/20 px-4 py-1.5 text-sm font-medium text-obsidian transition-colors group-hover:bg-obsidian group-hover:text-cream">
            查看詳情
          </span>
        </div>
      </div>
    </article>
  )
}
