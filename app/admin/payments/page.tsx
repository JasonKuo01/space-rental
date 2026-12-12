import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageTitle } from '@/components/dashboard-shell'
import { EmptyState, StatusBadge } from '@/components/ui/card'
import { PAYMENT_STATUS, formatDateTime, formatPrice } from '@/lib/utils'

export default async function AdminPayments() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('payments').select('*, booking:bookings(id, booking_no, contact_name)').order('created_at', { ascending: false }).limit(200)
  return (
    <div>
      <PageTitle title="付款紀錄" description="每次導向金流即產生一筆紀錄；狀態由金流伺服器通知（已驗證簽章）更新。" />
      {data?.length ? (
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-border bg-muted/50 text-muted-foreground"><tr>{['建立時間', '交易編號', '訂單', '金流', '方式', '金額', '狀態', '付款時間'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-border">
              {data.map((p) => {
                const b = p.booking as { id: string; booking_no: string; contact_name: string } | null
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(p.created_at)}</td>
                    <td className="px-4 py-3 font-mono text-xs">{p.merchant_trade_no}<br /><span className="text-muted-foreground">{p.provider_trade_no}</span></td>
                    <td className="px-4 py-3">{b && <Link href={`/admin/bookings/${b.id}`} className="text-terracotta hover:underline">{b.booking_no}</Link>}<br />{b?.contact_name}</td>
                    <td className="px-4 py-3">{p.provider}{p.is_test && <span className="ml-1 rounded bg-amber-100 px-1.5 text-xs text-amber-900">測試</span>}</td>
                    <td className="px-4 py-3">{p.payment_method}</td>
                    <td className="px-4 py-3">{formatPrice(p.amount)}</td>
                    <td className="px-4 py-3"><StatusBadge map={PAYMENT_STATUS} value={p.status} /></td>
                    <td className="px-4 py-3 whitespace-nowrap">{p.paid_at ? formatDateTime(p.paid_at) : '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : <EmptyState title="尚無付款紀錄" />}
    </div>
  )
}
