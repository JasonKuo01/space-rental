import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getSpaceBySlug } from '@/lib/data/public'
import { createClient } from '@/lib/supabase/server'
import { pageMeta } from '@/lib/seo'
import { CANCELLATION, coverPhoto, formatDate, formatPrice, taipeiISO } from '@/lib/utils'
import { Alert } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SpaceImage } from '@/components/space-image'
import type { Quote } from '@/lib/types'
import { CheckoutForm } from './checkout-form'

export const metadata = pageMeta({ title: '確認預約｜退休城邦空間', path: '/checkout', noindex: true })

type SP = { space?: string; plan?: string; date?: string; start?: string; end?: string; attendees?: string }

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const qs = new URLSearchParams(sp as Record<string, string>).toString()
  const profile = await requireUser(`/checkout?${qs}`)
  if (!sp.space || !sp.date || !sp.start || !sp.end || !/^\d{4}-\d{2}-\d{2}$/.test(sp.date) || !/^\d{2}:\d{2}$/.test(sp.start) || !/^\d{2}:\d{2}$/.test(sp.end)) notFound()
  const space = await getSpaceBySlug(sp.space)
  if (!space) notFound()
  const attendees = Math.max(1, Number(sp.attendees) || 1)
  const planId = sp.plan && /^[0-9a-f-]{36}$/.test(sp.plan) ? sp.plan : null

  const supabase = await createClient()
  const { data } = await supabase.rpc('quote_booking', {
    p_space_id: space.id,
    p_plan_id: planId,
    p_starts_at: taipeiISO(sp.date, sp.start),
    p_ends_at: taipeiISO(sp.date, sp.end),
    p_attendees: attendees,
  })
  const quote = data as Quote | null

  return (
    <div className="container max-w-5xl py-10 lg:py-14">
      <Link href={`/spaces/${space.slug}`} className="text-sm text-terracotta hover:underline">← 返回場地</Link>
      <h1 className="mt-3 font-serif text-3xl font-semibold">確認預約資訊</h1>
      {!quote?.ok ? (
        <div className="mt-8 space-y-4">
          <Alert tone="error">{quote?.reason ?? '無法取得價格，請重新選擇時段。'}</Alert>
          <Button asChild variant="outline"><Link href={`/spaces/${space.slug}#booking`}>重新選擇時段</Link></Button>
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
          <CheckoutForm
            spaceId={space.id}
            planId={planId ?? quote.plan_id ?? ''}
            date={sp.date}
            start={sp.start}
            end={sp.end}
            attendees={attendees}
            instantBook={space.instant_book}
            defaults={{ name: profile.full_name, phone: profile.phone ?? '', email: profile.email ?? '', company: profile.company_name ?? '', taxId: profile.tax_id ?? '' }}
          />
          <aside className="h-fit rounded-xl border border-border bg-white lg:sticky lg:top-24">
            <div className="relative aspect-[16/9] overflow-hidden rounded-t-xl">
              <SpaceImage src={coverPhoto(space.photos)} alt={space.name} sizes="360px" />
            </div>
            <div className="space-y-4 p-5">
              <div>
                <p className="font-serif text-xl font-semibold">{space.name}</p>
                <p className="text-sm text-muted-foreground">{space.location?.address}</p>
              </div>
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[0.95rem]">
                <dt className="text-muted-foreground">日期</dt><dd>{formatDate(taipeiISO(sp.date, '12:00'))}</dd>
                <dt className="text-muted-foreground">時段</dt><dd>{sp.start}–{sp.end}（{quote.hours} 小時）</dd>
                <dt className="text-muted-foreground">方案</dt><dd>{quote.plan_name}</dd>
                <dt className="text-muted-foreground">人數</dt><dd>{attendees} 人</dd>
              </dl>
              <ul className="space-y-1 border-t border-border pt-3 text-sm">
                {quote.breakdown?.map((l, i) => (
                  <li key={i} className="flex justify-between"><span>{l.label}{l.quantity !== 1 ? ` × ${l.quantity}` : ''}</span><span>{formatPrice(l.amount)}</span></li>
                ))}
              </ul>
              <p className="flex items-baseline justify-between border-t border-border pt-3">
                <span className="font-medium">應付總額</span>
                <span className="text-2xl font-semibold">{formatPrice(quote.total)}</span>
              </p>
              <div className="rounded-md bg-cream/70 p-3 text-sm">
                <p className="font-medium">取消政策：{CANCELLATION[space.cancellation_policy].label}</p>
                <ul className="mt-1 list-disc pl-5 text-ink/80">
                  {CANCELLATION[space.cancellation_policy].rules.map((r) => <li key={r}>{r}</li>)}
                </ul>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
