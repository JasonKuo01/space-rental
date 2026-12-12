import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { SITE_URL } from '@/lib/env'

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s: string) => s.replace(/[\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')

/** 下載預約 .ics 行事曆檔 */
export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: b } = await supabase
    .from('bookings')
    .select('id, booking_no, starts_at, ends_at, space:spaces(name, location:locations(address))')
    .eq('id', id)
    .maybeSingle()
  if (!b) return NextResponse.json({ error: 'not found' }, { status: 404 })
  const space = b.space as unknown as { name: string; location: { address: string } | null }
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//United Retire Space//Booking//ZH-TW', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${b.id}@unitedretire.space`, `DTSTAMP:${icsDate(new Date().toISOString())}`, `DTSTART:${icsDate(b.starts_at)}`, `DTEND:${icsDate(b.ends_at)}`,
    `SUMMARY:${esc(`${space.name}（退休城邦空間）`)}`, `LOCATION:${esc(space.location?.address ?? '')}`,
    `DESCRIPTION:${esc(`預約編號 ${b.booking_no}\n${SITE_URL}/account/bookings/${b.id}`)}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n')
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${b.booking_no}.ics"` } })
}
