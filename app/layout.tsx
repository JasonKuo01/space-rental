import type { Metadata, Viewport } from 'next'
import { Noto_Sans_TC, Noto_Serif_TC } from 'next/font/google'
import { Toaster } from 'sonner'
import './globals.css'
import { SITE_URL } from '@/lib/env'
import { BRAND } from '@/lib/seo'
import { Analytics } from '@/components/analytics'

const sans = Noto_Sans_TC({ subsets: ['latin'], weight: ['400', '500', '700'], variable: '--font-sans', display: 'swap', preload: false })
const serif = Noto_Serif_TC({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-serif', display: 'swap', preload: false })

// 所有頁面依登入狀態與即時資料渲染
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${BRAND.name}｜台北新北場地租借・會議室・教室・活動空間`, template: `%s` },
  description: BRAND.description,
  applicationName: BRAND.name,
  keywords: ['場地租借', '台北場地租借', '會議室租借', '教室租借', '講座場地', '讀書會場地', '工作坊場地', '活動場地', '新北場地租借', '攝影棚租借'],
  openGraph: { siteName: BRAND.name, locale: 'zh_TW', type: 'website' },
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } : undefined,
  formatDetection: { telephone: false },
}

export const viewport: Viewport = { themeColor: '#17110C', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW" className={`${sans.variable} ${serif.variable}`}>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-4 focus:py-2">
          跳至主要內容
        </a>
        {children}
        <Toaster position="top-center" richColors />
        <Analytics />
      </body>
    </html>
  )
}
