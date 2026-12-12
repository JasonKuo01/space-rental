import Link from 'next/link'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { processRefund } from '@/app/actions/admin'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Alert, EmptyState } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SubmitButton } from '@/components/ui/submit-button'
import { formatDateTime, formatPrice } from '@/lib/utils'

export default async function AdminRefunds() {
  await requireRole('admin')
  const supabase = await createClient()
  const { data } = await supabase.from('refunds').select('*, booking:bookings(id, booking_no, contact_name, contact_email, total), payment:payments(provider, merchant_trade_no, provider_trade_no, is_test)').order('created_at', { ascending: false }).limit(200)
  return (
    <div>
      <PageTitle title="退款處理" />
      <Alert tone="info" className="mb-6">請先於綠界／藍新商家後台執行刷退或匯款退款，完成後於此標記「退款完成」，系統將更新付款狀態並留下稽核紀錄。</Alert>
      {data?.length ? (
        <ul className="space-y-3">
          {data.map((r) => {
            const b = r.booking as { id: string; booking_no: string; contact_name: string; contact_email: string; total: number }
            const p = r.payment as { provider: string; merchant_trade_no: string; provider_trade_no: string | null; is_test: boolean } | null
            return (
              <li key={r.id} className="rounded-lg border border-border bg-white p-5">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-semibold">退款 {formatPrice(r.amount)} <span className="font-normal text-muted-foreground">／ 訂單金額 {formatPrice(b.total)}</span></p>
                    <p className="text-sm"><Link href={`/admin/bookings/${b.id}`} className="text-terracotta hover:underline">{b.booking_no}</Link>・{b.contact_name}・{b.contact_email}</p>
                    <p className="text-sm text-muted-foreground">{formatDateTime(r.created_at)}・{r.reason}{p && `・${p.provider} ${p.provider_trade_no ?? p.merchant_trade_no}${p.is_test ? '（測試）' : ''}`}</p>
                  </div>
                  <span className="text-sm">{r.status === 'pending' ? '待處理' : r.status === 'completed' ? `已完成 ${r.processed_at ? formatDateTime(r.processed_at) : ''}` : '已駁回'}</span>
                </div>
                {r.status === 'pending' && (
                  <ActionForm action={processRefund} className="mt-4 flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={r.id} />
                    <Input name="note" placeholder="處理備註（退款單號等）" className="h-9 max-w-xs" aria-label="備註" />
                    <SubmitButton size="sm" name="status" value="completed" variant="gold">退款完成</SubmitButton>
                    <SubmitButton size="sm" name="status" value="rejected" variant="outline">駁回</SubmitButton>
                  </ActionForm>
                )}
              </li>
            )
          })}
        </ul>
      ) : <EmptyState title="沒有退款申請" />}
    </div>
  )
}
