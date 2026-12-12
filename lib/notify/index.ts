import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/env'
import { formatPrice, formatRange } from '@/lib/utils'

type Channel = 'email' | 'line'

async function log(entry: {
  user_id?: string | null
  channel: Channel
  recipient?: string | null
  template: string
  subject?: string
  payload?: unknown
  status: 'sent' | 'failed' | 'skipped'
  error?: string
}) {
  try {
    await createAdminClient()
      .from('notifications')
      .insert({ ...entry, sent_at: entry.status === 'sent' ? new Date().toISOString() : null })
  } catch (e) {
    console.error('[notify:log]', e)
  }
}

/** Email（Resend API）。未設定金鑰時記錄為 skipped，不會假裝已寄出。 */
export async function sendEmail(opts: { to: string; subject: string; html: string; template: string; userId?: string | null }) {
  const key = process.env.RESEND_API_KEY
  const from = process.env.EMAIL_FROM
  if (!key || !from) {
    await log({ user_id: opts.userId, channel: 'email', recipient: opts.to, template: opts.template, subject: opts.subject, status: 'skipped', error: '未設定 RESEND_API_KEY / EMAIL_FROM' })
    return { ok: false, skipped: true }
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [opts.to], subject: opts.subject, html: opts.html }),
    })
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
    await log({ user_id: opts.userId, channel: 'email', recipient: opts.to, template: opts.template, subject: opts.subject, status: 'sent' })
    return { ok: true }
  } catch (e) {
    await log({ user_id: opts.userId, channel: 'email', recipient: opts.to, template: opts.template, subject: opts.subject, status: 'failed', error: String(e) })
    return { ok: false }
  }
}

/** LINE Messaging API push。 */
export async function sendLine(opts: { to: string | null | undefined; text: string; template: string; userId?: string | null }) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
  if (!token || !opts.to) {
    await log({ user_id: opts.userId, channel: 'line', recipient: opts.to, template: opts.template, status: 'skipped', error: !token ? '未設定 LINE_CHANNEL_ACCESS_TOKEN' : '收件者未綁定 LINE' })
    return { ok: false, skipped: true }
  }
  try {
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: opts.to, messages: [{ type: 'text', text: opts.text.slice(0, 4900) }] }),
    })
    if (!res.ok) throw new Error(`LINE ${res.status}: ${await res.text()}`)
    await log({ user_id: opts.userId, channel: 'line', recipient: opts.to, template: opts.template, status: 'sent' })
    return { ok: true }
  } catch (e) {
    await log({ user_id: opts.userId, channel: 'line', recipient: opts.to, template: opts.template, status: 'failed', error: String(e) })
    return { ok: false }
  }
}

function layout(title: string, body: string) {
  return `<!doctype html><html lang="zh-TW"><body style="margin:0;background:#F7F0DF;font-family:'Noto Sans TC',sans-serif;color:#17110C">
<div style="max-width:560px;margin:0 auto;padding:32px 24px">
<p style="letter-spacing:.2em;font-size:12px;color:#8C4836;margin:0 0 8px">UNITED RETIRE SPACE</p>
<h1 style="font-size:22px;margin:0 0 24px">${title}</h1>
<div style="background:#fff;border-radius:12px;padding:24px;line-height:1.8;font-size:15px">${body}</div>
<p style="font-size:12px;color:#6B655A;margin-top:24px">退休城邦空間｜讓每一個好點子，都有一個發生的地方。<br/>${SITE_URL}</p>
</div></body></html>`
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export interface BookingNotice {
  id: string
  booking_no: string
  user_id: string
  contact_name: string
  contact_email: string
  starts_at: string
  ends_at: string
  total: number
  refund_amount?: number
  space_name: string
  address?: string | null
}

const TEMPLATES = {
  booking_created: (b: BookingNotice) => ({
    subject: `【退休城邦空間】預約已建立，請完成付款（${b.booking_no}）`,
    title: '您的預約已建立',
    lines: [`我們已為您保留時段，請於 15 分鐘內完成付款，逾時將自動釋放。`],
  }),
  booking_awaiting: (b: BookingNotice) => ({
    subject: `【退休城邦空間】已收到預約申請（${b.booking_no}）`,
    title: '已收到您的預約申請',
    lines: ['此場地需由場地方確認，通常於 1 個工作天內回覆，核准後將通知您付款。'],
  }),
  booking_approved: (b: BookingNotice) => ({
    subject: `【退休城邦空間】預約已核准，請於 48 小時內付款（${b.booking_no}）`,
    title: '場地方已核准您的預約',
    lines: ['請於 48 小時內登入會員中心完成付款，以確保預約成立。'],
  }),
  booking_rejected: (b: BookingNotice) => ({
    subject: `【退休城邦空間】預約未能成立（${b.booking_no}）`,
    title: '很抱歉，場地方無法接受此預約',
    lines: ['歡迎選擇其他時段或場地，如需協助請與我們聯繫。'],
  }),
  booking_confirmed: (b: BookingNotice) => ({
    subject: `【退休城邦空間】預約成功（${b.booking_no}）`,
    title: '付款完成，預約成功！',
    lines: ['感謝您的預約，入場方式將於活動前一天寄送。期待與您相見。'],
  }),
  booking_cancelled: (b: BookingNotice) => ({
    subject: `【退休城邦空間】預約已取消（${b.booking_no}）`,
    title: '您的預約已取消',
    lines: [b.refund_amount ? `退款金額 ${formatPrice(b.refund_amount)}，將於 7–14 個工作天內退回原付款方式。` : '此筆預約無需退款。'],
  }),
}

export type BookingTemplate = keyof typeof TEMPLATES

export async function notifyBooking(template: BookingTemplate, b: BookingNotice, opts: { notifyAdmin?: boolean } = {}) {
  const t = TEMPLATES[template](b)
  const url = `${SITE_URL}/account/bookings/${b.id}`
  const body = `<p>${esc(b.contact_name)} 您好，</p>${t.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
<table style="width:100%;font-size:14px;margin:16px 0;border-collapse:collapse">
<tr><td style="color:#6B655A;padding:4px 0">預約編號</td><td>${b.booking_no}</td></tr>
<tr><td style="color:#6B655A;padding:4px 0">場地</td><td>${esc(b.space_name)}</td></tr>
<tr><td style="color:#6B655A;padding:4px 0">時間</td><td>${formatRange(b.starts_at, b.ends_at)}</td></tr>
${b.address ? `<tr><td style="color:#6B655A;padding:4px 0">地址</td><td>${esc(b.address)}</td></tr>` : ''}
<tr><td style="color:#6B655A;padding:4px 0">金額</td><td>${formatPrice(b.total)}</td></tr></table>
<p><a href="${url}" style="display:inline-block;background:#17110C;color:#F7F0DF;padding:10px 20px;border-radius:999px;text-decoration:none">查看預約詳情</a></p>`

  await sendEmail({ to: b.contact_email, subject: t.subject, html: layout(t.title, body), template, userId: b.user_id })

  try {
    const { data: profile } = await createAdminClient().from('profiles').select('line_user_id').eq('id', b.user_id).maybeSingle()
    if (profile?.line_user_id) {
      await sendLine({ to: profile.line_user_id, template, userId: b.user_id, text: `${t.title}\n${b.space_name}\n${formatRange(b.starts_at, b.ends_at)}\n編號 ${b.booking_no}\n${url}` })
    }
  } catch (e) {
    console.error('[notify:line]', e)
  }

  if (opts.notifyAdmin) {
    await notifyAdmin(`${t.title}｜${b.booking_no}`, `${b.space_name}\n${formatRange(b.starts_at, b.ends_at)}\n${formatPrice(b.total)}\n${SITE_URL}/admin/bookings/${b.id}`)
  }
}

export async function notifyAdmin(subject: string, text: string) {
  const adminEmail = process.env.ADMIN_NOTIFY_EMAIL
  if (adminEmail) {
    await sendEmail({ to: adminEmail, subject: `【後台通知】${subject}`, html: layout(subject, `<pre style="white-space:pre-wrap;font-family:inherit">${esc(text)}</pre>`), template: 'admin_notice' })
  }
  if (process.env.LINE_ADMIN_TARGET_ID) {
    await sendLine({ to: process.env.LINE_ADMIN_TARGET_ID, text: `【後台通知】${subject}\n${text}`, template: 'admin_notice' })
  }
}

/** 由 booking id 取得通知所需資料並寄送 */
export async function notifyBookingById(template: BookingTemplate, bookingId: string, opts: { notifyAdmin?: boolean } = {}) {
  try {
    const { data } = await createAdminClient()
      .from('bookings')
      .select('id, booking_no, user_id, contact_name, contact_email, starts_at, ends_at, total, refund_amount, space:spaces(name, location:locations(address))')
      .eq('id', bookingId)
      .maybeSingle()
    if (!data) return
    const space = data.space as unknown as { name: string; location: { address: string } | null } | null
    await notifyBooking(template, { ...(data as unknown as BookingNotice), space_name: space?.name ?? '', address: space?.location?.address }, opts)
  } catch (e) {
    console.error('[notify]', e)
  }
}
