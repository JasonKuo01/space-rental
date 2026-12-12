import { createCipheriv, createDecipheriv, createHash } from 'node:crypto'

/**
 * 藍新 NewebPay 多功能收款 MPG
 * 文件：https://www.newebpay.com/website/Page/content/download_api
 */
export interface NewebpayConfig {
  merchantId: string
  hashKey: string
  hashIv: string
  env: 'stage' | 'production'
}

export function newebpayConfig(): NewebpayConfig | null {
  const merchantId = process.env.NEWEBPAY_MERCHANT_ID
  const hashKey = process.env.NEWEBPAY_HASH_KEY
  const hashIv = process.env.NEWEBPAY_HASH_IV
  if (!merchantId || !hashKey || !hashIv) return null
  return { merchantId, hashKey, hashIv, env: process.env.NEWEBPAY_ENV === 'production' ? 'production' : 'stage' }
}

export function newebpayEndpoint(env: NewebpayConfig['env']) {
  return env === 'production' ? 'https://core.newebpay.com/MPG/mpg_gateway' : 'https://ccore.newebpay.com/MPG/mpg_gateway'
}

export function newebpayEncrypt(data: string, key: string, iv: string) {
  const cipher = createCipheriv('aes-256-cbc', Buffer.from(key, 'utf8'), Buffer.from(iv, 'utf8'))
  return cipher.update(data, 'utf8', 'hex') + cipher.final('hex')
}

export function newebpayDecrypt(hex: string, key: string, iv: string) {
  const decipher = createDecipheriv('aes-256-cbc', Buffer.from(key, 'utf8'), Buffer.from(iv, 'utf8'))
  decipher.setAutoPadding(false)
  const buf = Buffer.concat([decipher.update(Buffer.from(hex, 'hex')), decipher.final()])
  const pad = buf[buf.length - 1]
  const unpadded = pad > 0 && pad <= 32 ? buf.subarray(0, buf.length - pad) : buf
  return unpadded.toString('utf8')
}

export function newebpaySha(tradeInfo: string, key: string, iv: string) {
  return createHash('sha256').update(`HashKey=${key}&${tradeInfo}&HashIV=${iv}`).digest('hex').toUpperCase()
}

export interface NewebpayOrderInput {
  merchantOrderNo: string
  amount: number
  itemDesc: string
  email: string
  notifyUrl: string
  returnUrl: string
  clientBackUrl: string
  methods: { credit?: boolean; vacc?: boolean; cvs?: boolean }
}

export function buildNewebpayForm(cfg: NewebpayConfig, o: NewebpayOrderInput) {
  const expire = new Date(Date.now() + 8 * 3600 * 1000 + 24 * 3600 * 1000)
  const ymd = `${expire.getUTCFullYear()}${String(expire.getUTCMonth() + 1).padStart(2, '0')}${String(expire.getUTCDate()).padStart(2, '0')}`
  const info: Record<string, string | number> = {
    MerchantID: cfg.merchantId,
    RespondType: 'JSON',
    TimeStamp: Math.floor(Date.now() / 1000),
    Version: '2.0',
    MerchantOrderNo: o.merchantOrderNo,
    Amt: o.amount,
    ItemDesc: o.itemDesc.slice(0, 50),
    Email: o.email,
    LoginType: 0,
    NotifyURL: o.notifyUrl,
    ReturnURL: o.returnUrl,
    ClientBackURL: o.clientBackUrl,
    ExpireDate: ymd,
    CREDIT: o.methods.credit ? 1 : 0,
    VACC: o.methods.vacc ? 1 : 0,
    CVS: o.methods.cvs ? 1 : 0,
  }
  const query = new URLSearchParams(Object.entries(info).map(([k, v]) => [k, String(v)])).toString()
  const tradeInfo = newebpayEncrypt(query, cfg.hashKey, cfg.hashIv)
  return {
    action: newebpayEndpoint(cfg.env),
    fields: {
      MerchantID: cfg.merchantId,
      TradeInfo: tradeInfo,
      TradeSha: newebpaySha(tradeInfo, cfg.hashKey, cfg.hashIv),
      Version: '2.0',
    },
  }
}

export interface NewebpayResult {
  Status: string
  Message: string
  Result: {
    MerchantID: string
    Amt: number
    TradeNo: string
    MerchantOrderNo: string
    PaymentType: string
    PayTime?: string
    [k: string]: unknown
  }
}

export function parseNewebpay(body: Record<string, string>, cfg: NewebpayConfig): NewebpayResult | null {
  const { TradeInfo, TradeSha } = body
  if (!TradeInfo || !TradeSha) return null
  if (newebpaySha(TradeInfo, cfg.hashKey, cfg.hashIv) !== TradeSha.toUpperCase()) return null
  const plain = newebpayDecrypt(TradeInfo, cfg.hashKey, cfg.hashIv)
  try {
    const parsed = JSON.parse(plain)
    if (typeof parsed.Result === 'string') parsed.Result = JSON.parse(parsed.Result)
    return parsed as NewebpayResult
  } catch {
    return null
  }
}
