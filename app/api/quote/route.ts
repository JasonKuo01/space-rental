import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { taipeiISO } from '@/lib/utils'

const schema = z.object({
  space_id: z.string().uuid(),
  plan_id: z.string().uuid().nullable().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  attendees: z.number().int().min(1).max(10000),
})

/** POST /api/quote：由資料庫函式計算價格並檢查可租狀態（與實際下單使用同一套規則） */
export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ ok: false, reason: '請完整選擇日期、時段與人數' }, { status: 400 })
  const d = parsed.data
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('quote_booking', {
    p_space_id: d.space_id,
    p_plan_id: d.plan_id || null,
    p_starts_at: taipeiISO(d.date, d.start),
    p_ends_at: taipeiISO(d.date, d.end),
    p_attendees: d.attendees,
  })
  if (error) return NextResponse.json({ ok: false, reason: '暫時無法計算價格，請稍後再試' }, { status: 500 })
  return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
}
