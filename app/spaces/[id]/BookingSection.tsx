'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import BookingCalendar from '@/components/BookingCalendar'
import type { SlotTemplate } from '@/lib/supabase/types'
import { formatDate, formatTime, formatPrice } from '@/lib/utils'
import toast from 'react-hot-toast'
import { CheckCircle2, X } from 'lucide-react'

interface BookingSectionProps {
  spaceId: string
  bookingMode: 'flexible' | 'fixed'
  pricingRules: { day_type: string; price_per_hour: number }[]
  slotTemplates: SlotTemplate[]
}

interface BookingParams {
  date: string
  startTime: string
  endTime: string
  hours: number
  total: number
}

/** 將 HH:MM 轉成資料庫可接受的 time 字串 */
function 轉成資料庫時間(字串: string) {
  if (!字串) return 字串
  return 字串.length === 5 ? `${字串}:00` : 字串
}

export default function BookingSection({
  spaceId,
  bookingMode,
  pricingRules,
  slotTemplates,
}: BookingSectionProps) {
  const router = useRouter()
  const [pending, setPending] = useState<BookingParams | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [note, setNote] = useState('')
  const [success, setSuccess] = useState(false)
  const supabase = createClient()

  const handleBook = (params: BookingParams) => {
    setPending(params)
  }

  const handleConfirm = async () => {
    if (!pending) return
    setSubmitting(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error('請先登入才能預約')
      router.push('/login')
      return
    }

    const { error } = await supabase.from('bookings').insert({
      space_id: spaceId,
      renter_id: user.id,
      date: pending.date,
      start_time: 轉成資料庫時間(pending.startTime),
      end_time: 轉成資料庫時間(pending.endTime),
      hours: pending.hours,
      price_total: pending.total,
      note: note || null,
    })

    if (error) {
      if (error.message.includes('已被預約')) {
        toast.error('很抱歉，此時段剛剛已被他人預約，請選擇其他時段')
      } else {
        toast.error('預約失敗，請稍後再試')
      }
      setSubmitting(false)
      setPending(null)
      return
    }

    setSuccess(true)
    setSubmitting(false)
  }

  if (success) {
    return (
      <div className="text-center py-6">
        <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <h3 className="font-semibold text-warm-800 mb-1">預約成功！</h3>
        <p className="text-sm text-warm-500 mb-4">
          {pending?.date && formatDate(pending.date)} <br />
          {pending?.startTime && formatTime(pending.startTime)} – {pending?.endTime && formatTime(pending.endTime)}
        </p>
        <button
          className="btn-secondary text-sm w-full"
          onClick={() => router.push('/bookings')}
        >
          查看我的預約
        </button>
      </div>
    )
  }

  if (pending) {
    return (
      <div className="space-y-4">
        <div className="card p-4 bg-brand-50 border-brand-100 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-warm-600">日期</span>
            <span className="font-medium">{formatDate(pending.date)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-warm-600">時段</span>
            <span className="font-medium">
              {formatTime(pending.startTime)} – {formatTime(pending.endTime)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-warm-600">時數</span>
            <span className="font-medium">{pending.hours} 小時</span>
          </div>
          <div className="flex justify-between border-t border-brand-100 pt-2">
            <span className="font-semibold text-warm-800">總金額</span>
            <span className="font-bold text-brand-600 text-base">{formatPrice(pending.total)}</span>
          </div>
        </div>

        <div>
          <label className="label">備註（選填）</label>
          <textarea
            className="input resize-none"
            rows={2}
            placeholder="如有特殊需求請備註..."
            value={note}
            onChange={e => setNote(e.target.value)}
          />
        </div>

        <button
          className="btn-primary w-full"
          onClick={handleConfirm}
          disabled={submitting}
        >
          {submitting ? '送出中...' : '確認送出預約'}
        </button>
        <button
          className="btn-ghost w-full text-sm"
          onClick={() => setPending(null)}
          disabled={submitting}
        >
          <X className="w-4 h-4" />
          重新選擇時段
        </button>
      </div>
    )
  }

  return (
    <BookingCalendar
      spaceId={spaceId}
      bookingMode={bookingMode}
      pricingRules={pricingRules}
      slotTemplates={slotTemplates}
      onBook={handleBook}
    />
  )
}
