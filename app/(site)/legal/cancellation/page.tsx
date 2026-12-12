import { pageMeta } from '@/lib/seo'
import { ProsePage } from '@/components/prose-page'
import { CANCELLATION } from '@/lib/utils'

export const metadata = pageMeta({ title: '取消與退款政策｜退休城邦空間', path: '/legal/cancellation' })

export default function CancellationPage() {
  return (
    <ProsePage title="取消與退款政策" crumb="取消與退款政策" updated="2026-12-12">
      <p>每個場地適用以下其中一種取消政策，並標示於場地頁面與預約確認頁。取消時間以系統收到取消申請的時間為準，並以場地使用開始時間計算。</p>
      {Object.values(CANCELLATION).map((p) => (
        <section key={p.label}>
          <h2>{p.label}</h2>
          <ul>{p.rules.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
      ))}
      <h2>其他規定</h2>
      <ul>
        <li>未付款之預約可隨時取消，不收取任何費用。</li>
        <li>因場地方因素取消（設備故障、不可抗力等），將全額退款。</li>
        <li>因天災、政府命令停班停課等不可抗力因素，可免費改期或全額退款。</li>
        <li>退款將退回原付款方式，信用卡約 7–14 個工作天；ATM／超商付款將與您聯繫提供退款帳戶。</li>
        <li>預約開始後未到場或提前結束，恕不退款。</li>
        <li>如需改期，請先取消原預約並重新預約，退款依上述政策計算。</li>
      </ul>
    </ProsePage>
  )
}
