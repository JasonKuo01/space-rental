import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Image from 'next/image'
import type { SpaceWithDetails } from '@/lib/supabase/types'
import { MapPin, Users, Maximize2, Phone } from 'lucide-react'
import { formatPrice, DAY_TYPE_LABELS, WEEKDAY_LABELS } from '@/lib/utils'
import BookingSection from './BookingSection'

export default async function SpacePage({ params }: { params: { id: string } }) {
  const supabase = createClient()

  const { data: space } = await supabase
    .from('spaces')
    .select(`
      *,
      space_photos (*),
      pricing_rules (*),
      slot_templates (*),
      profiles (name, phone)
    `)
    .eq('id', params.id)
    .single()

  if (!space) notFound()

  const photos = (space as SpaceWithDetails).space_photos?.sort((a, b) => {
    if (a.is_primary) return -1
    if (b.is_primary) return 1
    return a.sort_order - b.sort_order
  })

  const pricingRules = (space as SpaceWithDetails).pricing_rules ?? []
  const slotTemplates = (space as SpaceWithDetails).slot_templates ?? []

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* 主要內容 */}
        <div className="lg:col-span-2 space-y-6">
          {/* 照片 */}
          <div className="space-y-2">
            {photos && photos.length > 0 ? (
              <>
                <div className="relative h-72 md:h-96 rounded-2xl overflow-hidden bg-warm-100">
                  <Image
                    src={photos[0].url}
                    alt={space.name}
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
                {photos.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {photos.slice(1, 5).map(photo => (
                      <div key={photo.id} className="relative h-20 rounded-xl overflow-hidden bg-warm-100">
                        <Image src={photo.url} alt="" fill className="object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="h-72 rounded-2xl bg-warm-100 flex items-center justify-center text-warm-300">
                <Maximize2 className="w-12 h-12" />
              </div>
            )}
          </div>

          {/* 標題 & 基本資訊 */}
          <div>
            <h1 className="page-title mb-2">{space.name}</h1>
            {space.address && (
              <div className="flex items-center gap-1.5 text-warm-500 text-sm mb-3">
                <MapPin className="w-4 h-4" />
                {space.address}
              </div>
            )}
            <div className="flex flex-wrap gap-3 text-warm-500 text-sm">
              {space.capacity && (
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  最多 {space.capacity} 人
                </div>
              )}
              {space.size_sqm && (
                <div className="flex items-center gap-1.5">
                  <Maximize2 className="w-4 h-4" />
                  {space.size_sqm} 坪
                </div>
              )}
            </div>
          </div>

          {/* 設施 */}
          {space.facilities && space.facilities.length > 0 && (
            <div className="card p-5">
              <h2 className="section-title mb-4">設施與設備</h2>
              <div className="flex flex-wrap gap-2">
                {space.facilities.map(f => (
                  <span key={f} className="badge bg-warm-100 text-warm-700 px-3 py-1 text-sm">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 描述 */}
          {space.description && (
            <div className="card p-5">
              <h2 className="section-title mb-3">空間介紹</h2>
              <p className="text-warm-700 text-sm leading-relaxed whitespace-pre-line">
                {space.description}
              </p>
            </div>
          )}

          {/* 收費說明 */}
          {pricingRules.length > 0 && (
            <div className="card p-5">
              <h2 className="section-title mb-4">收費標準</h2>
              <div className="space-y-3">
                {pricingRules.map(rule => (
                  <div key={rule.id} className="flex items-center justify-between text-sm">
                    <span className="text-warm-600">{DAY_TYPE_LABELS[rule.day_type]}</span>
                    <span className="font-semibold text-brand-600">
                      {formatPrice(rule.price_per_hour)} / 小時
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 固定時段 */}
          {space.booking_mode === 'fixed' && slotTemplates.length > 0 && (
            <div className="card p-5">
              <h2 className="section-title mb-4">可租借時段</h2>
              <div className="space-y-3">
                {slotTemplates.filter(s => s.is_active).map(slot => (
                  <div key={slot.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium text-warm-800">{slot.label}</span>
                      <span className="text-warm-500 ml-2">
                        {slot.start_time.slice(0, 5)} – {slot.end_time.slice(0, 5)}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {slot.days.map(d => (
                        <span key={d} className="badge bg-warm-100 text-warm-600">
                          {WEEKDAY_LABELS[d]}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 出租方資訊 */}
          {(space as SpaceWithDetails).profiles && (
            <div className="card p-5">
              <h2 className="section-title mb-3">出租方資訊</h2>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center text-brand-500 font-bold">
                  {(space as SpaceWithDetails).profiles.name?.[0] ?? '?'}
                </div>
                <div>
                  <p className="font-medium text-warm-800">{(space as SpaceWithDetails).profiles.name}</p>
                  {(space as SpaceWithDetails).profiles.phone && (
                    <p className="text-sm text-warm-500 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" />
                      {(space as SpaceWithDetails).profiles.phone}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 側欄：預約 */}
        <div className="lg:col-span-1">
          <div className="sticky top-20">
            <div className="card p-5">
              <h2 className="section-title mb-5">立即預約</h2>
              <BookingSection
                spaceId={space.id}
                bookingMode={space.booking_mode as 'flexible' | 'fixed'}
                pricingRules={pricingRules}
                slotTemplates={slotTemplates}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
