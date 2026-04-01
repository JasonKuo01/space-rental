import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Users, Maximize2 } from 'lucide-react'
import type { SpaceWithDetails } from '@/lib/supabase/types'
import { formatPrice } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface SpaceCardProps {
  space: SpaceWithDetails
}

export default function SpaceCard({ space }: SpaceCardProps) {
  const primaryPhoto = space.space_photos?.find(p => p.is_primary) ?? space.space_photos?.[0]
  const minPrice = space.pricing_rules?.length
    ? Math.min(...space.pricing_rules.map(r => r.price_per_hour))
    : null

  return (
    <Link href={`/spaces/${space.id}`}>
      <div className="card overflow-hidden hover:shadow-md transition-shadow duration-200 group">
        {/* 照片 */}
        <div className="relative h-48 bg-warm-100 overflow-hidden">
          {primaryPhoto ? (
            <Image
              src={primaryPhoto.url}
              alt={space.name}
              fill
              className="object-cover group-hover:scale-105 transition-transform duration-300"
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-warm-300">
              <Maximize2 className="w-10 h-10" />
            </div>
          )}
          <div className={cn(
            'absolute top-3 right-3 badge',
            space.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
          )}>
            {space.status === 'active' ? '可預約' : '暫停接單'}
          </div>
        </div>

        {/* 內容 */}
        <div className="p-4">
          <h3 className="font-semibold text-warm-900 text-base mb-1 line-clamp-1">{space.name}</h3>

          {space.address && (
            <div className="flex items-center gap-1 text-warm-500 text-xs mb-3">
              <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="line-clamp-1">{space.address}</span>
            </div>
          )}

          <div className="flex items-center gap-3 text-warm-500 text-xs mb-3">
            {space.capacity && (
              <div className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>最多 {space.capacity} 人</span>
              </div>
            )}
            {space.size_sqm && (
              <div className="flex items-center gap-1">
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{space.size_sqm} 坪</span>
              </div>
            )}
          </div>

          {/* 設施標籤 */}
          {space.facilities?.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {space.facilities.slice(0, 3).map(f => (
                <span key={f} className="badge bg-warm-100 text-warm-600">{f}</span>
              ))}
              {space.facilities.length > 3 && (
                <span className="badge bg-warm-100 text-warm-400">+{space.facilities.length - 3}</span>
              )}
            </div>
          )}

          {/* 價格 */}
          <div className="flex items-end justify-between pt-2 border-t border-warm-100">
            <div>
              {minPrice ? (
                <>
                  <span className="text-brand-500 font-bold text-base">
                    {formatPrice(minPrice)}
                  </span>
                  <span className="text-warm-400 text-xs"> / 小時起</span>
                </>
              ) : (
                <span className="text-warm-400 text-xs">尚未設定價格</span>
              )}
            </div>
            <span className="text-xs text-brand-500 font-medium">查看詳情 →</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
