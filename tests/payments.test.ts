import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ecpayCheckMac, ecpayVerify } from '../lib/payments/ecpay.ts'
import { newebpayDecrypt, newebpayEncrypt, newebpaySha, parseNewebpay } from '../lib/payments/newebpay.ts'

// 綠界官方文件範例（測試商店 3002607）
test('ECPay CheckMacValue matches official example', () => {
  const params = {
    ChoosePayment: 'ALL',
    EncryptType: 1,
    ItemName: 'Apple iphone 15',
    MerchantID: '3002607',
    MerchantTradeDate: '2023/03/12 15:30:23',
    MerchantTradeNo: 'ecpay20230312153023',
    PaymentType: 'aio',
    ReturnURL: 'https://www.ecpay.com.tw/receive.php',
    TotalAmount: 30000,
    TradeDesc: '促銷方案',
  }
  const mac = ecpayCheckMac(params, 'pwFHCqoQZGmho4w6', 'EkRm7iFT261dpevs')
  assert.equal(mac, '6C51C9E6888DE861FD62FB1DD17029FC742634498FD813DC43D4243B5685B840')
})

test('ECPay verify rejects tampered payload', () => {
  const cfg = { hashKey: 'pwFHCqoQZGmho4w6', hashIv: 'EkRm7iFT261dpevs' }
  const p: Record<string, string> = { MerchantID: '3002607', MerchantTradeNo: 'A1', RtnCode: '1', TradeAmt: '1600' }
  p.CheckMacValue = ecpayCheckMac(p, cfg.hashKey, cfg.hashIv)
  assert.ok(ecpayVerify(p, cfg))
  assert.ok(!ecpayVerify({ ...p, TradeAmt: '1' }, cfg))
})

test('NewebPay AES round trip and signature', () => {
  const key = '12345678901234567890123456789012'
  const iv = '1234567890123456'
  const result = JSON.stringify({ Status: 'SUCCESS', Message: 'ok', Result: { MerchantOrderNo: 'UR1', Amt: 1600, TradeNo: 'T1' } })
  const enc = newebpayEncrypt(result, key, iv)
  assert.equal(newebpayDecrypt(enc, key, iv), result)
  const parsed = parseNewebpay({ TradeInfo: enc, TradeSha: newebpaySha(enc, key, iv) }, { merchantId: 'M', hashKey: key, hashIv: iv, env: 'stage' })
  assert.equal(parsed?.Result.Amt, 1600)
  assert.equal(parseNewebpay({ TradeInfo: enc, TradeSha: 'BAD' }, { merchantId: 'M', hashKey: key, hashIv: iv, env: 'stage' }), null)
})
