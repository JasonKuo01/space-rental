import Link from 'next/link'
import { Trash2 } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { addBlackout, deleteBlackout } from '@/app/actions/host'
import { PageTitle } from '@/components/dashboard-shell'
import { ActionForm } from '@/components/action-form'
import { Card, CardContent, CardHeader, CardTitle, EmptyState } from '@/components/ui/card'
import { Field, Input, Select } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { SubmitButton } from '@/components/ui/submit-button'
import { BOOKING_STATUS, WEEKDAYS, addDays, cn, formatDate, formatRange, taipeiDate, taipeiISO, taipeiTime, taipeiWeekday, timeOptions } from '@/lib/utils'
import { managedSpaceIds, NONE } from '../data'

export default async function HostCalendar({ searchParams }: { searchParams: Promise<{ space?: string; week?: string }> }) {
  const sp = await searchParams
  const profile = await requireRole('host')
  const ids = await managedSpaceIds(profile)
  const supabase = await createClient()
  const { data: spaces } = await supabase.from('spaces').select('id, name').in('id', ids.length ? ids : NONE).order('name')
  if (!spaces?.length) return <div><PageTitle title="場地行事曆" /><EmptyState title="尚未建立場地" /></div>
  const spaceId = sp.space && ids.includes(sp.space) ? sp.space : spaces[0].id

  const today = taipeiDate()
  const base = sp.week && /^\d{4}-\d{2}-\d{2}$/.test(sp.week) ? sp.week : today
  const monday = addDays(base, -((taipeiWeekday(base) + 6) % 7))
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i))
  const from = taipeiISO(monday, '00:00')
  const to = taipeiISO(addDays(monday, 7), '00:00')

  const [{ data: bookings }, { data: blackouts }] = await Promise.all([
    supabase.from('bookings').select('id, booking_no, status, starts_at, ends_at, contact_name, attendees').eq('space_id', spaceId).in('status', ['pending_payment', 'awaiting_approval', 'confirmed', 'completed']).lt('starts_at', to).gt('ends_at', from).order('starts_at'),
    supabase.from('space_blackouts').select('*').eq('space_id', spaceId).lt('starts_at', to).gt('ends_at', from).order('starts_at'),
  ])
  const { data: upcomingBlackouts } = await supabase.from('space_blackouts').select('*').eq('space_id', spaceId).gte('ends_at', new Date().toISOString()).order('starts_at').limit(30)
  const times = timeOptions('00:00', '24:00')

  return (
    <div className="space-y-6">
      <PageTitle title="場地行事曆" />
      <div className="flex flex-wrap items-center gap-3">
        <form method="get" className="flex gap-2">
          <Select name="space" defaultValue={spaceId} aria-label="選擇場地" className="w-56">{spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select>
          <input type="hidden" name="week" value={monday} />
          <Button type="submit" variant="outline">切換</Button>
        </form>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" size="sm"><Link href={`?space=${spaceId}&week=${addDays(monday, -7)}`}>上一週</Link></Button>
          <Button asChild variant="ghost" size="sm"><Link href={`?space=${spaceId}`}>本週</Link></Button>
          <Button asChild variant="outline" size="sm"><Link href={`?space=${spaceId}&week=${addDays(monday, 7)}`}>下一週</Link></Button>
        </div>
      </div>
      <p className="font-medium">{formatDate(taipeiISO(monday, '12:00'), false)} – {formatDate(taipeiISO(days[6], '12:00'), false)}</p>
      <div className="grid gap-3 md:grid-cols-7">
        {days.map((d) => {
          const dayStart = taipeiISO(d, '00:00')
          const dayEnd = taipeiISO(addDays(d, 1), '00:00')
          const bs = (bookings ?? []).filter((b) => b.starts_at < dayEnd && b.ends_at > dayStart)
          const bl = (blackouts ?? []).filter((b) => b.starts_at < dayEnd && b.ends_at > dayStart)
          return (
            <div key={d} className={cn('min-h-[140px] rounded-lg border bg-white p-3', d === today ? 'border-gold ring-1 ring-gold' : 'border-border')}>
              <p className="text-sm font-medium">{WEEKDAYS[taipeiWeekday(d)]} <span className="text-muted-foreground">{d.slice(5)}</span></p>
              <ul className="mt-2 space-y-2">
                {bl.map((b) => (
                  <li key={b.id} className="rounded bg-stone-200 px-2 py-1 text-xs">封鎖 {taipeiTime(b.starts_at)}–{taipeiTime(b.ends_at) === '00:00' ? '24:00' : taipeiTime(b.ends_at)}{b.reason && `・${b.reason}`}</li>
                ))}
                {bs.map((b) => (
                  <li key={b.id}>
                    <Link href={`/host/bookings/${b.id}`} className={cn('block rounded px-2 py-1 text-xs ring-1 ring-inset', BOOKING_STATUS[b.status as keyof typeof BOOKING_STATUS].tone)}>
                      {taipeiTime(b.starts_at)}–{taipeiTime(b.ends_at) === '00:00' ? '24:00' : taipeiTime(b.ends_at)}<br />{b.contact_name}・{b.attendees}人
                    </Link>
                  </li>
                ))}
                {!bs.length && !bl.length && <li className="text-xs text-muted-foreground">無預約</li>}
              </ul>
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>封鎖時段（不開放預約）</CardTitle></CardHeader>
          <CardContent>
            <ActionForm action={addBlackout} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
              <input type="hidden" name="space_id" value={spaceId} />
              <Field label="開始日期" htmlFor="bo-date" required><Input id="bo-date" type="date" name="date" min={today} /></Field>
              <Field label="結束日期" htmlFor="bo-end-date" hint="留空為同一天"><Input id="bo-end-date" type="date" name="end_date" min={today} /></Field>
              <Field label="開始時間" htmlFor="bo-start"><Select id="bo-start" name="start" defaultValue="00:00">{times.slice(0, -1).map((t) => <option key={t}>{t}</option>)}</Select></Field>
              <Field label="結束時間" htmlFor="bo-end"><Select id="bo-end" name="end" defaultValue="24:00">{times.slice(1).map((t) => <option key={t}>{t}</option>)}</Select></Field>
              <Field label="原因（內部）" htmlFor="bo-reason" className="sm:col-span-2"><Input id="bo-reason" name="reason" placeholder="設備維護、包場…" /></Field>
              <SubmitButton className="sm:col-span-2">新增封鎖</SubmitButton>
            </ActionForm>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>即將到來的封鎖</CardTitle></CardHeader>
          <CardContent>
            {upcomingBlackouts?.length ? (
              <ul className="divide-y divide-border">
                {upcomingBlackouts.map((b) => (
                  <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                    <span className="text-sm">{formatRange(b.starts_at, b.ends_at)}{b.reason && `・${b.reason}`}</span>
                    <form action={deleteBlackout}><input type="hidden" name="id" value={b.id} /><Button size="icon" variant="ghost" aria-label="刪除封鎖"><Trash2 /></Button></form>
                  </li>
                ))}
              </ul>
            ) : <p className="text-muted-foreground">沒有封鎖時段</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
