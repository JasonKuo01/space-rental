import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle, StatCard } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { Alert, EmptyState } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ denied?: string; password?: string }> }) {
  const sp = await searchParams
  const profile = await requireUser()
  const supabase = await createClient()
  const nowIso = new Date().toISOString()
  const [{ data: upcoming }, { count: pendingPay }, { count: total }, { count: favs }] = await Promise.all([
    supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, total, attendees, space:spaces(name, slug)').eq('user_id', profile.id).in('status', ['confirmed', 'pending_payment', 'awaiting_approval']).gte('ends_at', nowIso).order('starts_at').limit(5),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).eq('status', 'pending_payment').gt('hold_expires_at', nowIso),
    supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).in('status', ['confirmed', 'completed']),
    supabase.from('favorites').select('space_id', { count: 'exact', head: true }).eq('user_id', profile.id),
  ])
  return (
    <div className="space-y-8">
      <PageTitle title={`${profile.full_name || '會員'}，您好`} description="在這裡管理您的預約與會員資料" />
      {sp.denied && <Alert tone="warn">您沒有權限存取該頁面。</Alert>}
      {sp.password && <Alert tone="success">密碼已更新。</Alert>}
      {(pendingPay ?? 0) > 0 && (
        <Alert tone="warn">您有 {pendingPay} 筆預約尚未付款，逾時將自動釋放時段。<Link href="/account/bookings?tab=upcoming" className="ml-2 underline">前往付款</Link></Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="即將到來" value={upcoming?.length ?? 0} />
        <StatCard label="已完成預約" value={total ?? 0} />
        <StatCard label="收藏場地" value={favs ?? 0} />
      </div>
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">即將到來的預約</h2>
          <Link href="/account/bookings" className="text-sm text-terracotta hover:underline">全部預約</Link>
        </div>
        {upcoming?.length ? (
          <BookingTable rows={upcoming as unknown as BookingRow[]} hrefBase="/account/bookings" />
        ) : (
          <EmptyState title="目前沒有即將到來的預約" action={<Button asChild variant="gold"><Link href="/spaces">探索場地</Link></Button>} />
        )}
      </section>
    </div>
  )
}
