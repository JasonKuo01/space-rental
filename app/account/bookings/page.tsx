import Link from 'next/link'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { EmptyState } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const TABS = [
  { k: 'upcoming', label: '即將到來' },
  { k: 'past', label: '已完成' },
  { k: 'cancelled', label: '已取消／失效' },
]

export default async function MyBookings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = 'upcoming' } = await searchParams
  const profile = await requireUser('/account/bookings')
  const supabase = await createClient()
  let q = supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, total, attendees, space:spaces(name, slug)').eq('user_id', profile.id)
  const now = new Date().toISOString()
  if (tab === 'past') q = q.or(`status.eq.completed,and(status.eq.confirmed,ends_at.lt.${now})`).order('starts_at', { ascending: false })
  else if (tab === 'cancelled') q = q.in('status', ['cancelled', 'expired', 'rejected']).order('created_at', { ascending: false })
  else q = q.in('status', ['pending_payment', 'awaiting_approval', 'confirmed']).gte('ends_at', now).order('starts_at')
  const { data } = await q.limit(100)
  return (
    <div>
      <PageTitle title="我的預約" />
      <nav className="mb-6 flex gap-2" aria-label="預約分類">
        {TABS.map((t) => (
          <Link key={t.k} href={`/account/bookings?tab=${t.k}`} aria-current={tab === t.k ? 'page' : undefined} className={cn('rounded-full border px-4 py-1.5 text-sm', tab === t.k ? 'border-obsidian bg-obsidian text-cream' : 'border-border bg-white')}>
            {t.label}
          </Link>
        ))}
      </nav>
      {data?.length ? (
        <BookingTable rows={data as unknown as BookingRow[]} hrefBase="/account/bookings" />
      ) : (
        <EmptyState title="沒有預約紀錄" action={<Button asChild variant="gold"><Link href="/spaces">探索場地</Link></Button>} />
      )}
    </div>
  )
}
