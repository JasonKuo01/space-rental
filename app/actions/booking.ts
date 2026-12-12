'use server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getProfile } from '@/lib/auth'
import { bookingSchema, fieldErrors, reviewSchema } from '@/lib/validation'
import { taipeiISO } from '@/lib/utils'
import { notifyBookingById } from '@/lib/notify'
import { availableProviders, isTestModeEnabled, markPaymentFailed, markPaymentPaid, startPayment, type PayMethod, type PaymentForm, type ProviderId } from '@/lib/payments'
import type { ActionState } from '@/lib/types'

function pgMessage(e: { message?: string } | null) {
  const m = e?.message ?? ''
  if (e && !/[\u4e00-\u9fff]/.test(m)) console.error('[booking]', e)
  // 資料庫函式拋出的訊息為中文，可直接顯示；其他錯誤顯示通用訊息
  return /[一-鿿]/.test(m) ? m : '系統忙碌中，請稍後再試'
}

export async function createBooking(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await getProfile()
  if (!profile) return { error: '請先登入會員' }
  const parsed = bookingSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { error: '請檢查表單欄位', fieldErrors: fieldErrors(parsed.error) }
  const d = parsed.data
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('create_booking', {
    p_space_id: d.space_id,
    p_plan_id: d.plan_id || null,
    p_starts_at: taipeiISO(d.date, d.start),
    p_ends_at: taipeiISO(d.date, d.end),
    p_attendees: d.attendees,
    p_contact_name: d.contact_name,
    p_contact_phone: d.contact_phone,
    p_contact_email: d.contact_email,
    p_purpose: d.purpose || null,
    p_invoice_type: d.invoice_type,
    p_company_name: d.invoice_type === 'company' ? d.company_name : null,
    p_tax_id: d.invoice_type === 'company' ? d.tax_id : null,
    p_note: d.note || null,
  })
  if (error || !data) return { error: pgMessage(error) }
  const booking = data as { id: string; status: string }

  // 記住聯絡資訊方便下次預約
  if (!profile.phone || (d.invoice_type === 'company' && !profile.tax_id)) {
    await supabase
      .from('profiles')
      .update({ phone: profile.phone || d.contact_phone, ...(d.invoice_type === 'company' ? { company_name: d.company_name, tax_id: d.tax_id } : {}) })
      .eq('id', profile.id)
  }
  await notifyBookingById(booking.status === 'awaiting_approval' ? 'booking_awaiting' : 'booking_created', booking.id, {
    notifyAdmin: booking.status === 'awaiting_approval',
  })
  redirect(`/checkout/${booking.id}`)
}

/** 建立付款並回傳導向金流的表單資料（由前端自動送出） */
export async function beginPayment(bookingId: string, provider: ProviderId, method: PayMethod): Promise<{ error?: string; form?: PaymentForm }> {
  const profile = await getProfile()
  if (!profile) return { error: '請先登入' }
  const supabase = await createClient()
  // 透過 RLS 確認此預約屬於目前使用者
  const { data: b } = await supabase
    .from('bookings')
    .select('id, booking_no, total, status, hold_expires_at, contact_email, user_id, space:spaces(name)')
    .eq('id', bookingId)
    .eq('user_id', profile.id)
    .maybeSingle()
  if (!b) return { error: '找不到此預約' }
  if (b.status !== 'pending_payment') return { error: '此預約目前無法付款' }
  if (b.hold_expires_at && new Date(b.hold_expires_at) < new Date()) return { error: '付款時間已逾期，請重新預約' }
  if (!availableProviders().some((p) => p.id === provider)) return { error: '此付款方式目前未開放' }
  try {
    const form = await startPayment(
      { id: b.id, booking_no: b.booking_no, total: b.total, contact_email: b.contact_email, space_name: (b.space as unknown as { name: string })?.name ?? '' },
      provider,
      method,
    )
    return { form }
  } catch (e) {
    return { error: e instanceof Error ? e.message : '建立付款失敗' }
  }
}

/** 測試模式：模擬金流回呼（僅在 PAYMENT_PROVIDERS 含 test 時可用） */
export async function completeTestPayment(form: FormData) {
  if (!isTestModeEnabled()) throw new Error('測試付款未啟用')
  const profile = await getProfile()
  if (!profile) redirect('/login')
  const tradeNo = String(form.get('trade_no') ?? '')
  const outcome = String(form.get('outcome') ?? '')
  const supabase = await createClient()
  const { data: p } = await supabase
    .from('payments')
    .select('id, amount, provider, booking_id, booking:bookings(user_id)')
    .eq('merchant_trade_no', tradeNo)
    .maybeSingle()
  const owner = (p?.booking as unknown as { user_id: string } | null)?.user_id
  if (!p || p.provider !== 'test' || owner !== profile.id) throw new Error('找不到此測試交易')
  if (outcome === 'success') {
    await markPaymentPaid({ merchantTradeNo: tradeNo, amount: p.amount, providerTradeNo: `TEST-${Date.now()}`, paymentMethod: 'test', raw: { simulated: true, by: profile.id } })
  } else {
    await markPaymentFailed(tradeNo, { simulated: true, outcome })
  }
  redirect(`/checkout/${p.booking_id}/result`)
}

export async function cancelMyBooking(_: ActionState, form: FormData): Promise<ActionState> {
  const id = String(form.get('booking_id') ?? '')
  const reason = String(form.get('reason') ?? '').slice(0, 300)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('cancel_booking', { p_booking_id: id, p_reason: reason || null })
  if (error) return { error: pgMessage(error) }
  await notifyBookingById('booking_cancelled', id, { notifyAdmin: (data as { paid_at: string | null })?.paid_at != null })
  revalidatePath(`/account/bookings/${id}`)
  revalidatePath('/account/bookings')
  return { ok: true, message: '預約已取消' }
}

export async function submitReview(_: ActionState, form: FormData): Promise<ActionState> {
  const profile = await getProfile()
  if (!profile) return { error: '請先登入' }
  const parsed = reviewSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) }
  const supabase = await createClient()
  const { data: b } = await supabase.from('bookings').select('id, space_id, status').eq('id', parsed.data.booking_id).eq('user_id', profile.id).maybeSingle()
  if (!b || b.status !== 'completed') return { error: '完成使用後才能撰寫評價' }
  const { error } = await supabase.from('reviews').insert({
    space_id: b.space_id,
    booking_id: b.id,
    user_id: profile.id,
    author_name: profile.full_name ? `${profile.full_name.slice(0, 1)}${'○'.repeat(Math.max(1, profile.full_name.length - 1))}` : '會員',
    rating: parsed.data.rating,
    content: parsed.data.content,
  })
  if (error) return { error: error.code === '23505' ? '此預約已撰寫過評價' : '送出失敗，請稍後再試' }
  revalidatePath(`/account/bookings/${b.id}`)
  return { ok: true, message: '感謝您的評價！審核通過後將公開顯示。' }
}
