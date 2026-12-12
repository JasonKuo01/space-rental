import { requireUser } from '@/lib/auth'
import { DashboardShell, type NavItem } from '@/components/dashboard-shell'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({ title: '會員中心｜退休城邦空間', path: '/account', noindex: true })

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireUser('/account')
  const nav: NavItem[] = [
    { href: '/account', label: '會員總覽', icon: 'dashboard' },
    { href: '/account/bookings', label: '我的預約', icon: 'calendar' },
    { href: '/account/favorites', label: '收藏場地', icon: 'heart' },
    { href: '/account/profile', label: '會員資料', icon: 'user' },
  ]
  if (profile.role === 'host' || profile.role === 'admin') nav.push({ href: '/host', label: '場地管理後台', icon: 'building' })
  if (profile.role === 'admin') nav.push({ href: '/admin', label: '系統管理後台', icon: 'settings' })
  return <DashboardShell title="MY ACCOUNT" nav={nav}>{children}</DashboardShell>
}
