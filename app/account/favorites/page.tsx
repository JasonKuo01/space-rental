import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { CARD_SELECT } from '@/lib/data/public'
import { PageTitle } from '@/components/dashboard-shell'
import { SpaceCard } from '@/components/space-card'
import { EmptyState } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { SpaceCardData } from '@/lib/types'

export default async function FavoritesPage() {
  const profile = await requireUser('/account/favorites')
  const supabase = await createClient()
  const { data } = await supabase.from('favorites').select(`created_at, space:spaces(${CARD_SELECT})`).eq('user_id', profile.id).order('created_at', { ascending: false })
  const spaces = ((data ?? []) as unknown as { space: SpaceCardData | null }[]).map((f) => f.space).filter(Boolean) as SpaceCardData[]
  return (
    <div>
      <PageTitle title="收藏場地" />
      {spaces.length ? (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((s) => <SpaceCard key={s.id} space={s} />)}
        </div>
      ) : (
        <EmptyState title="還沒有收藏的場地" description="在場地頁面點選「收藏」，方便日後快速預約。" action={<Button asChild variant="gold"><Link href="/spaces">探索場地</Link></Button>} />
      )}
    </div>
  )
}
