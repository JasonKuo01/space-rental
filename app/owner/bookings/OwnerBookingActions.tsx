'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'

interface Props {
  bookingId: string
  currentStatus: string
}

export default function OwnerBookingActions({ bookingId, currentStatus }: Props) {
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const updateStatus = async (status: string) => {
    const confirmMsg = status === 'cancelled' ? '確定要取消這筆預約？' : '確定要確認這筆預約？'
    if (!confirm(confirmMsg)) return
    setLoading(true)

    const { error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId)

    if (error) {
      toast.error('操作失敗')
    } else {
      toast.success(status === 'cancelled' ? '已取消預約' : '已確認預約')
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-1.5">
      {currentStatus === 'pending' && (
        <button
          onClick={() => updateStatus('confirmed')}
          disabled={loading}
          className="text-xs bg-green-500 hover:bg-green-600 text-white rounded-lg px-3 py-1.5 font-medium transition disabled:opacity-50"
        >
          確認預約
        </button>
      )}
      <button
        onClick={() => updateStatus('cancelled')}
        disabled={loading}
        className="text-xs text-red-500 hover:text-red-700 underline disabled:opacity-50"
      >
        {loading ? '處理中...' : '取消預約'}
      </button>
    </div>
  )
}
