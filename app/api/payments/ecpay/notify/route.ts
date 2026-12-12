import { type NextRequest } from 'next/server'
import { ecpayConfig, ecpayVerify } from '@/lib/payments/ecpay'
import { formToObject, markPaymentFailed, markPaymentPaid } from '@/lib/payments'

/** 綠界 ReturnURL（伺服器對伺服器）：必須回應 1|OK */
export async function POST(req: NextRequest) {
  const cfg = ecpayConfig()
  if (!cfg) return new Response('0|ECPay not configured', { status: 500 })
  const body = formToObject(await req.formData())
  if (!ecpayVerify(body, cfg) || body.MerchantID !== cfg.merchantId) {
    console.warn('[ecpay] invalid CheckMacValue', body.MerchantTradeNo)
    return new Response('0|CheckMacValue Error', { status: 400 })
  }
  if (body.RtnCode === '1') {
    const r = await markPaymentPaid({
      merchantTradeNo: body.MerchantTradeNo,
      amount: Number(body.TradeAmt),
      providerTradeNo: body.TradeNo,
      paymentMethod: body.PaymentType,
      raw: body,
    })
    if (!r.ok && r.reason === 'payment not found') return new Response('0|Order not found', { status: 404 })
  } else if (body.RtnCode !== '2' && body.RtnCode !== '10100073') {
    await markPaymentFailed(body.MerchantTradeNo, body)
  }
  return new Response('1|OK', { headers: { 'Content-Type': 'text/plain' } })
}
