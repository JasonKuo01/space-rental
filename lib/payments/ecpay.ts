import { createHash } from 'node:crypto'

/**
 * 綠界 ECPay 全方位金流（AIO）
 * 文件：https://developers.ecpay.com.tw/?p=2509
 */
export interface EcpayConfig {
  merchantId: string
  hashKey: string
  hashIv: string
  env: 'stage' | 'production'
}

export function ecpayConfig(): EcpayConfig | null {
  const merchantId = process.env.ECPAY_MERCHANT_ID
  const hashKey = process.env.ECPAY_HASH_KEY
  const hashIv = process.env.ECPAY_HASH_IV
  if (!merchantId || !hashKey || !hashIv) return null
  return { merchantId, hashKey, hashIv, env: process.env.ECPAY_ENV === 'production' ? 'production' : 'stage' }
}

export function ecpayEndpoint(env: EcpayConfig['env']) {
  return env === 'production'
    ? 'https://payment.ecpay.com.tw/Cashier/AioCheckOut/V5'
    : 'https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5'
}

/** 模擬 .NET HttpUtility.UrlEncode 後轉小寫（綠界規格） */
function dotnetUrlEncode(s: string) {
  return encodeURIComponent(s)
    .replace(/%20/g, '+')
    .replace(/~/g, '%7e')
    .replace(/'/g, '%27')
    .toLowerCase()
}

export function ecpayCheckMac(params: Record<string, string | number>, hashKey: string, hashIv: string) {
  const sorted = Object.keys(params)
    .filter((k) => k !== 'CheckMacValue')
    .sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    .map((k) => `${k}=${params[k]}`)
    .join('&')
  const raw = `HashKey=${hashKey}&${sorted}&HashIV=${hashIv}`
  return createHash('sha256').update(dotnetUrlEncode(raw)).digest('hex').toUpperCase()
}

export function ecpayVerify(params: Record<string, string>, cfg: Pick<EcpayConfig, 'hashKey' | 'hashIv'>) {
  const given = params.CheckMacValue
  if (!given) return false
  const expected = ecpayCheckMac(params, cfg.hashKey, cfg.hashIv)
  return safeEqual(given.toUpperCase(), expected)
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

/** yyyy/MM/dd HH:mm:ss（台北時間） */
export function ecpayDate(d = new Date()) {
  const t = new Date(d.getTime() + 8 * 3600 * 1000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${t.getUTCFullYear()}/${p(t.getUTCMonth() + 1)}/${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}:${p(t.getUTCSeconds())}`
}

export interface EcpayOrderInput {
  merchantTradeNo: string
  amount: number
  itemName: string
  tradeDesc: string
  choosePayment: 'ALL' | 'Credit' | 'ATM' | 'CVS'
  returnUrl: string
  orderResultUrl: string
  clientBackUrl: string
  paymentInfoUrl: string
  bookingId: string
}

export function buildEcpayForm(cfg: EcpayConfig, o: EcpayOrderInput) {
  const params: Record<string, string | number> = {
    MerchantID: cfg.merchantId,
    MerchantTradeNo: o.merchantTradeNo,
    MerchantTradeDate: ecpayDate(),
    PaymentType: 'aio',
    TotalAmount: o.amount,
    TradeDesc: o.tradeDesc.slice(0, 200),
    ItemName: o.itemName.slice(0, 400),
    ReturnURL: o.returnUrl,
    OrderResultURL: o.orderResultUrl,
    ClientBackURL: o.clientBackUrl,
    PaymentInfoURL: o.paymentInfoUrl,
    ChoosePayment: o.choosePayment,
    EncryptType: 1,
    NeedExtraPaidInfo: 'N',
    CustomField1: o.bookingId,
  }
  if (o.choosePayment === 'ATM' || o.choosePayment === 'ALL') params.ExpireDate = 1
  if (o.choosePayment === 'CVS' || o.choosePayment === 'ALL') params.StoreExpireDate = 1440
  params.CheckMacValue = ecpayCheckMac(params, cfg.hashKey, cfg.hashIv)
  return { action: ecpayEndpoint(cfg.env), fields: Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) }
}
