import { BRAND, pageMeta } from '@/lib/seo'
import { ProsePage } from '@/components/prose-page'

export const metadata = pageMeta({ title: '隱私權政策｜退休城邦空間', path: '/legal/privacy' })

export default function PrivacyPage() {
  return (
    <ProsePage title="隱私權政策" crumb="隱私權政策" updated="2026-12-12">
      <p>{BRAND.org}（以下稱「我們」）依《個人資料保護法》蒐集、處理及利用您的個人資料，說明如下：</p>
      <h2>一、蒐集目的</h2>
      <p>會員管理、場地預約與履約、付款與開立發票、客戶服務、行銷（經您同意）、統計分析與網站改善。</p>
      <h2>二、蒐集項目</h2>
      <ul>
        <li>識別類：姓名、Email、手機號碼、公司名稱、統一編號。</li>
        <li>交易類：預約紀錄、付款狀態（信用卡資料由金流業者處理，我們不儲存卡號）。</li>
        <li>技術類：IP 位址、瀏覽器資訊、Cookie。</li>
      </ul>
      <h2>三、利用期間、地區、對象及方式</h2>
      <ul>
        <li>期間：會員存續期間及法令規定之保存期間。</li>
        <li>地區：中華民國境內及我們使用之雲端服務所在地區。</li>
        <li>對象：本平台、場地管理方（僅限履約所需之聯絡資訊）、金流服務商、通知服務商。</li>
      </ul>
      <h2>四、Cookie 與分析工具</h2>
      <p>我們使用必要 Cookie 維持登入狀態，並可能使用 Google Analytics 4、Meta Pixel 進行流量分析與廣告成效衡量。您可透過瀏覽器設定拒絕 Cookie。</p>
      <h2>五、您的權利</h2>
      <p>您可隨時查詢、閱覽、製給複製本、補充或更正、請求停止蒐集處理利用或刪除您的個人資料。請來信 {BRAND.email}。</p>
      <h2>六、資料安全</h2>
      <p>網站全程 HTTPS 加密，資料庫以列級安全權限控管，僅授權人員可存取。</p>
      <p className="text-sm text-muted-foreground">本政策為平台範本，正式營運前請由法務顧問審閱。</p>
    </ProsePage>
  )
}
