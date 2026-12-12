import 'server-only'
import { randomBytes } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/env'
import { notifyAdmin, notifyBookingById } from '@/lib/notify'
import { buildEcpayForm, ecpayConfig } from './ecpay'
import { buildNewebpayForm, newebpayConfig } from './newebpay'

export type ProviderId = 'ecpay' | 'newebpay' | 'test'
export type PayMethod = 'credit' | 'atm' | 'cvs' | 'all'

export interface ProviderOption {
  id: ProviderId
  label: string
  description: string
  methods: { id: PayMethod; label: string }[]
  isTest: boolean
}

function enabledIds(): ProviderId[] {
  return (process.env.PAYMENT_PROVIDERS || 'test')
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is ProviderId => s === 'ecpay' || s === 'newebpay' || s === 'test')
}

/** 只回傳「已啟用且金鑰完整」的金流 */
export function availableProviders(): ProviderOption[] {
  const out: ProviderOption[] = []
  for (const id of enabledIds()) {
    if (id === 'ecpay' && ecpayConfig()) {
      out.push({
        id,
        label: '綠界 ECPay',
        description: ecpayConfig()!.env === 'stage' ? '綠界測試環境（不會實際扣款）' : '信用卡、ATM 轉帳、超商代碼',
        isTest: ecpayConfig()!.env === 'stage',
        methods: [
          { id: 'credit', label: '信用卡' },
          { id: 'atm', label: 'ATM 轉帳' },
          { id: 'cvs', label: '超商代碼' },
        ],
      })
    }
    if (id === 'newebpay' && newebpayConfig()) {
      out.push({
        id,
        label: '藍新 NewebPay',
        description: newebpayConfig()!.env === 'stage' ? '藍新測試環境（不會實際扣款）' : '信用卡、ATM 轉帳、超商代碼',
        isTest: newebpayConfig()!.env === 'stage',
        methods: [
          { id: 'credit', label: '信用卡' },
          { id: 'atm', label: 'ATM 轉帳' },
          { id: 'cvs', label: '超商代碼' },
        ],
      })
    }
    if (id === 'test') {
      out.push({
        id,
        label: '測試付款',
        description: '開發測試用，不會產生任何實際扣款，訂單將標記為「測試交易」',
        isTest: true,
        methods: [{ id: 'all', label: '模擬付款' }],
      })
    }
  }
  return out
}

export function isTestModeEnabled() {
  return enabledIds().includes('test')
}

function tradeNo(bookingNo: string) {
  // ECPay 上限 20 碼英數
  return `${bookingNo}${randomBytes(3).toString('hex').toUpperCase().slice(0, 5)}`.slice(0, 20)
}

export interface PaymentForm {
  action: string
  fields: Record<string, string>
  method: 'POST' | 'GET'
}

/**
 * 建立付款紀錄並產生導向金流的表單。
 * 呼叫前必須已驗證 booking 屬於目前使用者且為待付款狀態。
 */
export async function startPayment(
  booking: { id: string; booking_no: string; total: number; contact_email: string; space_name: string },
  provider: ProviderId,
  method: PayMethod,
): Promise<PaymentForm> {
  const option = availableProviders().find((p) => p.id === provider)
  if (!option) throw new Error('此付款方式目前未開放')
  if (booking.total <= 0) throw new Error('訂單金額有誤')

  const admin = createAdminClient()
  const merchantTradeNo = tradeNo(booking.booking_no)
  const itemName = `${booking.space_name} 場地租借 ${booking.booking_no}`.replace(/[#&]/g, ' ')

  let form: PaymentForm
  if (provider === 'ecpay') {
    const cfg = ecpayConfig()!
    const choose = method === 'credit' ? 'Credit' : method === 'atm' ? 'ATM' : method === 'cvs' ? 'CVS' : 'ALL'
    const f = buildEcpayForm(cfg, {
      merchantTradeNo,
      amount: booking.total,
      itemName,
      tradeDesc: '退休城邦空間場地租借',
      choosePayment: choose,
      returnUrl: `${SITE_URL}/api/payments/ecpay/notify`,
      paymentInfoUrl: `${SITE_URL}/api/payments/ecpay/payment-info`,
      orderResultUrl: `${SITE_URL}/api/payments/ecpay/return`,
      clientBackUrl: `${SITE_URL}/account/bookings/${booking.id}`,
      bookingId: booking.id,
    })
    form = { ...f, method: 'POST' }
  } else if (provider === 'newebpay') {
    const cfg = newebpayConfig()!
    const f = buildNewebpayForm(cfg, {
      merchantOrderNo: merchantTradeNo,
      amount: booking.total,
      itemDesc: `場地租借 ${booking.booking_no}`,
      email: booking.contact_email,
      notifyUrl: `${SITE_URL}/api/payments/newebpay/notify`,
      returnUrl: `${SITE_URL}/api/payments/newebpay/return`,
      clientBackUrl: `${SITE_URL}/account/bookings/${booking.id}`,
      methods: { credit: method === 'credit' || method === 'all', vacc: method === 'atm' || method === 'all', cvs: method === 'cvs' || method === 'all' },
    })
    form = { ...f, method: 'POST' }
  } else {
    form = { action: `${SITE_URL}/checkout/${booking.id}/test-gateway`, fields: { trade_no: merchantTradeNo }, method: 'GET' }
  }

  const { error } = await admin.from('payments').insert({
    booking_id: booking.id,
    provider,
    merchant_trade_no: merchantTradeNo,
    amount: booking.total,
    status: 'pending',
    is_test: option.isTest,
    payment_method: method,
    raw_request: provider === 'test' ? form.fields : { action: form.action, MerchantTradeNo: merchantTradeNo },
  })
  if (error) throw new Error('建立付款紀錄失敗，請稍後再試')
  return form
}

/**
 * 金流通知付款成功（冪等）。金額不符或狀態異常會記錄並通知管理者。
 */
export async function markPaymentPaid(input: {
  merchantTradeNo: string
  amount: number
  providerTradeNo?: string
  paymentMethod?: string
  raw: unknown
}): Promise<{ ok: boolean; bookingId?: string; reason?: string }> {
  const admin = createAdminClient()
  const { data: payment } = await admin
    .from('payments')
    .select('*, booking:bookings(id, status, total, paid_at)')
    .eq('merchant_trade_no', input.merchantTradeNo)
    .maybeSingle()
  if (!payment) return { ok: false, reason: 'payment not found' }
  const booking = payment.booking as { id: string; status: string; total: number; paid_at: string | null }
  if (payment.status === 'paid') return { ok: true, bookingId: booking.id }

  if (Number(input.amount) !== Number(payment.amount)) {
    await admin.from('payments').update({ status: 'failed', raw_response: input.raw as object }).eq('id', payment.id)
    await notifyAdmin('金流金額不符', `交易 ${input.merchantTradeNo} 通知金額 ${input.amount}，應為 ${payment.amount}`)
    return { ok: false, reason: 'amount mismatch' }
  }

  const now = new Date().toISOString()
  await admin
    .from('payments')
    .update({ status: 'paid', paid_at: now, provider_trade_no: input.providerTradeNo ?? null, payment_method: input.paymentMethod ?? payment.payment_method, raw_response: input.raw as object })
    .eq('id', payment.id)

  if (booking.paid_at) {
    // 重複付款：通知管理者人工退款
    await admin.from('refunds').insert({ booking_id: booking.id, payment_id: payment.id, amount: payment.amount, status: 'pending', reason: '重複付款，需退款' })
    await notifyAdmin('偵測到重複付款', `預約 ${booking.id} 已付款，交易 ${input.merchantTradeNo} 需退款`)
    return { ok: true, bookingId: booking.id }
  }

  const { data: updated, error } = await admin
    .from('bookings')
    .update({ status: 'confirmed', paid_at: now, hold_expires_at: null })
    .eq('id', booking.id)
    .in('status', ['pending_payment', 'expired'])
    .select('id')

  if (error || !updated?.length) {
    // 時段已被他人預約（例如保留逾時後才付款）→ 全額退款
    await admin.from('bookings').update({ paid_at: now, status: 'cancelled', cancelled_at: now, cancel_reason: '付款完成時預約已失效（逾時或已取消），系統將全額退款', refund_amount: payment.amount }).eq('id', booking.id)
    await admin.from('refunds').insert({ booking_id: booking.id, payment_id: payment.id, amount: payment.amount, status: 'pending', reason: '付款逾時且時段已被預約' })
    await notifyAdmin('付款成功但時段衝突，需退款', `預約 ${booking.id}，交易 ${input.merchantTradeNo}，金額 ${payment.amount}`)
    await notifyBookingById('booking_cancelled', booking.id)
    return { ok: true, bookingId: booking.id, reason: 'conflict_refund' }
  }

  await admin.from('audit_logs').insert({ action: 'payment.paid', entity: 'booking', entity_id: booking.id, data: { merchant_trade_no: input.merchantTradeNo, amount: input.amount, is_test: payment.is_test } })
  await notifyBookingById('booking_confirmed', booking.id, { notifyAdmin: true })
  return { ok: true, bookingId: booking.id }
}

export async function markPaymentFailed(merchantTradeNo: string, raw: unknown) {
  const admin = createAdminClient()
  const { data } = await admin.from('payments').select('id, status, booking_id').eq('merchant_trade_no', merchantTradeNo).maybeSingle()
  if (!data || data.status === 'paid') return data?.booking_id as string | undefined
  await admin.from('payments').update({ status: 'failed', raw_response: raw as object }).eq('id', data.id)
  return data.booking_id as string
}

/** ATM / 超商取號後，將保留時間延長至繳費期限 */
export async function extendHoldForOfflinePayment(merchantTradeNo: string, expireAt: Date, raw: unknown) {
  const admin = createAdminClient()
  const { data } = await admin.from('payments').select('id, booking_id').eq('merchant_trade_no', merchantTradeNo).maybeSingle()
  if (!data) return
  await admin.from('payments').update({ raw_response: raw as object }).eq('id', data.id)
  await admin.from('bookings').update({ hold_expires_at: expireAt.toISOString() }).eq('id', data.booking_id).eq('status', 'pending_payment')
}

export function formToObject(form: FormData) {
  const o: Record<string, string> = {}
  form.forEach((v, k) => {
    o[k] = String(v)
  })
  return o
}
