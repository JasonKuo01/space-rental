import { type NextRequest } from 'next/server'
import { ecpayConfig, ecpayVerify } from '@/lib/payments/ecpay'
import { extendHoldForOfflinePayment, formToObject } from '@/lib/payments'

/** 綠界 PaymentInfoURL：ATM（RtnCode=2）、超商代碼（10100073）取號成功 */
export async function POST(req: NextRequest) {
  const cfg = ecpayConfig()
  if (!cfg) return new Response('0|ECPay not configured', { status: 500 })
  const body = formToObject(await req.formData())
  if (!ecpayVerify(body, cfg)) return new Response('0|CheckMacValue Error', { status: 400 })
  if ((body.RtnCode === '2' || body.RtnCode === '10100073') && body.ExpireDate) {
    // ExpireDate：yyyy/MM/dd 或 yyyy/MM/dd HH:mm:ss（台北時間）
    const [d, t = '23:59:59'] = body.ExpireDate.split(' ')
    const expire = new Date(`${d.replace(/\//g, '-')}T${t}+08:00`)
    if (!Number.isNaN(expire.getTime())) await extendHoldForOfflinePayment(body.MerchantTradeNo, expire, body)
  }
  return new Response('1|OK', { headers: { 'Content-Type': 'text/plain' } })
}
