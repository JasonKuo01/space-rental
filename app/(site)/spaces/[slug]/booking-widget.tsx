'use client'
import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarDays, Loader2, Info } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input, Label, Select } from '@/components/ui/input'
import { addDays, cn, formatPrice, hhmm, taipeiDate, WEEKDAYS } from '@/lib/utils'
import { track } from '@/components/track'
import type { Quote, SpacePlan } from '@/lib/types'

interface Availability {
  open: string | null
  close: string | null
  busy: { start: string; end: string; kind: string }[]
  earliest: { date: string; time: string }
  maxDate: string | null
}

const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number)
  return h * 60 + m
}
const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export function BookingWidget({
  spaceId,
  spaceSlug,
  plans,
  capacityMax,
  minHours,
  instantBook,
  basePrice,
}: {
  spaceId: string
  spaceSlug: string
  plans: SpacePlan[]
  capacityMax: number
  minHours: number
  instantBook: boolean
  basePrice: number
}) {
  const router = useRouter()
  const today = taipeiDate()
  const [date, setDate] = useState('')
  const [planId, setPlanId] = useState(plans[0]?.id ?? '')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')
  const [attendees, setAttendees] = useState(Math.min(10, capacityMax))
  const [avail, setAvail] = useState<Availability | null>(null)
  const [loadingAvail, setLoadingAvail] = useState(false)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [quoting, setQuoting] = useState(false)

  const plan = plans.find((p) => p.id === planId)
  const isPackage = plan?.plan_type === 'package'

  // 選擇日期 → 取得當日營業時間與已佔用時段
  useEffect(() => {
    if (!date) return
    let cancelled = false
    setLoadingAvail(true)
    setAvail(null)
    fetch(`/api/availability?space=${spaceId}&date=${date}`)
      .then((r) => r.json())
      .then((d) => !cancelled && setAvail(d))
      .finally(() => !cancelled && setLoadingAvail(false))
    return () => {
      cancelled = true
    }
  }, [date, spaceId])

  // 固定方案自動帶入時段
  useEffect(() => {
    if (plan?.plan_type === 'package') {
      setStart(hhmm(plan.package_start))
      setEnd(hhmm(plan.package_end))
    }
  }, [plan])

  const isBusy = (from: number, to: number) =>
    (avail?.busy ?? []).some((b) => from < toMin(b.end) && to > toMin(b.start))

  const startOptions = useMemo(() => {
    if (!avail?.open || !avail.close) return []
    const out: { t: string; disabled: boolean }[] = []
    const min = toMin(avail.open)
    const max = toMin(avail.close) - Math.round(minHours * 60)
    const earliest = avail.earliest.date === date ? toMin(avail.earliest.time) : avail.earliest.date > date ? Infinity : -1
    for (let m = min; m <= max; m += 30) out.push({ t: toHHMM(m), disabled: m < earliest || isBusy(m, m + 30) })
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avail, date, minHours])

  const endOptions = useMemo(() => {
    if (!avail?.close || !start) return []
    const s = toMin(start)
    const out: string[] = []
    for (let m = s + Math.round(minHours * 60); m <= toMin(avail.close); m += 30) {
      if (isBusy(s, m)) break
      out.push(toHHMM(m))
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avail, start, minHours])

  // 取得報價（由伺服器計算，與下單規則一致）
  useEffect(() => {
    setQuote(null)
    if (!date || !start || !end || !attendees) return
    const ctrl = new AbortController()
    setQuoting(true)
    fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ space_id: spaceId, plan_id: planId || null, date, start, end, attendees }),
      signal: ctrl.signal,
    })
      .then((r) => r.json())
      .then(setQuote)
      .catch(() => {})
      .finally(() => setQuoting(false))
    return () => ctrl.abort()
  }, [date, start, end, attendees, planId, spaceId])

  const quickDates = Array.from({ length: 7 }, (_, i) => addDays(today, i + 1))

  const proceed = () => {
    if (!quote?.ok) return
    track('begin_checkout', { value: quote.total, currency: 'TWD', items: [{ item_id: spaceSlug }] })
    const q = new URLSearchParams({ space: spaceSlug, date, start, end, attendees: String(attendees) })
    if (planId) q.set('plan', planId)
    router.push(`/checkout?${q.toString()}`)
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <p className="text-sm text-muted-foreground">租借價格</p>
      <p className="mt-0.5">
        <span className="text-3xl font-semibold">{formatPrice(basePrice)}</span>
        <span className="text-muted-foreground"> / 小時起</span>
      </p>
      <p className="mt-1 text-sm text-ink/80">
        最少 {minHours} 小時・{instantBook ? '即時預約' : '需場地方確認後付款'}
      </p>

      <div className="mt-5 space-y-4">
        {plans.length > 1 && (
          <div>
            <Label htmlFor="bw-plan">租借方案</Label>
            <Select id="bw-plan" value={planId} onChange={(e) => setPlanId(e.target.value)}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}（{p.plan_type === 'hourly' ? `${formatPrice(p.price_weekday)}/時起` : `${formatPrice(p.price_weekday)}起`}）
                </option>
              ))}
            </Select>
          </div>
        )}

        <div>
          <Label htmlFor="bw-date">選擇日期</Label>
          <div className="scrollbar-none -mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1">
            {quickDates.map((d) => (
              <button
                type="button"
                key={d}
                onClick={() => setDate(d)}
                className={cn(
                  'flex min-w-[52px] flex-col items-center rounded-md border px-2 py-1.5 text-xs',
                  d === date ? 'border-obsidian bg-obsidian text-cream' : 'border-border hover:border-obsidian',
                )}
              >
                <span>{WEEKDAYS[new Date(`${d}T12:00:00+08:00`).getUTCDay()]}</span>
                <span className="text-base font-semibold">{Number(d.slice(8))}</span>
              </button>
            ))}
          </div>
          <Input id="bw-date" type="date" min={today} max={avail?.maxDate ?? undefined} value={date} onChange={(e) => { setDate(e.target.value); setStart(isPackage ? start : ''); setEnd(isPackage ? end : '') }} />
        </div>

        {date && (
          <div aria-live="polite">
            {loadingAvail ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" /> 查詢可預約時段…
              </p>
            ) : avail && !avail.open ? (
              <p className="rounded-md bg-muted px-3 py-2 text-sm">當日未開放租借，請選擇其他日期。</p>
            ) : avail ? (
              <DayTimeline open={avail.open!} close={avail.close!} busy={avail.busy} start={start} end={end} />
            ) : null}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="bw-start">開始時間</Label>
            <Select id="bw-start" value={start} disabled={!avail?.open || isPackage} onChange={(e) => { setStart(e.target.value); setEnd('') }}>
              <option value="">{isPackage ? hhmm(plan?.package_start) : '請選擇'}</option>
              {!isPackage &&
                startOptions.map((o) => (
                  <option key={o.t} value={o.t} disabled={o.disabled}>
                    {o.t}{o.disabled ? '（不可預約）' : ''}
                  </option>
                ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="bw-end">結束時間</Label>
            <Select id="bw-end" value={end} disabled={!start || isPackage} onChange={(e) => setEnd(e.target.value)}>
              <option value="">{isPackage ? hhmm(plan?.package_end) : '請選擇'}</option>
              {!isPackage && endOptions.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="bw-att">人數（上限 {capacityMax} 人）</Label>
          <Input id="bw-att" type="number" min={1} max={capacityMax} value={attendees} onChange={(e) => setAttendees(Math.max(1, Number(e.target.value) || 1))} />
        </div>
      </div>

      <div className="mt-5 min-h-[3rem] border-t border-border pt-4" aria-live="polite">
        {quoting ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" /> 計算價格中…
          </p>
        ) : quote?.ok ? (
          <div>
            <ul className="space-y-1 text-sm">
              {quote.breakdown?.map((l, i) => (
                <li key={i} className="flex justify-between gap-2 text-ink">
                  <span>
                    {l.label}
                    {l.quantity !== 1 || quote.breakdown!.length > 1 ? ` × ${l.quantity} 小時` : ''}
                  </span>
                  <span>{formatPrice(l.amount)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-baseline justify-between">
              <span className="font-medium">總計（{quote.hours} 小時）</span>
              <span className="text-2xl font-semibold">{formatPrice(quote.total)}</span>
            </p>
          </div>
        ) : quote && !quote.ok ? (
          <p className="flex gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Info className="mt-0.5 size-4 shrink-0" /> {quote.reason}
          </p>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="size-4" /> 選擇日期與時段後即可查看價格
          </p>
        )}
      </div>

      <Button size="lg" variant="gold" className="mt-4 w-full" disabled={!quote?.ok} onClick={proceed}>
        {instantBook ? '立即預約' : '送出預約申請'}
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">送出前不會收費</p>
    </div>
  )
}

function DayTimeline({ open, close, busy, start, end }: { open: string; close: string; busy: { start: string; end: string }[]; start: string; end: string }) {
  const o = toMin(open)
  const c = toMin(close)
  const span = c - o
  const pct = (m: number) => `${((Math.min(Math.max(m, o), c) - o) / span) * 100}%`
  const w = (a: number, b: number) => `${((Math.min(b, c) - Math.max(a, o)) / span) * 100}%`
  return (
    <div>
      <div className="relative h-7 overflow-hidden rounded bg-emerald-50 ring-1 ring-emerald-200" role="img" aria-label={`營業時間 ${open}–${close}，灰色為已被預約時段`}>
        {busy.map((b, i) => (
          <span key={i} className="absolute inset-y-0 bg-stone-300" style={{ left: pct(toMin(b.start)), width: w(toMin(b.start), toMin(b.end)) }} />
        ))}
        {start && end && <span className="absolute inset-y-0 bg-gold/80" style={{ left: pct(toMin(start)), width: w(toMin(start), toMin(end)) }} />}
      </div>
      <div className="mt-1 flex justify-between text-xs text-muted-foreground">
        <span>{open}</span>
        <span className="flex gap-3">
          <span className="flex items-center gap-1"><i className="inline-block size-2.5 rounded-sm bg-emerald-100 ring-1 ring-emerald-300" />可預約</span>
          <span className="flex items-center gap-1"><i className="inline-block size-2.5 rounded-sm bg-stone-300" />已預約</span>
          <span className="flex items-center gap-1"><i className="inline-block size-2.5 rounded-sm bg-gold" />您的選擇</span>
        </span>
        <span>{close}</span>
      </div>
      {busy.length > 0 && (
        <p className="mt-1 text-xs text-muted-foreground">
          已預約：{busy.map((b) => `${b.start}–${b.end}`).join('、')}（含清潔整理時間）
        </p>
      )}
    </div>
  )
}
