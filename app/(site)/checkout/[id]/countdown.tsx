'use client'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Timer } from 'lucide-react'

export function Countdown({ until }: { until: string }) {
  const router = useRouter()
  const target = new Date(until).getTime()
  const [left, setLeft] = useState(() => target - Date.now())
  useEffect(() => {
    const t = setInterval(() => {
      const l = target - Date.now()
      setLeft(l)
      if (l <= 0) {
        clearInterval(t)
        router.refresh()
      }
    }, 1000)
    return () => clearInterval(t)
  }, [target, router])
  const total = Math.max(0, Math.floor(left / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return (
    <p className="flex items-center gap-2 rounded-md bg-amber-50 px-4 py-3 text-amber-900" role="timer" aria-live="off">
      <Timer className="size-5" /> 時段保留中，請於
      <strong className="tabular-nums">{h > 0 ? `${h} 小時 ` : ''}{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}</strong>
      內完成付款
    </p>
  )
}
