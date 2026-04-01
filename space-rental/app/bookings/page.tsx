import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatDate, formatTime, formatPrice, STATUS_LABELS } from '@/lib/utils'
import { CalendarDays, MapPin } from 'lucide-react'
import { cn } from '@/lib/utils'
import CancelBookingButton from './CancelBookingButton'

export default async function BookingsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      spaces (name, address)
    `)
    .eq('renter_id', user.id)
    .order('date', { ascending: false })
    .order('start_time', { ascending: false })

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="page-title mb-6">我的預約</h1>

      {!bookings || bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays className="w-10 h-10 text-warm-200 mx-auto mb-3" />
          <p className="text-warm-400 text-sm mb-4">還沒有任何預約</p>
          <Link href="/" className="btn-primary text-sm">瀏覽空間</Link>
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
                      <h3 className="font-semibold text-warm-900 truncate">
                        {booking.spaces?.name ?? '空間'}
                      </h3>
                      <span className={cn('badge flex-shrink-0', status?.color)}>
                        {status?.label}
                      </span>
                    </div>

                    {booking.spaces?.address && (
                      <div className="flex items-center gap-1 text-warm-500 text-xs mb-2">
                        <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                        {booking.spaces.address}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm text-warm-700">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="w-4 h-4 text-warm-400" />
                        {formatDate(booking.date)}
                      </div>
                      <span>
                        {formatTime(booking.start_time)} – {formatTime(booking.end_time)}（{booking.hours} 小時）
                      </span>
                    </div>

                    {booking.note && (
                      <p className="text-xs text-warm-500 mt-2 bg-warm-50 rounded-lg px-3 py-1.5">
                        備註：{booking.note}
                      </p>
                    )}
                  </div>

                  <div className="text-right flex-shrink-0">
                    <div className="font-bold text-brand-600 text-base">
                      {formatPrice(booking.price_total)}
                    </div>
                    {booking.status !== 'cancelled' && (
                      <div className="mt-2">
                        <CancelBookingButton bookingId={booking.id} />
                      </div>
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
