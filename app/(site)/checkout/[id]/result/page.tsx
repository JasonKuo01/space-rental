import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, Clock, XCircle } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { pageMeta } from '@/lib/seo'
import { formatPrice, formatRange } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PurchaseTracker, RefreshSoon } from './client'

export const metadata = pageMeta({ title: '付款結果｜退休城邦空間', path: '/checkout', noindex: true })

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await requireUser(`/checkout/${id}/result`)
  const supabase = await createClient()
  const { data: b } = await supabase
    .from('bookings')
    .select('id, booking_no, status, total, starts_at, ends_at, contact_email, space:spaces(name, slug), payments(status, is_test, created_at)')
    .eq('id', id)
    .eq('user_id', profile.id)
    .maybeSingle()
  if (!b) notFound()
  const payments = ((b.payments as { status: string; is_test: boolean; created_at: string }[]) ?? []).sort((x, y) => y.created_at.localeCompare(x.created_at))
  const last = payments[0]
  const space = b.space as unknown as { name: string; slug: string }

  const state = b.status === 'confirmed' ? 'success' : last?.status === 'failed' ? 'failed' : b.status === 'pending_payment' ? 'pending' : 'other'

  return (
    <div className="container flex max-w-xl flex-col items-center py-16 text-center">
      {state === 'success' && (
        <>
          <PurchaseTracker bookingNo={b.booking_no} value={b.total} />
          <CheckCircle2 className="size-14 text-success" />
          <h1 className="mt-4 font-serif text-3xl font-semibold">預約成功！</h1>
          <p className="mt-3 text-ink/80">確認信已寄至 {b.contact_email}{last?.is_test && '（測試交易）'}</p>
        </>
      )}
      {state === 'pending' && (
        <>
          <RefreshSoon />
          <Clock className="size-14 text-amber-600" />
          <h1 className="mt-4 font-serif text-3xl font-semibold">付款確認中</h1>
          <p className="mt-3 text-ink/80">我們正在等待金流通知，頁面將自動更新。若選擇 ATM 或超商代碼，請依繳費資訊於期限內完成付款。</p>
        </>
      )}
      {state === 'failed' && (
        <>
          <XCircle className="size-14 text-destructive" />
          <h1 className="mt-4 font-serif text-3xl font-semibold">付款未完成</h1>
          <p className="mt-3 text-ink/80">付款失敗或已取消，未產生扣款。時段保留期間內可重新付款。</p>
        </>
      )}
      {state === 'other' && <h1 className="font-serif text-3xl font-semibold">預約狀態已更新</h1>}

      <dl className="mt-8 grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-lg border border-border bg-white p-5 text-left">
        <dt className="text-muted-foreground">預約編號</dt><dd>{b.booking_no}</dd>
        <dt className="text-muted-foreground">場地</dt><dd>{space?.name}</dd>
        <dt className="text-muted-foreground">時間</dt><dd>{formatRange(b.starts_at, b.ends_at)}</dd>
        <dt className="text-muted-foreground">金額</dt><dd>{formatPrice(b.total)}</dd>
      </dl>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {state === 'failed' || state === 'pending' ? (
          <Button asChild variant="gold"><Link href={`/checkout/${b.id}`}>重新付款</Link></Button>
        ) : null}
        <Button asChild variant="outline"><Link href={`/account/bookings/${b.id}`}>查看預約詳情</Link></Button>
      </div>
    </div>
  )
}
