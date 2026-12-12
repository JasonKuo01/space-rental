import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { inquirySchema } from '@/lib/validation'
import { rateLimit } from '@/lib/rate-limit'
import { notifyAdmin, sendEmail } from '@/lib/notify'

/** POST /api/inquiries：企業合作、聯絡我們、場地合作 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local'
  if (!rateLimit(`inq:${ip}`, 3, 60_000)) return NextResponse.json({ error: '送出次數過多，請稍後再試' }, { status: 429 })
  const parsed = inquirySchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: '請檢查表單欄位', fieldErrors: parsed.error.flatten().fieldErrors }, { status: 400 })
  const { website, ...d } = parsed.data
  if (website) return NextResponse.json({ ok: true }) // honeypot
  const { error } = await createAdminClient()
    .from('inquiries')
    .insert({ ...d, event_date: d.event_date || null, attendees: d.attendees || null, company: d.company || null, phone: d.phone || null })
  if (error) return NextResponse.json({ error: '送出失敗，請稍後再試' }, { status: 500 })
  const kind = { enterprise: '企業合作', contact: '聯絡我們', partner: '場地合作' }[d.kind]
  await notifyAdmin(`新的${kind}詢問：${d.name}`, `${d.company ?? ''}\n${d.email} ${d.phone ?? ''}\n\n${d.message}`)
  await sendEmail({
    to: d.email,
    subject: '【退休城邦空間】已收到您的詢問',
    template: 'inquiry_received',
    html: `<p>${d.name.replace(/[<>&]/g, '')} 您好，</p><p>感謝您的來信，我們已收到您的${kind}需求，專人將於 1–2 個工作天內與您聯繫。</p><p>退休城邦空間</p>`,
  })
  return NextResponse.json({ ok: true })
}
