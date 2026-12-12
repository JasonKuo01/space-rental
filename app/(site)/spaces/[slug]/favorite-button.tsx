'use client'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import { toast } from 'sonner'
import { toggleFavorite } from '@/app/actions/favorites'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function FavoriteButton({ spaceId, initial, path }: { spaceId: string; initial: boolean; path: string }) {
  const [fav, setFav] = useState(initial)
  const [pending, start] = useTransition()
  const router = useRouter()
  return (
    <Button
      variant="outline"
      size="sm"
      disabled={pending}
      aria-pressed={fav}
      onClick={() =>
        start(async () => {
          const r = await toggleFavorite(spaceId, path)
          if (r.needLogin) return router.push(`/login?next=${encodeURIComponent(path)}`)
          setFav(!!r.favorited)
          toast.success(r.favorited ? '已加入收藏' : '已取消收藏')
        })
      }
    >
      <Heart className={cn(fav && 'fill-terracotta text-terracotta')} /> {fav ? '已收藏' : '收藏'}
    </Button>
  )
}
