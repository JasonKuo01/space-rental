'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

export default function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleCancel = async () => {
    if (!confirm('確定要取消這筆預約嗎？')) return
    setLoading(true)

    const { error } = await supabase
      .from('bookings')
      .update({ status: 'cancelled' })
      .eq('id', bookingId)

    if (error) {
      toast.error('取消失敗，請稍後再試')
    } else {
      toast.success('已取消預約')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <button
      onClick={handleCancel}
      disabled={loading}
      className="text-xs text-red-500 hover:text-red-700 disabled:opacity-50 underline"
    >
      {loading ? '取消中...' : '取消預約'}
    </button>
  )
}
