import { createClient } from '@/lib/supabase/server'
import { formatDate, formatTime, formatPrice, STATUS_LABELS } from '@/lib/utils'
import { CalendarDays } from 'lucide-react'
import { cn } from '@/lib/utils'

export default async function AdminBookingsPage() {
  const supabase = createClient()

  const { data: bookings } = await supabase
    .from('bookings')
    .select(`
      *,
      spaces (name, address),
      profiles (name, phone)
    `)
    .order('date', { ascending: false })
    .order('start_time', { ascending: false })

  const confirmed = bookings?.filter(b => b.status !== 'cancelled').length ?? 0
  const cancelled = bookings?.filter(b => b.status === 'cancelled').length ?? 0
  const totalRevenue = bookings
    ?.filter(b => b.status !== 'cancelled')
    .reduce((sum, b) => sum + (b.price_total ?? 0), 0) ?? 0

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="page-title">所有預約</h1>
      </div>

      {/* 快速統計 */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-3 text-center">
          <p className="text-2xl font-bold text-warm-900">{confirmed}</p>
          <p className="text-xs text-warm-500 mt-0.5">有效預約</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-2xl font-bold text-warm-400">{cancelled}</p>
          <p className="text-xs text-warm-500 mt-0.5">已取消</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-xl font-bold text-brand-600">{formatPrice(totalRevenue)}</p>
          <p className="text-xs text-warm-500 mt-0.5">總營收</p>
        </div>
      </div>

      {!bookings || bookings.length === 0 ? (
        <div className="card p-12 text-center">
          <CalendarDays className="w-10 h-10 text-warm-200 mx-auto mb-3" />
          <p className="text-warm-400 text-sm">還沒有任何預約</p>
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking: any) => {
            const status = STATUS_LABELS[booking.status]
            return (
              <div key={booking.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-warm-900 truncate">{booking.spaces?.name}</h3>
                      <span className={cn('badge flex-shrink-0', status?.color)}>{status?.label}</span>
                    </div>
                    <p className="text-xs text-warm-500 mb-1">租借方：{booking.profiles?.name} {booking.profiles?.phone && `・ ${booking.profiles.phone}`}</p>
                    <div className="text-sm text-warm-700">
                      {formatDate(booking.date)} ・ {formatTime(booking.start_time)} – {formatTime(booking.end_time)} ({booking.hours}h)
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <div className="font-bold text-brand-600">{formatPrice(booking.price_total)}</div>
                    <div className="text-xs text-warm-400 mt-0.5">{booking.created_at?.slice(0, 10)}</div>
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
