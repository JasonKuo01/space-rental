import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="container flex flex-col items-center py-24 text-center">
      <p className="font-serif text-6xl text-gold">404</p>
      <h1 className="mt-4 font-serif text-3xl font-semibold">找不到這個頁面</h1>
      <p className="mt-3 text-ink/80">頁面可能已移除，或網址輸入錯誤。</p>
      <div className="mt-8 flex gap-3">
        <Button asChild variant="gold"><Link href="/spaces">探索場地</Link></Button>
        <Button asChild variant="outline"><Link href="/">回首頁</Link></Button>
      </div>
    </div>
  )
}
