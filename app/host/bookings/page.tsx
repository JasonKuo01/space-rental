import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { EmptyState } from '@/components/ui/card'
import { Select, Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { BOOKING_STATUS, addDays, taipeiISO } from '@/lib/utils'
import { managedSpaceIds, NONE } from '../data'

export default async function HostBookings({ searchParams }: { searchParams: Promise<{ status?: string; space?: string; from?: string; to?: string; q?: string }> }) {
  const sp = await searchParams
  const profile = await requireRole('host')
  const ids = await managedSpaceIds(profile)
  const supabase = await createClient()
  const { data: spaces } = await supabase.from('spaces').select('id, name').in('id', ids.length ? ids : NONE).order('name')
  let q = supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, total, attendees, contact_name, space:spaces(name, slug)').in('space_id', sp.space && ids.includes(sp.space) ? [sp.space] : ids.length ? ids : NONE)
  if (sp.status && sp.status in BOOKING_STATUS) q = q.eq('status', sp.status)
  else q = q.neq('status', 'expired')
  if (sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from)) q = q.gte('starts_at', taipeiISO(sp.from, '00:00'))
  if (sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to)) q = q.lt('starts_at', taipeiISO(addDays(sp.to, 1), '00:00'))
  if (sp.q) q = q.or(`booking_no.ilike.%${sp.q.replace(/[%,()]/g, '')}%,contact_name.ilike.%${sp.q.replace(/[%,()]/g, '')}%`)
  const { data } = await q.order('starts_at', { ascending: false }).limit(200)
  return (
    <div>
      <PageTitle title="預約管理" />
      <form className="mb-6 grid gap-3 rounded-lg border border-border bg-white p-4 sm:grid-cols-3 lg:grid-cols-6" method="get">
        <Input name="q" placeholder="編號／聯絡人" defaultValue={sp.q} aria-label="搜尋" />
        <Select name="space" defaultValue={sp.space ?? ''} aria-label="場地"><option value="">全部場地</option>{spaces?.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
        <Select name="status" defaultValue={sp.status ?? ''} aria-label="狀態"><option value="">全部狀態</option>{Object.entries(BOOKING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
        <Input type="date" name="from" defaultValue={sp.from} aria-label="開始日期" />
        <Input type="date" name="to" defaultValue={sp.to} aria-label="結束日期" />
        <Button type="submit">篩選</Button>
      </form>
      {data?.length ? <BookingTable rows={data as unknown as BookingRow[]} hrefBase="/host/bookings" showContact /> : <EmptyState title="沒有符合條件的預約" />}
    </div>
  )
}
