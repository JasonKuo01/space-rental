import { createClient } from '@/lib/supabase/server'
import { formatPrice } from '@/lib/utils'
import { Building2, Users, CalendarDays, DollarSign } from 'lucide-react'

export default async function AdminDashboardPage() {
  const supabase = createClient()

  const [
    { count: totalSpaces },
    { count: activeSpaces },
    { count: pendingSpaces },
    { count: totalUsers },
    { data: bookings },
  ] = await Promise.all([
    supabase.from('spaces').select('*', { count: 'exact', head: true }),
    supabase.from('spaces').select('*', { count: 'exact', head: true }).eq('status', 'active'),
    supabase.from('spaces').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('bookings').select('price_total').neq('status', 'cancelled'),
  ])

  const totalRevenue = bookings?.reduce((sum, b) => sum + (b.price_total ?? 0), 0) ?? 0

  const stats = [
    { label: '全部空間', value: `${totalSpaces ?? 0} 個`, sub: `上架中 ${activeSpaces ?? 0}・待審核 ${pendingSpaces ?? 0}`, icon: Building2, color: 'text-brand-500 bg-brand-50' },
    { label: '會員數', value: `${totalUsers ?? 0} 人`, icon: Users, color: 'text-blue-500 bg-blue-50' },
    { label: '累計預約', value: `${bookings?.length ?? 0} 筆`, icon: CalendarDays, color: 'text-green-500 bg-green-50' },
    { label: '平台總營收', value: formatPrice(totalRevenue), icon: DollarSign, color: 'text-yellow-500 bg-yellow-50' },
  ]

  return (
    <div className="space-y-6">
      <h1 className="page-title">平台總覽</h1>
      <div className="grid grid-cols-2 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="card p-5">
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${stat.color}`}>
                <stat.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-warm-500">{stat.label}</p>
                <p className="font-bold text-warm-900 text-xl">{stat.value}</p>
                {stat.sub && <p className="text-xs text-warm-400 mt-0.5">{stat.sub}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5">
        <p className="text-sm text-warm-500">
          使用左側選單管理空間審核、預約狀況與會員資料。
        </p>
      </div>
    </div>
  )
}
