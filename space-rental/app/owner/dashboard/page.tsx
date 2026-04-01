import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Building2, CalendarDays, DollarSign, Clock, TrendingUp } from 'lucide-react'
import { formatPrice } from '@/lib/utils'

export default async function OwnerDashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 取得我的空間
  const { data: spaces } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('owner_id', user.id)

  const spaceIds = spaces?.map(s => s.id) ?? []

  // 取得最近預約
  const { data: recentBookings } = await supabase
    .from('bookings')
    .select('*, spaces(name)')
    .in('space_id', spaceIds.length ? spaceIds : ['__none__'])
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .limit(5)

  // 統計
  const { data: allBookings } = await supabase
    .from('bookings')
    .select('price_total, status, hours')
    .in('space_id', spaceIds.length ? spaceIds : ['__none__'])
    .neq('status', 'cancelled')

  const totalRevenue = allBookings?.reduce((sum, b) => sum + (b.price_total ?? 0), 0) ?? 0
  const totalHours = allBookings?.reduce((sum, b) => sum + (b.hours ?? 0), 0) ?? 0
  const activeSpaces = spaces?.filter(s => s.status === 'active').length ?? 0

  const stats = [
    { label: '上架中的空間', value: `${activeSpaces} 個`, icon: Building2, color: 'text-brand-500 bg-brand-50' },
    { label: '總預約次數', value: `${allBookings?.length ?? 0} 次`, icon: CalendarDays, color: 'text-blue-500 bg-blue-50' },
    { label: '累計租借時數', value: `${totalHours} 小時`, icon: Clock, color: 'text-green-500 bg-green-50' },
    { label: '累計營收', value: formatPrice(totalRevenue), icon: DollarSign, color: 'text-yellow-500 bg-yellow-50' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="page-title">後台總覽</h1>

      {/* 統計卡片 */}
      <div className="grid grid-cols-2 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="card p-4">
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${stat.color}`}>
                <stat.icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs text-warm-500">{stat.label}</p>
                <p className="font-bold text-warm-900 text-base">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 最近預約 */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="section-title">最近預約</h2>
          <Link href="/owner/bookings" className="text-sm text-brand-500 hover:underline">查看全部</Link>
        </div>

        {!recentBookings || recentBookings.length === 0 ? (
          <p className="text-warm-400 text-sm text-center py-6">還沒有預約紀錄</p>
        ) : (
          <div className="space-y-3">
            {recentBookings.map((booking: any) => (
              <div key={booking.id} className="flex items-center justify-between text-sm py-2 border-b border-warm-50 last:border-0">
                <div>
                  <p className="font-medium text-warm-800">{booking.spaces?.name}</p>
                  <p className="text-warm-500 text-xs">{booking.date} {booking.start_time?.slice(0,5)}–{booking.end_time?.slice(0,5)}</p>
                </div>
                <span className="font-semibold text-brand-600">{formatPrice(booking.price_total)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 快速操作 */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/owner/spaces/new" className="card p-4 text-center hover:shadow-md transition text-sm font-medium text-brand-600">
          + 上架新空間
        </Link>
        <Link href="/owner/bookings" className="card p-4 text-center hover:shadow-md transition text-sm font-medium text-warm-700">
          管理預約
        </Link>
      </div>
    </div>
  )
}
