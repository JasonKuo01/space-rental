import { SITE_URL } from '@/lib/env'
import { BRAND } from '@/lib/seo'
import { getCategories, searchSpaces } from '@/lib/data/public'
import { formatPrice } from '@/lib/utils'

export const revalidate = 3600

/** GEO：提供給生成式 AI 搜尋引擎的網站摘要（llms.txt 慣例） */
export async function GET() {
  const [categories, { items }] = await Promise.all([getCategories(), searchSpaces({ pageSize: 50 })])
  const body = `# ${BRAND.name}（${BRAND.nameEn}）

> ${BRAND.description}

品牌：${BRAND.org}
主張：${BRAND.slogan}
服務地區：台北市、新北市
預約方式：線上即時查詢空檔、選擇時段與方案、線上付款（信用卡、ATM、超商代碼），可開立統一編號發票。

## 場地分類
${categories.map((c) => `- [${c.name}](${SITE_URL}/categories/${c.slug})：${c.description ?? ''}`).join('\n')}

## 場地列表
${items.map((s) => `- [${s.name}](${SITE_URL}/spaces/${s.slug})：${s.location?.city ?? ''}${s.location?.district ?? ''}，最多 ${s.capacity_max} 人${s.area_ping ? `，${Number(s.area_ping)} 坪` : ''}，${formatPrice(s.base_hourly_price)}／小時起。${s.summary ?? ''}`).join('\n')}

## 重要頁面
- [租借流程](${SITE_URL}/how-it-works)
- [常見問題](${SITE_URL}/faq)
- [取消與退款政策](${SITE_URL}/legal/cancellation)
- [企業合作](${SITE_URL}/business)
- [場地搜尋 API（JSON）](${SITE_URL}/api/spaces)
`
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
