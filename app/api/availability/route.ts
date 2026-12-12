import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { addDays, hhmm, taipeiISO, taipeiTime, taipeiWeekday, taipeiDate } from '@/lib/utils'

/** GET /api/availability?space=<uuid>&date=YYYY-MM-DD → 營業時間與已佔用時段（台北時間 HH:MM） */
export async function GET(req: NextRequest) {
  const space = req.nextUrl.searchParams.get('space') ?? ''
  const date = req.nextUrl.searchParams.get('date') ?? ''
  if (!/^[0-9a-f-]{36}$/.test(space) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: '參數錯誤' }, { status: 400 })
  }
  const supabase = await createClient()
  const weekday = taipeiWeekday(date)
  const [{ data: hours }, { data: busy, error }, { data: sp }] = await Promise.all([
    supabase.from('space_opening_hours').select('open_time, close_time').eq('space_id', space).eq('weekday', weekday).maybeSingle(),
    supabase.rpc('get_busy_slots', { p_space_id: space, p_from: taipeiISO(date, '00:00'), p_to: taipeiISO(addDays(date, 1), '00:00') }),
    supabase.from('spaces').select('lead_hours, max_advance_days').eq('id', space).maybeSingle(),
  ])
  if (error) return NextResponse.json({ error: '查詢失敗' }, { status: 500 })

  const dayStart = new Date(taipeiISO(date, '00:00')).getTime()
  const dayEnd = new Date(taipeiISO(addDays(date, 1), '00:00')).getTime()
  const slots = ((busy as { starts_at: string; ends_at: string; kind: string }[]) ?? []).map((b) => {
    const s = Math.max(new Date(b.starts_at).getTime(), dayStart)
    const e = Math.min(new Date(b.ends_at).getTime(), dayEnd)
    return { start: taipeiTime(new Date(s)), end: e >= dayEnd ? '24:00' : taipeiTime(new Date(e)), kind: b.kind }
  })
  const earliest = sp ? new Date(Date.now() + sp.lead_hours * 3600_000) : new Date()
  return NextResponse.json(
    {
      date,
      open: hours ? hhmm(hours.open_time) : null,
      close: hours ? hhmm(hours.close_time) : null,
      busy: slots,
      earliest: { date: taipeiDate(earliest), time: taipeiTime(earliest) },
      maxDate: sp ? addDays(taipeiDate(), sp.max_advance_days) : null,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}
