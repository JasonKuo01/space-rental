'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { track } from '@/components/track'

export function RefreshSoon() {
  const router = useRouter()
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 4000)
    return () => clearInterval(t)
  }, [router])
  return null
}

export function PurchaseTracker({ bookingNo, value }: { bookingNo: string; value: number }) {
  useEffect(() => {
    const key = `purchase:${bookingNo}`
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, '1')
    track('purchase', { transaction_id: bookingNo, value, currency: 'TWD' })
  }, [bookingNo, value])
  return null
}
