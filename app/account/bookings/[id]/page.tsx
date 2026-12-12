import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarPlus } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { BOOKING_STATUS, CANCELLATION, PAYMENT_STATUS, formatDateTime, formatPrice, formatRange, refundRatio } from '@/lib/utils'
import { PageTitle } from '@/components/dashboard-shell'
import { Alert, Card, CardContent, CardHeader, CardTitle, StatusBadge } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { Booking, CancellationPolicy, Payment, Review } from '@/lib/types'
import { CancelDialog } from './cancel-dialog'
import { ReviewForm } from './review-form'

export default async function BookingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await requireUser(`/account/bookings/${id}`)
  const supabase = await createClient()
  const { data } = await supabase
    .from('bookings')
    .select('*, space:spaces(name, slug, cancellation_policy, rules, location:locations(address, transit_info)), plan:space_plans(name), payments(*), refunds(*), reviews(*)')
    .eq('id', id)
    .eq('user_id', profile.id)
    .maybeSingle()
  if (!data) notFound()
  const b = data as Booking & {
    space: { name: string; slug: string; cancellation_policy: CancellationPolicy; rules: string | null; location: { address: string; transit_info: string | null } | null }
    plan: { name: string } | null
    payments: Payment[]
    refunds: { id: string; amount: number; status: string; created_at: string }[]
    reviews: Review[]
  }
  const canPay = b.status === 'pending_payment' && (!b.hold_expires_at || new Date(b.hold_expires_at) > new Date())
  const canCancel = ['pending_payment', 'awaiting_approval'].includes(b.status) || (b.status === 'confirmed' && new Date(b.starts_at) > new Date())
  const estRefund = b.paid_at ? Math.round(b.total * refundRatio(b.space.cancellation_policy, b.starts_at)) : 0
  const review = b.reviews?.[0]

  return (
    <div className="space-y-6">
      <PageTitle
        title={b.space.name}
        description={`預約編號 ${b.booking_no}`}
        actions={
          <>
            {canPay && <Button asChild variant="gold"><Link href={`/checkout/${b.id}`}>前往付款</Link></Button>}
            {b.status === 'confirmed' && (
              <Button asChild variant="outline"><a href={`/api/bookings/${b.id}/ics`}><CalendarPlus /> 加入行事曆</a></Button>
            )}
            {canCancel && <CancelDialog bookingId={b.id} paid={!!b.paid_at} estRefund={estRefund} />}
          </>
        }
      />
      <div className="flex items-center gap-2">
        <StatusBadge map={BOOKING_STATUS} value={b.status} />
        {b.payments.some((p) => p.is_test && p.status === 'paid') && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900">測試交易</span>}
      </div>
      {b.status === 'awaiting_approval' && <Alert tone="info">等待場地方確認中，核准後將以 Email 通知您付款。</Alert>}
      {b.status === 'rejected' && <Alert tone="warn">場地方無法接受此預約。{b.host_note && `說明：${b.host_note}`}</Alert>}
      {b.status === 'cancelled' && <Alert tone="warn">已於 {b.cancelled_at && formatDateTime(b.cancelled_at)} 取消。{b.refund_amount > 0 && `退款金額 ${formatPrice(b.refund_amount)}。`}</Alert>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>預約資訊</CardTitle></CardHeader>
          <CardContent>
            <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
              <dt className="text-muted-foreground">時間</dt><dd>{formatRange(b.starts_at, b.ends_at)}</dd>
              <dt className="text-muted-foreground">方案</dt><dd>{b.plan?.name ?? '—'}</dd>
              <dt className="text-muted-foreground">人數</dt><dd>{b.attendees} 人</dd>
              <dt className="text-muted-foreground">活動</dt><dd>{b.purpose ?? '—'}</dd>
              <dt className="text-muted-foreground">地址</dt><dd>{b.space.location?.address}</dd>
              {b.space.location?.transit_info && <><dt className="text-muted-foreground">交通</dt><dd>{b.space.location.transit_info}</dd></>}
              <dt className="text-muted-foreground">聯絡人</dt><dd>{b.contact_name}・{b.contact_phone}</dd>
              <dt className="text-muted-foreground">發票</dt><dd>{b.invoice_type === 'company' ? `${b.company_name}（${b.tax_id}）` : '個人'}</dd>
              {b.note && <><dt className="text-muted-foreground">備註</dt><dd className="whitespace-pre-line">{b.note}</dd></>}
            </dl>
            <Link href={`/spaces/${b.space.slug}`} className="mt-4 inline-block text-sm text-terracotta hover:underline">查看場地頁面</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>金額明細</CardTitle></CardHeader>
          <CardContent>
            <ul className="space-y-1.5">
              {b.price_breakdown.map((l, i) => (
                <li key={i} className="flex justify-between"><span>{l.label}{l.quantity !== 1 ? ` × ${l.quantity}` : ''}</span><span>{formatPrice(l.amount)}</span></li>
              ))}
              {b.discount > 0 && <li className="flex justify-between text-success"><span>折扣</span><span>-{formatPrice(b.discount)}</span></li>}
            </ul>
            <p className="mt-3 flex justify-between border-t border-border pt-3 text-lg font-semibold"><span>總計</span><span>{formatPrice(b.total)}</span></p>
            {b.payments.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-medium">付款紀錄</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {b.payments.sort((x, y) => y.created_at.localeCompare(x.created_at)).map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2">
                      <span>{formatDateTime(p.created_at)}・{p.provider === 'test' ? '測試付款' : p.provider === 'ecpay' ? '綠界' : '藍新'}</span>
                      <StatusBadge map={PAYMENT_STATUS} value={p.status} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {b.refunds.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-medium">退款</p>
                <ul className="mt-2 space-y-1 text-sm">
                  {b.refunds.map((r) => (
                    <li key={r.id} className="flex justify-between"><span>{formatPrice(r.amount)}</span><span>{r.status === 'completed' ? '已退款' : r.status === 'pending' ? '處理中' : '未核准'}</span></li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-5 text-sm text-muted-foreground">取消政策：{CANCELLATION[b.space.cancellation_policy].label}（{CANCELLATION[b.space.cancellation_policy].rules.join('；')}）</p>
          </CardContent>
        </Card>
      </div>

      {b.status === 'completed' && (
        <Card>
          <CardHeader><CardTitle>使用評價</CardTitle></CardHeader>
          <CardContent>
            {review ? (
              <div>
                <p>您給了 {review.rating} 顆星：{review.content}</p>
                <p className="mt-1 text-sm text-muted-foreground">{review.status === 'approved' ? '已公開' : review.status === 'pending' ? '審核中' : '未通過審核'}</p>
              </div>
            ) : (
              <ReviewForm bookingId={b.id} />
            )}
          </CardContent>
        </Card>
      )}

      {b.space.rules && (
        <Card>
          <CardHeader><CardTitle>租借規範</CardTitle></CardHeader>
          <CardContent><p className="whitespace-pre-line text-ink/90">{b.space.rules}</p></CardContent>
        </Card>
      )}
    </div>
  )
}
