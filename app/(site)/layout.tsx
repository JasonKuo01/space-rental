import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { isSupabaseConfigured } from '@/lib/env'

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {!isSupabaseConfigured() && (
        <div className="bg-terracotta px-4 py-2 text-center text-sm text-cream">
          尚未設定 Supabase 環境變數，網站資料無法載入。請參考 README 完成設定。
        </div>
      )}
      <SiteHeader />
      <main id="main" className="min-h-[60vh]">
        {children}
      </main>
      <SiteFooter />
    </>
  )
}
