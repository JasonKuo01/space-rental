import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle, StatCard } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { EmptyState } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { addDays, formatPrice, taipeiDate, taipeiISO } from '@/lib/utils'
import { managedSpaceIds, NONE } from './data'

export default async function HostHome() {
  const profile = await requireRole('host')
  const ids = await managedSpaceIds(profile)
  const supabase = await createClient()
  const today = taipeiDate()
  const monthStart = taipeiISO(`${today.slice(0, 8)}01`, '00:00')
  const sel = 'id, booking_no, status, starts_at, ends_at, total, attendees, contact_name, space:spaces(name, slug)'
  const scope = ids.length ? ids : NONE
  const [{ data: todays }, { data: approval }, { data: month }, { count: upcoming }] = await Promise.all([
    supabase.from('bookings').select(sel).in('space_id', scope).in('status', ['confirmed', 'completed']).gte('starts_at', taipeiISO(today, '00:00')).lt('starts_at', taipeiISO(addDays(today, 1), '00:00')).order('starts_at'),
    supabase.from('bookings').select(sel).in('space_id', scope).eq('status', 'awaiting_approval').order('created_at'),
    supabase.from('bookings').select('total').in('space_id', scope).in('status', ['confirmed', 'completed']).gte('starts_at', monthStart),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).in('space_id', scope).eq('status', 'confirmed').gte('starts_at', new Date().toISOString()),
  ])
  const revenue = (month ?? []).reduce((s, r) => s + (r.total as number), 0)
  return (
    <div className="space-y-8">
      <PageTitle title="營運總覽" description={`管理 ${ids.length} 個場地`} actions={<Button asChild variant="gold"><Link href="/host/spaces/new">新增場地</Link></Button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="今日預約" value={todays?.length ?? 0} />
        <StatCard label="待審核" value={approval?.length ?? 0} />
        <StatCard label="即將到來" value={upcoming ?? 0} />
        <StatCard label="本月營收（依使用日）" value={formatPrice(revenue)} />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">待審核預約</h2>
        {approval?.length ? <BookingTable rows={approval as unknown as BookingRow[]} hrefBase="/host/bookings" showContact /> : <EmptyState title="沒有待審核的預約" />}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">今日預約</h2>
        {todays?.length ? <BookingTable rows={todays as unknown as BookingRow[]} hrefBase="/host/bookings" showContact /> : <EmptyState title="今天沒有預約" />}
      </section>
    </div>
  )
}
