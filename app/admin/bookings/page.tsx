import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { BookingTable, type BookingRow } from '@/components/booking-list'
import { EmptyState } from '@/components/ui/card'
import { Input, Select } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/section'
import { BOOKING_STATUS, addDays, taipeiISO } from '@/lib/utils'

export default async function AdminBookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams
  await requireRole('admin')
  const supabase = await createClient()
  const page = Math.max(1, Number(sp.page) || 1)
  let q = supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, total, attendees, contact_name, space:spaces(name, slug)', { count: 'exact' })
  if (sp.status && sp.status in BOOKING_STATUS) q = q.eq('status', sp.status)
  if (sp.from) q = q.gte('starts_at', taipeiISO(sp.from, '00:00'))
  if (sp.to) q = q.lt('starts_at', taipeiISO(addDays(sp.to, 1), '00:00'))
  if (sp.q) {
    const t = sp.q.replace(/[%,()]/g, '')
    q = q.or(`booking_no.ilike.%${t}%,contact_name.ilike.%${t}%,contact_email.ilike.%${t}%,contact_phone.ilike.%${t}%`)
  }
  const { data, count } = await q.order('created_at', { ascending: false }).range((page - 1) * 50, page * 50 - 1)
  const qs = (p: number) => `/admin/bookings?${new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v) as [string, string][]), page: String(p) })}`
  return (
    <div>
      <PageTitle title="訂單管理" description={`共 ${count ?? 0} 筆`} actions={<Button asChild variant="outline"><a href={`/api/admin/bookings.csv?${new URLSearchParams(Object.fromEntries(Object.entries(sp).filter(([, v]) => v) as [string, string][]))}`}>匯出 CSV</a></Button>} />
      <form className="mb-6 grid gap-3 rounded-lg border border-border bg-white p-4 sm:grid-cols-5" method="get">
        <Input name="q" placeholder="編號／姓名／Email／電話" defaultValue={sp.q} aria-label="搜尋" className="sm:col-span-2" />
        <Select name="status" defaultValue={sp.status ?? ''} aria-label="狀態"><option value="">全部狀態</option>{Object.entries(BOOKING_STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</Select>
        <Input type="date" name="from" defaultValue={sp.from} aria-label="使用日起" />
        <Input type="date" name="to" defaultValue={sp.to} aria-label="使用日迄" />
        <Button type="submit" className="sm:col-start-5">搜尋</Button>
      </form>
      {data?.length ? <BookingTable rows={data as unknown as BookingRow[]} hrefBase="/admin/bookings" showContact /> : <EmptyState title="沒有訂單" />}
      <Pagination page={page} total={count ?? 0} pageSize={50} makeHref={qs} />
    </div>
  )
}
