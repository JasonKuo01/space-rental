import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { hostBookingAction } from '@/app/actions/host'
import { ActionForm } from './action-form'
import { PageTitle } from './dashboard-shell'
import { Card, CardContent, CardHeader, CardTitle, StatusBadge } from './ui/card'
import { Field, Textarea } from './ui/input'
import { SubmitButton } from './ui/submit-button'
import { BOOKING_STATUS, PAYMENT_STATUS, formatDateTime, formatPrice, formatRange } from '@/lib/utils'
import type { Booking, Payment } from '@/lib/types'

/** 場地方／管理者共用的預約詳情與操作 */
export async function BookingManage({ id, backHref, extra }: { id: string; backHref: string; extra?: React.ReactNode }) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('bookings')
    .select('*, space:spaces(name, slug), plan:space_plans(name), payments(*), refunds(*)')
    .eq('id', id)
    .maybeSingle()
  if (!data) notFound()
  const b = data as Booking & { space: { name: string; slug: string }; plan: { name: string } | null; payments: Payment[]; refunds: { id: string; amount: number; status: string; reason: string | null }[] }
  const future = new Date(b.starts_at) > new Date()
  return (
    <div className="space-y-6">
      <Link href={backHref} className="text-sm text-terracotta hover:underline">← 返回列表</Link>
      <PageTitle title={`預約 ${b.booking_no}`} description={`${b.space.name}・${formatRange(b.starts_at, b.ends_at)}`} />
      <div className="flex items-center gap-2">
        <StatusBadge map={BOOKING_STATUS} value={b.status} />
        {b.payments.some((p) => p.is_test && p.status === 'paid') && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">測試交易</span>}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>租客與活動</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
              <dt className="text-muted-foreground">聯絡人</dt><dd>{b.contact_name}</dd>
              <dt className="text-muted-foreground">電話</dt><dd><a href={`tel:${b.contact_phone}`} className="hover:underline">{b.contact_phone}</a></dd>
              <dt className="text-muted-foreground">Email</dt><dd><a href={`mailto:${b.contact_email}`} className="break-all hover:underline">{b.contact_email}</a></dd>
              <dt className="text-muted-foreground">人數</dt><dd>{b.attendees} 人</dd>
              <dt className="text-muted-foreground">方案</dt><dd>{b.plan?.name ?? '—'}</dd>
              <dt className="text-muted-foreground">活動</dt><dd>{b.purpose ?? '—'}</dd>
              <dt className="text-muted-foreground">發票</dt><dd>{b.invoice_type === 'company' ? `${b.company_name}（${b.tax_id}）` : '個人'}</dd>
              <dt className="text-muted-foreground">備註</dt><dd className="whitespace-pre-line">{b.note ?? '—'}</dd>
              <dt className="text-muted-foreground">建立</dt><dd>{formatDateTime(b.created_at)}</dd>
              {b.cancel_reason && <><dt className="text-muted-foreground">取消原因</dt><dd>{b.cancel_reason}</dd></>}
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>金額與付款</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {b.price_breakdown.map((l, i) => <li key={i} className="flex justify-between"><span>{l.label}{l.quantity !== 1 ? ` × ${l.quantity}` : ''}</span><span>{formatPrice(l.amount)}</span></li>)}
            </ul>
            <p className="mt-3 flex justify-between border-t border-border pt-3 font-semibold"><span>總計</span><span>{formatPrice(b.total)}</span></p>
            {b.paid_at && <p className="mt-2 text-sm text-success">已於 {formatDateTime(b.paid_at)} 付款</p>}
            <ul className="mt-4 space-y-1.5 text-sm">
              {b.payments.map((p) => (
                <li key={p.id} className="flex flex-wrap justify-between gap-2">
                  <span>{p.provider}・{p.merchant_trade_no}{p.is_test ? '（測試）' : ''}</span>
                  <StatusBadge map={PAYMENT_STATUS} value={p.status} />
                </li>
              ))}
            </ul>
            {b.refunds.map((r) => <p key={r.id} className="mt-2 text-sm">退款 {formatPrice(r.amount)}・{r.status === 'completed' ? '已完成' : r.status === 'pending' ? '待處理' : '已駁回'}</p>)}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>處理預約</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <ActionForm action={hostBookingAction} className="space-y-4">
            <input type="hidden" name="booking_id" value={b.id} />
            <Field label="給租客的說明／內部備註" htmlFor="host_note"><Textarea id="host_note" name="host_note" defaultValue={b.host_note ?? ''} /></Field>
            <div className="flex flex-wrap gap-2">
              {b.status === 'awaiting_approval' && (
                <>
                  <SubmitButton name="op" value="approve" variant="gold">核准預約</SubmitButton>
                  <SubmitButton name="op" value="reject" variant="outline">婉拒</SubmitButton>
                </>
              )}
              {b.status === 'confirmed' && !future && <SubmitButton name="op" value="complete">標記為已完成</SubmitButton>}
              <SubmitButton name="op" value="note" variant="outline">僅儲存備註</SubmitButton>
              {['pending_payment', 'awaiting_approval', 'confirmed'].includes(b.status) && future && (
                <SubmitButton name="op" value="cancel" variant="destructive">取消預約{b.paid_at ? '（全額退款）' : ''}</SubmitButton>
              )}
            </div>
          </ActionForm>
          {extra}
        </CardContent>
      </Card>
    </div>
  )
}
