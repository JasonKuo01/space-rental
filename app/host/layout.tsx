import { requireRole } from '@/lib/auth'
import { DashboardShell, type NavItem } from '@/components/dashboard-shell'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({ title: '場地管理後台｜退休城邦空間', path: '/host', noindex: true })

export default async function HostLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole('host', '/host')
  const nav: NavItem[] = [
    { href: '/host', label: '營運總覽', icon: 'dashboard' },
    { href: '/host/bookings', label: '預約管理', icon: 'list' },
    { href: '/host/calendar', label: '場地行事曆', icon: 'range' },
    { href: '/host/spaces', label: '我的場地', icon: 'building' },
    { href: '/host/reviews', label: '評價回覆', icon: 'star' },
    { href: '/account', label: '返回會員中心', icon: 'user' },
  ]
  if (profile.role === 'admin') nav.splice(5, 0, { href: '/admin', label: '系統管理後台', icon: 'settings' })
  return <DashboardShell title="HOST CONSOLE" nav={nav}>{children}</DashboardShell>
}
