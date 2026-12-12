import { type NextRequest } from 'next/server'
import { getProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { BOOKING_STATUS, addDays, formatDateTime, taipeiISO } from '@/lib/utils'

const cell = (v: unknown) => {
  const s = String(v ?? '')
  // 避免 CSV 公式注入
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET(req: NextRequest) {
  const profile = await getProfile()
  if (profile?.role !== 'admin') return new Response('Forbidden', { status: 403 })
  const sp = req.nextUrl.searchParams
  const supabase = await createClient()
  let q = supabase.from('bookings').select('booking_no, status, starts_at, ends_at, hours, attendees, total, refund_amount, contact_name, contact_phone, contact_email, invoice_type, company_name, tax_id, paid_at, created_at, space:spaces(name)')
  const status = sp.get('status')
  if (status && status in BOOKING_STATUS) q = q.eq('status', status)
  if (sp.get('from')) q = q.gte('starts_at', taipeiISO(sp.get('from')!, '00:00'))
  if (sp.get('to')) q = q.lt('starts_at', taipeiISO(addDays(sp.get('to')!, 1), '00:00'))
  const { data } = await q.order('starts_at').limit(5000)
  const header = ['預約編號', '狀態', '場地', '開始', '結束', '時數', '人數', '金額', '退款', '聯絡人', '電話', 'Email', '發票', '公司', '統編', '付款時間', '建立時間']
  const rows = (data ?? []).map((b) => [
    b.booking_no, BOOKING_STATUS[b.status as keyof typeof BOOKING_STATUS]?.label, (b.space as unknown as { name: string })?.name, formatDateTime(b.starts_at), formatDateTime(b.ends_at),
    b.hours, b.attendees, b.total, b.refund_amount, b.contact_name, b.contact_phone, b.contact_email, b.invoice_type === 'company' ? '公司' : '個人', b.company_name, b.tax_id,
    b.paid_at ? formatDateTime(b.paid_at) : '', formatDateTime(b.created_at),
  ])
  const csv = '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="bookings-${Date.now()}.csv"` } })
}
