'use client'

import { useState, useEffect } from 'react'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/dist/style.css'
import { zhTW } from 'date-fns/locale'
import { format, isBefore, startOfDay, addMonths } from 'date-fns'
import { createClient } from '@/lib/supabase/client'
import type { Booking, SlotTemplate } from '@/lib/supabase/types'
import { formatTime, formatPrice, calculatePrice, WEEKDAY_LABELS } from '@/lib/utils'
import { Clock, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface BookingCalendarProps {
  spaceId: string
  bookingMode: 'flexible' | 'fixed'
  pricingRules: { day_type: string; price_per_hour: number }[]
  slotTemplates: SlotTemplate[]
  onBook: (params: {
    date: string
    startTime: string
    endTime: string
    hours: number
    total: number
  }) => void
}

export default function BookingCalendar({
  spaceId,
  bookingMode,
  pricingRules,
  slotTemplates,
  onBook,
}: BookingCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loadingBookings, setLoadingBookings] = useState(false)
  // Flexible mode
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  // Fixed mode
  const [selectedSlot, setSelectedSlot] = useState<SlotTemplate | null>(null)
  const supabase = createClient()

  useEffect(() => {
    if (!selectedDate) return
    setLoadingBookings(true)
    setSelectedSlot(null)
    setStartTime('')
    setEndTime('')

    supabase
      .from('bookings')
      .select('*')
      .eq('space_id', spaceId)
      .eq('date', format(selectedDate, 'yyyy-MM-dd'))
      .neq('status', 'cancelled')
      .then(({ data }) => {
        setBookings(data ?? [])
        setLoadingBookings(false)
      })
  }, [selectedDate, spaceId])

  const isTimeSlotTaken = (start: string, end: string) => {
    return bookings.some(b => {
      const bStart = b.start_time.slice(0, 5)
      const bEnd = b.end_time.slice(0, 5)
      return start < bEnd && end > bStart
    })
  }

  const availableSlots = slotTemplates.filter(slot => {
    if (!selectedDate) return false
    const dayOfWeek = selectedDate.getDay()
    if (!slot.days.includes(dayOfWeek)) return false
    if (!slot.is_active) return false
    return !isTimeSlotTaken(slot.start_time.slice(0, 5), slot.end_time.slice(0, 5))
  })

  const bookedSlots = slotTemplates.filter(slot => {
    if (!selectedDate) return false
    const dayOfWeek = selectedDate.getDay()
    if (!slot.days.includes(dayOfWeek)) return false
    return isTimeSlotTaken(slot.start_time.slice(0, 5), slot.end_time.slice(0, 5))
  })

  const handleConfirm = () => {
    if (!selectedDate) return

    if (bookingMode === 'fixed' && selectedSlot) {
      const { hours, total } = calculatePrice(
        pricingRules,
        selectedDate,
        selectedSlot.start_time,
        selectedSlot.end_time
      )
      onBook({
        date: format(selectedDate, 'yyyy-MM-dd'),
        startTime: selectedSlot.start_time,
        endTime: selectedSlot.end_time,
        hours,
        total,
      })
    }

    if (bookingMode === 'flexible' && startTime && endTime) {
      const { hours, total } = calculatePrice(pricingRules, selectedDate, startTime, endTime)
      onBook({
        date: format(selectedDate, 'yyyy-MM-dd'),
        startTime,
        endTime,
        hours,
        total,
      })
    }
  }

  const canConfirm = selectedDate && (
    (bookingMode === 'fixed' && selectedSlot) ||
    (bookingMode === 'flexible' && startTime && endTime && startTime < endTime)
  )

  // Generate time options for flexible mode
  const timeOptions = Array.from({ length: 32 }, (_, i) => {
    const hour = Math.floor(i / 2) + 7  // 07:00 - 22:30
    const min = i % 2 === 0 ? '00' : '30'
    return `${String(hour).padStart(2, '0')}:${min}`
  })

  let estimatedPrice = null
  if (selectedDate) {
    if (bookingMode === 'fixed' && selectedSlot) {
      estimatedPrice = calculatePrice(pricingRules, selectedDate, selectedSlot.start_time, selectedSlot.end_time)
    } else if (bookingMode === 'flexible' && startTime && endTime && startTime < endTime) {
      estimatedPrice = calculatePrice(pricingRules, selectedDate, startTime, endTime)
    }
  }

  return (
    <div className="space-y-5">
      {/* 日期選擇 */}
      <div>
        <p className="label">選擇日期</p>
        <div className="card p-4 inline-block">
          <DayPicker
            mode="single"
            selected={selectedDate}
            onSelect={setSelectedDate}
            locale={zhTW}
            disabled={[{ before: new Date() }]}
            fromMonth={new Date()}
            toMonth={addMonths(new Date(), 3)}
            showOutsideDays={false}
          />
        </div>
      </div>

      {/* 時段選擇 */}
      {selectedDate && (
        <div>
          <p className="label">選擇時段</p>
          {loadingBookings ? (
            <div className="text-sm text-warm-400">載入中...</div>
          ) : bookingMode === 'fixed' ? (
            <div className="space-y-2">
              {slotTemplates.filter(s => s.days.includes(selectedDate.getDay()) && s.is_active).length === 0 ? (
                <p className="text-sm text-warm-400">此日期無開放時段</p>
              ) : (
                slotTemplates
                  .filter(s => s.days.includes(selectedDate.getDay()) && s.is_active)
                  .map(slot => {
                    const taken = isTimeSlotTaken(slot.start_time.slice(0, 5), slot.end_time.slice(0, 5))
                    return (
                      <button
                        key={slot.id}
                        disabled={taken}
                        onClick={() => setSelectedSlot(taken ? null : slot)}
                        className={cn(
                          'w-full flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition',
                          taken
                            ? 'border-warm-100 bg-warm-50 text-warm-400 cursor-not-allowed'
                            : selectedSlot?.id === slot.id
                              ? 'border-brand-400 bg-brand-50 text-brand-700'
                              : 'border-warm-200 bg-white text-warm-800 hover:border-brand-300'
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          <span className="font-medium">{slot.label}</span>
                          <span className="text-warm-500">
                            {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                          </span>
                        </div>
                        {taken ? (
                          <span className="badge bg-red-50 text-red-500">已預約</span>
                        ) : (
                          <span className="badge bg-green-50 text-green-600">可預約</span>
                        )}
                      </button>
                    )
                  })
              )}
            </div>
          ) : (
            // Flexible mode
            <div className="card p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">開始時間</label>
                  <select
                    className="input"
                    value={startTime}
                    onChange={e => { setStartTime(e.target.value); setEndTime('') }}
                  >
                    <option value="">選擇時間</option>
                    {timeOptions.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">結束時間</label>
                  <select
                    className="input"
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    disabled={!startTime}
                  >
                    <option value="">選擇時間</option>
                    {timeOptions
                      .filter(t => t > startTime)
                      .map(t => {
                        const taken = isTimeSlotTaken(startTime, t)
                        return (
                          <option key={t} value={t} disabled={taken}>
                            {t}{taken ? ' (已被預約)' : ''}
                          </option>
                        )
                      })}
                  </select>
                </div>
              </div>

              {/* 已預約時段提示 */}
              {bookings.length > 0 && (
                <div className="text-xs text-warm-500">
                  <p className="font-medium mb-1">此日已預約時段：</p>
                  {bookings.map(b => (
                    <span key={b.id} className="inline-block mr-2 badge bg-red-50 text-red-500">
                      {formatTime(b.start_time)} – {formatTime(b.end_time)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 費用預覽 */}
      {estimatedPrice && estimatedPrice.hours > 0 && (
        <div className="card p-4 bg-brand-50 border-brand-100">
          <div className="flex items-center justify-between text-sm">
            <span className="text-warm-700">
              租借時數：<strong>{estimatedPrice.hours} 小時</strong>
            </span>
            <span className="text-brand-600 font-bold text-lg">
              {formatPrice(estimatedPrice.total)}
            </span>
          </div>
        </div>
      )}

      {/* 確認按鈕 */}
      <button
        className="btn-primary w-full"
        disabled={!canConfirm}
        onClick={handleConfirm}
      >
        確認預約
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  )
}
