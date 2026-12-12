import Link from 'next/link'
import { getProfile } from '@/lib/auth'
import { Logo } from './logo'
import { Button } from './ui/button'
import { MobileNav } from './mobile-nav'

export const NAV = [
  { href: '/spaces', label: '探索場地' },
  { href: '/categories', label: '場地分類' },
  { href: '/how-it-works', label: '租借流程' },
  { href: '/business', label: '企業合作' },
  { href: '/faq', label: '常見問題' },
  { href: '/about', label: '關於我們' },
]

export async function SiteHeader() {
  const profile = await getProfile()
  const dash = profile?.role === 'admin' ? { href: '/admin', label: '管理後台' } : profile?.role === 'host' ? { href: '/host', label: '場地後台' } : null
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/90 backdrop-blur">
      <div className="container flex h-[72px] items-center justify-between gap-6">
        <Logo />
        <nav aria-label="主要選單" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.95rem] text-ink">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-terracotta">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {profile ? (
            <>
              {dash && (
                <Button asChild variant="ghost" size="sm">
                  <Link href={dash.href}>{dash.label}</Link>
                </Button>
              )}
              <Button asChild variant="outline" size="sm">
                <Link href="/account">會員中心</Link>
              </Button>
            </>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">登入／註冊</Link>
            </Button>
          )}
          <Button asChild variant="gold" size="sm">
            <Link href="/spaces">立即預約</Link>
          </Button>
        </div>
        <MobileNav items={NAV} loggedIn={!!profile} dash={dash} />
      </div>
    </header>
  )
}
