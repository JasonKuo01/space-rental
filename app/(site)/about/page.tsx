import Link from 'next/link'
import { BRAND, pageMeta } from '@/lib/seo'
import { ProsePage } from '@/components/prose-page'
import { Button } from '@/components/ui/button'

export const metadata = pageMeta({ title: '關於我們｜退休城邦 UNITED RETIRE', description: `${BRAND.slogan}退休城邦空間結合空間租借、活動舉辦、知識交流及品牌合作。`, path: '/about' })

export default function AboutPage() {
  return (
    <ProsePage title="關於退休城邦" crumb="關於我們">
      <p className="lead">{BRAND.slogan}</p>
      <p>
        退休城邦 UNITED RETIRE 是一個結合空間租借、活動舉辦、知識交流及品牌合作的共享空間平台。我們相信，好的空間能讓人放下防備、專注交流，讓一個念頭長成一場活動、一門課程，甚至一份事業。
      </p>
      <h2>我們為誰打造空間</h2>
      <ul>
        <li>講師及工作坊帶領人：需要能動手做、好教學的場地。</li>
        <li>讀書會及社群主辦人：需要溫暖、安靜、可以好好說話的角落。</li>
        <li>企業及品牌行銷團隊：需要專業、交通便利、能代表品牌形象的空間。</li>
        <li>教育訓練單位：需要設備齊全、可長期穩定使用的教室。</li>
        <li>個人創作者及自媒體工作者：需要自然光與質感背景。</li>
        <li>小型企業、自由工作者與私人活動主辦人。</li>
      </ul>
      <h2>我們的承諾</h2>
      <ul>
        <li><strong>透明</strong>：價格、空檔、取消政策在預約前完整公開。</li>
        <li><strong>安心</strong>：串接合法金流，資料加密保護。</li>
        <li><strong>用心</strong>：每個空間都經過團隊實地挑選與規劃。</li>
      </ul>
      <h2>服務地區</h2>
      <p>目前服務台北市、新北市，並持續拓展更多據點與合作場地。</p>
      <div className="not-prose mt-10 flex flex-wrap gap-3">
        <Button asChild variant="gold"><Link href="/spaces">探索場地</Link></Button>
        <Button asChild variant="outline"><Link href="/business?kind=partner">成為合作場地</Link></Button>
      </div>
    </ProsePage>
  )
}
