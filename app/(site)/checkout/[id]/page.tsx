import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { availableProviders } from '@/lib/payments'
import { pageMeta } from '@/lib/seo'
import { BOOKING_STATUS, formatPrice, formatRange } from '@/lib/utils'
import { Alert, StatusBadge } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import type { Booking } from '@/lib/types'
import { PaymentPicker } from './payment-picker'
import { Countdown } from './countdown'

export const metadata = pageMeta({ title: '付款｜退休城邦空間', path: '/checkout', noindex: true })

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const profile = await requireUser(`/checkout/${id}`)
  const supabase = await createClient()
  const { data } = await supabase
    .from('bookings')
    .select('*, space:spaces(name, slug, location:locations(address))')
    .eq('id', id)
    .eq('user_id', profile.id)
    .maybeSingle()
  if (!data) notFound()
  const b = data as Booking & { space: { name: string; slug: string; location: { address: string } | null } }
  const expired = b.status === 'pending_payment' && b.hold_expires_at && new Date(b.hold_expires_at) < new Date()
  const providers = availableProviders()

  return (
    <div className="container max-w-3xl py-10 lg:py-14">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-3xl font-semibold">{b.status === 'awaiting_approval' ? '已送出預約申請' : '完成付款'}</h1>
        <StatusBadge map={BOOKING_STATUS} value={expired ? 'expired' : b.status} />
      </div>
      <p className="mt-2 text-muted-foreground">預約編號 {b.booking_no}</p>

      <div className="mt-8 rounded-xl border border-border bg-white p-6">
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
          <dt className="text-muted-foreground">場地</dt><dd className="font-medium">{b.space.name}</dd>
          <dt className="text-muted-foreground">時間</dt><dd>{formatRange(b.starts_at, b.ends_at)}</dd>
          <dt className="text-muted-foreground">地址</dt><dd>{b.space.location?.address}</dd>
          <dt className="text-muted-foreground">人數</dt><dd>{b.attendees} 人</dd>
          <dt className="text-muted-foreground">應付金額</dt><dd className="text-2xl font-semibold">{formatPrice(b.total)}</dd>
        </dl>
      </div>

      <div className="mt-8">
        {b.status === 'awaiting_approval' && (
          <Alert tone="info">場地方將於 1 個工作天內確認，核准後我們會以 Email 通知您，屆時請於 48 小時內完成付款。您可於會員中心隨時查看進度。</Alert>
        )}
        {b.status === 'pending_payment' && !expired && (
          <div className="space-y-6">
            {b.hold_expires_at && <Countdown until={b.hold_expires_at} />}
            {providers.length ? (
              <PaymentPicker bookingId={b.id} providers={providers} />
            ) : (
              <Alert tone="warn">線上付款尚未開放（金流尚未設定）。您的時段已保留，請聯繫客服協助付款。</Alert>
            )}
          </div>
        )}
        {expired && <Alert tone="error">付款時間已逾期，時段已釋放。請重新選擇時段預約。</Alert>}
        {b.status === 'confirmed' && <Alert tone="success">付款完成，預約成功！確認信已寄至 {b.contact_email}。</Alert>}
        {['cancelled', 'rejected', 'expired'].includes(b.status) && <Alert tone="warn">此預約已{BOOKING_STATUS[b.status].label}。</Alert>}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="outline"><Link href={`/account/bookings/${b.id}`}>查看預約詳情</Link></Button>
        {(expired || ['cancelled', 'rejected', 'expired'].includes(b.status)) && (
          <Button asChild><Link href={`/spaces/${b.space.slug}#booking`}>重新預約</Link></Button>
        )}
      </div>
    </div>
  )
}
