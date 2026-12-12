import { NextResponse, type NextRequest } from 'next/server'
import { newebpayConfig, parseNewebpay } from '@/lib/payments/newebpay'
import { formToObject, markPaymentPaid } from '@/lib/payments'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/env'

/** 藍新 ReturnURL（使用者瀏覽器導回） */
export async function POST(req: NextRequest) {
  const cfg = newebpayConfig()
  const result = cfg ? parseNewebpay(formToObject(await req.formData()), cfg) : null
  let bookingId: string | undefined
  if (result?.Result?.MerchantOrderNo) {
    if (result.Status === 'SUCCESS') {
      const r = await markPaymentPaid({ merchantTradeNo: result.Result.MerchantOrderNo, amount: Number(result.Result.Amt), providerTradeNo: result.Result.TradeNo, paymentMethod: result.Result.PaymentType, raw: result })
      bookingId = r.bookingId
    }
    if (!bookingId) {
      const { data } = await createAdminClient().from('payments').select('booking_id').eq('merchant_trade_no', result.Result.MerchantOrderNo).maybeSingle()
      bookingId = data?.booking_id
    }
  }
  return NextResponse.redirect(bookingId ? `${SITE_URL}/checkout/${bookingId}/result` : `${SITE_URL}/account/bookings`, 303)
}
