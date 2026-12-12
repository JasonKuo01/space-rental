import { type NextRequest } from 'next/server'
import { newebpayConfig, parseNewebpay } from '@/lib/payments/newebpay'
import { formToObject, markPaymentFailed, markPaymentPaid } from '@/lib/payments'

/** 藍新 NotifyURL（伺服器對伺服器） */
export async function POST(req: NextRequest) {
  const cfg = newebpayConfig()
  if (!cfg) return new Response('NewebPay not configured', { status: 500 })
  const result = parseNewebpay(formToObject(await req.formData()), cfg)
  if (!result || result.Result?.MerchantID !== cfg.merchantId) return new Response('Invalid TradeSha', { status: 400 })
  const r = result.Result
  if (result.Status === 'SUCCESS') {
    await markPaymentPaid({ merchantTradeNo: r.MerchantOrderNo, amount: Number(r.Amt), providerTradeNo: r.TradeNo, paymentMethod: r.PaymentType, raw: result })
  } else {
    await markPaymentFailed(r.MerchantOrderNo, result)
  }
  return new Response('OK')
}
