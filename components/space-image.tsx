'use client'
import Image from 'next/image'
import { useState } from 'react'
import { cn } from '@/lib/utils'

/** 場地照片：載入失敗時顯示品牌底圖，不會出現破圖 */
export function SpaceImage({
  src,
  alt,
  className,
  sizes = '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
  priority,
}: {
  src: string | null | undefined
  alt: string
  className?: string
  sizes?: string
  priority?: boolean
}) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) {
    return (
      <div className={cn('absolute inset-0 flex items-center justify-center bg-gradient-to-br from-sand via-cream to-cream-dark', className)}>
        <span className="font-serif text-sm tracking-[0.3em] text-ink/40">UNITED RETIRE</span>
      </div>
    )
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={cn('object-cover', className)}
      onError={() => setFailed(true)}
    />
  )
}
