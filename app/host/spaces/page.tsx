import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { EmptyState, StatusBadge } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SpaceImage } from '@/components/space-image'
import { SPACE_STATUS, coverPhoto, formatPrice } from '@/lib/utils'
import { managedSpaceIds, NONE } from '../data'

export default async function HostSpaces() {
  const profile = await requireRole('host')
  const ids = await managedSpaceIds(profile)
  const supabase = await createClient()
  const { data } = await supabase
    .from('spaces')
    .select('id, slug, name, status, capacity_max, base_hourly_price, location:locations(name), photos:space_photos(url, is_cover, sort_order)')
    .in('id', ids.length ? ids : NONE)
    .order('created_at', { ascending: false })
  const spaces = (data ?? []) as unknown as { id: string; slug: string; name: string; status: string; capacity_max: number; base_hourly_price: number; location: { name: string } | null; photos: { url: string; is_cover: boolean; sort_order: number }[] }[]
  return (
    <div>
      <PageTitle title="我的場地" actions={<Button asChild variant="gold"><Link href="/host/spaces/new">新增場地</Link></Button>} />
      {spaces.length ? (
        <ul className="grid gap-4">
          {spaces.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-white p-4">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-md"><SpaceImage src={coverPhoto(s.photos)} alt={s.name} sizes="80px" /></div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><p className="font-semibold">{s.name}</p><StatusBadge map={SPACE_STATUS} value={s.status} /></div>
                <p className="text-sm text-muted-foreground">{s.location?.name}・{s.capacity_max} 人・{formatPrice(s.base_hourly_price)}/時起</p>
              </div>
              <div className="flex gap-2">
                <Button asChild variant="outline" size="sm"><Link href={`/spaces/${s.slug}`} target="_blank">預覽</Link></Button>
                <Button asChild variant="outline" size="sm"><Link href={`/host/calendar?space=${s.id}`}>行事曆</Link></Button>
                <Button asChild size="sm"><Link href={`/host/spaces/${s.id}`}>編輯</Link></Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="尚未建立場地" action={<Button asChild variant="gold"><Link href="/host/spaces/new">新增第一個場地</Link></Button>} />
      )}
    </div>
  )
}
