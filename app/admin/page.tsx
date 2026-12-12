import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle, StatCard } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { formatPrice } from '@/lib/utils'

export default async function AdminHome() {
  await requireRole('admin')
  const supabase = await createClient()
  const [{ data: stats }, { data: recent }] = await Promise.all([
    supabase.rpc('admin_dashboard_stats'),
    supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, total, attendees, contact_name, space:spaces(name, slug)').neq('status', 'expired').order('created_at', { ascending: false }).limit(10),
  ])
  const s = (stats ?? {}) as Record<string, number>
  const todo = [
    { n: s.pending_approval, label: '筆預約待場地方審核', href: '/admin/bookings?status=awaiting_approval' },
    { n: s.spaces_pending, label: '個場地待上架審核', href: '/admin/spaces?status=pending_review' },
    { n: s.refunds_pending, label: '筆退款待處理', href: '/admin/refunds' },
    { n: s.reviews_pending, label: '則評價待審核', href: '/admin/reviews' },
    { n: s.inquiries_new, label: '筆新詢問單', href: '/admin/inquiries' },
  ].filter((t) => t.n > 0)
  return (
    <div className="space-y-8">
      <PageTitle title="營運儀表板" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="本月營收（付款日）" value={formatPrice(s.revenue_month)} />
        <StatCard label="累計營收" value={formatPrice(s.revenue_total)} />
        <StatCard label="本月新預約" value={s.bookings_month ?? 0} />
        <StatCard label="即將到來" value={s.upcoming ?? 0} />
        <StatCard label="會員數" value={s.members ?? 0} />
        <StatCard label="上架場地" value={s.spaces_published ?? 0} />
      </div>
      <section>
        <h2 className="mb-3 text-lg font-semibold">待辦事項</h2>
        {todo.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {todo.map((t) => (
              <li key={t.href}><Link href={t.href} className="flex items-center gap-3 rounded-lg border border-border bg-white p-4 hover:border-gold"><span className="text-2xl font-semibold text-terracotta">{t.n}</span>{t.label}</Link></li>
            ))}
          </ul>
        ) : <p className="text-muted-foreground">目前沒有待辦事項 🎉</p>}
      </section>
      <section>
        <div className="mb-3 flex justify-between"><h2 className="text-lg font-semibold">最新訂單</h2><Link href="/admin/bookings" className="text-sm text-terracotta hover:underline">全部訂單</Link></div>
        <BookingTable rows={(recent ?? []) as unknown as BookingRow[]} hrefBase="/admin/bookings" showContact />
      </section>
    </div>
  )
}
