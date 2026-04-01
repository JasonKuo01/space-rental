import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { PlusCircle, Pencil, Eye } from 'lucide-react'
import { SPACE_STATUS_LABELS } from '@/lib/utils'
import { cn } from '@/lib/utils'

export default async function OwnerSpacesPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: spaces } = await supabase
    .from('spaces')
    .select('*, space_photos(*), pricing_rules(*)')
    .eq('owner_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="page-title">我的空間</h1>
        <Link href="/owner/spaces/new" className="btn-primary text-sm">
          <PlusCircle className="w-4 h-4" />
          上架新空間
        </Link>
      </div>

      {!spaces || spaces.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-warm-400 text-sm mb-4">還沒有上架任何空間</p>
          <Link href="/owner/spaces/new" className="btn-primary text-sm">立即上架第一個空間</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {spaces.map((space: any) => {
            const primaryPhoto = space.space_photos?.find((p: any) => p.is_primary) ?? space.space_photos?.[0]
            const status = SPACE_STATUS_LABELS[space.status]
            const minPrice = space.pricing_rules?.length
              ? Math.min(...space.pricing_rules.map((r: any) => r.price_per_hour))
              : null

            return (
              <div key={space.id} className="card p-4 flex gap-4">
                {/* 縮圖 */}
                <div className="relative w-24 h-20 rounded-xl overflow-hidden bg-warm-100 flex-shrink-0">
                  {primaryPhoto ? (
                    <Image src={primaryPhoto.url} alt={space.name} fill className="object-cover" />
                  ) : (
                    <div className="flex items-center justify-center h-full text-warm-300 text-xs">無圖片</div>
                  )}
                </div>

                {/* 資訊 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-semibold text-warm-900 truncate">{space.name}</h3>
                    <span className={cn('badge flex-shrink-0', status?.color)}>{status?.label}</span>
                  </div>
                  {space.address && (
                    <p className="text-warm-500 text-xs mb-2 truncate">{space.address}</p>
                  )}
                  {minPrice && (
                    <p className="text-brand-500 text-sm font-medium">NT$ {minPrice.toLocaleString()} / 小時起</p>
                  )}
                </div>

                {/* 操作 */}
                <div className="flex flex-col gap-2 flex-shrink-0">
                  <Link
                    href={`/owner/spaces/${space.id}/edit`}
                    className="btn-secondary text-xs py-1.5 px-3"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    編輯
                  </Link>
                  <Link
                    href={`/spaces/${space.id}`}
                    target="_blank"
                    className="btn-ghost text-xs py-1.5 px-3"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    預覽
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
