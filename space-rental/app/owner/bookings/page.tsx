import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatDate, formatTime, formatPrice, STATUS_LABELS } from '@/lib/utils'
import { CalendarDays, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import OwnerBookingActions from './OwnerBookingActions'

export default async function OwnerBookingsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 取得出租方的所有空間 ID
  const { data: spaces } = await supabase
    .from('spaces')
    .select('id')
    .eq('owner_id', user.id)

  const spaceIds = spaces?.map(s => s.id) ?? []

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      spaces (name, address),
      profiles (name, phone)
    `)
    .in('space_id', spaceIds.length ? spaceIds : ['__none__'])
    .order('date', { ascending: false })
    .order('start_time', { ascending: false })

  return (
    <div className="space-y-5">
      <h1 className="page-title">預約管理</h1>

      {!bookings || bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays className="w-10 h-10 text-warm-200 mx-auto mb-3" />
          <p className="text-warm-400 text-sm">目前還沒有任何預約</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking: any) => {
            const status = STATUS_LABELS[booking.status]
            return (
              <div key={booking.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-warm-900 truncate">{booking.spaces?.name}</h3>
                      <span className={cn('badge flex-shrink-0', status?.color)}>{status?.label}</span>
                    </div>

                    {/* 租借方資訊 */}
                    <div className="text-sm text-warm-600 mb-2">
                      租借方：<span className="font-medium">{booking.profiles?.name}</span>
                      {booking.profiles?.phone && (
                        <span className="text-warm-400 ml-2">{booking.profiles.phone}</span>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3 text-sm text-warm-700">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-warm-400" />
                        {formatDate(booking.date)}
                      </div>
                      <span>{formatTime(booking.start_time)} – {formatTime(booking.end_time)}（{booking.hours} 小時）</span>
                    </div>

                    {booking.note && (
                      <p className="text-xs text-warm-500 mt-2 bg-warm-50 rounded-lg px-3 py-1.5">
                        備註：{booking.note}
                      </p>
                    )}
                  </div>

                  <div className="text-right flex-shrink-0 space-y-2">
                    <div className="font-bold text-brand-600 text-base">{formatPrice(booking.price_total)}</div>
                    {booking.status !== 'cancelled' && (
                      <OwnerBookingActions bookingId={booking.id} currentStatus={booking.status} />
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
