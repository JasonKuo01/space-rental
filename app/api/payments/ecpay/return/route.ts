import { NextResponse, type NextRequest } from 'next/server'
import { ecpayConfig, ecpayVerify } from '@/lib/payments/ecpay'
import { formToObject, markPaymentPaid } from '@/lib/payments'
import { createAdminClient } from '@/lib/supabase/admin'
import { SITE_URL } from '@/lib/env'

/** 綠界 OrderResultURL（使用者瀏覽器導回）。同樣驗證簽章，避免偽造。 */
export async function POST(req: NextRequest) {
  const cfg = ecpayConfig()
  const body = formToObject(await req.formData())
  let bookingId = body.CustomField1
  if (cfg && ecpayVerify(body, cfg)) {
    if (body.RtnCode === '1') {
      const r = await markPaymentPaid({ merchantTradeNo: body.MerchantTradeNo, amount: Number(body.TradeAmt), providerTradeNo: body.TradeNo, paymentMethod: body.PaymentType, raw: body })
      bookingId = r.bookingId ?? bookingId
    }
  }
  if (!bookingId || !/^[0-9a-f-]{36}$/.test(bookingId)) {
    const { data } = await createAdminClient().from('payments').select('booking_id').eq('merchant_trade_no', body.MerchantTradeNo ?? '').maybeSingle()
    bookingId = data?.booking_id
  }
  return NextResponse.redirect(bookingId ? `${SITE_URL}/checkout/${bookingId}/result` : `${SITE_URL}/account/bookings`, 303)
}
