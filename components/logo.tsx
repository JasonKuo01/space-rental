import Link from 'next/link'
import { cn } from '@/lib/utils'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('size-9', className)} aria-hidden>
      <rect width="40" height="40" rx="10" fill="#17110C" />
      <path d="M11 30V18a9 9 0 0 1 18 0v12" fill="none" stroke="#CBB528" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M16 30v-8a4 4 0 0 1 8 0v8" fill="none" stroke="#F7F0DF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

export function Logo({ className, light }: { className?: string; light?: boolean }) {
  return (
    <Link href="/" className={cn('flex items-center gap-2.5', className)} aria-label="退休城邦空間 首頁">
      <LogoMark />
      <span className="leading-tight">
        <span className={cn('block font-serif text-lg font-semibold tracking-wide', light ? 'text-cream' : 'text-obsidian')}>退休城邦空間</span>
        <span className={cn('block text-[0.62rem] tracking-[0.28em]', light ? 'text-gold' : 'text-terracotta')}>UNITED RETIRE SPACE</span>
      </span>
    </Link>
  )
}
