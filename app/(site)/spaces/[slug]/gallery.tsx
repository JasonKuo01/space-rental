'use client'
import { useState } from 'react'
import { Images } from 'lucide-react'
import { SpaceImage } from '@/components/space-image'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'

export function Gallery({ photos, name }: { photos: { url: string; alt: string | null }[]; name: string }) {
  const [open, setOpen] = useState(false)
  const main = photos[0]
  const rest = photos.slice(1, 5)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <div className="relative grid gap-2 overflow-hidden rounded-xl md:grid-cols-4 md:grid-rows-2" style={{ aspectRatio: '16 / 7' }}>
        <DialogTrigger className="relative col-span-2 row-span-2 min-h-[240px] overflow-hidden md:min-h-0" aria-label="查看所有照片">
          <SpaceImage src={main?.url} alt={main?.alt ?? name} priority sizes="(min-width: 768px) 50vw, 100vw" />
        </DialogTrigger>
        {rest.map((p, i) => (
          <DialogTrigger key={i} className="relative hidden overflow-hidden md:block" aria-label="查看所有照片">
            <SpaceImage src={p.url} alt={p.alt ?? name} sizes="25vw" />
          </DialogTrigger>
        ))}
        {photos.length > 1 && (
          <DialogTrigger className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-sm font-medium shadow">
            <Images className="size-4" /> 全部 {photos.length} 張照片
          </DialogTrigger>
        )}
      </div>
      <DialogContent title={`${name}｜場地照片`} className="max-w-4xl">
        <div className="grid gap-3">
          {photos.map((p, i) => (
            <figure key={i}>
              <div className="relative aspect-[3/2] overflow-hidden rounded-md">
                <SpaceImage src={p.url} alt={p.alt ?? name} sizes="900px" />
              </div>
              {p.alt && <figcaption className="mt-1 text-sm text-muted-foreground">{p.alt}</figcaption>}
            </figure>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
