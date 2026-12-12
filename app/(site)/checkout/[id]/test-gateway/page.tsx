import { notFound } from 'next/navigation'
import { FlaskConical } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isTestModeEnabled } from '@/lib/payments'
import { completeTestPayment } from '@/app/actions/booking'
import { formatPrice } from '@/lib/utils'
import { pageMeta } from '@/lib/seo'
import { SubmitButton } from '@/components/ui/submit-button'

export const metadata = pageMeta({ title: '測試付款｜退休城邦空間', path: '/checkout', noindex: true })

export default async function TestGatewayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ trade_no?: string }> }) {
  if (!isTestModeEnabled()) notFound()
  const { id } = await params
  const { trade_no } = await searchParams
  const profile = await requireUser(`/checkout/${id}`)
  const supabase = await createClient()
  const { data: p } = await supabase
    .from('payments')
    .select('merchant_trade_no, amount, status, provider, booking:bookings(id, booking_no, user_id)')
    .eq('merchant_trade_no', trade_no ?? '')
    .maybeSingle()
  const booking = p?.booking as unknown as { id: string; booking_no: string; user_id: string } | null
  if (!p || p.provider !== 'test' || booking?.user_id !== profile.id || booking.id !== id) notFound()

  return (
    <div className="container flex max-w-lg flex-col items-center py-16 text-center">
      <FlaskConical className="size-12 text-amber-600" />
      <h1 className="mt-4 font-serif text-2xl font-semibold">測試付款頁面</h1>
      <p className="mt-3 rounded-md bg-amber-50 px-4 py-3 text-amber-900">
        此為開發測試模式，<strong>不會產生任何實際扣款</strong>。訂單將標記為「測試交易」。正式上線前請於環境變數移除 test 金流。
      </p>
      <dl className="mt-6 grid w-full grid-cols-2 gap-2 rounded-lg border border-border bg-white p-5 text-left">
        <dt className="text-muted-foreground">預約編號</dt><dd>{booking.booking_no}</dd>
        <dt className="text-muted-foreground">交易編號</dt><dd className="break-all">{p.merchant_trade_no}</dd>
        <dt className="text-muted-foreground">金額</dt><dd className="font-semibold">{formatPrice(p.amount)}</dd>
      </dl>
      {p.status === 'pending' ? (
        <div className="mt-8 flex w-full flex-col gap-3 sm:flex-row">
          <form action={completeTestPayment} className="flex-1">
            <input type="hidden" name="trade_no" value={p.merchant_trade_no} />
            <input type="hidden" name="outcome" value="success" />
            <SubmitButton variant="gold" className="w-full">模擬付款成功</SubmitButton>
          </form>
          <form action={completeTestPayment} className="flex-1">
            <input type="hidden" name="trade_no" value={p.merchant_trade_no} />
            <input type="hidden" name="outcome" value="failed" />
            <SubmitButton variant="outline" className="w-full">模擬付款失敗</SubmitButton>
          </form>
        </div>
      ) : (
        <p className="mt-8">此測試交易已處理（{p.status}）。</p>
      )}
    </div>
  )
}
