import Link from 'next/link'
import { pageMeta } from '@/lib/seo'
import { ProsePage } from '@/components/prose-page'
import { Button } from '@/components/ui/button'

export const metadata = pageMeta({ title: '租借流程｜如何預約場地｜退休城邦空間', description: '搜尋場地、選擇時段、線上付款、收到確認信，四步驟完成場地預約。', path: '/how-it-works' })

export default function HowItWorksPage() {
  return (
    <ProsePage title="租借流程" crumb="租借流程">
      <h2>1. 搜尋與比較場地</h2>
      <p>於「探索場地」依日期、時段、人數、場地類型、設備、預算與地區篩選。填入日期與時段後，只會顯示該時段可租的場地。</p>
      <h2>2. 選擇日期、時段與方案</h2>
      <p>在場地頁面的預約區選擇日期，系統會即時顯示當日可預約時段（灰色為已預約）。選擇計時或半日、全日方案後，即可看到完整價格明細。</p>
      <ul>
        <li>預約以 30 分鐘為單位，各場地有最少租借時數。</li>
        <li>每筆預約後保留清潔整理時間，系統會自動避開。</li>
        <li>假日（週六、日）與平日晚間（18:00 後）可能適用不同單價。</li>
      </ul>
      <h2>3. 填寫資料並付款</h2>
      <p>登入會員後填寫聯絡人、活動類型與發票資訊（可填統一編號）。</p>
      <ul>
        <li><strong>即時預約場地</strong>：送出後保留時段 15 分鐘，請於時限內透過信用卡、ATM 或超商代碼完成付款。ATM／超商取號後，保留至繳費期限。</li>
        <li><strong>需審核場地</strong>：送出申請後由場地方確認（通常 1 個工作天），核准後 48 小時內完成付款。</li>
      </ul>
      <h2>4. 收到確認，開始活動</h2>
      <p>付款完成即預約成功，系統寄送確認信。活動前一天會寄送入場方式。可隨時在會員中心查看、取消預約。</p>
      <h2>取消與退款</h2>
      <p>依各場地取消政策辦理，詳見<Link href="/legal/cancellation">取消與退款政策</Link>。</p>
      <div className="not-prose mt-8"><Button asChild variant="gold"><Link href="/spaces">開始找場地</Link></Button></div>
    </ProsePage>
  )
}
